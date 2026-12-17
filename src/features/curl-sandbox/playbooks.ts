export interface PlaybookEntry {
  method: 'GET' | 'HEAD' | 'POST' | 'OPTIONS';
  path: string;
  summary: string;
  cmd: string;
}

export interface PlaybookGroup {
  title: string;
  entries: PlaybookEntry[];
}

export const LOGIN_PLAYBOOK_CMD = `curl -i -X POST -c cookies.txt https://api.haydermuhib.me/auth/login -H "Content-Type: application/json" -d '{"email":"student@haydermuhib.me"}'`;

export const QUICK_LAUNCH_PLAYBOOKS: PlaybookEntry[] = [
  {
    method: 'HEAD',
    path: '/website',
    summary: 'Inspect HTML, Brotli, HSTS & CSP headers',
    cmd: 'curl -I https://api.haydermuhib.me/website'
  },
  {
    method: 'POST',
    path: '/auth/login',
    summary: 'Create session cookie (-c) & access token',
    cmd: LOGIN_PLAYBOOK_CMD
  },
  {
    method: 'GET',
    path: '/auth/me',
    summary: 'Fetch user-scoped data with session cookie (-b)',
    cmd: 'curl -i -b cookies.txt https://api.haydermuhib.me/auth/me'
  },
  {
    method: 'GET',
    path: '/status/502',
    summary: 'Diagnose reverse-proxy HTML 502 error page',
    cmd: 'curl -i https://api.haydermuhib.me/status/502'
  }
];

export const PLAYBOOK_GROUPS: PlaybookGroup[] = [
  {
    title: 'Authenticated Session Flow',
    entries: [
      {
        method: 'POST',
        path: '/auth/login',
        summary: 'Login & save HttpOnly cookie jar (-c cookies.txt)',
        cmd: `curl -i -X POST -c cookies.txt https://api.haydermuhib.me/auth/login -H "Content-Type: application/json" -d '{"email":"student@haydermuhib.me"}'`
      },
      {
        method: 'GET',
        path: '/auth/me',
        summary: 'Send saved session cookie (-b) for protected data',
        cmd: 'curl -i -b cookies.txt https://api.haydermuhib.me/auth/me'
      },
      {
        method: 'GET',
        path: '/admin/audit',
        summary: 'Compare 403 Forbidden (valid session, wrong role)',
        cmd: 'curl -i -H "Authorization: Bearer demo-token" https://api.haydermuhib.me/admin/audit'
      },
      {
        method: 'GET',
        path: '/auth/me',
        summary: 'Simulate expired token → 401 WWW-Authenticate',
        cmd: 'curl -i -H "Authorization: Bearer expired-token" https://api.haydermuhib.me/auth/me'
      },
      {
        method: 'POST',
        path: '/auth/refresh',
        summary: 'Rotate fresh access token via refresh token',
        cmd: `curl -i -X POST https://api.haydermuhib.me/auth/refresh -H "Content-Type: application/json" -d '{"refreshToken":"wl_ref_77b4"}'`
      },
      {
        method: 'POST',
        path: '/auth/logout',
        summary: 'Revoke session in container & clear cookie (Max-Age=0)',
        cmd: 'curl -i -X POST -b cookies.txt -c cookies.txt https://api.haydermuhib.me/auth/logout'
      }
    ]
  },
  {
    title: 'Response & Latency Diagnostics',
    entries: [
      {
        method: 'HEAD',
        path: '/website',
        summary: 'Website status, Brotli, Cache-Control, HSTS & CSP',
        cmd: 'curl -I https://api.haydermuhib.me/website'
      },
      {
        method: 'GET',
        path: '/website (-w)',
        summary: 'Measure DNS, TLS, TTFB & total latency (-o /dev/null)',
        cmd: 'curl -sS -o /dev/null -w "code=%{http_code} dns=%{time_namelookup}s tls=%{time_appconnect}s ttfb=%{time_starttransfer}s total=%{time_total}s" https://api.haydermuhib.me/website'
      },
      {
        method: 'GET',
        path: '/users (-v)',
        summary: 'Full TLS (*), request (>), and response (<) wire trace',
        cmd: 'curl -v https://api.haydermuhib.me/users'
      },
      {
        method: 'GET',
        path: '/status/502',
        summary: '502 Bad Gateway returning HTML instead of JSON',
        cmd: 'curl -i https://api.haydermuhib.me/status/502'
      },
      {
        method: 'GET',
        path: '/rate-limit',
        summary: '429 Too Many Requests with Retry-After header',
        cmd: 'curl -i https://api.haydermuhib.me/rate-limit'
      },
      {
        method: 'GET',
        path: '/redirect (-L)',
        summary: 'Follow 301 Location redirect hop to 200 OK',
        cmd: 'curl -i -L https://api.haydermuhib.me/redirect'
      }
    ]
  },
  {
    title: 'Stateful Container DB & CORS',
    entries: [
      {
        method: 'POST',
        path: '/tasks',
        summary: 'Insert a new row into the container DB (201 Created)',
        cmd: `curl -i -X POST https://api.haydermuhib.me/tasks -H "Content-Type: application/json" -d '{"title":"Verify Offline DB"}'`
      },
      {
        method: 'GET',
        path: '/tasks',
        summary: 'List all live rows persisted in the container DB',
        cmd: 'curl -i https://api.haydermuhib.me/tasks'
      },
      {
        method: 'OPTIONS',
        path: '/cors',
        summary: 'Probe raw CORS preflight Access-Control-Allow-* headers',
        cmd: 'curl -i -X OPTIONS https://api.haydermuhib.me/cors -H "Origin: https://haydermuhib.me" -H "Access-Control-Request-Method: POST"'
      }
    ]
  }
];
