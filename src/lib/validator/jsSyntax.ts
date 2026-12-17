import { parser as jsParser } from '@lezer/javascript';

export interface JsDiagnostic {
  from: number;
  to: number;
  message: string;
}

function formatLocation(source: string, offset: number): string {
  const clamped = Math.max(0, Math.min(offset, source.length));
  let line = 1;
  let lastNewline = -1;

  for (let i = 0; i < clamped; i++) {
    if (source.charCodeAt(i) === 10) {
      line++;
      lastNewline = i;
    }
  }

  const col = clamped - lastNewline;

  return `Line ${line}, Col ${col}`;
}

/**
 * Returns character-range JavaScript syntax error diagnostics using `@lezer/javascript`.
 */
export function getJsDiagnostics(rawJs: string): JsDiagnostic[] {
  if (!rawJs || !rawJs.trim()) return [];

  const tree = jsParser.parse(rawJs);
  const diagnostics: JsDiagnostic[] = [];
  const cursor = tree.cursor();

  do {
    if (cursor.type.isError) {
      const from = Math.max(0, cursor.from);
      const to = Math.min(rawJs.length, Math.max(from + 1, cursor.to));
      const loc = formatLocation(rawJs, from);
      const snippet = rawJs.slice(Math.max(0, from - 16), Math.min(rawJs.length, to + 12)).trim();
      diagnostics.push({
        from,
        to,
        message: `JavaScript syntax error at ${loc} near "${snippet || '?'}"`,
      });
    }
  } while (cursor.next());

  return diagnostics;
}

/**
 * Returns the first JavaScript syntax error message, or `null` when valid.
 */
export function validateJsSyntax(rawJs: string): string | null {
  const diagnostics = getJsDiagnostics(rawJs);

  return diagnostics.length > 0 ? diagnostics[0].message : null;
}
