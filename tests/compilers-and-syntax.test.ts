import { describe, it, expect } from 'vitest';
import { validateHtmlSyntax, validateCssSyntax } from '../src/lib/validator/htmlSyntax';
import { validateJsSyntax, getJsDiagnostics } from '../src/lib/validator/jsSyntax';
import {
  getTypeScriptDiagnostics,
  checkAndCompileTypeScript,
  transpileTypeScript
} from '../src/lib/validator/tsCompiler';
import { evaluateCode, compileSvelteComponent, validateSvelteSyntax } from '../src/lib/validator';
import { TS_TYPE_COMPLETIONS } from '../src/lib/editorCompletions';

describe('HTML, CSS, JavaScript, TypeScript & Svelte 5 Compilers', () => {
  describe('HTML & CSS Syntax Validation', () => {
    it('accepts valid HTML5 documents, fragments, and Svelte template directives', () => {
      expect(
        validateHtmlSyntax('<!DOCTYPE html><html><head><title>Hi</title></head><body><h1>Hello</h1><img src="a.png" alt="a"></body></html>')
      ).toBeNull();
      expect(validateHtmlSyntax('<div class="card"><p>Text</p></div>')).toBeNull();
      expect(validateHtmlSyntax('')).toBeNull();

      expect(
        validateHtmlSyntax(`
          <script>let count = $state(0);</script>
          {#if count > 0}<button onclick={() => count++}>Count: {count}</button>{:else}<p>Zero</p>{/if}
        `)
      ).toBeNull();
      expect(
        validateHtmlSyntax(`{#each items as item (item.id)}<li class:active={item.active}>{item.name}</li>{/each}`)
      ).toBeNull();
      expect(validateHtmlSyntax('<MyCard title="Hello" /><Button />')).toBeNull();
      expect(validateHtmlSyntax('<button on:click={handleClick}>Click</button>')).toBeNull();
      expect(validateHtmlSyntax('<input bind:value={name} />')).toBeNull();
      expect(validateHtmlSyntax('<svelte:head><title>Page</title></svelte:head>')).toBeNull();
      expect(validateHtmlSyntax('{@html rawContent}')).toBeNull();
    });

    it('catches unclosed tags, mismatched closing tags, missing >, and elements outside body', () => {
      expect(validateHtmlSyntax('<div><p>Unclosed</div>')).toContain('Unclosed <p>');
      expect(validateHtmlSyntax('<h2>Title</h3>')).toContain('Mismatched closing tag');
      expect(validateHtmlSyntax('<img src="a.png"')).toContain('HTML syntax error');
      expect(validateHtmlSyntax('<body><p>Inside</p></body><p>Outside</p>')).toContain('outside <body>');
    });

    it('validates CSS and Tailwind directives while rejecting malformed CSS', () => {
      expect(validateCssSyntax('body { color: red; margin: 0; }')).toBeNull();
      expect(validateCssSyntax('@tailwind base;\n@layer components {\n  .btn { @apply px-4 py-2 bg-blue-500; }\n}')).toBeNull();
      expect(validateCssSyntax('body { color: ;')).not.toBeNull();
    });
  });

  describe('JavaScript & TypeScript Compilers & Diagnostics', () => {
    it('validates modern JS and reports Line/Col ranges for syntax errors', () => {
      expect(validateJsSyntax('const add = (a, b) => a + b;\nconsole.log(add(2, 3));')).toBeNull();
      expect(getJsDiagnostics('')).toEqual([]);

      const err = validateJsSyntax('const x = ;\nconsole.log(x);');
      expect(err).toContain('Line 1');

      const diags = getJsDiagnostics('function broken( {\n  return 1;\n}');
      expect(diags.length).toBeGreaterThan(0);
      expect(diags[0].from).toBeGreaterThanOrEqual(0);
      expect(diags[0].to).toBeGreaterThan(diags[0].from);
    });

    it('accepts valid TypeScript (interface vs type alias) and catches strictNullChecks and method errors', async () => {
      const validInterface = `
        interface User { id: number; name: string; }
        function greet(u: User): string { return "Hello " + u.name; }
      `;
      const validTypeAlias = `
        type Person = { id: number; name: string; };
        const greet = (p: Person): string => \`Hello \${p.name}\`;
      `;
      expect(getTypeScriptDiagnostics(validInterface)).toEqual([]);
      expect(checkAndCompileTypeScript(validInterface).passed).toBe(true);
      expect(checkAndCompileTypeScript(validTypeAlias).passed).toBe(true);

      const mismatchDiags = getTypeScriptDiagnostics('const count: number = "not a number";');
      expect(mismatchDiags.length).toBeGreaterThan(0);
      expect(mismatchDiags[0].message).toContain('not assignable');
      expect(mismatchDiags[0].to).toBeGreaterThan(mismatchDiags[0].from);

      const badMethod = checkAndCompileTypeScript('const s: string = "abc"; s.notARealMethod();');
      expect(badMethod.passed).toBe(false);
      expect(badMethod.diagnostics.some((d) => d.includes('notARealMethod'))).toBe(true);

      const nullViolation = checkAndCompileTypeScript('const label: string = null;');
      expect(nullViolation.passed).toBe(false);
      expect(nullViolation.diagnostics.some((d) => d.includes('not assignable'))).toBe(true);

      const evalInvalid = await evaluateCode(
        '',
        '',
        'interface User { id: number; name: string; }\nconst u: User = { id: "bad", name: "Ada" };',
        [{ description: 'runs', expected: { type: 'boolean', value: true }, properties: { code: 'true' } }],
        { language: 'ts' }
      );
      expect(evalInvalid[0].passed).toBe(false);
      expect(evalInvalid[0].error).toContain('TypeScript Error');

      const evalValid = await evaluateCode(
        '',
        '',
        validTypeAlias,
        [{ description: 'greets', expected: { type: 'string', value: 'Hello Ada' }, properties: { code: 'greet({ id: 1, name: "Ada" })' } }],
        { language: 'ts' }
      );
      expect(evalValid[0].passed).toBe(true);
    });

    it('transpiles TypeScript enums for preview and exposes TS type-level completions', async () => {
      const tsCode = `
        enum Status { Active = "ACTIVE", Idle = "IDLE" }
        function describeStatus(s: Status): string {
          return s.toLowerCase();
        }
      `;
      const jsOut = transpileTypeScript(tsCode);
      expect(jsOut).not.toContain(': Status');

      const results = await evaluateCode(
        '',
        '',
        tsCode,
        [{ description: 'Evaluates compiled enum', expected: { type: 'string', value: 'active' }, properties: { code: 'describeStatus(Status.Active)' } }],
        { language: 'ts' }
      );
      expect(results[0].passed).toBe(true);

      const labels = TS_TYPE_COMPLETIONS.map((c) => c.label);
      expect(labels).toContain('interface');
      expect(labels).toContain('Record<K, V>');
      expect(labels).toContain('Partial<T>');
      expect(labels).toContain('satisfies');
    });
  });

  describe('Svelte 5 Runes Compiler', () => {
    it('compiles valid Svelte 5 rune components and rejects broken Svelte syntax', async () => {
      const validSfc = `<script>
  let count = $state(0);
  let doubled = $derived(count * 2);
</script>
<button type="button" onclick={() => (count += 1)}>{count} / {doubled}</button>`;

      const brokenSfc = `<script>
  let count = $state(0);
</script>
<button onclick={() => count += 1}>{count}`;

      const ok = compileSvelteComponent(validSfc);
      expect(ok.passed).toBe(true);
      expect(ok.jsCode.length).toBeGreaterThan(20);
      expect(validateSvelteSyntax(validSfc)).toBeNull();

      const bad = compileSvelteComponent(brokenSfc);
      expect(bad.passed).toBe(false);
      expect(bad.error).toContain('Svelte 5 compile error');

      const evalPass = await evaluateCode(validSfc, '', '', [
        {
          description: 'Compiles valid Svelte 5 SFC',
          expected: { type: 'boolean', value: true },
          properties: { type: 'svelte_compile', source: 'html', sourcePattern: '\\$state\\s*\\(' }
        }
      ]);
      expect(evalPass[0].passed).toBe(true);

      const evalFail = await evaluateCode(brokenSfc, '', '', [
        {
          description: 'Rejects unclosed Svelte 5 SFC',
          expected: { type: 'boolean', value: true },
          properties: { type: 'svelte_compile', source: 'html' }
        }
      ]);
      expect(evalFail[0].passed).toBe(false);
    });
  });
});
