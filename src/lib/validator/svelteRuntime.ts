import { compile } from 'svelte/compiler';

export interface SvelteCompileOutcome {
  passed: boolean;
  jsCode: string;
  cssCode: string;
  error: string | null;
}

export interface SvelteDiagnostic {
  from: number;
  to: number;
  message: string;
}

interface SvelteCompileErrorMeta {
  message?: string;
  position?: [number, number];
  start?: { line: number; column: number; character: number };
  end?: { line: number; column: number; character: number };
}

const SVELTE_COMPONENT_RE =
  /\$(?:state|derived|effect|props|bindable|inspect|host)\s*[.(]|\{#(?:if|each|await|key|snippet)\b|\{@(?:html|const|debug|render)\b|\b(?:bind|class|style|transition|in|out|animate|use):[a-zA-Z_-]+|\bon[a-z]+\s*=\s*\{/;

/**
 * Returns true when markup/source contains Svelte 5 runes, template blocks, or directives.
 */
export function isSvelteComponentSource(source: string): boolean {
  if (!source || !source.trim()) return false;

  return SVELTE_COMPONENT_RE.test(source);
}

/**
 * Compiles a Svelte 5 single-file component snippet using the bundled `svelte/compiler`.
 * Enables genuine offline Svelte 5 rune and template compilation checks without a backend.
 */
export function compileSvelteComponent(
  source: string,
  options?: { css?: 'injected' | 'external' }
): SvelteCompileOutcome {
  if (!source || !source.trim()) {
    return { passed: false, jsCode: '', cssCode: '', error: 'Empty Svelte component source.' };
  }

  try {
    const result = compile(source, {
      runes: true,
      generate: 'client',
      filename: 'Component.svelte',
      css: options?.css ?? 'external'
    });

    return {
      passed: true,
      jsCode: result.js?.code || '',
      cssCode: result.css?.code || '',
      error: null
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);

    return {
      passed: false,
      jsCode: '',
      cssCode: '',
      error: `Svelte 5 compile error: ${message}`
    };
  }
}

/**
 * Returns null when `source` compiles cleanly as a Svelte 5 component, or the compiler diagnostic.
 */
export function validateSvelteSyntax(source: string): string | null {
  const outcome = compileSvelteComponent(source);

  return outcome.passed ? null : outcome.error;
}

/**
 * Returns character-range Svelte 5 compiler diagnostics for live CodeMirror linting.
 */
export function getSvelteDiagnostics(source: string): SvelteDiagnostic[] {
  if (!source || !source.trim()) return [];

  try {
    compile(source, {
      runes: true,
      generate: 'client',
      filename: 'Component.svelte'
    });

    return [];
  } catch (err: unknown) {
    // SAFETY: svelte/compiler throws CompileError objects with optional start/end/position metadata.
    const compileErr = err instanceof Error ? (err as Error & SvelteCompileErrorMeta) : null;
    const rawMsg = compileErr?.message ?? String(err);
    const cleanMsg = rawMsg.split('\nhttps://svelte.dev/')[0].trim();

    const rawStart = compileErr?.start?.character ?? compileErr?.position?.[0] ?? 0;
    const rawEnd = compileErr?.end?.character ?? compileErr?.position?.[1] ?? rawStart + 1;

    const from = Math.max(0, Math.min(rawStart, Math.max(0, source.length - 1)));
    const to = Math.min(source.length, Math.max(from + 1, rawEnd));

    const linePrefix = compileErr?.start
      ? `Line ${compileErr.start.line}, Col ${compileErr.start.column + 1}: `
      : '';

    return [
      {
        from,
        to,
        message: `Svelte 5 error (${linePrefix}${cleanMsg})`
      }
    ];
  }
}

const RUNTIME_MODULE_MAP = new Map<string, string>([
  ['svelte', 'window.__SVELTE_RT__.svelte'],
  ['svelte/internal/client', 'window.__SVELTE_RT__.client'],
  ['svelte/transition', 'window.__SVELTE_RT__.transition'],
  ['svelte/easing', 'window.__SVELTE_RT__.easing'],
  ['svelte/motion', 'window.__SVELTE_RT__.motion'],
  ['svelte/reactivity', 'window.__SVELTE_RT__.reactivity']
]);

/**
 * Rewrites compiled Svelte 5 client ESM output so it runs inside an offline sandboxed iframe
 * against the pre-injected `window.__SVELTE_RT__` bundle and mounts into `#svelte-app`.
 */
export function rewriteCompiledSvelteForSandbox(compiledJs: string): string {
  const lines = compiledJs.split('\n');
  const rewritten: string[] = [];
  let componentName = 'Component';

  for (const line of lines) {
    if (/^\s*import\s+['"]svelte\/internal\/(?:init-operations|disclose-version)['"]\s*;?\s*$/.test(line)) {
      continue;
    }

    const starImport = line.match(/^\s*import\s+\*\s+as\s+([a-zA-Z_$][a-zA-Z0-9_$]*)\s+from\s+['"]([^'"]+)['"]\s*;?\s*$/);

    if (starImport) {
      const target = RUNTIME_MODULE_MAP.get(starImport[2]);

      if (target) {
        rewritten.push(`const ${starImport[1]} = ${target};`);
        continue;
      }
    }

    const namedImport = line.match(/^\s*import\s+\{([^}]+)\}\s+from\s+['"]([^'"]+)['"]\s*;?\s*$/);

    if (namedImport) {
      const target = RUNTIME_MODULE_MAP.get(namedImport[2]);

      if (target) {
        const bindings = namedImport[1].replace(/\s+as\s+/g, ': ').trim();
        rewritten.push(`const { ${bindings} } = ${target};`);
        continue;
      }
    }

    const defaultFn = line.match(/^\s*export\s+default\s+function\s+([a-zA-Z_$][a-zA-Z0-9_$]*)/);

    if (defaultFn) {
      componentName = defaultFn[1];
      rewritten.push(line.replace(/^\s*export\s+default\s+/, ''));
      continue;
    }

    rewritten.push(line);
  }

  rewritten.push(
    `const __mountTarget = document.getElementById('svelte-app');`,
    `if (__mountTarget && window.__SVELTE_RT__?.svelte?.mount) {`,
    `  window.__SVELTE_RT__.svelte.mount(${componentName}, { target: __mountTarget });`,
    `}`
  );

  return rewritten.join('\n');
}
