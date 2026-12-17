import type { FlowDiagram } from '../types';

export const CURL_REQUEST_LIFECYCLE: FlowDiagram = {
  id: 'curl_request_lifecycle',
  title: 'How curl Sends Requests, Headers, Payloads & Cookies',
  subtitle: 'Mapping CLI flags (-X, -H, -d, -i, -v, -L, -c/-b) directly onto the HTTP wire',
  category: 'http',
  nodes: [
    {
      id: 'cli',
      kind: 'dom',
      title: 'curl CLI Flags',
      subtitle: 'Zero browser overhead',
      badge: 'Terminal',
      x: 20,
      y: 95,
      w: 225,
      fields: [
        { key: '-X / -d', value: 'Method & JSON body' },
        { key: '-H / -b', value: 'Headers & Cookies' }
      ]
    },
    {
      id: 'wire',
      kind: 'tls',
      title: 'Verbose Wire (-v)',
      subtitle: '* TLS  |  > Req  |  < Res',
      badge: 'HTTP/2 Wire',
      x: 315,
      y: 25,
      w: 235,
      fields: [
        { key: '> lines', value: 'Sent request headers' },
        { key: '< lines', value: 'Received status/headers' }
      ]
    },
    {
      id: 'api',
      kind: 'server',
      title: 'API Endpoint',
      subtitle: 'api.haydermuhib.me',
      badge: 'Server',
      x: 625,
      y: 95,
      w: 235,
      fields: [
        { key: 'Validates', value: 'Content-Type + Auth' },
        { key: 'Returns', value: 'Status + Headers + JSON' }
      ]
    },
    {
      id: 'streams',
      kind: 'api',
      title: 'stdout / stderr & Exit Code',
      subtitle: 'Scriptable & pipe-friendly',
      badge: 'CI / Scripts',
      x: 315,
      y: 215,
      w: 235,
      fields: [
        { key: 'stdout', value: 'Response body (+ -i)' },
        { key: '-f / -w', value: 'Exit 22 on 4xx/5xx' }
      ]
    }
  ],
  steps: [
    {
      id: 'flags',
      label: 'CLI Flags',
      stage: '1. Construct',
      title: 'Flags compose the exact HTTP request without a browser',
      explanation:
        'Passing -d automatically uses POST (omit redundant -X POST so redirects work safely; use -X for PUT, PATCH, or DELETE). -H attaches Content-Type or Authorization headers, and curl never sends hidden cookies unless you pass -b.',
      snippetLabel: 'curl',
      snippet: 'curl -i https://api.haydermuhib.me/tasks -H "Content-Type: application/json" -d \'{"title":"Ship"}\'',
      activeNodeIds: ['cli'],
      edges: []
    },
    {
      id: 'verbose',
      label: 'Wire Trace (-v)',
      stage: '2. Inspect Wire',
      title: '-v prints TLS setup (*), outgoing headers (>), and incoming headers (<)',
      explanation:
        'When an API rejects your request, adding -v reveals the exact headers sent (did you forget Content-Type: application/json?) and the exact status/headers returned, written to stderr so stdout stays clean.',
      snippetLabel: 'stderr (-v)',
      snippet: '> POST /tasks HTTP/2\n> Content-Type: application/json\n< HTTP/2 201 Created',
      activeNodeIds: ['cli', 'wire', 'api'],
      edges: [
        {
          id: 'e1',
          from: 'cli',
          fromSide: 'r',
          to: 'wire',
          toSide: 'l',
          packet: '> POST /tasks',
          tone: 'info',
          active: true
        },
        {
          id: 'e2',
          from: 'wire',
          fromSide: 'r',
          to: 'api',
          toSide: 'l',
          packet: 'JSON Body',
          tone: 'ok',
          active: true
        }
      ]
    },
    {
      id: 'cookies_redirects',
      label: '-L & -c/-b',
      stage: '3. Sessions & Hops',
      title: 'Follow 301/302 redirects (-L) and persist session cookies (-c / -b)',
      explanation:
        'By default curl stops on 301/302 redirects and discards Set-Cookie headers. Add -L to follow Location headers automatically, -c cookies.txt to save cookies, and -b cookies.txt to send them on later calls.',
      snippetLabel: 'Redirects & Cookies',
      snippet: 'curl -i -L https://api.haydermuhib.me/redirect\ncurl -X POST -c cookies.txt https://api.haydermuhib.me/auth/login\ncurl -b cookies.txt https://api.haydermuhib.me/protected',
      activeNodeIds: ['api', 'streams'],
      edges: [
        {
          id: 'e3',
          from: 'api',
          fromSide: 'b',
          to: 'streams',
          toSide: 'r',
          packet: 'Set-Cookie / 200 OK',
          tone: 'ok',
          active: true
        }
      ]
    },
    {
      id: 'scripting',
      label: 'Fail Fast (-f)',
      stage: '4. Automation',
      title: 'Combine -f, -sS, and -w "%{http_code}" for CI health checks',
      explanation:
        'Normally curl exits 0 even on HTTP 404 or 500! Adding -f (--fail) makes curl exit with code 22 on 4xx/5xx responses so shell scripts and CI pipelines catch broken deployments immediately.',
      snippetLabel: 'CI Check',
      snippet: 'curl -fsS -w "\\nHTTP %{http_code}\\n" https://api.haydermuhib.me/health',
      activeNodeIds: ['streams', 'cli'],
      nodeOverrides: {
        streams: {
          status: 'ok',
          fields: [
            { key: '200 OK', value: 'exit 0 ✓', highlight: true, tone: 'ok' },
            { key: '4xx / 5xx + -f', value: 'exit 22 (fail CI)', highlight: true, tone: 'danger' }
          ]
        }
      },
      edges: [
        {
          id: 'e4',
          from: 'streams',
          fromSide: 'l',
          to: 'cli',
          toSide: 'b',
          packet: 'stdout + exit code',
          tone: 'ok',
          active: true
        }
      ]
    }
  ]
};

export const CORS_PREFLIGHT_CURL: FlowDiagram = {
  id: 'cors_preflight_curl',
  title: 'Debugging CORS Preflights with curl -X OPTIONS',
  subtitle: 'Reproducing the exact preflight check browsers send before cross-origin JSON requests',
  category: 'http',
  nodes: [
    {
      id: 'curl_opt',
      kind: 'dom',
      title: 'curl Preflight Probe',
      subtitle: 'Simulates browser preflight',
      badge: 'OPTIONS',
      x: 20,
      y: 95,
      w: 230,
      fields: [
        { key: 'Method', value: 'OPTIONS /cors' },
        { key: 'Origin', value: 'https://haydermuhib.me' }
      ]
    },
    {
      id: 'gate',
      kind: 'gate',
      title: 'Server CORS Middleware',
      subtitle: 'Checks Origin + Method + Headers',
      badge: 'CORS Gate',
      x: 330,
      y: 95,
      w: 240,
      fields: [
        { key: 'Allow-Origin', value: 'https://haydermuhib.me' },
        { key: 'Allow-Methods', value: 'GET, POST, PUT, DELETE' }
      ]
    },
    {
      id: 'browser',
      kind: 'browser',
      title: 'Browser Enforcement',
      subtitle: 'Allows or blocks actual fetch()',
      badge: 'Policy',
      x: 645,
      y: 95,
      w: 225,
      fields: [
        { key: 'Preflight', value: '204 No Content ✓' },
        { key: 'Actual POST', value: 'Permitted ✓' }
      ]
    }
  ],
  steps: [
    {
      id: 'send-options',
      label: 'OPTIONS Probe',
      stage: '1. Preflight',
      title: 'Send OPTIONS with Origin and Access-Control-Request-Method',
      explanation:
        'curl itself ignores CORS (because CORS is enforced by browsers), which makes curl the fastest way to inspect whether your server actually sends the right Access-Control-Allow-* headers.',
      snippetLabel: 'curl',
      snippet: 'curl -i -X OPTIONS https://api.haydermuhib.me/cors -H "Origin: https://haydermuhib.me" -H "Access-Control-Request-Method: POST"',
      activeNodeIds: ['curl_opt', 'gate'],
      edges: [
        {
          id: 'e1',
          from: 'curl_opt',
          fromSide: 'r',
          to: 'gate',
          toSide: 'l',
          packet: 'OPTIONS + Origin',
          tone: 'info',
          active: true
        }
      ]
    },
    {
      id: 'verify-headers',
      label: 'Allow Headers',
      stage: '2. Server Reply',
      title: 'Inspect 204 response for Allow-Origin, Allow-Methods & Allow-Headers',
      explanation:
        'If Access-Control-Allow-Origin matches your frontend origin (never * when credentials: "include" is used) and Allow-Headers includes Authorization and Content-Type, the browser proceeds with the real request.',
      snippetLabel: 'Response',
      snippet: 'HTTP/2 204 No Content\nAccess-Control-Allow-Origin: https://haydermuhib.me\nAccess-Control-Allow-Headers: Content-Type, Authorization',
      activeNodeIds: ['gate', 'browser'],
      nodeOverrides: {
        gate: { status: 'ok' },
        browser: { status: 'ok' }
      },
      edges: [
        {
          id: 'e2',
          from: 'gate',
          fromSide: 'r',
          to: 'browser',
          toSide: 'l',
          packet: '204 + Allow-* ✓',
          tone: 'ok',
          active: true
        }
      ],
      callouts: [
        {
          id: 'c1',
          anchorNodeId: 'curl_opt',
          side: 'b',
          text: 'curl never blocks CORS: it shows raw server headers!',
          tone: 'info'
        }
      ]
    },
    {
      id: 'actual-call',
      label: 'Actual Request',
      stage: '3. Follow-Up',
      title: 'Browser sends the real POST/PUT request once preflight succeeds',
      explanation:
        'With Access-Control-Max-Age: 86400, browsers cache the preflight approval so repeated API requests skip extra OPTIONS round trips.',
      activeNodeIds: ['browser', 'gate'],
      edges: [
        {
          id: 'e3',
          from: 'browser',
          fromSide: 'l',
          to: 'gate',
          toSide: 'r',
          packet: 'POST + JSON',
          tone: 'ok',
          bend: 38,
          active: true
        }
      ]
    },
    {
      id: 'blocked-origin',
      label: 'Mismatch Debug',
      stage: '4. Failure Mode',
      title: 'Missing Allow-Origin or wildcard + credentials triggers browser block',
      explanation:
        'If your curl OPTIONS output lacks Access-Control-Allow-Origin (or returns * alongside Access-Control-Allow-Credentials: true), the browser rejects fetch() with a CORS error even when the server returned 200.',
      snippetLabel: 'Fix Server Header',
      snippet: 'Access-Control-Allow-Origin: https://haydermuhib.me\nAccess-Control-Allow-Credentials: true',
      activeNodeIds: ['gate', 'browser'],
      nodeOverrides: {
        gate: {
          status: 'danger',
          fields: [
            { key: 'Allow-Origin', value: '* (invalid w/ cookies!)', highlight: true, tone: 'danger' },
            { key: 'Credentials', value: 'true', highlight: true, tone: 'warn' }
          ]
        },
        browser: {
          status: 'danger',
          fields: [
            { key: 'fetch()', value: 'TypeError: CORS blocked ✕', highlight: true, tone: 'danger' },
            { key: 'curl -i', value: 'Reveals exact mismatch ✓', highlight: true, tone: 'ok' }
          ]
        }
      },
      edges: [
        {
          id: 'e4',
          from: 'gate',
          fromSide: 'r',
          to: 'browser',
          toSide: 'l',
          packet: 'Blocked by Browser!',
          tone: 'danger',
          dashed: true,
          active: true
        }
      ]
    }
  ]
};

export const AUTHENTICATED_SESSION_FLOW: FlowDiagram = {
  id: 'authenticated_session_flow',
  title: 'Authenticated Session: Login, Session Token & Server Data Flow',
  subtitle: 'How a client logs in, stores a session cookie or Bearer token, fetches protected data, refreshes on 401, and revokes on logout',
  category: 'http',
  nodes: [
    {
      id: 'client',
      kind: 'browser',
      title: 'Client (Browser / curl)',
      subtitle: 'Cookie Jar (-c/-b) or Bearer Token',
      badge: 'Client',
      x: 20,
      y: 105,
      w: 225,
      fields: [
        { key: 'Cookie Jar', value: 'cookies.txt (HttpOnly)' },
        { key: 'Header', value: 'Authorization: Bearer ...' }
      ]
    },
    {
      id: 'auth_api',
      kind: 'gate',
      title: 'Auth Endpoint',
      subtitle: '/auth/login · /refresh · /logout',
      badge: 'AuthN',
      x: 325,
      y: 20,
      w: 235,
      fields: [
        { key: 'Verify', value: 'Argon2 / bcrypt hash' },
        { key: 'Issue', value: 'Set-Cookie + accessToken' }
      ]
    },
    {
      id: 'session_store',
      kind: 'storage',
      title: 'Session Store / Verifier',
      subtitle: 'Redis Session Table / JWT Secret',
      badge: 'Server State',
      x: 635,
      y: 105,
      w: 235,
      fields: [
        { key: 'sid', value: 'wl_sess_9f82a1 → user#42' },
        { key: 'TTL', value: '15m access / 7d refresh' }
      ]
    },
    {
      id: 'data_api',
      kind: 'server',
      title: 'Protected Data API',
      subtitle: 'GET /auth/me · POST /orders',
      badge: 'Data API',
      x: 325,
      y: 220,
      w: 235,
      fields: [
        { key: 'req.user', value: 'Resolved from token' },
        { key: 'Scope', value: 'WHERE user_id = req.user.id' }
      ]
    }
  ],
  steps: [
    {
      id: 'login',
      label: '1. Login',
      stage: '1. Credential Exchange',
      title: 'Client submits credentials to POST /auth/login over HTTPS',
      explanation:
        'The client sends credentials in the JSON body (never in the URL!). The Auth Endpoint checks the password hash, creates a random high-entropy session ID in the Session Store, and responds with Set-Cookie (HttpOnly, Secure, SameSite) and/or a short-lived Bearer access token.',
      snippetLabel: 'curl Login (-c)',
      snippet: 'curl -i -X POST -c cookies.txt https://api.haydermuhib.me/auth/login \\\n  -H "Content-Type: application/json" -d \'{"email":"student@haydermuhib.me"}\'',
      activeNodeIds: ['client', 'auth_api', 'session_store'],
      nodeOverrides: {
        auth_api: {
          status: 'ok',
          fields: [
            { key: 'Password', value: 'Hash verified ✓', highlight: true, tone: 'ok' },
            { key: 'Response', value: 'Set-Cookie: session_id=...', highlight: true, tone: 'info' }
          ]
        },
        session_store: {
          status: 'ok',
          fields: [
            { key: 'Saved', value: 'wl_sess_9f82a1 → student', highlight: true, tone: 'ok' },
            { key: 'Revoked', value: 'false', tone: 'ok' }
          ]
        }
      },
      edges: [
        {
          id: 'e1',
          from: 'client',
          fromSide: 'r',
          to: 'auth_api',
          toSide: 'l',
          packet: 'POST /auth/login',
          tone: 'info',
          active: true
        },
        {
          id: 'e2',
          from: 'auth_api',
          fromSide: 'r',
          to: 'session_store',
          toSide: 't',
          packet: 'Create session record',
          tone: 'ok',
          active: true
        }
      ]
    },
    {
      id: 'data-comm',
      label: '2. Data Request',
      stage: '2. Authenticated Data',
      title: 'Every follow-up request carries the session token so the stateless server knows who you are',
      explanation:
        'HTTP itself is stateless: the server has no memory between requests. On every call to /auth/me or /tasks, the browser (automatically via Cookie) or curl (-b cookies.txt or -H "Authorization: Bearer ...") attaches the session token. The API verifies it against the Session Store, attaches req.user, and returns only that user\'s data.',
      snippetLabel: 'Authenticated Request (-b)',
      snippet: 'curl -i -b cookies.txt https://api.haydermuhib.me/auth/me\n# or: curl -i -H "Authorization: Bearer demo-token" https://api.haydermuhib.me/auth/me',
      activeNodeIds: ['client', 'data_api', 'session_store'],
      nodeOverrides: {
        data_api: {
          status: 'ok',
          fields: [
            { key: 'req.user', value: 'student@haydermuhib.me ✓', highlight: true, tone: 'ok' },
            { key: 'Response', value: '200 OK { profile, orders }', highlight: true, tone: 'ok' }
          ]
        }
      },
      edges: [
        {
          id: 'e3',
          from: 'client',
          fromSide: 'r',
          to: 'data_api',
          toSide: 'l',
          packet: 'GET /auth/me + Cookie / Bearer',
          tone: 'ok',
          active: true
        },
        {
          id: 'e4',
          from: 'data_api',
          fromSide: 'r',
          to: 'session_store',
          toSide: 'b',
          packet: 'Lookup sid → req.user',
          tone: 'info',
          active: true
        }
      ]
    },
    {
      id: 'auth-errors',
      label: '3. 401 vs 403',
      stage: '3. Access Diagnosis',
      title: 'Diagnose 401 Unauthorized (who are you?) vs. 403 Forbidden (not allowed)',
      explanation:
        '401 means the session token is missing, malformed, or expired (check WWW-Authenticate and re-authenticate or refresh). 403 means your session IS valid, the server knows who you are, but your role or resource ownership does not permit that action (e.g., student calling /admin/audit).',
      snippetLabel: 'Compare 401 vs 403',
      snippet: '401 Unauthorized → missing/expired token (login or refresh)\n403 Forbidden    → valid session, insufficient role/permission',
      activeNodeIds: ['client', 'data_api'],
      nodeOverrides: {
        data_api: {
          status: 'warn',
          fields: [
            { key: 'No Token', value: '401 Unauthorized', highlight: true, tone: 'danger' },
            { key: 'Wrong Role', value: '403 Forbidden', highlight: true, tone: 'warn' }
          ]
        }
      },
      edges: [
        {
          id: 'e5',
          from: 'data_api',
          fromSide: 'l',
          to: 'client',
          toSide: 'r',
          packet: '401 (AuthN) or 403 (AuthZ)',
          tone: 'warn',
          bend: 38,
          active: true
        }
      ]
    },
    {
      id: 'refresh',
      label: '4. Token Refresh',
      stage: '4. Rotation',
      title: 'Expired access token triggers POST /auth/refresh to mint a fresh token',
      explanation:
        'When a short-lived access token expires (401 with WWW-Authenticate: Bearer error="invalid_token"), the client calls POST /auth/refresh with its refresh token or HttpOnly refresh cookie. The Auth server validates it in the Session Store and rotates a brand-new access token without interrupting the user.',
      snippetLabel: 'curl Refresh',
      snippet: 'curl -i -X POST https://api.haydermuhib.me/auth/refresh \\\n  -H "Content-Type: application/json" -d \'{"refreshToken":"wl_ref_77b4"}\'',
      activeNodeIds: ['client', 'auth_api', 'session_store'],
      nodeOverrides: {
        auth_api: {
          status: 'ok',
          fields: [
            { key: 'Refresh', value: 'wl_ref_77b4 valid ✓', highlight: true, tone: 'ok' },
            { key: 'Rotated', value: 'demo-token-refreshed', highlight: true, tone: 'info' }
          ]
        }
      },
      edges: [
        {
          id: 'e6',
          from: 'client',
          fromSide: 'r',
          to: 'auth_api',
          toSide: 'l',
          packet: 'POST /auth/refresh',
          tone: 'info',
          active: true
        },
        {
          id: 'e7',
          from: 'auth_api',
          fromSide: 'r',
          to: 'session_store',
          toSide: 't',
          packet: 'Verify & rotate token',
          tone: 'ok',
          active: true
        }
      ]
    },
    {
      id: 'logout',
      label: '5. Logout Revoke',
      stage: '5. Termination',
      title: 'POST /auth/logout deletes server session and clears client cookie (Max-Age=0)',
      explanation:
        'Logging out must invalidate the session on the server, not just delete local UI state! The Auth server removes the session ID from the Session Store and responds with Set-Cookie: session_id=; Max-Age=0. Any attempt to replay the old cookie now fails immediately with 401 Unauthorized.',
      snippetLabel: 'curl Logout & Verify',
      snippet: 'curl -i -X POST -b cookies.txt -c cookies.txt https://api.haydermuhib.me/auth/logout\n# Replay old cookie → 401 Session revoked!',
      activeNodeIds: ['client', 'auth_api', 'session_store'],
      nodeOverrides: {
        session_store: {
          status: 'danger',
          fields: [
            { key: 'sid', value: 'DELETED / REVOKED ✕', highlight: true, tone: 'danger' },
            { key: 'Replay', value: '401 Unauthorized', highlight: true, tone: 'danger' }
          ]
        },
        auth_api: {
          status: 'ok',
          fields: [
            { key: 'Set-Cookie', value: 'session_id=; Max-Age=0', highlight: true, tone: 'ok' },
            { key: 'Status', value: '200 Logged Out', tone: 'ok' }
          ]
        }
      },
      edges: [
        {
          id: 'e8',
          from: 'client',
          fromSide: 'r',
          to: 'auth_api',
          toSide: 'l',
          packet: 'POST /auth/logout',
          tone: 'warn',
          active: true
        },
        {
          id: 'e9',
          from: 'auth_api',
          fromSide: 'r',
          to: 'session_store',
          toSide: 't',
          packet: 'DELETE session_id',
          tone: 'danger',
          active: true
        }
      ]
    }
  ]
};
