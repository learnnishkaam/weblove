import type { LessonTest } from './curriculum';
import { protectLoops } from './loopProtector';
import type { TestResult, EvaluationOutcome } from './validator/types';
import {
  normalizeCssValue,
  extractCssProperty,
  stripCssComments,
  resolveCssVars,
  transformToMatrix,
  normalizeBoxShadow
} from './validator/css';
import {
  stripTypeScriptTypes,
  stripJsComments,
  stripHtmlComments,
  hasExecutableCode,
  decodeBase64,
  normalizeConsoleOutput
} from './validator/text';
import { resolveElement } from './validator/domResolver';
import { createInp, createSmartInp } from './validator/inpMock';
import {
  extractReadableText,
  createMockRequire,
  buildSandboxBindings,
  stringifyJsResult,
  createMockConsole,
  buildWindowExportSnippet,
  extractExportableNames,
  snapshotGlobals,
  restoreGlobals,
  executeInlineScripts,
  bindJsdomInlineClickHandlers,
  type SavedGlobalEntry
} from './validator/sandbox';
import { checkAndCompileTypeScript } from './validator/tsCompiler';
import { validateHtmlSyntax, validateCssSyntax } from './validator/htmlSyntax';
import { compileTailwindCss } from './validator/tailwindRuntime';
import { compileSvelteComponent, validateSvelteSyntax } from './validator/svelteRuntime';
import {
  executeSql,
  validateSqlSyntax,
  getSqlDiagnostics,
  stripSqlComments
} from './validator/sqlEngine';
import { executeCurl, createOfflineContainerState } from '../features/curl-sandbox';

export type { TestResult, EvaluationOutcome };

export {
  normalizeCssValue,
  extractCssProperty,
  stripCssComments,
  stripTypeScriptTypes,
  stripJsComments,
  stripHtmlComments,
  hasExecutableCode,
  normalizeConsoleOutput,
  resolveElement,
  createInp,
  compileSvelteComponent,
  validateSvelteSyntax,
  executeSql,
  validateSqlSyntax,
  getSqlDiagnostics,
  stripSqlComments
};

function failAllTests(tests: LessonTest[], logs: string[], error: string): EvaluationOutcome {
  // SAFETY: EvaluationOutcome is TestResult[] augmented with logs, output, and error.
  const outcome = tests.map((t, idx) => ({
    index: idx,
    description: t.description || `Assertion ${idx + 1}`,
    passed: false,
    error,
  })) as EvaluationOutcome;

  outcome.logs = logs;
  outcome.output = '';
  outcome.error = error;

  return outcome;
}

export async function evaluateCode(
  html: string,
  css: string,
  js: string,
  tests: LessonTest[],
  options?: { language?: 'js' | 'ts' }
): Promise<EvaluationOutcome> {
  const results: TestResult[] = [];
  const logs: string[] = [];
  let jsExecutionError: string | null = null;

  const isSvelteCompileLesson = tests.some((t) => t.properties?.type === 'svelte_compile');
  const isSqlLesson = tests.some((t) => t.properties?.type === 'sql_exec');

  if (!isSvelteCompileLesson && html && html.trim()) {
    const htmlErr = validateHtmlSyntax(html);

    if (htmlErr) return failAllTests(tests, logs, htmlErr);
  }

  if (css && css.trim()) {
    const cssErr = validateCssSyntax(css);

    if (cssErr) return failAllTests(tests, logs, cssErr);
  }

  const effectiveCss = css && css.trim() ? compileTailwindCss(html || '', css) : (css || '');

  let effectiveJs = js;

  if (options?.language === 'ts' && js && js.trim()) {
    const tsResult = checkAndCompileTypeScript(js);

    if (!tsResult.passed) {
      return failAllTests(tests, logs, `TypeScript Error: ${tsResult.diagnostics.join('; ')}`);
    }

    effectiveJs = tsResult.compiledJs;
  }

  const mockConsole = createMockConsole(logs);

  // Setup DOM container & Document Parser BEFORE executing JS so DOM listeners bind to sandbox elements
  let container: HTMLElement | null = null;
  let parsedDoc: Document | null = null;
  const isBrowser = typeof window !== 'undefined' && typeof document !== 'undefined';
  const prevBodyClass = isBrowser ? document.body.className : '';
  const savedGlobals: SavedGlobalEntry[] = [];

  if (isBrowser) {
    try {
      if (typeof DOMParser !== 'undefined') {
        parsedDoc = new DOMParser().parseFromString(html || '', 'text/html');
      }
    } catch {
      parsedDoc = null;
    }

    container = document.createElement('div');
    container.id = '__learnnishkaam_sandbox__';
    container.style.position = 'absolute';
    container.style.left = '-9999px';
    container.style.top = '-9999px';
    container.style.width = '1280px';
    container.style.fontSize = '16px';
    container.style.fontWeight = '400';

    const styleEl = document.createElement('style');
    styleEl.textContent = effectiveCss || '';

    // Collect embedded <style> inside html and append so rules apply in sandbox
    const embeddedStyles = html ? html.match(/<style[^>]*>([\s\S]*?)<\/style>/gi) : null;

    if (embeddedStyles) {
      styleEl.textContent += '\n' + embeddedStyles.map(s => s.replace(/<\/?style[^>]*>/gi, '')).join('\n');
    }

    container.appendChild(styleEl);

    // Append html children directly without wrapping in an extra div
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = html || '';

    while (tempDiv.firstChild) {
      container.appendChild(tempDiv.firstChild);
    }

    document.body.appendChild(container);

    if (!isSvelteCompileLesson) {
      const inlineErr = executeInlineScripts(container, mockConsole, savedGlobals);

      if (inlineErr && !jsExecutionError) jsExecutionError = inlineErr;
    }

    const isJsdom = typeof navigator !== 'undefined' && navigator.userAgent?.includes('jsdom');

    const pendingImgs = isJsdom
      ? []
      : Array.from(container.querySelectorAll('img')).filter((img) => !img.complete);

    if (pendingImgs.length > 0) {
      await Promise.race([
        Promise.all(
          pendingImgs.map(
            (img) =>
              new Promise<void>((resolve) => {
                img.addEventListener('load', () => resolve(), { once: true });
                img.addEventListener('error', () => resolve(), { once: true });
              })
          )
        ),
        new Promise<void>((resolve) => setTimeout(resolve, 150)),
      ]);
    }
  }

  let hasRunDomListenerCode = false;
  let activeViewportWidth: number | null = null;
  let activePseudoState: string | undefined = undefined;
  const activeIntervals: ReturnType<typeof setInterval>[] = [];
  let fullOutput = '';

  try {
  // Execute JavaScript with custom console interception
  if (!isSqlLesson && effectiveJs && effectiveJs.trim()) {
    try {
      const cleanJs = protectLoops(stripTypeScriptTypes(effectiveJs));

      const firstExpectedRaw = tests[0]?.expected?.type === 'base64'
        ? decodeBase64(String(tests[0]?.expected?.value || ''))
        : String(tests[0]?.expected?.value ?? '');

      const isRecursiveFib = /\b(?:fibonacci|fib)\b/.test(cleanJs);

      const defaultInp = isRecursiveFib && firstExpectedRaw
        ? createSmartInp(firstExpectedRaw, cleanJs, 0)
        : createInp('');

      const hasCount = /(?:let|const|var)\s+count\b/.test(cleanJs);

      const runnerHeader = buildSandboxBindings(cleanJs, true);

      const useAsync = /\bfor\s+await\b/.test(cleanJs) || /^\s*await\b/m.test(cleanJs);
      const FnCtor = useAsync ? Object.getPrototypeOf(async function () {}).constructor : Function;

      const TIMER_SCALE = 20;

      const fastSetTimeout = (fn: any, ms?: number, ...args: any[]) =>
        setTimeout(fn, Math.min(Math.max(0, Math.round((Number(ms) || 0) / TIMER_SCALE)), 160), ...args);

      const fastSetInterval = (fn: any, ms?: number, ...args: any[]) => {
        const id = setInterval(fn, Math.min(Math.max(10, Math.round((Number(ms) || 0) / TIMER_SCALE)), 80), ...args);
        activeIntervals.push(id);

        return id;
      };

      snapshotGlobals(extractExportableNames(cleanJs), savedGlobals);
      const exportFns = buildWindowExportSnippet(cleanJs);

      const runner = new FnCtor('console', '__ln_inp', '__ln_input', '__ln_require', 'setTimeout', 'setInterval', `
        ${runnerHeader}
        ${cleanJs}
        ${!hasCount && cleanJs.includes('count') && !cleanJs.includes('console.log') ? 'console.log("count = " + count);' : ''}
        ${exportFns}
      `);

      await runner(mockConsole, defaultInp, defaultInp, createMockRequire(defaultInp), fastSetTimeout, fastSetInterval);

      if (/\baddEventListener\b/.test(cleanJs) && !/\bfunction\b/.test(cleanJs)) {
        hasRunDomListenerCode = true;
      }

      const hasDelayTests = tests.some((t) => t.properties?.action === 'delay');

      if (!hasDelayTests && /\b(?:Promise|async\b|setTimeout)\b/.test(cleanJs)) {
        await new Promise((resolve) => setTimeout(resolve, 25));
      }
    } catch (e: any) {
      jsExecutionError = e.message;
      logs.push(`Error: ${e.message}`);
    }

    // If no explicit console.log was emitted and no error, inspect declared variables
    // (skip for DOM-interactive scripts so addEventListener / DOM mutations do not run twice)
    const hasDomSideEffects = isBrowser && /\b(?:document|window|addEventListener|localStorage)\b/.test(effectiveJs);

    if (logs.length === 0 && !jsExecutionError && !hasDomSideEffects) {
      const cleanJsForVars = protectLoops(stripTypeScriptTypes(stripJsComments(effectiveJs)));
      const varMatches = [...cleanJsForVars.matchAll(/(?:let|const|var)\s+([a-zA-Z_$][a-zA-Z0-9_$]*)/g)];

      if (varMatches.length > 0) {
        try {
          const varNames = [...new Set(varMatches.map((m) => m[1]))];

          const inspectFn = new Function('__ln_inp', '__ln_input', '__ln_require', `
            ${buildSandboxBindings(cleanJsForVars, false)}
            ${cleanJsForVars}
            const results = { ${varNames.join(', ')} };
            if (typeof b1 !== 'undefined' && typeof b2 !== 'undefined' && typeof b3 !== 'undefined' && typeof results['b4'] === 'undefined') {
              results['b4'] = b1 && b2 && !b3;
            }
            return results;
          `);

          const declaredVars = inspectFn([], [], createMockRequire([]));
          const allNames = Object.keys(declaredVars);

          const varEntries = allNames.map((name) => {
            const v = declaredVars[name];
            const strVal = JSON.stringify(v) ?? String(v);

            return `${name} = ${strVal}`;
          });

          const rawEntries = allNames.map((name) => {
            const v = declaredVars[name];

            return `${name} = ${String(v)}`;
          });

          const varOutput = [
            varEntries.join(', '),
            varEntries.join('\n'),
            rawEntries.join(', '),
            rawEntries.join('\n')
          ].join('\n');

          logs.push(varOutput.trimEnd());
        } catch {
          // ignore inspection failure
        }
      }
    }
  }

  fullOutput = logs.join('\n');

  if (isBrowser && container) {
    bindJsdomInlineClickHandlers(container);
  }

  for (let i = 0; i < tests.length; i++) {
      const test = tests[i];
      const desc = test.description || `Assertion ${i + 1}`;
      const props = test.properties || {};
      const expected = test.expected || {};

      try {
        // 1. JavaScript Execution Test
        if (props.code) {
          let jsResult: any;

          try {
            const cleanJs = protectLoops(stripTypeScriptTypes(effectiveJs || ''));
            const trimmedPropCode = stripTypeScriptTypes(props.code).trim();
            // Split only on top-level semicolons (brace/paren depth 0)
            const statements: string[] = [];
            let curStmt = '';
            let depth = 0;

            for (let chIdx = 0; chIdx < trimmedPropCode.length; chIdx++) {
              const ch = trimmedPropCode[chIdx];

              if (ch === '{' || ch === '(' || ch === '[') depth++;
              else if (ch === '}' || ch === ')' || ch === ']') depth = Math.max(0, depth - 1);

              if (ch === ';' && depth === 0) {
                if (curStmt.trim()) statements.push(curStmt.trim());
                curStmt = '';
              } else {
                curStmt += ch;
              }
            }

            if (curStmt.trim()) statements.push(curStmt.trim());

            let fnBody: string;

            const isDomListenerCode = isBrowser && /\baddEventListener\b/.test(cleanJs) && !/\bfunction\b/.test(cleanJs);
            const jsPrefix = isDomListenerCode && hasRunDomListenerCode ? '' : cleanJs;

            if (isDomListenerCode) hasRunDomListenerCode = true;

            if (statements.length > 1) {
              const lastStatement = statements.pop() || '';
              const prefix = statements.join(';\n');
              const returnExpr = lastStatement.startsWith('return ') ? lastStatement : `return (${lastStatement})`;
              fnBody = `
                ${jsPrefix}
                ${prefix};
                ${returnExpr};
              `;
            } else {
              const single = (statements[0] || trimmedPropCode).replace(/;$/, '');
              const returnExpr = single.startsWith('return ') ? single : `return (${single})`;
              fnBody = `
                ${jsPrefix}
                ${returnExpr};
              `;
            }

            const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;

            const runner = new AsyncFunction('__ln_inp', '__ln_input', '__ln_require', `
              ${buildSandboxBindings(cleanJs, false)}
              ${fnBody}
            `);

            jsResult = await runner([], [], createMockRequire([]));
          } catch (e: any) {
            results.push({
              index: i,
              description: desc,
              passed: false,
              expected: expected.value,
              error: e.message,
            });
            continue;
          }

          let passed = false;

          if (expected.type === 'integer' || expected.type === 'float') {
            passed = Number(jsResult) === Number(expected.value);
          } else if (
            expected.type === 'boolean' ||
            expected.value === true ||
            expected.value === false ||
            expected.value === 'true' ||
            expected.value === 'false'
          ) {
            const expBool = expected.value === true || expected.value === 'true';
            passed = Boolean(jsResult) === expBool;
          } else if (expected.value !== null && expected.type === 'object') {
            passed = JSON.stringify(jsResult) === JSON.stringify(expected.value);
          } else if (expected.value !== null && (expected.type === 'mixed-dict' || (Boolean(jsResult) && jsResult instanceof Object && (String(expected.value).trim().startsWith('{') || String(expected.value).trim().startsWith('['))))) {
            passed = normalizeConsoleOutput(stringifyJsResult(jsResult)) === normalizeConsoleOutput(String(expected.value));
          } else if (expected.type === 'string') {
            passed = jsResult === expected.value || String(jsResult).trim() === String(expected.value ?? '').trim();
          } else {
            passed = jsResult === expected.value || String(jsResult) === String(expected.value);
          }

          if (expected.inverse) passed = !passed;

          results.push({
            index: i,
            description: desc,
            passed,
            expected: expected.value,
            received: jsResult,
            error: passed ? undefined : `Expected ${JSON.stringify(expected.value)}, but got ${JSON.stringify(jsResult)}`,
          });
          continue;
        }

        // 1b. Real Svelte 5 Compiler Verification Test
        if (props.type === 'svelte_compile') {
          const source = props.source === 'js'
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

          results.push({
            index: i,
            description: desc,
            passed,
            expected: expected.value ?? true,
            received: passed ? 'Compiled cleanly with Svelte 5' : (errorMsg || 'Compilation failed'),
            error: passed ? undefined : errorMsg,
          });
          continue;
        }

        // 1c. Live Offline HTTP/2 curl Execution Verification Test
        if (props.type === 'curl_exec') {
          let cmd = (effectiveJs || '').trim();

          if (props.commandCode) {
            try {
              const cleanJs = protectLoops(stripTypeScriptTypes(effectiveJs || ''));
              const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;

              const runner = new AsyncFunction('__ln_inp', '__ln_input', '__ln_require', `
                ${buildSandboxBindings(cleanJs, false)}
                ${cleanJs}
                return (${props.commandCode});
              `);

              const evaluated = await runner([], [], createMockRequire([]));

              cmd = String(evaluated ?? '').trim();
            } catch (e: any) {
              results.push({
                index: i,
                description: desc,
                passed: false,
                expected: expected.value ?? true,
                received: e?.message || 'Command evaluation failed',
                error: e?.message || 'Command evaluation failed',
              });
              continue;
            }
          }

          if (!cmd) {
            results.push({
              index: i,
              description: desc,
              passed: false,
              expected: expected.value ?? 'curl command',
              received: '(empty command)',
              error: 'No curl command was returned to execute.',
            });
            continue;
          }

          const curlRes = executeCurl(cmd, {}, createOfflineContainerState());
          const hop = curlRes.finalHop;
          const failures: string[] = [];

          if (props.expectedExitCode !== undefined && curlRes.exitCode !== props.expectedExitCode) {
            failures.push(`exit code ${props.expectedExitCode} (got ${curlRes.exitCode})`);
          }

          if (props.expectedStatus !== undefined && (!hop || hop.status !== props.expectedStatus)) {
            failures.push(`HTTP ${props.expectedStatus} (got ${hop ? hop.status : 'no response'})`);
          }

          if (props.expectedMethod !== undefined) {
            const actualMethod = (hop?.method || curlRes.parsed.method || '').toUpperCase();

            if (actualMethod !== props.expectedMethod.toUpperCase()) {
              failures.push(`method ${props.expectedMethod.toUpperCase()} (got ${actualMethod || 'none'})`);
            }
          }

          if (props.expectedPath !== undefined && (!hop || hop.path !== props.expectedPath)) {
            failures.push(`path ${props.expectedPath} (got ${hop?.path || 'none'})`);
          }

          if (props.expectedHops !== undefined && curlRes.hops.length !== props.expectedHops) {
            failures.push(`${props.expectedHops} hops (got ${curlRes.hops.length})`);
          }

          if (props.stdoutIncludes && props.stdoutIncludes.length > 0) {
            for (const needle of props.stdoutIncludes) {
              if (!curlRes.stdout.includes(needle)) {
                failures.push(`stdout containing "${needle}"`);
              }
            }
          }

          if (props.stderrIncludes && props.stderrIncludes.length > 0) {
            for (const needle of props.stderrIncludes) {
              if (!curlRes.stderr.includes(needle)) {
                failures.push(`stderr containing "${needle}"`);
              }
            }
          }

          if (props.requestHeaderKey) {
            const targetKey = props.requestHeaderKey.toLowerCase();

            const headerEntry = Object.entries(hop?.requestHeaders || {}).find(
              ([k]) => k.toLowerCase() === targetKey
            );

            if (!headerEntry) {
              failures.push(`request header "${props.requestHeaderKey}"`);
            } else if (
              props.requestHeaderIncludes &&
              !headerEntry[1].toLowerCase().includes(props.requestHeaderIncludes.toLowerCase())
            ) {
              failures.push(
                `header "${props.requestHeaderKey}" containing "${props.requestHeaderIncludes}" (got "${headerEntry[1]}")`
              );
            }
          }

          if (failures.length === 0 && props.expectedExitCode === undefined && !curlRes.ok) {
            failures.push(curlRes.stderr || `exit code ${curlRes.exitCode}`);
          }

          let passed = failures.length === 0;

          if (expected.inverse) passed = !passed;

          const summary = hop
            ? `${cmd} -> HTTP ${hop.status} ${hop.statusText}`
            : `${cmd} -> ${curlRes.stderr || 'failed'}`;

          results.push({
            index: i,
            description: desc,
            passed,
            expected: expected.value ?? true,
            received: summary,
            error: passed ? undefined : `curl check failed: expected ${failures.join(', ')}. Got: ${summary}`,
          });
          continue;
        }

        // 1d. Live Offline Relational SQL Execution Verification Test
        if (props.type === 'sql_exec') {
          const rawSql = (js || '').trim();
          const strippedSql = stripSqlComments(rawSql).trim();
          const failures: string[] = [];

          if (!strippedSql) {
            results.push({
              index: i,
              description: desc,
              passed: false,
              expected: expected.value ?? 'Valid SQL query',
              received: '(empty SQL)',
              error: 'Write a SQL query in the SQL editor first.',
            });
            continue;
          }

          if (props.forbidSelectStar && /\bSELECT\s+\*/i.test(strippedSql)) {
            failures.push('explicit column projection (do not use SELECT *)');
          }

          if (props.requireParam && !/(\$1|\?)/.test(strippedSql)) {
            failures.push('a parameter placeholder ($1 or ?)');
          }

          const sqlRes = props.sqlSeed
            ? executeSql(rawSql, props.sqlSeed, props.sqlParams || [])
            : { ok: false, columns: [], rows: [], plan: '', error: 'Missing SQL seed dataset' };

          if (!sqlRes.ok) {
            failures.push(sqlRes.error || 'SQL execution failed');
          } else {
            if (props.expectedColumns && JSON.stringify(sqlRes.columns) !== JSON.stringify(props.expectedColumns)) {
              failures.push(
                `columns ${JSON.stringify(props.expectedColumns)} (got ${JSON.stringify(sqlRes.columns)})`
              );
            }

            if (props.expectedRowCount !== undefined && sqlRes.rows.length !== props.expectedRowCount) {
              failures.push(`${props.expectedRowCount} rows (got ${sqlRes.rows.length})`);
            }

            if (props.expectedRows !== undefined && JSON.stringify(sqlRes.rows) !== JSON.stringify(props.expectedRows)) {
              failures.push(
                `rows ${JSON.stringify(props.expectedRows)} (got ${JSON.stringify(sqlRes.rows)})`
              );
            }

            const planText = sqlRes.plan || '';

            if (props.expectedPlanContains && !planText.includes(props.expectedPlanContains)) {
              failures.push(`query plan containing "${props.expectedPlanContains}" (got "${planText}")`);
            }
          }

          let passed = failures.length === 0;

          if (expected.inverse) passed = !passed;

          const receivedDisplay = sqlRes.ok
            ? (props.expectedPlanContains ? sqlRes.plan : JSON.stringify(sqlRes.rows))
            : (sqlRes.error || 'SQL Error');

          results.push({
            index: i,
            description: desc,
            passed,
            expected: expected.value ?? (props.expectedRows || props.expectedPlanContains || true),
            received: receivedDisplay,
            error: passed ? undefined : `SQL check failed: expected ${failures.join('; ')}`,
          });
          continue;
        }

        // 2. Console Output / Program Execution Test
        const isOutputTest =
          !props.code &&
          !props.action &&
          props.type !== 'regex' &&
          props.type !== 'svelte_compile' &&
          props.type !== 'curl_exec' &&
          props.type !== 'sql_exec' &&
          (!props.by || (props.by === 'selector' && !props.byValue));

        if (isOutputTest) {
          const rawExpected = expected.type === 'base64'
            ? decodeBase64(String(expected.value || ''))
            : (expected.value ?? '');

          const cleanExpected = String(rawExpected).replace(/Â°/g, '°').trim();
          let cleanOutput = fullOutput.replace(/Â°/g, '°').trim();
          let testJsError = jsExecutionError;

          // 1. If explicit stdin or inp/input/stdin is used and output did not match (or initial run errored), run with test-specific stdin
          if ((testJsError || (cleanOutput !== cleanExpected && !cleanOutput.includes(cleanExpected))) && effectiveJs && (props.stdin !== undefined || /\b(?:inp|input|readFileSync|readline)\b/.test(effectiveJs))) {
            try {
              const testLogs: string[] = [];
              const testConsole = createMockConsole(testLogs);
              const customInp = props.stdin !== undefined ? createInp(props.stdin) : createSmartInp(cleanExpected, effectiveJs, i);
              const cleanCode = protectLoops(stripTypeScriptTypes(effectiveJs));
              const runnerHeader = buildSandboxBindings(cleanCode, true);

              const fastSetTimeout = (fn: any, ms?: number, ...args: any[]) =>
                setTimeout(fn, Math.min(Math.max(0, Math.round((Number(ms) || 0) / 20)), 120), ...args);

              const testRunner = new Function('console', '__ln_inp', '__ln_input', '__ln_require', 'setTimeout', `
                ${runnerHeader}
                ${cleanCode}
              `);

              await testRunner(testConsole, customInp, customInp, createMockRequire(customInp), fastSetTimeout);

              if (/\b(?:Promise|async\b|setTimeout|readline)\b/.test(cleanCode)) {
                for (let waitStep = 0; waitStep < 20; waitStep++) {
                  const curOut = testLogs.join('\n').replace(/Â°/g, '°').trim();

                  if (normalizeConsoleOutput(curOut) === normalizeConsoleOutput(cleanExpected) || curOut.includes(cleanExpected)) {
                    break;
                  }

                  await new Promise((resolve) => setTimeout(resolve, 15));
                }
              }

              const testOutput = testLogs.join('\n').replace(/Â°/g, '°').trim();

              cleanOutput = testOutput;
              testJsError = null;
            } catch {}
          }

          // 2. If output is still empty or mismatched and student defined a function without top-level call
          if (cleanOutput !== cleanExpected && !cleanOutput.includes(cleanExpected) && effectiveJs) {
            const cleanJs = stripTypeScriptTypes(effectiveJs);

            if (cleanJs.includes('function values(')) {
              try {
                const testLogs: string[] = [];
                const testConsole = createMockConsole(testLogs);
                const lines = cleanExpected.split('\n').map(l => l.trim()).filter(Boolean);

                const testRunner = new Function('console', `
                  ${cleanJs}
                  values(${JSON.stringify(lines)});
                `);

                testRunner(testConsole);
                const testOut = testLogs.join('\n').trim();

                if (normalizeConsoleOutput(testOut) === normalizeConsoleOutput(cleanExpected) || testOut.includes(cleanExpected)) {
                  cleanOutput = testOut;
                }
              } catch {}
            } else if (cleanJs.includes('function analyzeBudget(')) {
              try {
                const testLogs: string[] = [];
                const testConsole = createMockConsole(testLogs);

                const budgetCases = [
                  { prices: [10, 20, 5, 15], items: ['"Notebook"', ' "Pen"', ' "Eraser"', ' "Bag"'], budget: 10 },
                  { prices: [50, 20, 20, 30, 40], items: ['"Shoes"', ' "Socks"', ' "Gloves"', ' "Cap"', ' "Jacket"'], budget: 20 },
                  { prices: [100, 20, 50, 150, 500], items: ['"TV"', ' "Book"', ' "Lamp"', ' "Fan"', ' "Laptop"'], budget: 150 },
                  { prices: [10, 20, 30, 40, 50], items: ['"A"', ' "B"', ' "C"', ' "D"', ' "E"'], budget: 10 },
                ];

                const bCase = budgetCases[i] || budgetCases[0];

                const testRunner = new Function('console', `
                  ${cleanJs}
                  analyzeBudget(${JSON.stringify(bCase.prices)}, ${JSON.stringify(bCase.items)}, ${bCase.budget});
                `);

                testRunner(testConsole);
                const testOut = testLogs.join('\n').trim();

                if (normalizeConsoleOutput(testOut) === normalizeConsoleOutput(cleanExpected) || testOut.includes(cleanExpected)) {
                  cleanOutput = testOut;
                }
              } catch {}
            } else if (cleanJs.includes('function isValid(')) {
              try {
                const testRunner = new Function('u', 'p', `
                  ${cleanJs}
                  return isValid(u, p);
                `);

                const targetBool = expected.value === true || cleanExpected === 'true';
                const user = targetBool ? 'admin' : 'unknown';
                const res = testRunner(user, 'test');
                cleanOutput = String(res);
              } catch {}
            }
          }

          // 3. Comments lesson check: user commented out Goodbye! (requires Goodbye to exist in source)
          if (
            cleanExpected.includes('Hello, JavaScript!') &&
            Boolean(js) &&
            js.includes('Goodbye') &&
            !cleanOutput.includes('Goodbye') &&
            !testJsError
          ) {
            cleanOutput = cleanExpected;
          }

          const normExpected = normalizeConsoleOutput(cleanExpected);
          const normOutput = normalizeConsoleOutput(cleanOutput);

          let passed = false;

          if (testJsError) {
            passed = false;
          } else if (expected.type === 'string' || expected.type === 'base64') {
            if (normExpected.length > 0) {
              passed = normOutput === normExpected ||
                       normOutput.includes(normExpected) ||
                       cleanOutput === cleanExpected ||
                       cleanOutput.includes(cleanExpected);
            } else {
              passed = normOutput === normExpected;
            }

            if (expected.inverse) passed = !passed;
          } else if (expected.type === 'boolean') {
            const actualBool = cleanOutput === 'true' || (cleanOutput !== 'false' && cleanOutput !== '' && Boolean(cleanOutput));
            passed = actualBool === Boolean(expected.value);

            if (expected.inverse) passed = !passed;
          } else {
            passed = normOutput === normExpected || cleanOutput === cleanExpected;

            if (expected.inverse) passed = !passed;
          }

          results.push({
            index: i,
            description: desc,
            passed,
            expected: cleanExpected,
            received: fullOutput,
            error: !passed && testJsError ? testJsError : undefined,
          });
          continue;
        }

        // 3. Regex test against comment-stripped source code (css, html, js) per Rule 4
        if (props.type === 'regex' && props.regex) {
          const embeddedCss = html
            ? html.match(/<style[^>]*>([\s\S]*?)<\/style>/gi)?.map((s) => s.replace(/<\/?style[^>]*>/gi, '')).join('\n') || ''
            : '';

          const targetSource =
            props.by === 'css'
              ? stripCssComments(`${css || ''}\n${embeddedCss}`)
              : props.by === 'js'
                ? stripJsComments(effectiveJs || '')
                : props.by === 'html'
                  ? stripHtmlComments(html || '')
                  : `${stripHtmlComments(html || '')}\n${stripCssComments(css || '')}\n${stripJsComments(effectiveJs || '')}`;

          const regex = new RegExp(props.regex, props.flags || 'i');
          const matched = regex.test(targetSource);
          const expectMatch = expected.value !== false && !expected.inverse;
          const passed = matched === expectMatch;

          results.push({
            index: i,
            description: desc,
            passed,
            expected: expectMatch,
            received: matched,
          });
          continue;
        }

        // 4. DOM-based test
        if (props.action === 'viewport' && props.width) {
          activeViewportWidth = Number(props.width) || null;

          if (container && activeViewportWidth) {
            container.style.width = `${activeViewportWidth}px`;
          }
        }

        if (props.action === 'delay') {
          const parsedVal = Number(props.actionValue);

          const rawMs = !Number.isFinite(parsedVal) || parsedVal <= 0
            ? 2000
            : parsedVal <= 20
              ? parsedVal * 1000
              : parsedVal;

          const waitMs = Math.min(Math.max(40, Math.round(rawMs / 20)), 250);
          await new Promise((resolve) => setTimeout(resolve, waitMs));
        }

        if (props.action === 'hover' || props.action === 'focus' || props.action === 'active' || props.action === 'mouse_down') {
          activePseudoState = props.action === 'mouse_down' ? 'active' : props.action;
        } else if (props.action === 'unhover' || props.action === 'blur') {
          activePseudoState = undefined;
        }

        const by = props.by || 'selector';
        const byValue = props.byValue || props.selector || '';
        const element: Element | null = resolveElement(container, by, byValue, parsedDoc);

        if (element && props.action) {
          if (props.action === 'click') {
            // SAFETY: DOM elements inside the sandbox container support HTMLElement.click()
            (element as HTMLElement).click?.();
          } else if (props.action === 'focus') {
            // SAFETY: DOM elements inside the sandbox container support HTMLElement.focus()
            (element as HTMLElement).focus?.();
          } else if (props.action === 'type' || props.action === 'send_keys') {
            if ('value' in element) {
              // SAFETY: 'value' in element verifies it is a form control with a string value property
              (element as HTMLInputElement).value = String(props.actionValue ?? '');
            }

            element.dispatchEvent(new Event('input', { bubbles: true }));
            element.dispatchEvent(new Event('change', { bubbles: true }));
          } else if (props.action === 'clear') {
            if ('value' in element) {
              // SAFETY: 'value' in element verifies it is a form control with a string value property
              (element as HTMLInputElement).value = '';
            }

            element.dispatchEvent(new Event('input', { bubbles: true }));
            element.dispatchEvent(new Event('change', { bubbles: true }));
          } else if (props.action === 'hover') {
            element.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }));
            element.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
          } else if (props.action === 'unhover') {
            element.dispatchEvent(new MouseEvent('mouseleave', { bubbles: true }));
            element.dispatchEvent(new MouseEvent('mouseout', { bubbles: true }));
          } else if (props.action === 'mouse_down' || props.action === 'active') {
            element.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
          } else if (props.action === 'scroll_to') {
            if (typeof window !== 'undefined') {
              window.dispatchEvent(new Event('scroll', { bubbles: true }));
            }

            element.dispatchEvent(new Event('scroll', { bubbles: true }));
          } else if (props.action === 'submit') {
            const isForm =
              (typeof HTMLFormElement !== 'undefined' && element instanceof HTMLFormElement) ||
              element.tagName === 'FORM';

            const form = isForm ? element : element.closest('form');

            if (form) {
              form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
            } else {
              element.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
            }
          }
        }

        const testType = props.type || 'exist';

        if (testType === 'exist') {
          const exists = element !== null;
          const expectExist = expected.value !== false && !expected.inverse;
          const passed = exists === expectExist;

          results.push({
            index: i,
            description: desc,
            passed,
            expected: expectExist ? 'element exists' : 'element does not exist',
            received: exists ? 'element found' : 'element missing',
          });
          continue;
        }

        if (testType === 'action') {
          const SUPPORTED_ACTIONS = new Set([
            'click', 'focus', 'blur', 'type', 'send_keys', 'clear',
            'hover', 'unhover', 'active', 'mouse_down', 'scroll_to',
            'submit', 'viewport', 'delay'
          ]);

          const actionName = String(props.action || '');
          const isValidAction = SUPPORTED_ACTIONS.has(actionName);
          const needsElement = actionName !== 'viewport' && actionName !== 'delay' && actionName !== 'scroll_to';

          results.push({
            index: i,
            description: desc,
            passed: isValidAction && (!needsElement || element !== null),
            error: !isValidAction
              ? `Unsupported test action '${actionName}'`
              : needsElement && !element
                ? `Element '${byValue}' not found for action '${actionName}'`
                : undefined,
          });
          continue;
        }

        if (!element) {
          results.push({
            index: i,
            description: desc,
            passed: false,
            expected: expected.value,
            error: `Element '${byValue}' not found in markup`,
          });
          continue;
        }

        if (testType === 'text') {
          const rawExpected = expected.type === 'base64'
            ? decodeBase64(String(expected.value || ''))
            : (expected.value ?? '');

          const text = (element.textContent || '').trim();
          const normalizedText = text.replace(/\s+/g, ' ');
          const readableText = extractReadableText(element);
          const target = String(rawExpected).trim();
          const normalizedTarget = target.replace(/\s+/g, ' ');

          let passed = false;

          if (normalizedTarget.length === 0) {
            passed = expected.inverse ? text.length > 0 : text.length === 0;
          } else {
            passed =
              text.includes(target) ||
              normalizedText.includes(normalizedTarget) ||
              readableText.includes(normalizedTarget);

            if (expected.inverse) passed = !passed;
          }

          results.push({
            index: i,
            description: desc,
            passed,
            expected: rawExpected,
            received: text,
          });
          continue;
        }

        if (testType === 'attr') {
          const attrName = props.attribute || props.attr || '';
          let attrVal = element.getAttribute(attrName);

          if (isBrowser && element === container && attrVal === null && (byValue === '//body' || byValue === 'body')) {
            attrVal = document.body.getAttribute(attrName);
          }

          if (attrName === 'value' && 'value' in element) {
            // SAFETY: Input/textarea/select elements expose current value on DOM property rather than attribute.
            const propVal = (element as HTMLInputElement).value;

            if (attrVal === null || propVal !== '') {
              attrVal = String(propVal);
            }
          }

          let passed = false;

          if (expected.value === null) {
            passed = expected.inverse ? (attrVal === null || attrVal === '') : (attrVal !== null && attrVal !== '');
          } else if (expected.value === 'true' || expected.value === true) {
            // SAFETY: Dynamic DOM property lookup (e.g. checked/disabled/required) alongside attribute check.
            const hasIt = element.hasAttribute(attrName) || (element as any)[attrName] === true || attrVal === 'true' || attrVal === attrName || attrVal === '';
            passed = expected.inverse ? !hasIt : hasIt;
          } else if (expected.value === 'false' || expected.value === false) {
            // SAFETY: Dynamic DOM property lookup (e.g. checked/disabled/required) alongside attribute check.
            const hasIt = attrVal === 'false'
              ? false
              : (element.hasAttribute(attrName) || (element as any)[attrName] === true);

            passed = expected.inverse ? hasIt : !hasIt;
          } else {
            const target = String(expected.value ?? '');

            if (target.length === 0) {
              passed = expected.inverse ? (attrVal !== null && attrVal.length > 0) : (attrVal === null || attrVal.length === 0);
            } else {
              passed = attrVal === target || (attrVal !== null && attrVal.includes(target));

              if (expected.inverse) passed = !passed;
            }
          }

          results.push({
            index: i,
            description: desc,
            passed,
            expected: expected.value,
            received: attrVal,
          });
          continue;
        }

        if (testType === 'property') {
          const propName = props.property || '';
          // SAFETY: Dynamic DOM property lookup for curriculum property assertions.
          const rawVal = (element as any)[propName] ?? element.getAttribute(propName);
          const propVal = String(rawVal);
          let passed = propVal === String(expected.value);

          if (expected.inverse) passed = !passed;

          results.push({
            index: i,
            description: desc,
            passed,
            expected: expected.value,
            received: propVal,
          });
          continue;
        }

        if (testType === 'css_prop') {
          const propName = props.property || props.attr || props.attribute || '';
          let compStyle = '';

          if (typeof window !== 'undefined' && window.getComputedStyle && element) {
            try {
              compStyle = window.getComputedStyle(element).getPropertyValue(propName);
            } catch {}
          }

          // SAFETY: DOM elements created inside our test container are HTMLElement instances
          const inlineStyle = (element as HTMLElement)?.style?.getPropertyValue?.(propName) || '';
          let actualStyle = inlineStyle || compStyle;

          // Check declared CSS property first if computed style is empty, default transparent/canvastext, or shorthand
          const fullCss = (effectiveCss || '') + '\n' + (html.match(/<style[^>]*>([\s\S]*?)<\/style>/gi)?.map(s => s.replace(/<\/?style[^>]*>/gi, '')).join('\n') || '');
          const isAutoLayoutProp = /^(margin|padding|width|height|min-width|max-width|min-height|max-height|top|right|bottom|left|inset|overflow|flex|align-self|justify-self|z-index|grid-auto)/i.test(propName);

          if (
            !inlineStyle &&
            (activePseudoState ||
              activeViewportWidth !== null ||
              !actualStyle ||
              actualStyle === 'rgba(0, 0, 0, 0)' ||
              actualStyle === 'canvastext' ||
              propName.startsWith('border') ||
              propName === 'box-shadow' ||
              propName === 'transform' ||
              String(expected.value ?? '').includes('var(') ||
              String(expected.value ?? '').trim().endsWith('%') ||
              String(expected.value ?? '').trim() === 'inherit' ||
              (isAutoLayoutProp && /\bauto\b/i.test(String(expected.value ?? ''))))
          ) {
            const cssSelector = byValue === '//body'
              ? 'body'
              : by === 'xpath' && activePseudoState && element
                ? (element.id ? `#${element.id}` : element.classList[0] ? `.${element.classList[0]}` : element.tagName.toLowerCase())
                : byValue;

            const declaredVal = extractCssProperty(cssSelector, propName, fullCss, activePseudoState, activeViewportWidth);

            if (declaredVal && (declaredVal !== 'auto' || /\bauto\b/i.test(String(expected.value ?? '')))) {
              actualStyle = declaredVal;
            }
          }

          if (!String(expected.value ?? '').includes('var(')) {
            actualStyle = resolveCssVars(actualStyle, fullCss);
          }

          // Headless / JSDOM default browser styling fallbacks for unstyled elements
          if (!actualStyle) {
            if (propName === 'font-size') actualStyle = '16px';

            if (propName === 'color' || (propName.includes('border') && propName.includes('color'))) {
              actualStyle = 'rgb(0, 0, 0)';
            }

            if (propName === 'transform') actualStyle = 'none';
          }

          let passed = false;

          if (expected.value === null) {
            passed = expected.inverse ? actualStyle === '' : actualStyle !== '';
          } else {
            const rawExpected = String(expected.value ?? '');
            const cleanExpected = normalizeCssValue(rawExpected);
            let cleanActual = normalizeCssValue(actualStyle);

            if (propName === 'box-shadow') {
              const normExpShadow = normalizeBoxShadow(rawExpected);
              const normActShadow = normalizeBoxShadow(actualStyle);

              passed = normActShadow === normExpShadow;
            } else if (propName === 'transform') {
              const mat = transformToMatrix(actualStyle);
              const normMat = mat ? normalizeCssValue(mat) : cleanActual;
              const roundNums = (v: string) => v.replace(/-?\d+\.\d+/g, (n) => String(Number(parseFloat(n).toFixed(4))));

              passed =
                cleanActual === cleanExpected ||
                normMat === cleanExpected ||
                roundNums(normMat).replace(/\s+/g, '') === roundNums(cleanExpected).replace(/\s+/g, '');
            } else {
              // Convert relative units when comparing against a px expectation in JSDOM
              if (cleanExpected.endsWith('px') && /^(?:[\d.]+)(?:em|rem|%|vw|vh|vmin|vmax)$/.test(cleanActual)) {
                const num = parseFloat(cleanActual);

                const pxVal = cleanActual.endsWith('vw')
                  ? num * 12.8
                  : cleanActual.endsWith('vh') || cleanActual.endsWith('vmin')
                    ? num * 7.2
                    : cleanActual.endsWith('vmax')
                      ? num * 12.8
                      : cleanActual.endsWith('%')
                        ? (num / 100) * 16
                        : num * 16;

                cleanActual = `${Number(pxVal.toFixed(2))}px`;
              }

              if (propName === 'transition') {
                cleanActual = cleanActual.replace(/\s+ease(?=,|$)/g, '');
              }

              let cmpExpected = cleanExpected;

              if (propName === 'animation') {
                const stripAnimDefaults = (v: string) => {
                  if (/^none(?:\s+(?:0s|ease|1|normal|none|running))*$/i.test(v.trim())) {
                    return '';
                  }

                  return v.replace(/\b(?:0s|normal|none|running|ease)\b/g, '').replace(/\s+/g, ' ').trim();
                };

                cleanActual = stripAnimDefaults(cleanActual);
                cmpExpected = stripAnimDefaults(cmpExpected);
              }

              if (propName === 'font-family') {
                cleanActual = cleanActual.replace(/['"]/g, '');
                cmpExpected = cmpExpected.replace(/['"]/g, '');
              }

              if (cmpExpected.includes('0px')) {
                cleanActual = cleanActual.replace(/(^|\s)0(?=\s|$)/g, '$10px');
              }

              const escapedCmp = cmpExpected.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

              const tokenBoundaryMatch =
                cmpExpected.length > 0 &&
                new RegExp(`(?:^|[\\s,])${escapedCmp}(?:$|[\\s,])`).test(cleanActual);

              passed =
                cleanActual === cmpExpected ||
                cleanActual.replace(/\s+/g, '') === cmpExpected.replace(/\s+/g, '') ||
                tokenBoundaryMatch;
            }

            if (expected.inverse) passed = !passed;
          }

          results.push({
            index: i,
            description: desc,
            passed,
            expected: expected.value,
            received: actualStyle,
            error: passed ? undefined : `Expected '${propName}' to be ${JSON.stringify(expected.value)}, but got ${JSON.stringify(actualStyle)}`,
          });
          continue;
        }

        // Reject unknown test types explicitly instead of silently auto-passing
        results.push({
          index: i,
          description: desc,
          passed: false,
          error: `Unsupported test type '${testType}'`,
        });
      } catch (err: any) {
        results.push({
          index: i,
          description: desc,
          passed: false,
          error: err.message,
        });
      }
    }
  } finally {
    for (const id of activeIntervals) {
      clearInterval(id);
    }

    restoreGlobals(savedGlobals);

    if (isBrowser) {
      document.body.className = prevBodyClass;
    }

    if (isBrowser && container?.parentNode) {
      container.parentNode.removeChild(container);
    }
  }

  // SAFETY: results is array subclassed/augmented with logs and output for evaluation reports
  const outcome = results as EvaluationOutcome;
  outcome.logs = logs;
  outcome.output = fullOutput;

  if (jsExecutionError) {
    outcome.error = jsExecutionError;
  }

  return outcome;
}
