import type { LessonTest } from '../curriculum';
import { compileSvelteComponent } from './svelteRuntime';
import { stripHtmlComments } from './text';
import type { TestResult } from './types';

export interface SvelteCompileTestInput {
  index: number;
  description: string;
  html: string;
  effectiveJs: string;
  props: NonNullable<LessonTest['properties']>;
  expected: NonNullable<LessonTest['expected']>;
}

/**
 * Evaluates a `svelte_compile` assertion using the offline Svelte 5 compiler.
 */
export function evaluateSvelteCompileTest(input: SvelteCompileTestInput): TestResult {
  const { index, description, html, effectiveJs, props, expected } = input;

  const source =
    props.source === 'js'
      ? (effectiveJs || '')
      : (html && html.trim() ? html : (effectiveJs || ''));

  const compiled = compileSvelteComponent(source);
  let passed = compiled.passed;
  let errorMsg = compiled.error || undefined;

  if (passed && props.compiledPattern) {
    const re = new RegExp(String(props.compiledPattern), 'm');

    if (!re.test(compiled.jsCode)) {
      passed = false;
      errorMsg = `Compiled Svelte output did not match required pattern: ${String(props.compiledPattern)}`;
    }
  }

  if (passed && props.sourcePattern) {
    const strippedSource = stripHtmlComments(source).replace(/\/\/[^\n]*/g, '').replace(/\/\*[\s\S]*?\*\//g, '');
    const re = new RegExp(String(props.sourcePattern), 'm');

    if (!re.test(strippedSource)) {
      passed = false;
      errorMsg = `Svelte component source is missing required syntax: ${String(props.sourcePattern)}`;
    }
  }

  if (expected.inverse) passed = !passed;

  return {
    index,
    description,
    passed,
    expected: expected.value ?? true,
    received: passed ? 'Compiled cleanly with Svelte 5' : (errorMsg || 'Compilation failed'),
    error: passed ? undefined : errorMsg
  };
}
