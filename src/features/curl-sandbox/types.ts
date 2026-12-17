export interface ParsedCurlCommand {
  raw: string;
  method: string;
  url: string;
  headers: Record<string, string>;
  body: string | null;
  includeHeaders: boolean;
  headOnly: boolean;
  verbose: boolean;
  followRedirects: boolean;
  failOnError: boolean;
  silent: boolean;
  showError: boolean;
  writeOut: string | null;
  outputFile: string | null;
  cookieSend: string | null;
  cookieJar: string | null;
  basicAuth: string | null;
}

export interface CurlHop {
  method: string;
  url: string;
  host: string;
  path: string;
  protocol: string;
  requestHeaders: Record<string, string>;
  requestBody: string | null;
  status: number;
  statusText: string;
  responseHeaders: Record<string, string>;
  responseBody: string;
  durationMs: number;
  gateNote?: string;
  gateTone?: 'ok' | 'warn' | 'danger' | 'info';
}

export interface OfflineTaskRecord {
  id: number;
  title: string;
  done: boolean;
}

export interface OfflineSessionRecord {
  sessionId: string;
  user: string;
  role: string;
  accessToken: string;
  refreshToken: string;
  revoked: boolean;
}

export interface OfflineContainerState {
  containerId: string;
  tasks: OfflineTaskRecord[];
  nextTaskId: number;
  sessions: Record<string, OfflineSessionRecord>;
  activeSessionId: string | null;
  requestCount: number;
}

export interface CurlExecutionResult {
  ok: boolean;
  exitCode: number;
  parsed: ParsedCurlCommand;
  hops: CurlHop[];
  finalHop: CurlHop | null;
  stdout: string;
  stderr: string;
  cookies: Record<string, string>;
}

export type JsonPrimitive = string | number | boolean | null;

export type JsonValue = JsonPrimitive | JsonValue[] | { [key: string]: JsonValue };

export type HeaderMap = Record<string, string>;

export type CookieMap = Record<string, string>;
