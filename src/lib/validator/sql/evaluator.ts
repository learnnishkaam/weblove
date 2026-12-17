import { PARAM_SENTINEL_PREFIX, type SqlCell, type SqlRow } from './types';
import { splitLogicalKeyword, splitTopLevel } from './scanner';

function lookupKeyCaseInsensitive(row: SqlRow, key: string): SqlCell | undefined {
  if (key in row) return row[key];

  const lower = key.toLowerCase();

  for (const [k, v] of Object.entries(row)) {
    if (k.toLowerCase() === lower) return v;
  }

  return undefined;
}

export function resolveIdentifier(row: SqlRow, expr: string): SqlCell {
  const clean = expr.trim().replace(/^"(.*)"$/, '$1');
  const direct = lookupKeyCaseInsensitive(row, clean);

  if (direct !== undefined) return direct;

  const dotIdx = clean.indexOf('.');

  if (dotIdx !== -1 && !Object.keys(row).some((k) => k.includes('.'))) {
    const colOnly = clean.slice(dotIdx + 1);
    const unqualified = lookupKeyCaseInsensitive(row, colOnly);

    if (unqualified !== undefined) return unqualified;
  }

  return null;
}

export function resolveAtom(expr: string, row: SqlRow, params: SqlCell[]): SqlCell {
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

export function evaluateCondition(expr: string, row: SqlRow, params: SqlCell[]): boolean {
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

function collectNumericValues(groupRows: SqlRow[], columnExpr: string): number[] {
  const nums: number[] = [];

  for (const row of groupRows) {
    const val = resolveIdentifier(row, columnExpr);

    if (val !== null && Number.isFinite(Number(val))) {
      nums.push(Number(val));
    }
  }

  return nums;
}

export function evaluateAggregateOrExpr(rawExpr: string, groupRows: SqlRow[], params: SqlCell[]): SqlCell {
  const expr = rawExpr.trim();
  const coalesceMatch = expr.match(/^COALESCE\s*\((.+)\)$/i);

  if (coalesceMatch) {
    for (const arg of splitTopLevel(coalesceMatch[1], ',')) {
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

  const sumAvgMatch = expr.match(/^(SUM|AVG)\s*\((.+)\)$/i);

  if (sumAvgMatch) {
    const nums = collectNumericValues(groupRows, sumAvgMatch[2].trim());

    if (nums.length === 0) return null;

    const total = nums.reduce((acc, n) => acc + n, 0);

    return sumAvgMatch[1].toUpperCase() === 'AVG' ? total / nums.length : total;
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
