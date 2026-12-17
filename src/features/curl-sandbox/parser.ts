import type { CookieMap, ParsedCurlCommand } from './types';

export function tokenizeShellArgs(command: string): string[] {
  const tokens: string[] = [];
  let current = '';
  let quote: '"' | "'" | null = null;
  let escaping = false;

  for (let i = 0; i < command.length; i++) {
    const ch = command[i];

    if (escaping) {
      current += ch;
      escaping = false;
      continue;
    }

    if (ch === '\\' && quote !== "'") {
      if (command[i + 1] === '\n') {
        i += 1;
        continue;
      }

      escaping = true;
      continue;
    }

    if (quote) {
      if (ch === quote) {
        quote = null;
      } else {
        current += ch;
      }

      continue;
    }

    if (ch === '"' || ch === "'") {
      quote = ch;
      continue;
    }

    if (/\s/.test(ch)) {
      if (current.length > 0) {
        tokens.push(current);
        current = '';
      }

      continue;
    }

    current += ch;
  }

  if (current.length > 0) {
    tokens.push(current);
  }

  return tokens;
}

export function parseCurlCommand(rawCommand: string): ParsedCurlCommand {
  const tokens = tokenizeShellArgs(rawCommand.trim());

  if (tokens.length === 0) {
    throw new Error('Empty command. Start with: curl https://api.haydermuhib.me/health');
  }

  const startIdx = tokens[0].toLowerCase() === 'curl' ? 1 : 0;

  let method: string | null = null;
  let url = '';
  const headers: Record<string, string> = {};
  let body: string | null = null;
  let includeHeaders = false;
  let headOnly = false;
  let verbose = false;
  let followRedirects = false;
  let failOnError = false;
  let silent = false;
  let showError = false;
  let writeOut: string | null = null;
  let outputFile: string | null = null;
  let cookieSend: string | null = null;
  let cookieJar: string | null = null;
  let basicAuth: string | null = null;

  for (let i = startIdx; i < tokens.length; i++) {
    const tok = tokens[i];

    const nextVal = (): string => {
      if (i + 1 >= tokens.length) {
        throw new Error(`Option ${tok} requires an argument`);
      }

      i += 1;

      return tokens[i];
    };

    if (tok === '-X' || tok === '--request') {
      method = nextVal().toUpperCase();
    } else if (tok === '-H' || tok === '--header') {
      const hdr = nextVal();
      const colonIdx = hdr.indexOf(':');

      if (colonIdx > 0) {
        const key = hdr.slice(0, colonIdx).trim();
        const val = hdr.slice(colonIdx + 1).trim();
        headers[key] = val;
      }
    } else if (tok === '-d' || tok === '--data' || tok === '--data-raw' || tok === '--data-binary') {
      body = nextVal();
    } else if (tok === '-u' || tok === '--user') {
      basicAuth = nextVal();
    } else if (tok === '-b' || tok === '--cookie') {
      cookieSend = nextVal();
    } else if (tok === '-c' || tok === '--cookie-jar') {
      cookieJar = nextVal();
    } else if (tok === '-w' || tok === '--write-out') {
      writeOut = nextVal();
    } else if (tok === '-o' || tok === '--output') {
      outputFile = nextVal();
    } else if (tok === '-i' || tok === '--include') {
      includeHeaders = true;
    } else if (tok === '-I' || tok === '--head') {
      headOnly = true;
      method = 'HEAD';
    } else if (tok === '-v' || tok === '--verbose') {
      verbose = true;
    } else if (tok === '-L' || tok === '--location') {
      followRedirects = true;
    } else if (tok === '-f' || tok === '--fail') {
      failOnError = true;
    } else if (tok === '-s' || tok === '--silent') {
      silent = true;
    } else if (tok === '-S' || tok === '--show-error') {
      showError = true;
    } else if (/^-[iIvLfsS]+$/.test(tok)) {
      const flags = tok.slice(1);

      if (flags.includes('i')) includeHeaders = true;

      if (flags.includes('I')) {
        headOnly = true;
        method = 'HEAD';
      }

      if (flags.includes('v')) verbose = true;

      if (flags.includes('L')) followRedirects = true;

      if (flags.includes('f')) failOnError = true;

      if (flags.includes('s')) silent = true;

      if (flags.includes('S')) showError = true;
    } else if (!tok.startsWith('-')) {
      url = tok;
    }
  }

  if (!url) {
    throw new Error('Missing URL. Example: curl -i https://api.haydermuhib.me/health');
  }

  const normalizedUrl = /^https?:\/\//i.test(url) ? url : `https://${url}`;
  const resolvedMethod = method ?? (body !== null ? 'POST' : 'GET');

  return {
    raw: rawCommand.trim(),
    method: resolvedMethod,
    url: normalizedUrl,
    headers,
    body,
    includeHeaders,
    headOnly,
    verbose,
    followRedirects,
    failOnError,
    silent,
    showError,
    writeOut,
    outputFile,
    cookieSend,
    cookieJar,
    basicAuth
  };
}

export function parseCookiesString(raw: string): CookieMap {
  const out: CookieMap = {};

  for (const part of raw.split(';')) {
    const idx = part.indexOf('=');

    if (idx > 0) {
      out[part.slice(0, idx).trim()] = part.slice(idx + 1).trim();
    }
  }

  return out;
}

export function buildCurlFromRequest(req: {
  method?: string;
  url: string;
  headers?: Record<string, string>;
  body?: string | null;
}): string {
  const method = (req.method || 'GET').toUpperCase();
  const parts = ['curl'];

  if (method !== 'GET') {
    parts.push('-X', method);
  }

  parts.push(`'${req.url}'`);

  for (const [key, value] of Object.entries(req.headers || {})) {
    parts.push('-H', `'${key}: ${value}'`);
  }

  if (req.body) {
    parts.push('-d', `'${req.body.replace(/'/g, "'\\''")}'`);
  }

  return parts.join(' ');
}
