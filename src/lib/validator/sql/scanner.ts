import { PARAM_SENTINEL_PREFIX, type SqlCell, type SqlDiagnostic } from './types';

interface SqlLexToken {
  kind: 'code' | 'single' | 'double' | 'comment';
  text: string;
  start: number;
  end: number;
  unterminated?: boolean;
}

/**
 * Single canonical SQL scanner that tokenizes code, `'...'` string literals,
 * `"..."` quoted identifiers, and `--` / `/* * /` comments in one pass.
 */
function lexSql(sql: string): SqlLexToken[] {
  const tokens: SqlLexToken[] = [];
  let i = 0;

  while (i < sql.length) {
    const ch = sql[i];
    const next = sql[i + 1];

    if (ch === "'") {
      const start = i;
      i += 1;
      let closed = false;

      while (i < sql.length) {
        if (sql[i] === "'" && sql[i + 1] === "'") {
          i += 2;
          continue;
        }

        if (sql[i] === "'") {
          i += 1;
          closed = true;
          break;
        }

        i += 1;
      }

      tokens.push({
        kind: 'single',
        text: sql.slice(start, i),
        start,
        end: i,
        unterminated: !closed
      });
      continue;
    }

    if (ch === '"') {
      const start = i;
      i += 1;
      let closed = false;

      while (i < sql.length) {
        if (sql[i] === '"') {
          i += 1;
          closed = true;
          break;
        }

        i += 1;
      }

      tokens.push({
        kind: 'double',
        text: sql.slice(start, i),
        start,
        end: i,
        unterminated: !closed
      });
      continue;
    }

    if (ch === '-' && next === '-') {
      const start = i;

      while (i < sql.length && sql[i] !== '\n') i += 1;

      tokens.push({ kind: 'comment', text: sql.slice(start, i), start, end: i });
      continue;
    }

    if (ch === '/' && next === '*') {
      const start = i;
      i += 2;

      while (i < sql.length && !(sql[i] === '*' && sql[i + 1] === '/')) i += 1;

      if (i < sql.length) i += 2;

      tokens.push({ kind: 'comment', text: sql.slice(start, i), start, end: i });
      continue;
    }

    const start = i;

    while (
      i < sql.length &&
      sql[i] !== "'" &&
      sql[i] !== '"' &&
      !(sql[i] === '-' && sql[i + 1] === '-') &&
      !(sql[i] === '/' && sql[i + 1] === '*')
    ) {
      i += 1;
    }

    tokens.push({ kind: 'code', text: sql.slice(start, i), start, end: i });
  }

  return tokens;
}

/**
 * Strips `--` single-line and `/* * /` multi-line SQL comments while preserving string literals.
 */
export function stripSqlComments(sql: string): string {
  if (!sql) return '';

  return lexSql(sql)
    .filter((tok) => tok.kind !== 'comment')
    .map((tok) => tok.text)
    .join('');
}

export function splitTopLevel(input: string, delimiter: string): string[] {
  const parts: string[] = [];
  let cur = '';
  let depth = 0;

  for (const tok of lexSql(input)) {
    if (tok.kind !== 'code') {
      cur += tok.text;
      continue;
    }

    const text = tok.text;

    for (let i = 0; i < text.length; i++) {
      const ch = text[i];

      if (ch === '(') depth += 1;
      else if (ch === ')') depth = Math.max(0, depth - 1);

      if (depth === 0 && text.slice(i, i + delimiter.length) === delimiter) {
        parts.push(cur.trim());
        cur = '';
        i += delimiter.length - 1;
        continue;
      }

      cur += ch;
    }
  }

  if (cur.trim()) parts.push(cur.trim());

  return parts;
}

export function splitLogicalKeyword(expr: string, keyword: 'AND' | 'OR'): string[] {
  const parts: string[] = [];
  let cur = '';
  let depth = 0;
  const len = keyword.length;

  for (const tok of lexSql(expr)) {
    if (tok.kind !== 'code') {
      cur += tok.text;
      continue;
    }

    const text = tok.text;
    const upper = text.toUpperCase();

    for (let i = 0; i < text.length; i++) {
      const ch = text[i];

      if (ch === '(') depth += 1;
      else if (ch === ')') depth = Math.max(0, depth - 1);

      if (depth === 0 && upper.slice(i, i + len) === keyword) {
        const prev = i === 0 ? (cur.slice(-1) || ' ') : text[i - 1];
        const after = i + len >= text.length ? ' ' : text[i + len];

        if (/\s|\)/.test(prev) && /\s|\(/.test(after)) {
          parts.push(cur.trim());
          cur = '';
          i += len - 1;
          continue;
        }
      }

      cur += ch;
    }
  }

  if (cur.trim()) parts.push(cur.trim());

  return parts;
}

export function replaceParamPlaceholders(sql: string, params: SqlCell[]): string {
  let positionalIdx = 0;
  let out = '';

  for (const tok of lexSql(sql)) {
    if (tok.kind !== 'code') {
      out += tok.text;
      continue;
    }

    const text = tok.text;

    for (let i = 0; i < text.length; i++) {
      const ch = text[i];

      if (ch === '$' && /\d/.test(text[i + 1] || '')) {
        let j = i + 1;

        while (j < text.length && /\d/.test(text[j])) j += 1;

        const oneBased = Number(text.slice(i + 1, j));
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
  }

  return out;
}

const ALLOWED_STARTS = new Set([
  'SELECT',
  'INSERT',
  'UPDATE',
  'DELETE',
  'CREATE',
  'BEGIN',
  'COMMIT',
  'ROLLBACK',
  'EXPLAIN'
]);

/**
 * Returns character-range SQL syntax diagnostics for live CodeMirror linting.
 * Ignores quotes inside comments and parentheses inside string literals.
 */
export function getSqlDiagnostics(rawSql: string): SqlDiagnostic[] {
  if (!rawSql || !rawSql.trim()) return [];

  const tokens = lexSql(rawSql);

  const cleaned = tokens
    .filter((tok) => tok.kind !== 'comment')
    .map((tok) => tok.text)
    .join('')
    .trim();

  if (!cleaned) return [];

  for (const tok of tokens) {
    if (tok.kind === 'single' && tok.unterminated) {
      return [
        {
          from: tok.start,
          to: Math.max(tok.start + 1, tok.end),
          message: 'SQL syntax error: Unterminated string literal.'
        }
      ];
    }
  }

  // Count parenthesis depth strictly over SQL code tokens (never inside string literals or comments)
  let depth = 0;
  let firstOpenOffset = 0;

  for (const tok of tokens) {
    if (tok.kind !== 'code') continue;

    for (let i = 0; i < tok.text.length; i++) {
      const ch = tok.text[i];

      if (ch === '(') {
        if (depth === 0) firstOpenOffset = tok.start + i;
        depth += 1;
      } else if (ch === ')') {
        depth -= 1;

        if (depth < 0) {
          return [
            {
              from: tok.start + i,
              to: tok.start + i + 1,
              message: 'SQL syntax error: Unexpected closing parenthesis ")".'
            }
          ];
        }
      }
    }
  }

  if (depth !== 0) {
    return [
      {
        from: firstOpenOffset,
        to: Math.min(rawSql.length, firstOpenOffset + 12),
        message: 'SQL syntax error: Unclosed parenthesis "(".'
      }
    ];
  }

  const firstWord = cleaned.split(/\s+/)[0]?.toUpperCase() || '';

  if (!ALLOWED_STARTS.has(firstWord)) {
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

  if (firstWord === 'INSERT' && (!/\bINTO\b/i.test(cleaned) || !/\bVALUES\b/i.test(cleaned))) {
    return [
      {
        from: 0,
        to: Math.min(rawSql.length, 6),
        message: 'SQL syntax error: INSERT requires INTO table (columns) VALUES (...).'
      }
    ];
  }

  if (firstWord === 'UPDATE' && !/\bSET\b/i.test(cleaned)) {
    return [
      {
        from: 0,
        to: Math.min(rawSql.length, 6),
        message: 'SQL syntax error: UPDATE requires a SET column = value clause.'
      }
    ];
  }

  if (firstWord === 'DELETE' && !/\bFROM\b/i.test(cleaned)) {
    return [
      {
        from: 0,
        to: Math.min(rawSql.length, 6),
        message: 'SQL syntax error: DELETE requires a FROM table clause.'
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
