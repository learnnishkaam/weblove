import { compile } from 'svelte/compiler';

export interface SvelteCompileOutcome {
  passed: boolean;
  jsCode: string;
  cssCode: string;
  error: string | null;
}

/**
 * Compiles a Svelte 5 single-file component snippet using the bundled `svelte/compiler`.
 * Enables genuine offline Svelte 5 rune and template compilation checks without a backend.
 */
export function compileSvelteComponent(source: string): SvelteCompileOutcome {
  if (!source || !source.trim()) {
    return { passed: false, jsCode: '', cssCode: '', error: 'Empty Svelte component source.' };
  }

  try {
    const result = compile(source, {
      runes: true,
      generate: 'client',
      filename: 'Component.svelte',
    });

    return {
      passed: true,
      jsCode: result.js?.code || '',
      cssCode: result.css?.code || '',
      error: null,
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);

    return {
      passed: false,
      jsCode: '',
      cssCode: '',
      error: `Svelte 5 compile error: ${message}`,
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
