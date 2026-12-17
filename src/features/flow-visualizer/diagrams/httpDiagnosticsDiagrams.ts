import type { FlowDiagram } from '../types';

export const HTTP_RESPONSE_DIAGNOSTICS: FlowDiagram = {
  id: 'http_response_diagnostics',
  title: 'Diagnosing Every Website & API HTTP Response',
  subtitle: 'Tracing 2xx/304 cache hits, 3xx redirects, 4xx client/auth errors, and 5xx server/gateway failures',
  category: 'devtools',
  nodes: [
    {
      id: 'probe',
      kind: 'browser',
      title: 'curl -i -v -w Probe',
      subtitle: 'Status + Headers + Timing',
      badge: 'Inspector',
      x: 20,
      y: 105,
      w: 220,
      fields: [
        { key: 'Check 1', value: 'Status code + Content-Type' },
        { key: 'Check 2', value: 'Headers + TTFB timing' }
      ]
    },
    {
      id: 'edge',
      kind: 'tls',
      title: 'CDN / Reverse Proxy',
      subtitle: 'TLS, Redirects, Cache, 502/504',
      badge: 'Edge / Proxy',
      x: 320,
      y: 20,
      w: 235,
      fields: [
        { key: '3xx', value: 'Location redirect (-L)' },
        { key: '502/504', value: 'Upstream crash or timeout' }
      ]
    },
    {
      id: 'gate',
      kind: 'gate',
      title: 'Auth, Validation & Rate Gate',
      subtitle: '400 / 401 / 403 / 415 / 422 / 429',
      badge: 'API Gate',
      x: 625,
      y: 20,
      w: 240,
      fields: [
        { key: '401/403', value: 'WWW-Authenticate / RBAC' },
        { key: '429', value: 'Retry-After + RateLimit' }
      ]
    },
    {
      id: 'origin',
      kind: 'server',
      title: 'App Server & Database',
      subtitle: '200 / 201 / 204 / 304 / 500 / 503',
      badge: 'Origin Server',
      x: 470,
      y: 220,
      w: 245,
      fields: [
        { key: 'Headers', value: 'ETag, Cache-Control, X-Request-Id' },
        { key: '500/503', value: 'Crash or overload + logs' }
      ]
    }
  ],
  steps: [
    {
      id: 'healthy-2xx',
      label: '2xx & 304',
      stage: '1. Healthy Responses',
      title: 'Verify status, Content-Type match, compression & cache headers',
      explanation:
        'Even on 200 OK, always check Content-Type! A classic bug is receiving 200 OK text/html (a login page or SPA fallback) when your code called response.json(). Also inspect Content-Encoding (br/gzip), Cache-Control, and ETag (which enables 0-byte 304 Not Modified responses).',
      snippetLabel: 'Inspect Website Headers',
      snippet: 'curl -I https://api.haydermuhib.me/website\n# Check: HTTP/2 200, content-type, cache-control, strict-transport-security',
      activeNodeIds: ['probe', 'edge', 'origin'],
      nodeOverrides: {
        origin: {
          status: 'ok',
          fields: [
            { key: 'Status', value: '200 OK / 201 / 204 / 304', highlight: true, tone: 'ok' },
            { key: 'Encoding', value: 'br + Cache-Control ✓', highlight: true, tone: 'ok' }
          ]
        }
      },
      edges: [
        {
          id: 'e1',
          from: 'probe',
          fromSide: 'r',
          to: 'edge',
          toSide: 'l',
          packet: 'GET /website',
          tone: 'ok',
          active: true
        },
        {
          id: 'e2',
          from: 'edge',
          fromSide: 'b',
          to: 'origin',
          toSide: 't',
          packet: '200 OK / 304 Hit',
          tone: 'ok',
          active: true
        }
      ]
    },
    {
      id: 'redirects-3xx',
      label: '3xx Redirects',
      stage: '2. Redirect Chains',
      title: '301/302/307/308 tell the client to follow Location (use curl -L)',
      explanation:
        'Browsers follow Location headers automatically, but plain curl stops at 301/302 unless you pass -L. Use 307/308 when redirecting POST requests so the HTTP method and JSON body are preserved rather than converted to GET.',
      snippetLabel: 'Trace Redirect Hops',
      snippet: 'curl -i -L https://api.haydermuhib.me/redirect\n# Prints 301 Location header, then follows to 200 OK',
      activeNodeIds: ['probe', 'edge'],
      nodeOverrides: {
        edge: {
          status: 'warn',
          fields: [
            { key: 'Status', value: '301 Moved Permanently', highlight: true, tone: 'warn' },
            { key: 'Location', value: 'https://api.haydermuhib.me/health', highlight: true, tone: 'info' }
          ]
        }
      },
      edges: [
        {
          id: 'e3',
          from: 'edge',
          fromSide: 'l',
          to: 'probe',
          toSide: 'r',
          packet: '301 + Location header',
          tone: 'warn',
          active: true
        }
      ]
    },
    {
      id: 'client-4xx',
      label: '4xx Payload',
      stage: '3. Request Bugs',
      title: '400, 404, 405, 415 & 422 pinpoint exact client request mistakes',
      explanation:
        '400 = malformed syntax/JSON; 404 = wrong URL path or missing ID; 405 = wrong HTTP method (check Allow header); 415 = missing or wrong Content-Type header (forgetting -H "Content-Type: application/json"); 422 = valid JSON that failed business/schema validation.',
      snippetLabel: 'Fix 415 / 422',
      snippet: 'curl -i -X POST https://api.haydermuhib.me/tasks \\\n  -H "Content-Type: application/json" -d \'{"title":"Valid"}\'',
      activeNodeIds: ['probe', 'gate'],
      nodeOverrides: {
        gate: {
          status: 'danger',
          fields: [
            { key: '400 / 422', value: 'Bad JSON / Schema error', highlight: true, tone: 'danger' },
            { key: '405 / 415', value: 'Wrong verb / Content-Type', highlight: true, tone: 'warn' }
          ]
        }
      },
      edges: [
        {
          id: 'e4',
          from: 'probe',
          fromSide: 'r',
          to: 'gate',
          toSide: 'l',
          packet: 'Malformed / Wrong Header',
          tone: 'danger',
          active: true
        }
      ]
    },
    {
      id: 'auth-rate-4xx',
      label: '401 / 403 / 429',
      stage: '4. Auth & Limits',
      title: 'Inspect WWW-Authenticate (401), Role/WAF (403) & Retry-After (429)',
      explanation:
        'On 401, check WWW-Authenticate and verify your Authorization or Cookie header is present and unexpired. On 403, you are authenticated (or blocked by WAF/IP rule) without permission. On 429, read Retry-After and X-RateLimit-Remaining and back off cleanly.',
      snippetLabel: 'Check Rate Limit Headers',
      snippet: 'curl -i https://api.haydermuhib.me/rate-limit\n# HTTP/2 429 Too Many Requests · Retry-After: 30',
      activeNodeIds: ['probe', 'gate'],
      nodeOverrides: {
        gate: {
          status: 'warn',
          fields: [
            { key: '401 / 403', value: 'AuthN missing vs AuthZ denied', highlight: true, tone: 'danger' },
            { key: '429', value: 'Retry-After: 30s', highlight: true, tone: 'warn' }
          ]
        }
      },
      edges: [
        {
          id: 'e5',
          from: 'gate',
          fromSide: 'l',
          to: 'probe',
          toSide: 'r',
          packet: '401 / 403 / 429 + Headers',
          tone: 'warn',
          active: true
        }
      ]
    },
    {
      id: 'server-5xx',
      label: '5xx Failures',
      stage: '5. Server & Proxy',
      title: 'Separate origin crashes (500/503) from proxy failures (502/504)',
      explanation:
        '500 = unhandled exception in your app code (log X-Request-Id!). 502 Bad Gateway = Nginx/Cloudflare got a broken/HTML response because the backend crashed or isn\'t listening. 503 = server overloaded/deploying (check Retry-After). 504 = backend took too long to reply before proxy timeout.',
      snippetLabel: 'Spot 502 HTML Proxy Trap',
      snippet: 'curl -i https://api.haydermuhib.me/status/502\n# Returns text/html proxy error page — never blindly call JSON.parse()!',
      activeNodeIds: ['probe', 'edge', 'origin'],
      nodeOverrides: {
        edge: {
          status: 'danger',
          fields: [
            { key: '502', value: 'Upstream dead → HTML page!', highlight: true, tone: 'danger' },
            { key: '504', value: 'Upstream timed out', highlight: true, tone: 'danger' }
          ]
        },
        origin: {
          status: 'danger',
          fields: [
            { key: '500 / 503', value: 'App crash / Maintenance', highlight: true, tone: 'danger' },
            { key: 'X-Request-Id', value: 'Correlate server logs ✓', highlight: true, tone: 'info' }
          ]
        }
      },
      edges: [
        {
          id: 'e6',
          from: 'edge',
          fromSide: 'b',
          to: 'origin',
          toSide: 't',
          packet: 'Upstream failed / hung',
          tone: 'danger',
          dashed: true,
          active: true
        },
        {
          id: 'e7',
          from: 'edge',
          fromSide: 'l',
          to: 'probe',
          toSide: 'r',
          packet: '502 / 503 / 504',
          tone: 'danger',
          active: true
        }
      ]
    }
  ]
};
