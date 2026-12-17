export type SqlCell = string | number | boolean | null;

export interface SqlRow {
  [column: string]: SqlCell;
}

export interface SqlDatabaseSeed {
  tables: Record<string, SqlRow[]>;
  indexes?: Record<string, string[][]>;
}

export interface SqlExecutionResult {
  ok: boolean;
  columns: string[];
  rows: SqlRow[];
  affectedRows: number;
  plan?: string;
  error?: string;
  statementType?: 'SELECT' | 'INSERT' | 'UPDATE' | 'DELETE' | 'EXPLAIN';
}

export interface SqlDiagnostic {
  from: number;
  to: number;
  message: string;
}

const PARAM_SENTINEL_PREFIX = '__SQL_PARAM_';

/**
 * Strips `--` single-line and `/* * /` multi-line SQL comments while preserving string literals.
 */
export function stripSqlComments(sql: string): string {
  if (!sql) return '';

  let out = '';
  let i = 0;
  let inSingle = false;
  let inDouble = false;

  while (i < sql.length) {
    const ch = sql[i];
    const next = sql[i + 1];

    if (inSingle) {
      out += ch;

      if (ch === "'" && next === "'") {
        out += next;
        i += 2;
        continue;
      }

      if (ch === "'") inSingle = false;

      i += 1;
      continue;
    }

    if (inDouble) {
      out += ch;

      if (ch === '"') inDouble = false;

      i += 1;
      continue;
    }

    if (ch === "'") {
      inSingle = true;
      out += ch;
      i += 1;
      continue;
    }

    if (ch === '"') {
      inDouble = true;
      out += ch;
      i += 1;
      continue;
    }

    if (ch === '-' && next === '-') {
      while (i < sql.length && sql[i] !== '\n') i += 1;
      continue;
    }

    if (ch === '/' && next === '*') {
      i += 2;

      while (i < sql.length && !(sql[i] === '*' && sql[i + 1] === '/')) i += 1;

      i += 2;
      continue;
    }

    out += ch;
    i += 1;
  }

  return out;
}

function splitTopLevel(input: string, delimiter: string): string[] {
  const parts: string[] = [];
  let cur = '';
  let depth = 0;
  let inSingle = false;
  let inDouble = false;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    const next = input[i + 1];

    if (inSingle) {
      cur += ch;

      if (ch === "'" && next === "'") {
        cur += next;
        i += 1;
      } else if (ch === "'") {
        inSingle = false;
      }

      continue;
    }

    if (inDouble) {
      cur += ch;

      if (ch === '"') inDouble = false;

      continue;
    }

    if (ch === "'") {
      inSingle = true;
      cur += ch;
      continue;
    }

    if (ch === '"') {
      inDouble = true;
      cur += ch;
      continue;
    }

    if (ch === '(') depth += 1;
    else if (ch === ')') depth = Math.max(0, depth - 1);

    if (depth === 0 && input.slice(i, i + delimiter.length) === delimiter) {
      parts.push(cur.trim());
      cur = '';
      i += delimiter.length - 1;
      continue;
    }

    cur += ch;
  }

  if (cur.trim()) parts.push(cur.trim());

  return parts;
}

function splitLogicalKeyword(expr: string, keyword: 'AND' | 'OR'): string[] {
  const parts: string[] = [];
  let cur = '';
  let depth = 0;
  let inSingle = false;
  const upper = expr.toUpperCase();
  const len = keyword.length;

  for (let i = 0; i < expr.length; i++) {
    const ch = expr[i];

    if (inSingle) {
      cur += ch;

      if (ch === "'" && expr[i + 1] === "'") {
        cur += expr[i + 1];
        i += 1;
      } else if (ch === "'") {
        inSingle = false;
      }

      continue;
    }

    if (ch === "'") {
      inSingle = true;
      cur += ch;
      continue;
    }

    if (ch === '(') depth += 1;
    else if (ch === ')') depth = Math.max(0, depth - 1);

    if (depth === 0 && upper.slice(i, i + len) === keyword) {
      const prev = i === 0 ? ' ' : expr[i - 1];
      const after = i + len >= expr.length ? ' ' : expr[i + len];

      if (/\s|\)/.test(prev) && /\s|\(/.test(after)) {
        parts.push(cur.trim());
        cur = '';
        i += len - 1;
        continue;
      }
    }

    cur += ch;
  }

  if (cur.trim()) parts.push(cur.trim());

  return parts;
}

function resolveIdentifier(row: SqlRow, expr: string): SqlCell {
  const clean = expr.trim().replace(/^"(.*)"$/, '$1');

  if (clean in row) return row[clean];

  for (const [k, v] of Object.entries(row)) {
    if (k.toLowerCase() === clean.toLowerCase()) return v;
  }

  const dotIdx = clean.indexOf('.');

  if (dotIdx !== -1) {
    const hasPrefixedKeys = Object.keys(row).some((k) => k.includes('.'));

    if (!hasPrefixedKeys) {
      const colOnly = clean.slice(dotIdx + 1);

      if (colOnly in row) return row[colOnly];

      for (const [k, v] of Object.entries(row)) {
        if (k.toLowerCase() === colOnly.toLowerCase()) return v;
      }
    }
  }

  return null;
}

function resolveAtom(expr: string, row: SqlRow, params: SqlCell[]): SqlCell {
  const trimmed = expr.trim();

  if (/^NULL$/i.test(trimmed)) return null;

  if (/^TRUE$/i.test(trimmed)) return true;

  if (/^FALSE$/i.test(trimmed)) return false;

  if (trimmed.startsWith(PARAM_SENTINEL_PREFIX) && trimmed.endsWith('__')) {
    const idx = Number(trimmed.slice(PARAM_SENTINEL_PREFIX.length, -2));

    return params[idx] ?? null;
  }

  if (/^'.*'$/.test(trimmed)) {
    return trimmed.slice(1, -1).replace(/''/g, "'");
  }

  if (/^-?\d+(?:\.\d+)?$/.test(trimmed)) {
    return Number(trimmed);
  }

  return resolveIdentifier(row, trimmed);
}

function compareCells(left: SqlCell, op: string, right: SqlCell): boolean {
  if (op === 'LIKE') {
    const lStr = String(left ?? '').toLowerCase();

    const pattern = String(right ?? '')
      .toLowerCase()
      .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      .replace(/%/g, '.*')
      .replace(/_/g, '.');

    return new RegExp(`^${pattern}$`).test(lStr);
  }

  if (left === null || right === null) {
    return op === '!=' || op === '<>' ? left !== right : false;
  }

  const lNum = Number(left);
  const rNum = Number(right);
  const bothNumeric = Number.isFinite(lNum) && Number.isFinite(rNum) && left !== '' && right !== '';

  const a = bothNumeric ? lNum : String(left);
  const b = bothNumeric ? rNum : String(right);

  switch (op) {
    case '=':
      return a === b;
    case '!=':
    case '<>':
      return a !== b;
    case '<':
      return a < b;
    case '<=':
      return a <= b;
    case '>':
      return a > b;
    case '>=':
      return a >= b;
    default:
      return false;
  }
}

function evaluateCondition(expr: string, row: SqlRow, params: SqlCell[]): boolean {
  let trimmed = expr.trim();

  while (trimmed.startsWith('(') && trimmed.endsWith(')')) {
    let depth = 0;
    let wrapsWhole = true;

    for (let i = 0; i < trimmed.length - 1; i++) {
      if (trimmed[i] === '(') depth += 1;
      else if (trimmed[i] === ')') depth -= 1;

      if (depth === 0) {
        wrapsWhole = false;
        break;
      }
    }

    if (!wrapsWhole) break;

    trimmed = trimmed.slice(1, -1).trim();
  }

  const orParts = splitLogicalKeyword(trimmed, 'OR');

  if (orParts.length > 1) {
    return orParts.some((part) => evaluateCondition(part, row, params));
  }

  const andParts = splitLogicalKeyword(trimmed, 'AND');

  if (andParts.length > 1) {
    return andParts.every((part) => evaluateCondition(part, row, params));
  }

  const isNullMatch = trimmed.match(/^(.+?)\s+IS\s+(NOT\s+)?NULL$/i);

  if (isNullMatch) {
    const val = resolveAtom(isNullMatch[1], row, params);

    return isNullMatch[2] ? val !== null : val === null;
  }

  const likeMatch = trimmed.match(/^(.+?)\s+LIKE\s+(.+)$/i);

  if (likeMatch) {
    return compareCells(resolveAtom(likeMatch[1], row, params), 'LIKE', resolveAtom(likeMatch[2], row, params));
  }

  const cmpMatch = trimmed.match(/^(.+?)\s*(!=|<>|<=|>=|=|<|>)\s*(.+)$/);

  if (!cmpMatch) return Boolean(resolveAtom(trimmed, row, params));

  const left = resolveAtom(cmpMatch[1], row, params);
  const right = resolveAtom(cmpMatch[3], row, params);

  return compareCells(left, cmpMatch[2], right);
}

function replaceParamPlaceholders(sql: string, params: SqlCell[]): string {
  let positionalIdx = 0;
  let out = '';
  let inSingle = false;

  for (let i = 0; i < sql.length; i++) {
    const ch = sql[i];

    if (inSingle) {
      out += ch;

      if (ch === "'" && sql[i + 1] === "'") {
        out += sql[i + 1];
        i += 1;
      } else if (ch === "'") {
        inSingle = false;
      }

      continue;
    }

    if (ch === "'") {
      inSingle = true;
      out += ch;
      continue;
    }

    if (ch === '$' && /\d/.test(sql[i + 1] || '')) {
      let j = i + 1;

      while (j < sql.length && /\d/.test(sql[j])) j += 1;

      const oneBased = Number(sql.slice(i + 1, j));
      const idx = Math.max(0, oneBased - 1);
      out += `${PARAM_SENTINEL_PREFIX}${idx}__`;
      i = j - 1;
      continue;
    }

    if (ch === '?' && params.length > 0) {
      out += `${PARAM_SENTINEL_PREFIX}${positionalIdx}__`;
      positionalIdx += 1;
      continue;
    }

    out += ch;
  }

  return out;
}

function prefixRow(row: SqlRow, tableAlias: string): SqlRow {
  const prefixed: SqlRow = { ...row };

  for (const [k, v] of Object.entries(row)) {
    prefixed[`${tableAlias}.${k}`] = v;
  }

  return prefixed;
}

function evaluateAggregateOrExpr(rawExpr: string, groupRows: SqlRow[], params: SqlCell[]): SqlCell {
  const expr = rawExpr.trim();

  const coalesceMatch = expr.match(/^COALESCE\s*\((.+)\)$/i);

  if (coalesceMatch) {
    const args = splitTopLevel(coalesceMatch[1], ',');

    for (const arg of args) {
      const val = evaluateAggregateOrExpr(arg, groupRows, params);

      if (val !== null && val !== undefined) return val;
    }

    return null;
  }

  const countMatch = expr.match(/^COUNT\s*\((.+)\)$/i);

  if (countMatch) {
    const inner = countMatch[1].trim();

    if (inner === '*') return groupRows.length;

    return groupRows.filter((r) => resolveIdentifier(r, inner) !== null).length;
  }

  const sumMatch = expr.match(/^SUM\s*\((.+)\)$/i);

  if (sumMatch) {
    const inner = sumMatch[1].trim();
    const nums: number[] = [];

    for (const r of groupRows) {
      const val = resolveIdentifier(r, inner);

      if (val !== null && Number.isFinite(Number(val))) {
        nums.push(Number(val));
      }
    }

    if (nums.length === 0) return null;

    return nums.reduce((acc, n) => acc + n, 0);
  }

  const avgMatch = expr.match(/^AVG\s*\((.+)\)$/i);

  if (avgMatch) {
    const inner = avgMatch[1].trim();
    const nums: number[] = [];

    for (const r of groupRows) {
      const val = resolveIdentifier(r, inner);

      if (val !== null && Number.isFinite(Number(val))) {
        nums.push(Number(val));
      }
    }

    if (nums.length === 0) return null;

    return nums.reduce((acc, n) => acc + n, 0) / nums.length;
  }

  const minMaxMatch = expr.match(/^(MIN|MAX)\s*\((.+)\)$/i);

  if (minMaxMatch) {
    const isMax = minMaxMatch[1].toUpperCase() === 'MAX';
    const inner = minMaxMatch[2].trim();
    const vals: SqlCell[] = [];

    for (const r of groupRows) {
      const val = resolveIdentifier(r, inner);

      if (val !== null) vals.push(val);
    }

    if (vals.length === 0) return null;

    return vals.reduce((best, cur) => (isMax ? (cur! > best! ? cur : best) : (cur! < best! ? cur : best)));
  }

  return resolveAtom(expr, groupRows[0] || {}, params);
}

function findTableRows(tables: Record<string, SqlRow[]>, name: string): { key: string; rows: SqlRow[] } | null {
  for (const [k, rows] of Object.entries(tables)) {
    if (k.toLowerCase() === name.toLowerCase()) {
      return { key: k, rows: rows.map((r) => ({ ...r })) };
    }
  }

  return null;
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

/**
 * Returns character-range SQL syntax diagnostics for live CodeMirror linting.
 */
export function getSqlDiagnostics(rawSql: string): SqlDiagnostic[] {
  if (!rawSql || !rawSql.trim()) return [];

  const cleaned = stripSqlComments(rawSql).trim();

  if (!cleaned) return [];

  // Check balanced single quotes
  let inSingle = false;

  for (let i = 0; i < rawSql.length; i++) {
    if (rawSql[i] === "'") {
      if (inSingle && rawSql[i + 1] === "'") {
        i += 1;
        continue;
      }

      inSingle = !inSingle;
    }
  }

  if (inSingle) {
    return [{ from: Math.max(0, rawSql.length - 1), to: rawSql.length, message: 'SQL syntax error: Unterminated string literal.' }];
  }

  // Check balanced parentheses
  let depth = 0;

  for (let i = 0; i < cleaned.length; i++) {
    if (cleaned[i] === '(') depth += 1;
    else if (cleaned[i] === ')') depth -= 1;

    if (depth < 0) {
      return [{ from: 0, to: Math.min(cleaned.length, 12), message: 'SQL syntax error: Unexpected closing parenthesis ")".' }];
    }
  }

  if (depth !== 0) {
    return [{ from: 0, to: Math.min(rawSql.length, 12), message: 'SQL syntax error: Unclosed parenthesis "(".' }];
  }

  const firstWord = cleaned.split(/\s+/)[0]?.toUpperCase() || '';
  const allowedStarts = new Set(['SELECT', 'INSERT', 'UPDATE', 'DELETE', 'CREATE', 'BEGIN', 'COMMIT', 'ROLLBACK', 'EXPLAIN']);

  if (!allowedStarts.has(firstWord)) {
    return [
      {
        from: 0,
        to: Math.min(rawSql.length, Math.max(1, firstWord.length)),
        message: `SQL syntax error: Unexpected keyword "${firstWord}". Expected SELECT, INSERT, UPDATE, DELETE, or EXPLAIN.`
      }
    ];
  }

  if (firstWord === 'SELECT' && !/\bFROM\b/i.test(cleaned)) {
    return [
      {
        from: 0,
        to: Math.min(rawSql.length, 6),
        message: 'SQL syntax error: SELECT query requires a FROM table clause.'
      }
    ];
  }

  return [];
}

/**
 * Returns the first SQL syntax error message, or null when valid.
 */
export function validateSqlSyntax(rawSql: string): string | null {
  const diags = getSqlDiagnostics(rawSql);

  return diags.length > 0 ? diags[0].message : null;
}

function executeSelectQuery(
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
    return {
      ok: false,
      columns: [],
      rows: [],
      affectedRows: 0,
      error: 'SQL syntax error: Could not parse SELECT statement. Check SELECT ... FROM ... WHERE ... ORDER BY ... LIMIT order.'
    };
  }

  const [, selectListRaw, baseTableName, baseAliasRaw, joinSegmentRaw, whereRaw, groupByRaw, orderByRaw, limitRaw] = match;
  const baseTable = findTableRows(seed.tables, baseTableName);

  if (!baseTable) {
    return { ok: false, columns: [], rows: [], affectedRows: 0, error: `SQL error: Table "${baseTableName}" does not exist.` };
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

  // Process JOIN clauses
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
        return { ok: false, columns: [], rows: [], affectedRows: 0, error: `SQL error: Joined table "${rightTableName}" does not exist.` };
      }

      const rightSampleCols = rightTable.rows[0] ? Object.keys(rightTable.rows[0]) : [];
      const joinedRows: SqlRow[] = [];

      for (const leftRow of workingRows) {
        let matchedAny = false;

        for (const rawRight of rightTable.rows) {
          const rightPrefixed = prefixRow(rawRight, rightAlias);
          const candidate: SqlRow = { ...leftRow, ...rightPrefixed };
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

  // WHERE filter
  if (whereRaw && whereRaw.trim()) {
    workingRows = workingRows.filter((row) => evaluateCondition(whereRaw, row, params));
  }

  // Parse SELECT projection specs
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

  // ORDER BY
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

  // LIMIT
  if (limitRaw !== undefined) {
    const lim = Math.max(0, Number(limitRaw));
    projectedRows = projectedRows.slice(0, lim);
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

/**
 * Executes a real offline SQL statement (`SELECT`, `EXPLAIN`, `DELETE`, `UPDATE`, `INSERT`)
 * against an in-memory relational seed database with safe parameterized `$1`/`?` bindings.
 */
export function executeSql(
  rawSql: string,
  seed: SqlDatabaseSeed,
  params: SqlCell[] = []
): SqlExecutionResult {
  const syntaxErr = validateSqlSyntax(rawSql);

  if (syntaxErr) {
    return { ok: false, columns: [], rows: [], affectedRows: 0, error: syntaxErr };
  }

  const cleaned = stripSqlComments(rawSql).trim();

  if (!cleaned) {
    return { ok: false, columns: [], rows: [], affectedRows: 0, error: 'SQL query is empty.' };
  }

  const boundSql = replaceParamPlaceholders(cleaned, params);

  if (/^EXPLAIN\s+/i.test(boundSql)) {
    return executeSelectQuery(boundSql.replace(/^EXPLAIN\s+/i, ''), seed, params, true);
  }

  if (/^SELECT\b/i.test(boundSql)) {
    return executeSelectQuery(boundSql, seed, params, false);
  }

  if (/^DELETE\s+FROM\b/i.test(boundSql)) {
    const delMatch = boundSql.replace(/;\s*$/, '').match(/^DELETE\s+FROM\s+([a-zA-Z_][a-zA-Z0-9_]*)(?:\s+WHERE\s+(.+))?$/i);

    if (!delMatch) {
      return { ok: false, columns: [], rows: [], affectedRows: 0, error: 'Invalid DELETE syntax.' };
    }

    const table = findTableRows(seed.tables, delMatch[1]);

    if (!table) {
      return { ok: false, columns: [], rows: [], affectedRows: 0, error: `Table "${delMatch[1]}" does not exist.` };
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

  if (/^UPDATE\b/i.test(boundSql)) {
    const updMatch = boundSql.replace(/;\s*$/, '').match(/^UPDATE\s+([a-zA-Z_][a-zA-Z0-9_]*)\s+SET\s+(.+?)(?:\s+WHERE\s+(.+))?$/i);

    if (!updMatch) {
      return { ok: false, columns: [], rows: [], affectedRows: 0, error: 'Invalid UPDATE syntax.' };
    }

    const table = findTableRows(seed.tables, updMatch[1]);

    if (!table) {
      return { ok: false, columns: [], rows: [], affectedRows: 0, error: `Table "${updMatch[1]}" does not exist.` };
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

  return {
    ok: false,
    columns: [],
    rows: [],
    affectedRows: 0,
    error: 'Unsupported SQL statement in offline sandbox.'
  };
}
