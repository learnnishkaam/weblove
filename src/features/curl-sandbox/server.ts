import type {
  CookieMap,
  CurlHop,
  HeaderMap,
  JsonValue,
  OfflineContainerState,
  OfflineTaskRecord
} from './types';

export type SimulatedResponse = Omit<
  CurlHop,
  'method' | 'url' | 'host' | 'path' | 'protocol' | 'requestHeaders' | 'requestBody'
>;

const DEMO_SESSION_ID = 'wl_sess_9f82a1';
const DEMO_ACCESS_TOKEN = 'demo-token';
const DEMO_REFRESHED_TOKEN = 'demo-token-refreshed';
const DEMO_REFRESH_TOKEN = 'wl_ref_77b4';

const STATUS_TEXTS = new Map<number, string>([
  [200, 'OK'],
  [201, 'Created'],
  [204, 'No Content'],
  [301, 'Moved Permanently'],
  [302, 'Found'],
  [304, 'Not Modified'],
  [307, 'Temporary Redirect'],
  [308, 'Permanent Redirect'],
  [400, 'Bad Request'],
  [401, 'Unauthorized'],
  [403, 'Forbidden'],
  [404, 'Not Found'],
  [405, 'Method Not Allowed'],
  [415, 'Unsupported Media Type'],
  [422, 'Unprocessable Entity'],
  [429, 'Too Many Requests'],
  [500, 'Internal Server Error'],
  [502, 'Bad Gateway'],
  [503, 'Service Unavailable'],
  [504, 'Gateway Timeout']
]);

interface RouteContext {
  baseHeaders: HeaderMap;
  jsonResp: (
    status: number,
    data: JsonValue,
    extraHeaders?: HeaderMap,
    gateNote?: string,
    gateTone?: 'ok' | 'warn' | 'danger' | 'info'
  ) => SimulatedResponse;
}

export function base64Encode(text: string): string {
  if (globalThis.btoa) {
    return globalThis.btoa(text);
  }

  return Buffer.from(text, 'utf8').toString('base64');
}

export function createOfflineContainerState(): OfflineContainerState {
  return {
    containerId: 'weblove-local-01',
    tasks: [
      { id: 101, title: 'Inspect Network Waterfall', done: true },
      { id: 102, title: 'Test POST with curl -d', done: false }
    ],
    nextTaskId: 103,
    sessions: {},
    activeSessionId: null,
    requestCount: 0
  };
}

export function isLocalOfflineHost(hostname: string): boolean {
  const host = hostname.toLowerCase();

  return (
    host === 'api.haydermuhib.me' ||
    host === 'haydermuhib.me' ||
    host.endsWith('.haydermuhib.me') ||
    host === 'localhost' ||
    host === '127.0.0.1'
  );
}

function getHeaderCI(headers: Record<string, string>, name: string): string | undefined {
  const lower = name.toLowerCase();

  for (const [k, v] of Object.entries(headers)) {
    if (k.toLowerCase() === lower) return v;
  }

  return undefined;
}

function handleStaticRoute(
  pathname: string,
  method: string,
  parsedUrl: URL,
  reqHeaders: HeaderMap,
  ctx: RouteContext
): SimulatedResponse | null {
  const { baseHeaders, jsonResp } = ctx;

  if (pathname === '/health' || pathname === '/') {
    return jsonResp(
      200,
      { status: 'ok', service: 'weblove-api', version: '2.0.0', offline: true },
      { 'cache-control': 'no-cache' },
      'Health endpoint returned 200 OK',
      'ok'
    );
  }

  if (pathname === '/redirect') {
    return {
      status: 301,
      statusText: 'Moved Permanently',
      responseHeaders: {
        ...baseHeaders,
        location: `${parsedUrl.origin}/health`,
        'content-type': 'text/plain; charset=utf-8'
      },
      responseBody: `Moved Permanently. Redirecting to ${parsedUrl.origin}/health`,
      durationMs: 12,
      gateNote: '301 Redirect → use -L to follow Location',
      gateTone: 'warn'
    };
  }

  if (pathname === '/cors') {
    const origin = getHeaderCI(reqHeaders, 'origin') || '';
    const allowedOrigin = origin === 'https://haydermuhib.me' ? origin : 'https://haydermuhib.me';

    if (method === 'OPTIONS') {
      const reqMethod = getHeaderCI(reqHeaders, 'access-control-request-method') || 'GET';

      return {
        status: 204,
        statusText: 'No Content',
        responseHeaders: {
          ...baseHeaders,
          'access-control-allow-origin': allowedOrigin,
          'access-control-allow-methods': 'GET, POST, PUT, DELETE, OPTIONS',
          'access-control-allow-headers': 'Content-Type, Authorization',
          'access-control-max-age': '86400',
          vary: 'Origin'
        },
        responseBody: '',
        durationMs: 9,
        gateNote: `CORS Preflight approved for ${reqMethod}`,
        gateTone: 'ok'
      };
    }

    return jsonResp(
      200,
      { cors: true, allowedOrigin, receivedOrigin: origin || null },
      { 'access-control-allow-origin': allowedOrigin, vary: 'Origin' },
      'CORS header matched Origin',
      'ok'
    );
  }

  if (pathname === '/users') {
    const etag = '"users-v1-a8f3"';
    const ifNoneMatch = getHeaderCI(reqHeaders, 'if-none-match');

    if (method === 'GET' && ifNoneMatch === etag) {
      return {
        status: 304,
        statusText: 'Not Modified',
        responseHeaders: {
          ...baseHeaders,
          etag,
          'cache-control': 'public, max-age=60'
        },
        responseBody: '',
        durationMs: 7,
        gateNote: 'ETag matched → 304 Not Modified (0-byte body)',
        gateTone: 'ok'
      };
    }

    return jsonResp(
      200,
      {
        users: [
          { id: 1, name: 'Amina', role: 'engineer' },
          { id: 2, name: 'Karan', role: 'security' }
        ]
      },
      { etag, 'cache-control': 'public, max-age=60' },
      'Served user list with ETag',
      'ok'
    );
  }

  if (pathname === '/website') {
    return {
      status: 200,
      statusText: 'OK',
      responseHeaders: {
        ...baseHeaders,
        'content-type': 'text/html; charset=utf-8',
        'content-encoding': 'br',
        'cache-control': 'public, max-age=300',
        'strict-transport-security': 'max-age=31536000; includeSubDomains; preload',
        'content-security-policy': "default-src 'self'",
        'x-content-type-options': 'nosniff',
        'x-frame-options': 'DENY',
        'x-request-id': 'req_web_84a2'
      },
      responseBody:
        '<!doctype html><html lang="en"><head><title>WebLove Docs</title></head><body><h1>200 OK: Website HTML Response</h1></body></html>',
      durationMs: 42,
      gateNote: 'Website HTML response (200 OK · Brotli + HSTS + CSP)',
      gateTone: 'ok'
    };
  }

  if (pathname === '/status/500') {
    return jsonResp(
      500,
      { error: 'Internal Server Error', requestId: 'req_err_5009' },
      { 'x-request-id': 'req_err_5009' },
      '500 Internal Server Error: check logs with X-Request-Id',
      'danger'
    );
  }

  if (pathname === '/status/502') {
    return {
      status: 502,
      statusText: 'Bad Gateway',
      responseHeaders: {
        ...baseHeaders,
        server: 'nginx/1.26',
        'content-type': 'text/html; charset=utf-8'
      },
      responseBody:
        '<html><head><title>502 Bad Gateway</title></head><body><h1>502 Bad Gateway</h1><p>Upstream app server closed connection.</p></body></html>',
      durationMs: 31,
      gateNote: '502 Bad Gateway (HTML error page from reverse proxy: not JSON!)',
      gateTone: 'danger'
    };
  }

  if (pathname === '/status/503') {
    return jsonResp(
      503,
      { error: 'Service Unavailable', retryAfterSeconds: 15 },
      { 'retry-after': '15' },
      '503 Service Unavailable: honor Retry-After: 15s',
      'warn'
    );
  }

  if (pathname === '/status/504') {
    return jsonResp(
      504,
      { error: 'Gateway Timeout', upstreamTimeoutMs: 30000 },
      {},
      '504 Gateway Timeout: upstream server hung past proxy deadline',
      'danger'
    );
  }

  if (pathname === '/rate-limit') {
    return jsonResp(
      429,
      { error: 'Too Many Requests', retryAfterSeconds: 30 },
      {
        'retry-after': '30',
        'x-ratelimit-limit': '60',
        'x-ratelimit-remaining': '0'
      },
      '429 Rate Limit exceeded (Retry-After: 30s)',
      'warn'
    );
  }

  return null;
}

function handleTasksRoute(
  pathname: string,
  method: string,
  reqHeaders: HeaderMap,
  reqBody: string | null,
  container: OfflineContainerState,
  ctx: RouteContext
): SimulatedResponse | null {
  const { baseHeaders, jsonResp } = ctx;

  if (pathname === '/tasks') {
    if (method === 'GET' || method === 'HEAD') {
      return jsonResp(
        200,
        {
          tasks: container.tasks.map((t) => ({ id: t.id, title: t.title, done: t.done })),
          count: container.tasks.length
        },
        {},
        `Listed ${container.tasks.length} tasks from offline container DB`,
        'ok'
      );
    }

    if (method === 'POST') {
      const contentType = getHeaderCI(reqHeaders, 'content-type') || '';

      if (!reqBody) {
        return jsonResp(
          400,
          { error: 'Missing request body. Pass JSON with -d \'{"title":"..."}\'' },
          {},
          'Rejected empty POST body (400)',
          'danger'
        );
      }

      try {
        const parsedBody: { title?: string; done?: boolean } = JSON.parse(reqBody);
        const newId = container.nextTaskId;
        container.nextTaskId += 1;

        const rawTitle = parsedBody?.title ? String(parsedBody.title).trim() : '';

        const createdTask: OfflineTaskRecord = {
          id: newId,
          title: rawTitle || `Task #${newId}`,
          done: Boolean(parsedBody?.done)
        };

        container.tasks = [...container.tasks, createdTask];

        return jsonResp(
          201,
          {
            id: createdTask.id,
            title: createdTask.title,
            done: createdTask.done,
            created: true,
            receivedContentType: contentType || 'application/x-www-form-urlencoded'
          },
          { location: `/tasks/${createdTask.id}` },
          `Created task #${createdTask.id} in offline container DB (201 Created)`,
          'ok'
        );
      } catch {
        return jsonResp(
          400,
          { error: 'Invalid JSON body. Ensure quotes are valid JSON.' },
          {},
          'Invalid JSON payload (400)',
          'danger'
        );
      }
    }

    return jsonResp(405, { error: `Method ${method} not allowed on /tasks` }, { allow: 'GET, POST' }, '405 Method Not Allowed', 'danger');
  }

  const taskMatch = pathname.match(/^\/tasks\/(\d+)$/);

  if (!taskMatch) return null;

  const taskId = Number(taskMatch[1]);
  const existingIdx = container.tasks.findIndex((t) => t.id === taskId);

  if (existingIdx === -1) {
    return jsonResp(
      404,
      { error: `Task #${taskId} not found in container DB` },
      {},
      `404 Task #${taskId} not found`,
      'danger'
    );
  }

  const existing = container.tasks[existingIdx];

  if (method === 'GET' || method === 'HEAD') {
    return jsonResp(
      200,
      { id: existing.id, title: existing.title, done: existing.done },
      {},
      `Fetched task #${taskId}`,
      'ok'
    );
  }

  if (method === 'PUT' || method === 'PATCH') {
    let updates: Record<string, JsonValue> = {};

    if (reqBody) {
      try {
        const parsedObj: Record<string, JsonValue> = JSON.parse(reqBody);

        if (parsedObj && !Array.isArray(parsedObj)) {
          updates = parsedObj;
        }
      } catch {
        return jsonResp(400, { error: 'Invalid JSON payload' }, {}, 'Invalid JSON body', 'danger');
      }
    }

    const nextTask: OfflineTaskRecord = {
      id: existing.id,
      title: updates.title !== undefined && updates.title !== null ? String(updates.title) : existing.title,
      done: updates.done !== undefined ? Boolean(updates.done) : existing.done
    };

    container.tasks = container.tasks.map((t, idx) => (idx === existingIdx ? nextTask : t));

    return jsonResp(
      200,
      { id: nextTask.id, title: nextTask.title, done: nextTask.done, updated: true, method, changes: updates },
      {},
      `${method} updated task #${taskId} in container DB`,
      'ok'
    );
  }

  if (method === 'DELETE') {
    container.tasks = container.tasks.filter((t) => t.id !== taskId);

    return {
      status: 204,
      statusText: 'No Content',
      responseHeaders: { ...baseHeaders },
      responseBody: '',
      durationMs: 14,
      gateNote: `Deleted task #${taskId} from container DB (204 No Content)`,
      gateTone: 'ok'
    };
  }

  return null;
}

function handleAuthRoute(
  pathname: string,
  method: string,
  reqHeaders: HeaderMap,
  reqBody: string | null,
  cookieStore: CookieMap,
  container: OfflineContainerState,
  ctx: RouteContext
): SimulatedResponse | null {
  const { jsonResp } = ctx;

  if (pathname === '/auth/login') {
    if (method !== 'POST') {
      return jsonResp(405, { error: 'Use POST /auth/login' }, { allow: 'POST' }, '405 Method Not Allowed', 'danger');
    }

    const sessionCookie = `session_id=${DEMO_SESSION_ID}; Path=/; HttpOnly; Secure; SameSite=Strict`;
    cookieStore.session_id = DEMO_SESSION_ID;

    container.sessions[DEMO_SESSION_ID] = {
      sessionId: DEMO_SESSION_ID,
      user: 'student@haydermuhib.me',
      role: 'student',
      accessToken: DEMO_ACCESS_TOKEN,
      refreshToken: DEMO_REFRESH_TOKEN,
      revoked: false
    };
    container.activeSessionId = DEMO_SESSION_ID;

    return jsonResp(
      200,
      {
        authenticated: true,
        user: 'student@haydermuhib.me',
        role: 'student',
        token: DEMO_ACCESS_TOKEN,
        accessToken: DEMO_ACCESS_TOKEN,
        refreshToken: DEMO_REFRESH_TOKEN,
        expiresIn: 900,
        cookieIssued: 'session_id'
      },
      { 'set-cookie': sessionCookie },
      'Session saved in offline container: HttpOnly cookie + access/refresh tokens issued',
      'ok'
    );
  }

  if (pathname === '/auth/refresh') {
    if (method !== 'POST') {
      return jsonResp(405, { error: 'Use POST /auth/refresh' }, { allow: 'POST' }, '405 Method Not Allowed', 'danger');
    }

    const existingSession = container.sessions[DEMO_SESSION_ID];

    if (existingSession && existingSession.revoked) {
      return jsonResp(
        401,
        { error: 'Session revoked after logout: re-login required' },
        { 'www-authenticate': 'Bearer error="invalid_token"' },
        '401 Refresh rejected: session was revoked by /auth/logout',
        'danger'
      );
    }

    const cookieHeader = getHeaderCI(reqHeaders, 'cookie') || '';
    let hasValidRefresh = cookieHeader.includes('session_id=wl_sess_');

    if (!hasValidRefresh && reqBody) {
      try {
        const bodyObj: { refreshToken?: string } = JSON.parse(reqBody);
        hasValidRefresh = bodyObj?.refreshToken === DEMO_REFRESH_TOKEN;
      } catch {
        hasValidRefresh = false;
      }
    }

    if (!hasValidRefresh) {
      return jsonResp(
        401,
        { error: 'Invalid or missing refresh token', hint: `Pass -d '{"refreshToken":"${DEMO_REFRESH_TOKEN}"}' or active session cookie` },
        { 'www-authenticate': 'Bearer error="invalid_token"' },
        '401 Refresh failed: re-login required',
        'danger'
      );
    }

    if (existingSession) {
      container.sessions[DEMO_SESSION_ID] = { ...existingSession, accessToken: DEMO_REFRESHED_TOKEN };
    }

    return jsonResp(
      200,
      {
        rotated: true,
        accessToken: DEMO_REFRESHED_TOKEN,
        expiresIn: 900
      },
      {},
      `Rotated fresh access token (${DEMO_REFRESHED_TOKEN})`,
      'ok'
    );
  }

  if (pathname === '/auth/logout') {
    if (method !== 'POST') {
      return jsonResp(405, { error: 'Use POST /auth/logout' }, { allow: 'POST' }, '405 Method Not Allowed', 'danger');
    }

    const existingSession = container.sessions[DEMO_SESSION_ID];

    if (existingSession) {
      container.sessions[DEMO_SESSION_ID] = { ...existingSession, revoked: true };
    }

    container.activeSessionId = null;
    delete cookieStore.session_id;

    return jsonResp(
      200,
      { loggedOut: true, sessionRevoked: true },
      { 'set-cookie': 'session_id=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Strict' },
      'Session revoked in offline container & cookie cleared (Max-Age=0)',
      'ok'
    );
  }

  if (pathname !== '/protected' && pathname !== '/auth/me' && pathname !== '/admin/audit') {
    return null;
  }

  const authHeader = getHeaderCI(reqHeaders, 'authorization') || '';
  const cookieHeader = getHeaderCI(reqHeaders, 'cookie') || '';

  if (authHeader === 'Bearer expired-token') {
    return jsonResp(
      401,
      {
        error: 'Token expired',
        hint: `Call POST /auth/refresh with {"refreshToken":"${DEMO_REFRESH_TOKEN}"} to rotate a fresh access token`
      },
      { 'www-authenticate': 'Bearer realm="weblove", error="invalid_token", error_description="Access token expired"' },
      '401 Access token expired: call POST /auth/refresh',
      'warn'
    );
  }

  const storedSession = container.sessions[DEMO_SESSION_ID];
  const isRevoked = Boolean(storedSession && storedSession.revoked);

  const hasBearer =
    !isRevoked &&
    (authHeader === `Bearer ${DEMO_ACCESS_TOKEN}` || authHeader === `Bearer ${DEMO_REFRESHED_TOKEN}`);

  const hasBasic = authHeader === `Basic ${base64Encode('admin:secret')}`;
  const hasCookie = !isRevoked && cookieHeader.includes('session_id=wl_sess_');

  if (isRevoked && (authHeader.startsWith('Bearer ') || cookieHeader.includes('session_id='))) {
    return jsonResp(
      401,
      {
        error: 'Session revoked',
        hint: 'Your previous session was revoked via POST /auth/logout. Run Login -c again to start a fresh session.'
      },
      { 'www-authenticate': 'Bearer realm="weblove", error="invalid_token"' },
      '401 Unauthorized: replayed revoked session/token',
      'danger'
    );
  }

  if (!hasBearer && !hasBasic && !hasCookie) {
    return jsonResp(
      401,
      {
        error: 'Unauthorized',
        hint: `Login via POST /auth/login (-c cookies.txt), then pass -b cookies.txt or -H "Authorization: Bearer ${DEMO_ACCESS_TOKEN}"`
      },
      { 'www-authenticate': 'Bearer realm="weblove"' },
      '401 Unauthorized: missing or revoked session token',
      'danger'
    );
  }

  const authMethod = hasBearer
    ? authHeader.includes('refreshed')
      ? 'Rotated Bearer JWT'
      : 'Bearer JWT'
    : hasBasic
      ? 'HTTP Basic Auth'
      : 'HttpOnly Session Cookie';

  if (pathname === '/admin/audit') {
    const demoRole = (getHeaderCI(reqHeaders, 'x-demo-role') || 'student').toLowerCase();

    if (demoRole !== 'admin' && !hasBasic) {
      return jsonResp(
        403,
        {
          error: 'Forbidden',
          authenticatedAs: 'student@haydermuhib.me',
          requiredRole: 'admin',
          hint: 'You ARE authenticated (not 401!), but your role lacks admin permission (403).'
        },
        {},
        '403 Forbidden: valid session, insufficient role (AuthZ)',
        'warn'
      );
    }

    return jsonResp(
      200,
      { access: 'granted', scope: 'admin:audit', authMethod, events: 42 },
      {},
      `Admin access granted via ${authMethod}`,
      'ok'
    );
  }

  if (pathname === '/auth/me') {
    return jsonResp(
      200,
      {
        user: { id: 42, email: 'student@haydermuhib.me', role: 'student' },
        sessionStatus: 'active',
        authMethod,
        recentOrders: [{ id: 'ord_901', total: 49 }]
      },
      {},
      `Session verified (${authMethod}) → scoped user data returned`,
      'ok'
    );
  }

  return jsonResp(
    200,
    { access: 'granted', authMethod, secretNote: 'Welcome to the protected API route.' },
    {},
    `Authenticated via ${authMethod}`,
    'ok'
  );
}

export function simulateEndpoint(
  method: string,
  parsedUrl: URL,
  reqHeaders: HeaderMap,
  reqBody: string | null,
  cookieStore: CookieMap,
  container: OfflineContainerState
): SimulatedResponse {
  container.requestCount += 1;
  const pathname = parsedUrl.pathname.replace(/\/+$/, '') || '/';

  const baseHeaders = {
    server: 'weblove-offline-container/2',
    'x-weblove-sandbox': `isolated-offline (${container.containerId})`
  } satisfies HeaderMap;

  const jsonResp: RouteContext['jsonResp'] = (
    status,
    data,
    extraHeaders = {},
    gateNote,
    gateTone
  ) => ({
    status,
    statusText: STATUS_TEXTS.get(status) || 'OK',
    responseHeaders: {
      ...baseHeaders,
      'content-type': 'application/json; charset=utf-8',
      ...extraHeaders
    },
    responseBody: JSON.stringify(data, null, 2),
    durationMs: 18 + (pathname.length % 17),
    gateNote,
    gateTone
  });

  if (!isLocalOfflineHost(parsedUrl.hostname)) {
    return jsonResp(
      503,
      {
        offlineSandbox: true,
        blockedHost: parsedUrl.hostname,
        message:
          'WebLove runs 100% offline inside an isolated virtual container. Real internet requests are disabled so every exercise works anywhere without network access.',
        tryInstead: [
          'curl -I https://api.haydermuhib.me/website',
          'curl -i https://api.haydermuhib.me/health',
          'curl -i -X POST -c cookies.txt https://api.haydermuhib.me/auth/login'
        ]
      },
      {},
      `Offline Container: blocked external host '${parsedUrl.hostname}': use https://api.haydermuhib.me`,
      'warn'
    );
  }

  const ctx: RouteContext = { baseHeaders, jsonResp };

  return (
    handleStaticRoute(pathname, method, parsedUrl, reqHeaders, ctx) ??
    handleTasksRoute(pathname, method, reqHeaders, reqBody, container, ctx) ??
    handleAuthRoute(pathname, method, reqHeaders, reqBody, cookieStore, container, ctx) ??
    jsonResp(
      404,
      {
        error: `Route ${pathname} not found`,
        availableRoutes: [
          '/health',
          '/website',
          '/users',
          '/tasks',
          '/tasks/101',
          '/auth/login',
          '/auth/me',
          '/auth/refresh',
          '/auth/logout',
          '/protected',
          '/admin/audit',
          '/redirect',
          '/cors',
          '/rate-limit',
          '/status/500',
          '/status/502',
          '/status/503',
          '/status/504'
        ]
      },
      {},
      `404 Not Found (${pathname})`,
      'danger'
    )
  );
}
