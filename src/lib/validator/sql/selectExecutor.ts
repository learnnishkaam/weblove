import { sqlError, type SqlCell, type SqlDatabaseSeed, type SqlExecutionResult, type SqlRow } from './types';
import { splitTopLevel } from './scanner';
import { evaluateAggregateOrExpr, evaluateCondition, resolveAtom, resolveIdentifier } from './evaluator';

export function findTableRows(tables: Record<string, SqlRow[]>, name: string) {
  const lower = name.toLowerCase();

  for (const [k, rows] of Object.entries(tables)) {
    if (k.toLowerCase() === lower) {
      return { key: k, rows: rows.map((r) => ({ ...r })) };
    }
  }

  return null;
}

function prefixRow(row: SqlRow, tableAlias: string): SqlRow {
  const prefixed: SqlRow = { ...row };

  for (const [k, v] of Object.entries(row)) {
    prefixed[`${tableAlias}.${k}`] = v;
  }

  return prefixed;
}

function extractWhereColumns(whereClause: string): string[] {
  const cols = new Set<string>();
  const re = /\b([a-zA-Z_][a-zA-Z0-9_.]*)\s*(?:=|!=|<>|<=|>=|<|>|LIKE|IS\b)/gi;
  let m: RegExpExecArray | null;

  while ((m = re.exec(whereClause)) !== null) {
    const col = m[1].includes('.') ? m[1].split('.').pop() || m[1] : m[1];
    cols.add(col.toLowerCase());
  }

  return Array.from(cols);
}

function computeQueryPlan(tableName: string, whereClause: string, seed: SqlDatabaseSeed): string {
  if (!whereClause.trim()) return `FULL TABLE SCAN ON ${tableName}`;

  const filterCols = extractWhereColumns(whereClause);
  const tableIndexes = seed.indexes?.[tableName] || [];

  for (const idxCols of tableIndexes) {
    if (idxCols.length > 0 && filterCols.includes(idxCols[0].toLowerCase())) {
      return `INDEX SCAN ON ${tableName}(${idxCols.join(', ')})`;
    }
  }

  return `FULL TABLE SCAN ON ${tableName}`;
}

export function executeSelectQuery(
  selectSql: string,
  seed: SqlDatabaseSeed,
  params: SqlCell[],
  explainOnly: boolean
): SqlExecutionResult {
  const normalized = selectSql.replace(/;\s*$/, '').replace(/\s+/g, ' ').trim();

  const match = normalized.match(
    /^SELECT\s+(.+?)\s+FROM\s+([a-zA-Z_][a-zA-Z0-9_]*)(?:\s+(?:AS\s+)?(?!INNER\b|LEFT\b|JOIN\b|WHERE\b|GROUP\b|ORDER\b|LIMIT\b)([a-zA-Z_][a-zA-Z0-9_]*))?((?:\s+(?:INNER|LEFT)?\s*JOIN\s+.+?)?)(?:\s+WHERE\s+(.+?))?(?:\s+GROUP\s+BY\s+(.+?))?(?:\s+ORDER\s+BY\s+(.+?))?(?:\s+LIMIT\s+(\d+))?$/i
  );

  if (!match) {
    return sqlError(
      'SQL syntax error: Could not parse SELECT statement. Check SELECT ... FROM ... WHERE ... ORDER BY ... LIMIT order.'
    );
  }

  const [, selectListRaw, baseTableName, baseAliasRaw, joinSegmentRaw, whereRaw, groupByRaw, orderByRaw, limitRaw] = match;
  const baseTable = findTableRows(seed.tables, baseTableName);

  if (!baseTable) {
    return sqlError(`SQL error: Table "${baseTableName}" does not exist.`);
  }

  const baseAlias = baseAliasRaw || baseTable.key;
  const plan = computeQueryPlan(baseTable.key, whereRaw || '', seed);

  if (explainOnly) {
    return {
      ok: true,
      columns: ['query_plan'],
      rows: [{ query_plan: plan }],
      affectedRows: 0,
      plan,
      statementType: 'EXPLAIN'
    };
  }

  let workingRows: SqlRow[] = baseTable.rows.map((r) => prefixRow(r, baseAlias));

  if (joinSegmentRaw && joinSegmentRaw.trim()) {
    const joinRe = /(INNER|LEFT)?\s*JOIN\s+([a-zA-Z_][a-zA-Z0-9_]*)(?:\s+(?:AS\s+)?(?!ON\b)([a-zA-Z_][a-zA-Z0-9_]*))?\s+ON\s+([^\s]+)\s*=\s*([^\s]+)/gi;
    let jm: RegExpExecArray | null;

    while ((jm = joinRe.exec(joinSegmentRaw)) !== null) {
      const isLeftJoin = (jm[1] || '').toUpperCase() === 'LEFT';
      const rightTableName = jm[2];
      const rightAlias = jm[3] || rightTableName;
      const onLeft = jm[4];
      const onRight = jm[5];
      const rightTable = findTableRows(seed.tables, rightTableName);

      if (!rightTable) {
        return sqlError(`SQL error: Joined table "${rightTableName}" does not exist.`);
      }

      const rightSampleCols = rightTable.rows[0] ? Object.keys(rightTable.rows[0]) : [];
      const joinedRows: SqlRow[] = [];

      for (const leftRow of workingRows) {
        let matchedAny = false;

        for (const rawRight of rightTable.rows) {
          const candidate: SqlRow = { ...leftRow, ...prefixRow(rawRight, rightAlias) };
          const v1 = resolveIdentifier(candidate, onLeft);
          const v2 = resolveIdentifier(candidate, onRight);

          if (v1 !== null && v1 === v2) {
            matchedAny = true;
            joinedRows.push(candidate);
          }
        }

        if (!matchedAny && isLeftJoin) {
          const nullRight: SqlRow = {};

          for (const col of rightSampleCols) {
            nullRight[`${rightAlias}.${col}`] = null;
          }

          joinedRows.push({ ...leftRow, ...nullRight });
        }
      }

      workingRows = joinedRows;
    }
  }

  if (whereRaw && whereRaw.trim()) {
    workingRows = workingRows.filter((row) => evaluateCondition(whereRaw, row, params));
  }

  const selectSpecs = splitTopLevel(selectListRaw, ',').map((raw) => {
    const asMatch = raw.match(/^(.+?)\s+AS\s+([a-zA-Z_][a-zA-Z0-9_]*)$/i);

    if (asMatch) {
      return { expr: asMatch[1].trim(), alias: asMatch[2].trim() };
    }

    const expr = raw.trim();
    const alias = expr.includes('.') ? expr.split('.').pop() || expr : expr;

    return { expr, alias };
  });

  const hasAggregate = selectSpecs.some((sp) => /\b(?:COUNT|SUM|AVG|MIN|MAX)\s*\(/i.test(sp.expr));
  let projectedRows: SqlRow[];

  if (groupByRaw || hasAggregate) {
    const groupCols = groupByRaw ? splitTopLevel(groupByRaw, ',') : [];
    const groups = new Map<string, SqlRow[]>();

    for (const row of workingRows) {
      const key = groupCols.length > 0 ? JSON.stringify(groupCols.map((c) => resolveIdentifier(row, c))) : '__ALL__';
      const bucket = groups.get(key) || [];
      bucket.push(row);
      groups.set(key, bucket);
    }

    projectedRows = [];

    for (const groupRows of groups.values()) {
      const outRow: SqlRow = {};

      for (const spec of selectSpecs) {
        outRow[spec.alias] = evaluateAggregateOrExpr(spec.expr, groupRows, params);
      }

      projectedRows.push(outRow);
    }
  } else {
    projectedRows = workingRows.map((row) => {
      if (selectSpecs.length === 1 && selectSpecs[0].expr === '*') {
        const clean: SqlRow = {};

        for (const [k, v] of Object.entries(row)) {
          if (!k.includes('.')) clean[k] = v;
        }

        return clean;
      }

      const outRow: SqlRow = {};

      for (const spec of selectSpecs) {
        outRow[spec.alias] = resolveAtom(spec.expr, row, params);
      }

      return outRow;
    });
  }

  if (orderByRaw && orderByRaw.trim()) {
    const orderTerms = splitTopLevel(orderByRaw, ',').map((term) => {
      const parts = term.trim().split(/\s+/);
      const col = parts[0].includes('.') ? parts[0].split('.').pop() || parts[0] : parts[0];
      const dir = (parts[1] || 'ASC').toUpperCase() === 'DESC' ? -1 : 1;

      return { col, dir };
    });

    projectedRows.sort((a, b) => {
      for (const { col, dir } of orderTerms) {
        const va = resolveIdentifier(a, col);
        const vb = resolveIdentifier(b, col);

        if (va === vb) continue;

        if (va === null) return 1;

        if (vb === null) return -1;

        return va < vb ? -1 * dir : 1 * dir;
      }

      return 0;
    });
  }

  if (limitRaw !== undefined) {
    projectedRows = projectedRows.slice(0, Math.max(0, Number(limitRaw)));
  }

  const columns =
    projectedRows.length > 0
      ? Object.keys(projectedRows[0])
      : selectSpecs[0]?.expr === '*'
        ? Object.keys(baseTable.rows[0] || {})
        : selectSpecs.map((s) => s.alias);

  return {
    ok: true,
    columns,
    rows: projectedRows,
    affectedRows: projectedRows.length,
    plan,
    statementType: 'SELECT'
  };
}
