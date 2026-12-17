import { sqlError, type SqlCell, type SqlDatabaseSeed, type SqlExecutionResult, type SqlRow } from './types';
import { replaceParamPlaceholders, splitTopLevel, stripSqlComments, validateSqlSyntax } from './scanner';
import { evaluateCondition, resolveAtom } from './evaluator';
import { executeSelectQuery, findTableRows } from './selectExecutor';

function executeInsert(boundSql: string, seed: SqlDatabaseSeed, params: SqlCell[]): SqlExecutionResult {
  const normalized = boundSql.replace(/;\s*$/, '').replace(/\s+/g, ' ').trim();

  const insMatch = normalized.match(
    /^INSERT\s+INTO\s+([a-zA-Z_][a-zA-Z0-9_]*)\s*\(([^)]+)\)\s*VALUES\s*\((.+?)\)(?:\s+RETURNING\s+(.+))?$/i
  );

  if (!insMatch) {
    return sqlError('Invalid INSERT syntax. Expected: INSERT INTO table (col1, col2) VALUES ($1, $2).');
  }

  const table = findTableRows(seed.tables, insMatch[1]);

  if (!table) {
    return sqlError(`Table "${insMatch[1]}" does not exist.`);
  }

  const cols = splitTopLevel(insMatch[2], ',').map((c) => c.trim().replace(/^["`]|["`]$/g, ''));
  const valExprs = splitTopLevel(insMatch[3], ',').map((v) => v.trim());

  if (cols.length === 0 || cols.length !== valExprs.length) {
    return sqlError(`INSERT column count (${cols.length}) does not match VALUES count (${valExprs.length}).`);
  }

  const schemaCols = table.rows[0] ? Object.keys(table.rows[0]) : cols;
  const insertedRow: SqlRow = {};

  for (const sc of schemaCols) {
    insertedRow[sc] = null;
  }

  if (schemaCols.includes('id') && !cols.includes('id')) {
    let maxId = 0;

    for (const existingRow of table.rows) {
      const numericId = Number(existingRow.id);

      if (Number.isFinite(numericId) && numericId > maxId) {
        maxId = numericId;
      }
    }

    insertedRow.id = maxId + 1;
  }

  for (let idx = 0; idx < cols.length; idx++) {
    insertedRow[cols[idx]] = resolveAtom(valExprs[idx], {}, params);
  }

  const returningClause = insMatch[4]?.trim();

  if (returningClause) {
    if (returningClause === '*') {
      return {
        ok: true,
        columns: Object.keys(insertedRow),
        rows: [insertedRow],
        affectedRows: 1,
        statementType: 'INSERT'
      };
    }

    const retCols = splitTopLevel(returningClause, ',').map((c) => c.trim());
    const projected: SqlRow = {};

    for (const rc of retCols) {
      projected[rc] = insertedRow[rc] ?? null;
    }

    return {
      ok: true,
      columns: retCols,
      rows: [projected],
      affectedRows: 1,
      statementType: 'INSERT'
    };
  }

  return {
    ok: true,
    columns: Object.keys(insertedRow),
    rows: [...table.rows, insertedRow],
    affectedRows: 1,
    statementType: 'INSERT'
  };
}

function executeDelete(boundSql: string, seed: SqlDatabaseSeed, params: SqlCell[]): SqlExecutionResult {
  const normalized = boundSql.replace(/;\s*$/, '').replace(/\s+/g, ' ').trim();
  const delMatch = normalized.match(/^DELETE\s+FROM\s+([a-zA-Z_][a-zA-Z0-9_]*)(?:\s+WHERE\s+(.+))?$/i);

  if (!delMatch) {
    return sqlError('Invalid DELETE syntax.');
  }

  const table = findTableRows(seed.tables, delMatch[1]);

  if (!table) {
    return sqlError(`Table "${delMatch[1]}" does not exist.`);
  }

  const remaining = delMatch[2]
    ? table.rows.filter((row) => !evaluateCondition(delMatch[2], row, params))
    : [];

  return {
    ok: true,
    columns: remaining[0] ? Object.keys(remaining[0]) : Object.keys(table.rows[0] || {}),
    rows: remaining,
    affectedRows: table.rows.length - remaining.length,
    statementType: 'DELETE'
  };
}

function executeUpdate(boundSql: string, seed: SqlDatabaseSeed, params: SqlCell[]): SqlExecutionResult {
  const normalized = boundSql.replace(/;\s*$/, '').replace(/\s+/g, ' ').trim();
  const updMatch = normalized.match(/^UPDATE\s+([a-zA-Z_][a-zA-Z0-9_]*)\s+SET\s+(.+?)(?:\s+WHERE\s+(.+))?$/i);

  if (!updMatch) {
    return sqlError('Invalid UPDATE syntax.');
  }

  const table = findTableRows(seed.tables, updMatch[1]);

  if (!table) {
    return sqlError(`Table "${updMatch[1]}" does not exist.`);
  }

  const assignments = splitTopLevel(updMatch[2], ',').map((a) => {
    const eq = a.indexOf('=');

    return { col: a.slice(0, eq).trim(), valExpr: a.slice(eq + 1).trim() };
  });

  let affected = 0;

  const updated = table.rows.map((row) => {
    const matches = updMatch[3] ? evaluateCondition(updMatch[3], row, params) : true;

    if (!matches) return row;

    affected += 1;
    const next = { ...row };

    for (const { col, valExpr } of assignments) {
      next[col] = resolveAtom(valExpr, row, params);
    }

    return next;
  });

  return {
    ok: true,
    columns: updated[0] ? Object.keys(updated[0]) : [],
    rows: updated,
    affectedRows: affected,
    statementType: 'UPDATE'
  };
}

/**
 * Executes a real offline SQL statement (`SELECT`, `EXPLAIN`, `INSERT`, `UPDATE`, `DELETE`)
 * against an in-memory relational seed database with safe parameterized `$1`/`?` bindings.
 */
export function executeSql(
  rawSql: string,
  seed: SqlDatabaseSeed,
  params: SqlCell[] = []
): SqlExecutionResult {
  const syntaxErr = validateSqlSyntax(rawSql);

  if (syntaxErr) return sqlError(syntaxErr);

  const cleaned = stripSqlComments(rawSql).trim();

  if (!cleaned) return sqlError('SQL query is empty.');

  const boundSql = replaceParamPlaceholders(cleaned, params);

  if (/^EXPLAIN\s+/i.test(boundSql)) {
    return executeSelectQuery(boundSql.replace(/^EXPLAIN\s+/i, ''), seed, params, true);
  }

  if (/^SELECT\b/i.test(boundSql)) {
    return executeSelectQuery(boundSql, seed, params, false);
  }

  if (/^INSERT\b/i.test(boundSql)) {
    return executeInsert(boundSql, seed, params);
  }

  if (/^DELETE\s+FROM\b/i.test(boundSql)) {
    return executeDelete(boundSql, seed, params);
  }

  if (/^UPDATE\b/i.test(boundSql)) {
    return executeUpdate(boundSql, seed, params);
  }

  return sqlError('Unsupported SQL statement in offline sandbox.');
}
