import { describe, it, expect } from 'vitest';
import { getLevels, getTrack } from '../src/lib/curriculum';
import { evaluateCode } from '../src/lib/validator';
import { checkAndCompileTypeScript } from '../src/lib/validator/tsCompiler';

describe('Full Curriculum Verification & Pedagogy Invariants', () => {
  it('verifies schema, pedagogy completeness, offline hygiene, and passing solutions across all 1,284 lessons', async () => {
    const levels = getLevels();
    expect(levels.length).toBe(17);

    let totalTracks = 0;
    let totalLessons = 0;
    let totalTests = 0;
    let totalQuestions = 0;
    let readingLessonsCount = 0;
    let undescribedTests = 0;
    let zeroHints = 0;
    let emptyBodies = 0;
    const solutionFailures: string[] = [];

    for (const level of levels) {
      expect(level.id).toBeTruthy();
      expect(level.title).toBeTruthy();
      expect(level.tracks.length).toBeGreaterThan(0);

      for (const trackMeta of level.tracks) {
        totalTracks++;
        expect(trackMeta.id).toBeTruthy();
        expect(trackMeta.title).toBeTruthy();
        expect(trackMeta.source).toBeTruthy();

        const track = await getTrack(trackMeta.id);
        expect(track, `Track '${trackMeta.id}' should load`).toBeDefined();
        expect(track!.lessons.length, `Track '${trackMeta.id}' must have lessons`).toBeGreaterThan(0);

        for (const lesson of track!.lessons) {
          totalLessons++;
          expect(lesson.id, `Lesson in ${track!.id} must have an ID`).toBeTruthy();
          expect(lesson.title, `Lesson ${lesson.id} must have a title`).toBeTruthy();
          expect(lesson.title.toLowerCase(), `Lesson ${lesson.id} must not use 'recap'`).not.toMatch(/\brecap\b/);
          expect(lesson.body, `Lesson ${lesson.id} body must be string`).toEqual(expect.any(String));
          expect(Array.isArray(lesson.tests), `Lesson ${lesson.id} tests must be an array`).toBe(true);

          if (!lesson.hints || lesson.hints.length === 0) zeroHints++;

          if (!lesson.body || !lesson.body.trim()) emptyBodies++;

          const serialized = JSON.stringify(lesson);
          expect(serialized, `Lesson ${lesson.id} must not reference external Google Fonts`).not.toContain(
            'fonts.googleapis.com'
          );

          const sols = lesson.solutionCodes || {};
          const html = sols.html || '';
          const css = sols.css || '';
          const js = sols.ts || sols.js || '';
          expect(Boolean(html.trim() || css.trim() || js.trim()), `Lesson ${lesson.id} must have solutionCodes`).toBe(
            true
          );

          if (!lesson.tests || lesson.tests.length === 0) {
            readingLessonsCount++;
            continue;
          }

          for (const test of lesson.tests) {
            totalTests++;
            expect(Boolean(test.expected || test.properties), `Test in ${lesson.id} needs expected/properties`).toBe(
              true
            );

            if (!test.description || !test.description.trim()) undescribedTests++;
          }

          for (const q of lesson.questions || []) {
            totalQuestions++;
            expect(q.prompt.trim().length).toBeGreaterThan(5);
            expect(q.options.length).toBe(4);
            expect(q.correctIndex).toBeGreaterThanOrEqual(0);
            expect(q.correctIndex).toBeLessThan(4);
            expect(q.explanation.trim().length).toBeGreaterThan(5);
          }

          const isTs = Boolean(sols.ts || (lesson.starterCodes && 'ts' in lesson.starterCodes));

          if (isTs) {
            const tsCheck = checkAndCompileTypeScript(js);

            if (!tsCheck.passed) {
              solutionFailures.push(`[${level.id}/${track!.id}/${lesson.id}] TS compile: ${tsCheck.diagnostics.join('; ')}`);
              continue;
            }
          }

          // JSDOM lacks a full CSS layout/media-query engine (covered by `npm run audit:browser` in Chromium);
          // run all JS, DOM, async, TS, Svelte, Tauri, attribute, text, regex, and existence assertions here.
          const jsdomTests = lesson.tests.filter(
            (t) =>
              t.properties?.type !== 'css_prop' &&
              t.properties?.action !== 'viewport' &&
              !(t.properties?.type === 'exist' && String(t.properties?.byValue || '').includes(':target'))
          );

          if (jsdomTests.length === 0) continue;

          const results = await evaluateCode(html, css, js, jsdomTests, { language: isTs ? 'ts' : 'js' });
          const failed = results.filter((r) => !r.passed);

          if (failed.length > 0) {
            solutionFailures.push(
              `[${level.id}/${track!.id}/${lesson.id}] ${failed.map((f) => `${f.description}: ${f.error || 'mismatch'}`).join('; ')}`
            );
          }
        }
      }
    }

    expect(solutionFailures).toEqual([]);
    expect(totalTracks).toBe(64);
    expect(totalLessons).toBe(1284);
    expect(totalTests).toBeGreaterThan(6700);
    expect(readingLessonsCount).toBe(0);
    expect(undescribedTests).toBe(0);
    expect(zeroHints).toBe(0);
    expect(emptyBodies).toBe(0);
    expect(totalQuestions).toBeGreaterThanOrEqual(250);
  }, 45000);

  it('enforces anti-cheat (starter and empty code fail; TS starters compile cleanly) on the 2026 syllabus tracks', async () => {
    const newTrackIds = [
      'seo_and_metadata',
      'css_grid_modern',
      'wcag_a11y_and_web_apis',
      'html5_browser_apis',
      'testing_and_debugging',
      'frontend_security',
      'svelte5_reactive_ui',
      'production_workflow',
      'browser_devtools_mastery',
      'curl_http_cli_mastery',
      'backend_rest_architecture',
      'sql_and_injection_defense',
      'fullstack_server_security'
    ];

    for (const trackId of newTrackIds) {
      const track = await getTrack(trackId);
      expect(track, `Track ${trackId} should load`).toBeDefined();
      expect(track!.lessons.length).toBeGreaterThanOrEqual(6);

      for (const lesson of track!.lessons) {
        const isTs = Boolean(lesson.solutionCodes?.ts || (lesson.starterCodes && 'ts' in lesson.starterCodes));

        if (isTs) {
          expect(
            checkAndCompileTypeScript(lesson.starterCodes?.ts || '').diagnostics,
            `Starter TS should compile cleanly for ${trackId}/${lesson.id}`
          ).toEqual([]);
        }

        const jsdomTests = (lesson.tests || []).filter(
          (t) => t.properties?.type !== 'css_prop' && t.properties?.action !== 'viewport'
        );

        if (jsdomTests.length === 0) continue;

        const stHtml = lesson.starterCodes?.html || '';
        const stCss = lesson.starterCodes?.css || '';
        const stJs = lesson.starterCodes?.ts || lesson.starterCodes?.js || '';

        const stRes = await evaluateCode(stHtml, stCss, stJs, jsdomTests, { language: isTs ? 'ts' : 'js' });
        expect(stRes.every((r) => r.passed), `Starter unexpectedly passed for ${trackId}/${lesson.id}`).toBe(false);

        const emptyRes = await evaluateCode('', '', '', jsdomTests, { language: isTs ? 'ts' : 'js' });
        expect(emptyRes.every((r) => r.passed), `Empty code unexpectedly passed for ${trackId}/${lesson.id}`).toBe(
          false
        );
      }
    }
  }, 20000);

  it('accepts equivalent alternative solutions across CSS, DOM, Async, Svelte, Tauri, and inline scripts while rejecting broken code', async () => {
    // 1. CSS hex vs rgb, rem vs px
    const cssRes = await evaluateCode(
      '<button class="cta">Click</button>',
      '.cta { color: #ff0000; font-size: 1.5rem; }',
      '',
      [
        {
          description: 'Button has red text',
          expected: { type: 'string', value: 'rgb(255, 0, 0)' },
          properties: { by: 'selector', byValue: '.cta', type: 'css_prop', property: 'color' }
        },
        {
          description: 'Button has 24px font-size',
          expected: { type: 'string', value: '24px' },
          properties: { by: 'selector', byValue: '.cta', type: 'css_prop', property: 'font-size' }
        }
      ]
    );

    expect(cssRes.every((r) => r.passed)).toBe(true);

    // 2. DOM event listener with alternative variable names & arrow fn
    const domRes = await evaluateCode(
      '<button id="inc">0</button>',
      '',
      `let total = 0; const btnEl = document.getElementById('inc'); btnEl.addEventListener('click', () => { total += 1; btnEl.textContent = String(total); });`,
      [
        {
          description: 'Clicking button increments count to 1',
          expected: { type: 'string', value: '1' },
          properties: { by: 'id', byValue: 'inc', type: 'text', action: 'click' }
        }
      ]
    );

    expect(domRes.every((r) => r.passed)).toBe(true);

    // 3. Async .then() vs async/await
    const asyncThenRes = await evaluateCode(
      '',
      '',
      'function fetchDouble(n) { return Promise.resolve(n).then((x) => x * 2); }',
      [
        {
          description: 'fetchDouble(5) resolves to 10',
          expected: { type: 'integer', value: 10 },
          properties: { code: 'await fetchDouble(5)' }
        }
      ]
    );

    expect(asyncThenRes.every((r) => r.passed)).toBe(true);

    // 4. Reactive state primitive & Tauri config arrow alternative
    const svelteRes = await evaluateCode(
      '',
      '',
      'function createState(initial) { let current = initial; return { get value() { return current; }, set value(next) { current = next; } }; }',
      [
        {
          description: 'Initializes with initialValue',
          expected: { type: 'boolean', value: true },
          properties: { code: 'const s = createState(10); s.value === 10' }
        }
      ]
    );

    expect(svelteRes.every((r) => r.passed)).toBe(true);

    const tauriRes = await evaluateCode(
      '',
      '',
      'const createTauriBuildConfig = (port, distDir) => ({ devUrl: `http://localhost:${port}`, frontendDist: distDir });',
      [
        {
          description: 'Sets devUrl and frontendDist',
          expected: { type: 'string', value: 'http://localhost:5173' },
          properties: { code: 'createTauriBuildConfig(5173, "../dist").devUrl' }
        }
      ]
    );

    expect(tauriRes.every((r) => r.passed)).toBe(true);

    // 5. Inline <script> in HTML & XSS sanitization into localStorage
    const inlineScriptRes = await evaluateCode(
      `<button id="calc" onclick="bump()">0</button><script>let n = 0; const bump = () => { n++; document.getElementById('calc').textContent = String(n); };</script>`,
      '',
      '',
      [
        {
          description: 'Inline onclick handler updates button text',
          expected: { type: 'string', value: '1' },
          properties: { by: 'id', byValue: 'calc', type: 'text', action: 'click' }
        }
      ]
    );

    expect(inlineScriptRes.every((r) => r.passed)).toBe(true);

    const storageSecurityRes = await evaluateCode(
      '',
      '',
      `const sanitize = (str) => str.replace(/</g, '&lt;').replace(/>/g, '&gt;'); localStorage.setItem('safe_note', sanitize('<script>alert(1)</script>'));`,
      [
        {
          description: 'Sanitizes script tags before storing',
          expected: { type: 'string', value: '&lt;script&gt;alert(1)&lt;/script&gt;' },
          properties: { code: "localStorage.getItem('safe_note')" }
        }
      ]
    );

    expect(storageSecurityRes.every((r) => r.passed)).toBe(true);

    // 6. Broken code & malformed HTML/CSS/infinite-loop fail with actionable feedback
    const brokenRes = await evaluateCode(
      '<button id="b">0</button>',
      '',
      `const b = document.getElementById('b'); b.addEventListener('click', () => { b.textContent = '0'; });`,
      [
        {
          description: 'Clicking button increments count to 1',
          expected: { type: 'string', value: '1' },
          properties: { by: 'id', byValue: 'b', type: 'text', action: 'click' }
        }
      ]
    );

    expect(brokenRes[0].passed).toBe(false);
    expect(brokenRes[0].error || String(brokenRes[0].received)).toBeTruthy();

    const infiniteLoopRes = await evaluateCode('', '', 'while (true) {}', [
      { description: 'Returns expected value without hanging', expected: { type: 'integer', value: 1 }, properties: { code: '1' } }
    ]);

    expect(infiniteLoopRes.error || infiniteLoopRes.some((r) => !r.passed || r.error)).toBeTruthy();

    const unclosedImgRes = await evaluateCode('<img src="cat.png" alt="cat"', '', '', [
      { description: 'Image exists', expected: { type: 'boolean', value: true }, properties: { by: 'tag', byValue: 'img', type: 'exist' } }
    ]);

    expect(unclosedImgRes[0].passed).toBe(false);
    expect(unclosedImgRes[0].error).toContain('HTML syntax error');

    const badCssRes = await evaluateCode('<div class="box">Hi</div>', '.box { color: red;', '', [
      { description: 'Box exists', expected: { type: 'boolean', value: true }, properties: { by: 'class', byValue: 'box', type: 'exist' } }
    ]);

    expect(badCssRes[0].passed).toBe(false);
    expect(badCssRes[0].error).toContain('CSS syntax error');

    const unclosedDivRes = await evaluateCode('<div><p>Hello</p>', '', '', [
      { description: 'Paragraph exists', expected: { type: 'boolean', value: true }, properties: { by: 'tag', byValue: 'p', type: 'exist' } }
    ]);

    expect(unclosedDivRes[0].passed).toBe(false);
    expect(unclosedDivRes[0].error).toContain('Unclosed <div>');

    const outsideBodyRes = await evaluateCode('<html><body><p>Inside</p></body><div>Outside</div></html>', '', '', [
      { description: 'Div exists', expected: { type: 'boolean', value: true }, properties: { by: 'tag', byValue: 'div', type: 'exist' } }
    ]);

    expect(outsideBodyRes[0].passed).toBe(false);
    expect(outsideBodyRes[0].error).toContain('outside <body>');
  });
});
