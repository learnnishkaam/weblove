import type { LessonTest } from '../curriculum';
import { protectLoops } from '../loopProtector';
import { executeCurl, createOfflineContainerState } from '../../features/curl-sandbox';
import { runAsyncSandboxedCode } from './sandbox';
import { stripTypeScriptTypes } from './text';
import type { TestResult } from './types';

export interface CurlExecTestInput {
  index: number;
  description: string;
  effectiveJs: string;
  props: NonNullable<LessonTest['properties']>;
  expected: NonNullable<LessonTest['expected']>;
}

/**
 * Evaluates a `curl_exec` lesson test against the offline HTTP/2 curl container.
 */
export async function evaluateCurlExecTest(input: CurlExecTestInput): Promise<TestResult> {
  const { index, description, effectiveJs, props, expected } = input;
  let cmd = (effectiveJs || '').trim();

  if (props.commandCode) {
    try {
      const cleanJs = protectLoops(stripTypeScriptTypes(effectiveJs || ''));
      const evaluated = await runAsyncSandboxedCode(cleanJs, `${cleanJs}\nreturn (${props.commandCode});`);

      cmd = String(evaluated ?? '').trim();
    } catch (e: unknown) {
      const errMsg = e instanceof Error ? e.message : 'Command evaluation failed';

      return {
        index,
        description,
        passed: false,
        expected: expected.value ?? true,
        received: errMsg,
        error: errMsg
      };
    }
  }

  if (!cmd) {
    return {
      index,
      description,
      passed: false,
      expected: expected.value ?? 'curl command',
      received: '(empty command)',
      error: 'No curl command was returned to execute.'
    };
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

  return {
    index,
    description,
    passed,
    expected: expected.value ?? true,
    received: summary,
    error: passed ? undefined : `curl check failed: expected ${failures.join(', ')}. Got: ${summary}`
  };
}
