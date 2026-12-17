import { describe, it, expect } from 'vitest';
import {
  evaluateCode,
  stripJsComments,
  stripCssComments,
  stripHtmlComments,
  hasExecutableCode
} from '../src/lib/validator';
import { compileTailwindCss } from '../src/lib/validator/tailwindRuntime';
import type { LessonTest } from '../src/lib/curriculum';

describe('Test Validator Engine & Sandboxed Runtime', () => {
  it('validates element existence, text content, attributes, and CSS styles', async () => {
    const existTest: LessonTest = {
      expected: { type: 'boolean', value: true },
      properties: { by: 'tag', byValue: 'h1', type: 'exist' },
      description: 'Document must contain an <h1> tag'
    };

    expect((await evaluateCode('<h1>Title</h1>', '', '', [existTest]))[0].passed).toBe(true);
    expect((await evaluateCode('<p>No h1 here</p>', '', '', [existTest]))[0].passed).toBe(false);

    const textTest: LessonTest = {
      expected: { type: 'string', value: 'Hello HTML!' },
      properties: { by: 'tag', byValue: 'p', type: 'text' },
      description: 'Paragraph should say Hello HTML!'
    };

    expect((await evaluateCode('<p>Hello HTML!</p>', '', '', [textTest]))[0].passed).toBe(true);
    expect((await evaluateCode('<p>Different text</p>', '', '', [textTest]))[0].passed).toBe(false);

    const attrTest: LessonTest = {
      expected: { type: 'string', value: 'https://haydermuhib.me' },
      properties: { by: 'tag', byValue: 'a', type: 'attr', attribute: 'href' },
      description: 'Link must point to https://haydermuhib.me'
    };

    expect((await evaluateCode('<a href="https://haydermuhib.me">Visit</a>', '', '', [attrTest]))[0].passed).toBe(true);
    expect((await evaluateCode('<a href="https://other.invalid">Visit</a>', '', '', [attrTest]))[0].passed).toBe(false);

    const cssTest: LessonTest = {
      expected: { type: 'string', value: 'rgb(255, 0, 0)' },
      properties: { by: 'selector', byValue: '.highlight', type: 'css_prop', property: 'color' },
      description: '.highlight text color should be red'
    };

    expect((await evaluateCode('<p class="highlight">Red text</p>', '.highlight { color: rgb(255, 0, 0); }', '', [cssTest]))[0].passed).toBe(true);
  });

  it('evaluates JavaScript return values, console logs, base64 expectations, variable inspection, and thrown errors', async () => {
    const codeTest: LessonTest = {
      expected: { type: 'integer', value: 42 },
      properties: { code: 'solution()' },
      description: 'solution() must return 42'
    };

    expect((await evaluateCode('', '', 'function solution() { return 42; }', [codeTest]))[0].passed).toBe(true);
    expect((await evaluateCode('', '', 'function solution() { return 10; }', [codeTest]))[0].passed).toBe(false);

    const logResults = await evaluateCode('', '', 'console.log("Hello JavaScript!"); console.log("Second line");', [
      { expected: { type: 'string', value: '', inverse: true }, properties: {}, description: 'Outputs to console' }
    ]);

    expect(logResults[0].passed).toBe(true);
    expect(logResults.logs).toEqual(['Hello JavaScript!', 'Second line']);
    expect(logResults.output).toContain('Hello JavaScript!');
    expect(logResults[0].received).toContain('Hello JavaScript!');

    const b64 = Buffer.from('Hello Base64 Output').toString('base64');

    const b64Results = await evaluateCode('', '', 'console.log("Hello Base64 Output");', [
      { expected: { type: 'base64', value: b64, inverse: false }, properties: {}, description: 'Matches base64 string' }
    ]);

    expect(b64Results[0].passed).toBe(true);

    const varResults = await evaluateCode('', '', 'let c = 5;', [
      { expected: { type: 'string', value: 'c = 5\n', inverse: false }, properties: {}, description: 'Inspects c = 5' }
    ]);

    expect(varResults[0].passed).toBe(true);

    const errResults = await evaluateCode('', '', 'throw new Error("Syntax or Reference Problem");', [
      { expected: { type: 'string', value: '', inverse: true }, properties: {}, description: 'Runs without throwing' }
    ]);

    expect(errResults[0].passed).toBe(false);
    expect(errResults[0].error).toContain('Syntax or Reference Problem');
    expect(errResults.logs).toContain('Error: Syntax or Reference Problem');
  });

  it('evaluates XPath queries and scopes them to the sandbox container even when host document has matching elements', async () => {
    const html = `
      <section>
        <p>First Paragraph</p>
        <p>Second Paragraph</p>
        <div class="form-row">
          <input type="text" name="username" value="student" />
          <input type="password" name="password" value="secret" />
        </div>
      </section>
    `;

    const basicXpath = await evaluateCode(html, '', '', [
      { expected: { type: 'string', value: 'Second Paragraph' }, properties: { by: 'xpath', byValue: '//p[2]', type: 'text' } },
      { expected: { type: 'string', value: 'password' }, properties: { by: 'xpath', byValue: '(//input)[2]', type: 'attr', attr: 'type' } }
    ]);

    expect(basicXpath.every((r) => r.passed)).toBe(true);

    const hostNav = document.createElement('ul');
    hostNav.innerHTML = '<li>Host Nav 1</li><li>Host Nav 2</li>';
    document.body.appendChild(hostNav);

    try {
      const nestedHtml =
        '<html><body><ul><li>Electronics<ol><li>Phone</li><li>Tablet</li><li>Laptop</li></ol></li><li>Books<ul><li>Fiction</li><li>Non-Fiction</li><li>Reference</li></ul></li></ul></body></html>';

      const scoped = await evaluateCode(nestedHtml, '', '', [
        { expected: { type: 'base64', value: 'RWxlY3Ryb25pY3MgUGhvbmUgVGFibGV0IExhcHRvcA==', inverse: false }, properties: { by: 'xpath', byValue: '//ul/li[1]', type: 'text' } },
        { expected: { type: 'base64', value: 'Qm9va3MgRmljdGlvbiBOb24tRmljdGlvbiBSZWZlcmVuY2U=', inverse: false }, properties: { by: 'xpath', byValue: '//ul/li[2]', type: 'text' } }
      ]);

      expect(scoped.every((r) => r.passed)).toBe(true);
    } finally {
      hostNav.remove();
    }
  });

  it('strips comments safely, blocks comment-cheat regexes, and ignores commented-out variables', async () => {
    const js = `
      // Single line comment
      const url = "https://haydermuhib.me//test"; /* inline */
      /* Multi
         line */
      const msg = '/* preserved */';
    `;

    const cleanJs = stripJsComments(js);
    expect(cleanJs).toContain('const url = "https://haydermuhib.me//test";');
    expect(cleanJs).toContain("const msg = '/* preserved */';");
    expect(cleanJs).not.toContain('Single line comment');
    expect(cleanJs).not.toContain('Multi');

    const cleanCss = stripCssComments('/* Header style */\n.card { color: red; /* bold */ }');
    expect(cleanCss).toContain('.card { color: red;  }');
    expect(cleanCss).not.toContain('Header style');

    expect(stripHtmlComments('<div><!-- comment --><span>Content</span></div>')).toBe('<div><span>Content</span></div>');
    expect(hasExecutableCode('<!-- only comment -->', '/* comment */', '// comment')).toBe(false);
    expect(hasExecutableCode('<p>Code</p>', '', '')).toBe(true);

    const varRes = await evaluateCode('', '', '// let fakeVar = 99;\n/* const ignored = 100; */\nlet realVar = 42;', [
      { expected: { type: 'string', value: 'realVar = 42', inverse: false }, properties: {} }
    ]);

    expect(varRes[0].passed).toBe(true);
    expect(varRes.logs.join('\n')).not.toContain('fakeVar');
    expect(varRes.logs.join('\n')).not.toContain('ignored');

    const regexTest: LessonTest[] = [
      {
        description: 'Uses ::before or ::after pseudo-element with content',
        expected: { type: 'boolean', value: true },
        properties: { by: 'css', type: 'regex', regex: '::(before|after)\\s*\\{[^}]*content\\s*:' }
      }
    ];

    expect((await evaluateCode('<div>Hi</div>', '/* .box::before { content: "*"; } */', '', regexTest))[0].passed).toBe(false);
    expect((await evaluateCode('<div>Hi</div>', '.box::before { content: "*"; }', '', regexTest))[0].passed).toBe(true);
    expect((await evaluateCode('<div>Hi</div>', '.box { color: red; }', '', regexTest))[0].passed).toBe(false);
  });

  it('cleans up sandbox globals, rejects empty comments-lesson cheats and unknown test types, and handles empty test arrays', async () => {
    const emptyTests = await evaluateCode('<h1>Read this</h1>', '', '', []);
    expect(emptyTests.length).toBe(0);
    expect(emptyTests.logs).toEqual([]);
    expect(emptyTests.error).toBeUndefined();

    await evaluateCode(
      '',
      '',
      'function __sandboxLeakCheck__() { return 42; } const __sandboxConstLeak__ = 99;',
      [{ description: 'runs', expected: { type: 'integer', value: 42 }, properties: { code: '__sandboxLeakCheck__()' } }]
    );
    expect(Object.getOwnPropertyDescriptor(globalThis, '__sandboxLeakCheck__')).toBeUndefined();
    expect(Object.getOwnPropertyDescriptor(globalThis, '__sandboxConstLeak__')).toBeUndefined();
    expect(Object.getOwnPropertyDescriptor(window, '__sandboxLeakCheck__')).toBeUndefined();

    const emptyComments = await evaluateCode('', '', '', [
      { expected: { type: 'string', value: 'Hello, JavaScript!\n', inverse: false }, properties: {} }
    ]);

    expect(emptyComments[0].passed).toBe(false);

    const unknownType = await evaluateCode('<div>Hi</div>', '', '', [
      { expected: { type: 'boolean', value: true }, properties: { by: 'tag', byValue: 'div', type: 'made_up_type' } }
    ]);

    expect(unknownType[0].passed).toBe(false);
    expect(unknownType[0].error).toContain('Unsupported test type');
  });

  it('matches named CSS colors (lightgray), avoids numeric substring false positives, and supports stdin/TS stripping', async () => {
    const colorRes = await evaluateCode('<div id="c">Hi</div>', '#c { background-color: lightgray; }', '', [
      { expected: { type: 'string', value: 'rgb(211, 211, 211)' }, properties: { by: 'id', byValue: 'c', type: 'css_prop', attr: 'background-color' } }
    ]);

    expect(colorRes[0].passed).toBe(true);

    const widthRes = await evaluateCode('<div id="w" style="width: 250px">Hi</div>', '', '', [
      { expected: { type: 'string', value: '0px' }, properties: { by: 'id', byValue: 'w', type: 'css_prop', attr: 'width' } }
    ]);

    expect(widthRes[0].passed).toBe(false);

    const stdinJs = `
      const fs = require("fs");
      const stdinBuffer = fs.readFileSync(0);
      const inp = stdinBuffer.toString().split('\\n');
      const input = inp[0];
      console.log('val:' + input);
    `;

    const stdinRes = await evaluateCode('', '', stdinJs, [
      { expected: { type: 'string', value: 'val:20', inverse: false }, properties: {} }
    ]);

    expect(stdinRes[0].passed).toBe(true);

    const tsStripCode = `
      import type { Foo } from './foo';
      let totalScore: number;
      totalScore = 95;
      function firstItem(pair: [string, number]): string {
        return pair[0];
      }
      console.log(totalScore);
      console.log(firstItem(["ok", 1]));
    `;

    const tsStripRes = await evaluateCode('', '', tsStripCode, [
      { expected: { type: 'string', value: '95\nok', inverse: false }, properties: {} }
    ]);

    expect(tsStripRes[0].passed).toBe(true);
  });

  it('compiles Tailwind CSS v4 utilities, @theme tokens, arbitrary values, and responsive/dark variants offline', async () => {
    const html =
      '<div id="target" class="flex items-center justify-between p-6 bg-feature rounded-feature border-[3px] md:flex-row dark:bg-slate-900">Card</div>';

    const css = `
      @import 'tailwindcss';
      @theme {
        --color-feature: #162438;
        --radius-feature: 12px;
      }
    `;

    const compiled = compileTailwindCss(html, css);
    expect(compiled).not.toContain("@import 'tailwindcss'");
    expect(compiled).toContain('display: flex;');
    expect(compiled).toContain('align-items: center;');
    expect(compiled).toContain('padding: 1.5rem;');
    expect(compiled).toContain('background-color: #162438;');
    expect(compiled).toContain('border-radius: 12px;');
    expect(compiled).toContain('border-width: 3px;');
    expect(compiled).toContain('@media (min-width: 768px)');
    expect(compiled).toContain('.dark');

    const evalRes = await evaluateCode(html, css, '', [
      { expected: { type: 'string', value: 'flex' }, properties: { by: 'id', byValue: 'target', type: 'css_prop', attr: 'display' } }
    ]);

    expect(evalRes[0].passed).toBe(true);
  });
});
