import { parseCookiesString, parseCurlCommand } from './parser';
import { base64Encode, createOfflineContainerState, simulateEndpoint } from './server';
import type {
  CookieMap,
  CurlExecutionResult,
  CurlHop,
  OfflineContainerState,
  ParsedCurlCommand
} from './types';

function formatVerboseTrace(hops: CurlHop[]): string[] {
  const lines: string[] = [];

  for (const hop of hops) {
    lines.push(`* Host ${hop.host} resolved (offline mock)`);

    if (hop.protocol === 'https:') {
      lines.push(`* TLSv1.3 (OUT), TLS handshake, Client hello`);
      lines.push(`* TLSv1.3 (IN), TLS handshake, Server hello + Certificate verified`);
    }

    lines.push(`> ${hop.method} ${hop.path} HTTP/2`);
    lines.push(`> Host: ${hop.host}`);

    for (const [k, v] of Object.entries(hop.requestHeaders)) {
      lines.push(`> ${k}: ${v}`);
    }

    lines.push(`>`);
    lines.push(`< HTTP/2 ${hop.status} ${hop.statusText}`);

    for (const [k, v] of Object.entries(hop.responseHeaders)) {
      lines.push(`< ${k}: ${v}`);
    }

    lines.push(`<`);
  }

  return lines;
}

function renderWriteOutTemplate(template: string, finalHop: CurlHop, hopsCount: number): string {
  const totalSec = Math.max(0.015, finalHop.durationMs / 1000);
  const dnsSec = Math.min(0.006, totalSec * 0.15);
  const connectSec = dnsSec + Math.min(0.008, totalSec * 0.2);
  const tlsSec = finalHop.protocol === 'https:' ? connectSec + Math.min(0.014, totalSec * 0.3) : connectSec;
  const ttfbSec = Math.max(tlsSec + 0.004, totalSec * 0.88);

  return template
    .replace(/\\n/g, '\n')
    .replace(/%\{http_code\}/g, String(finalHop.status))
    .replace(/%\{content_type\}/g, finalHop.responseHeaders['content-type'] || '')
    .replace(/%\{size_download\}/g, String(finalHop.responseBody.length))
    .replace(/%\{url_effective\}/g, finalHop.url)
    .replace(/%\{num_redirects\}/g, String(Math.max(0, hopsCount - 1)))
    .replace(/%\{time_namelookup\}/g, dnsSec.toFixed(3))
    .replace(/%\{time_connect\}/g, connectSec.toFixed(3))
    .replace(/%\{time_appconnect\}/g, tlsSec.toFixed(3))
    .replace(/%\{time_starttransfer\}/g, ttfbSec.toFixed(3))
    .replace(/%\{time_total\}/g, totalSec.toFixed(3));
}

export function executeCurl(
  rawCommand: string,
  initialCookies: CookieMap = {},
  containerState?: OfflineContainerState
): CurlExecutionResult {
  const cookies = { ...initialCookies };
  const container = containerState ?? createOfflineContainerState();

  let parsed: ParsedCurlCommand;

  try {
    parsed = parseCurlCommand(rawCommand);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);

    return {
      ok: false,
      exitCode: 2,
      parsed: {
        raw: rawCommand,
        method: 'GET',
        url: '',
        headers: {},
        body: null,
        includeHeaders: false,
        headOnly: false,
        verbose: false,
        followRedirects: false,
        failOnError: false,
        silent: false,
        showError: false,
        writeOut: null,
        outputFile: null,
        cookieSend: null,
        cookieJar: null,
        basicAuth: null
      },
      hops: [],
      finalHop: null,
      stdout: '',
      stderr: `curl: ${msg}`,
      cookies
    };
  }

  const hops: CurlHop[] = [];
  let currentUrlStr = parsed.url;
  let currentMethod = parsed.method;
  const maxRedirects = 5;

  for (let hopIdx = 0; hopIdx <= maxRedirects; hopIdx++) {
    let urlObj: URL;

    try {
      urlObj = new URL(currentUrlStr);
    } catch {
      return {
        ok: false,
        exitCode: 3,
        parsed,
        hops,
        finalHop: null,
        stdout: '',
        stderr: `curl: (3) URL rejected: Malformed input '${currentUrlStr}'`,
        cookies
      };
    }

    const headerMap = new Map<string, string>([
      ['User-Agent', 'curl/8.10.1 (WebLove Offline)'],
      ['Accept', '*/*'],
      ...Object.entries(parsed.headers)
    ]);

    const hasHeader = (name: string) =>
      [...headerMap.keys()].some((k) => k.toLowerCase() === name.toLowerCase());

    if (parsed.basicAuth && !hasHeader('authorization')) {
      headerMap.set('Authorization', `Basic ${base64Encode(parsed.basicAuth)}`);
    }

    if (parsed.body !== null && !hasHeader('content-type')) {
      headerMap.set('Content-Type', 'application/x-www-form-urlencoded');
    }

    const mergedCookies = { ...cookies };

    if (parsed.cookieSend && parsed.cookieSend.includes('=')) {
      Object.assign(mergedCookies, parseCookiesString(parsed.cookieSend));
    }

    const cookiePairs = Object.entries(mergedCookies).map(([k, v]) => `${k}=${v}`);

    if (cookiePairs.length > 0 && !hasHeader('cookie')) {
      headerMap.set('Cookie', cookiePairs.join('; '));
    }

    const reqHeaders = Object.fromEntries(headerMap);
    const response = simulateEndpoint(currentMethod, urlObj, reqHeaders, parsed.body, cookies, container);

    const hop: CurlHop = {
      method: currentMethod,
      url: urlObj.toString(),
      host: urlObj.host,
      path: `${urlObj.pathname}${urlObj.search}`,
      protocol: urlObj.protocol,
      requestHeaders: reqHeaders,
      requestBody: parsed.body,
      ...response
    };

    hops.push(hop);

    if (
      parsed.followRedirects &&
      (hop.status === 301 || hop.status === 302 || hop.status === 307 || hop.status === 308) &&
      hop.responseHeaders.location
    ) {
      currentUrlStr = new URL(hop.responseHeaders.location, urlObj.origin).toString();

      if (hop.status === 301 || hop.status === 302) {
        currentMethod = 'GET';
      }

      continue;
    }

    break;
  }

  const finalHop = hops[hops.length - 1] ?? null;
  const stderrLines: string[] = parsed.verbose ? formatVerboseTrace(hops) : [];
  const stdoutParts: string[] = [];

  let exitCode = 0;

  if (finalHop && parsed.failOnError && finalHop.status >= 400) {
    exitCode = 22;
    stderrLines.push(`curl: (22) The requested URL returned error: ${finalHop.status} ${finalHop.statusText}`);
  } else if (finalHop) {
    if (parsed.includeHeaders || parsed.headOnly) {
      const headerBlock = [
        `HTTP/2 ${finalHop.status} ${finalHop.statusText}`,
        ...Object.entries(finalHop.responseHeaders).map(([k, v]) => `${k}: ${v}`)
      ].join('\n');

      stdoutParts.push(headerBlock);
    }

    if (!parsed.headOnly && !parsed.outputFile && finalHop.responseBody) {
      stdoutParts.push(finalHop.responseBody);
    }
  }

  let stdout = stdoutParts.join('\n\n');

  if (finalHop && parsed.writeOut) {
    const renderedWriteOut = renderWriteOutTemplate(parsed.writeOut, finalHop, hops.length);
    stdout = stdout ? `${stdout}\n${renderedWriteOut}` : renderedWriteOut;
  }

  return {
    ok: exitCode === 0,
    exitCode,
    parsed,
    hops,
    finalHop,
    stdout,
    stderr: stderrLines.join('\n'),
    cookies
  };
}
