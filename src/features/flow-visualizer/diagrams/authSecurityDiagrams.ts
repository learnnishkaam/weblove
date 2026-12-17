import type { FlowDiagram } from '../types';

export const AUTH_SESSION_VS_RBAC: FlowDiagram = {
  id: 'auth_session_vs_rbac',
  title: 'Authentication (401) vs. Authorization & RBAC (403)',
  subtitle: 'Proving identity first, then enforcing role permissions and resource ownership on every request',
  category: 'security',
  nodes: [
    {
      id: 'client',
      kind: 'browser',
      title: 'API Client',
      subtitle: 'DELETE /api/docs/42',
      badge: 'Caller',
      x: 20,
      y: 95,
      w: 215,
      fields: [
        { key: 'Cookie/JWT', value: 'userId=7, role=member' },
        { key: 'Target', value: 'doc #42 (owner=99)' }
      ]
    },
    {
      id: 'authn',
      kind: 'gate',
      title: 'Authentication (AuthN)',
      subtitle: 'Who are you? (401 if invalid)',
      badge: 'Identity',
      x: 305,
      y: 95,
      w: 230,
      fields: [
        { key: 'Check', value: 'Session / JWT sig + exp' },
        { key: 'Fail Status', value: '401 Unauthorized' }
      ]
    },
    {
      id: 'authz',
      kind: 'gate',
      title: 'Authorization (AuthZ)',
      subtitle: 'RBAC + Ownership (403 if denied)',
      badge: 'Permissions',
      x: 610,
      y: 25,
      w: 245,
      fields: [
        { key: 'RBAC', value: 'admin OR owner === 7' },
        { key: 'Fail Status', value: '403 Forbidden' }
      ]
    },
    {
      id: 'db',
      kind: 'storage',
      title: 'Protected Resource',
      subtitle: 'Executed only after AuthN + AuthZ',
      badge: 'Data',
      x: 610,
      y: 215,
      w: 245,
      fields: [
        { key: 'doc #42', value: 'ownerId: 99' }
      ]
    }
  ],
  steps: [
    {
      id: 'authn-check',
      label: 'AuthN (401)',
      stage: '1. Identity Gate',
      title: 'Authentication verifies caller identity first (missing/expired stops at 401)',
      explanation:
        'Authentication proves WHO the caller is (via salted password hash on login, followed by a verified HttpOnly session cookie or signed JWT). If credentials are missing, revoked, or expired, the gate stops immediately with 401 Unauthorized.',
      snippetLabel: '401 Guard',
      snippet: 'if (!session || session.revoked) return res.status(401).json({ error: "unauthenticated" });',
      activeNodeIds: ['client', 'authn'],
      nodeOverrides: {
        authn: {
          status: 'ok',
          fields: [
            { key: 'Session', value: 'Verified: userId=7 ✓', highlight: true, tone: 'ok' },
            { key: 'If Invalid', value: 'Stops with 401 Unauthorized', highlight: true, tone: 'warn' }
          ]
        }
      },
      edges: [
        {
          id: 'e1',
          from: 'client',
          fromSide: 'r',
          to: 'authn',
          toSide: 'l',
          packet: 'Verify Identity',
          tone: 'info',
          active: true
        }
      ],
      callouts: [
        {
          id: 'c0',
          anchorNodeId: 'authn',
          side: 't',
          text: 'No valid token? Reject here with 401!',
          tone: 'warn'
        }
      ]
    },
    {
      id: 'rbac-check',
      label: 'RBAC Check',
      stage: '2. Role Policy',
      title: 'Authorization checks whether the authenticated user has permission',
      explanation:
        'Being logged in (AuthN) does NOT mean you can touch every endpoint! RBAC maps roles (viewer, member, admin) to allowed actions (read, write, delete_any).',
      activeNodeIds: ['authn', 'authz'],
      nodeOverrides: {
        authn: { status: 'ok' },
        authz: {
          status: 'active',
          fields: [
            { key: 'Caller Role', value: 'member', highlight: true, tone: 'info' },
            { key: 'Required', value: 'admin OR owner', highlight: true, tone: 'warn' }
          ]
        }
      },
      edges: [
        {
          id: 'e2',
          from: 'authn',
          fromSide: 'r',
          to: 'authz',
          toSide: 'l',
          packet: 'req.user = { id: 7, role: "member" }',
          tone: 'ok',
          active: true
        }
      ]
    },
    {
      id: 'idor-block',
      label: 'Ownership / IDOR',
      stage: '3. Deny (403)',
      title: 'Resource ownership check blocks IDOR with 403 Forbidden',
      explanation:
        'If user #7 tries DELETE /api/docs/42 (owned by user #99), checking only "is logged in" causes an IDOR vulnerability. Enforcing `doc.ownerId === req.user.id || req.user.role === "admin"` blocks it with 403.',
      snippetLabel: 'IDOR Defense',
      snippet: 'if (doc.ownerId !== user.id && user.role !== "admin") return res.status(403).json({ error: "forbidden" });',
      activeNodeIds: ['authz', 'db'],
      nodeOverrides: {
        authz: {
          status: 'danger',
          fields: [
            { key: 'ownerId === 7?', value: 'false (owner is 99) ✕', highlight: true, tone: 'danger' },
            { key: 'Decision', value: '403 Forbidden', highlight: true, tone: 'danger' }
          ]
        }
      },
      edges: [
        {
          id: 'e3',
          from: 'authz',
          fromSide: 'b',
          to: 'db',
          toSide: 't',
          packet: 'Check doc #42 owner',
          tone: 'warn',
          active: true
        }
      ],
      callouts: [
        {
          id: 'c1',
          anchorNodeId: 'authz',
          side: 't',
          text: '401 = Who are you? | 403 = Not allowed!',
          tone: 'info'
        }
      ]
    },
    {
      id: 'allowed',
      label: 'Authorized (200)',
      stage: '4. Owner / Admin',
      title: 'Owner or Admin passes AuthZ and executes the mutation safely',
      explanation:
        'When the caller owns the resource (or holds an explicit admin permission), the database mutation runs and returns 200/204.',
      activeNodeIds: ['authz', 'db', 'client'],
      nodeOverrides: {
        client: {
          status: 'ok',
          fields: [
            { key: 'Cookie/JWT', value: 'userId=99, role=member (owner)', highlight: true, tone: 'ok' },
            { key: 'Target', value: 'doc #42 (owner=99)' }
          ]
        },
        authn: { status: 'ok' },
        authz: { status: 'ok', fields: [{ key: 'Policy', value: 'ownerId === 99 ✓', highlight: true, tone: 'ok' }] },
        db: { status: 'ok', fields: [{ key: 'doc #42', value: 'Deleted safely ✓', highlight: true, tone: 'ok' }] }
      },
      edges: [
        {
          id: 'e4',
          from: 'authz',
          fromSide: 'b',
          to: 'db',
          toSide: 't',
          packet: 'Execute DELETE',
          tone: 'ok',
          active: true
        },
        {
          id: 'e5',
          from: 'db',
          fromSide: 'l',
          to: 'client',
          toSide: 'b',
          packet: '204 No Content ✓',
          tone: 'ok',
          active: true
        }
      ]
    }
  ]
};

export const OAUTH2_PKCE_FLOW: FlowDiagram = {
  id: 'oauth2_pkce_flow',
  title: 'OAuth 2.0 Authorization Code + PKCE Flow',
  subtitle: 'Delegated login without sharing passwords, protected by state (CSRF) and PKCE (code interception)',
  category: 'security',
  nodes: [
    {
      id: 'app',
      kind: 'browser',
      title: 'Your Web App (Client)',
      subtitle: 'Generates verifier + state',
      badge: 'Client',
      x: 20,
      y: 95,
      w: 225,
      fields: [
        { key: 'code_verifier', value: 'random 43-128 chars' },
        { key: 'state', value: 'csrf_nonce_9a2f' }
      ]
    },
    {
      id: 'auth_server',
      kind: 'gate',
      title: 'Identity Provider (IdP)',
      subtitle: 'Login & Consent Screen',
      badge: 'Auth Server',
      x: 320,
      y: 25,
      w: 235,
      fields: [
        { key: 'code_challenge', value: 'SHA256(verifier)' },
        { key: 'scopes', value: 'openid profile email' }
      ]
    },
    {
      id: 'backend',
      kind: 'server',
      title: 'Token Endpoint',
      subtitle: 'Verifies PKCE + issues tokens',
      badge: 'Back-Channel',
      x: 625,
      y: 95,
      w: 235,
      fields: [
        { key: 'Checks', value: 'SHA256(verifier)==challenge' },
        { key: 'Issues', value: 'access_token + id_token' }
      ]
    },
    {
      id: 'callback',
      kind: 'api',
      title: 'Redirect Callback',
      subtitle: '/auth/callback?code=...&state=...',
      badge: 'Verify State',
      x: 320,
      y: 220,
      w: 235,
      fields: [
        { key: 'state check', value: 'Must match saved nonce!' },
        { key: 'code', value: 'One-time short-lived' }
      ]
    }
  ],
  steps: [
    {
      id: 'pkce-gen',
      label: 'PKCE + State',
      stage: '1. Prepare',
      title: 'App creates random code_verifier, SHA-256 code_challenge, and CSRF state',
      explanation:
        'Before redirecting, the client keeps `code_verifier` secret locally, computes `code_challenge = Base64URL(SHA256(code_verifier))`, and stores a random `state` nonce to stop login CSRF attacks.',
      snippetLabel: 'Authorize URL',
      snippet: 'GET /authorize?response_type=code&client_id=weblove&redirect_uri=https://haydermuhib.me/auth/callback&scope=openid+profile&code_challenge=E9Mel...&code_challenge_method=S256&state=csrf_nonce_9a2f',
      activeNodeIds: ['app', 'auth_server'],
      edges: [
        {
          id: 'e1',
          from: 'app',
          fromSide: 'r',
          to: 'auth_server',
          toSide: 'l',
          packet: 'code_challenge + state',
          tone: 'info',
          active: true
        }
      ]
    },
    {
      id: 'consent',
      label: 'User Consent',
      stage: '2. Authenticate',
      title: 'User signs in directly on the Identity Provider (never gives password to your app)',
      explanation:
        'The Identity Provider authenticates the user, records the `code_challenge` alongside a short-lived one-time `code`, and redirects the browser back to your pre-registered `redirect_uri`.',
      activeNodeIds: ['auth_server', 'callback'],
      nodeOverrides: {
        auth_server: { status: 'ok' },
        callback: {
          status: 'active',
          fields: [
            { key: 'code', value: 'ac_9182_once', highlight: true, tone: 'info' },
            { key: 'state', value: 'csrf_nonce_9a2f', highlight: true, tone: 'ok' }
          ]
        }
      },
      edges: [
        {
          id: 'e2',
          from: 'auth_server',
          fromSide: 'b',
          to: 'callback',
          toSide: 't',
          packet: '302 ?code=ac_9182&state=...',
          tone: 'ok',
          active: true
        }
      ]
    },
    {
      id: 'state-verify',
      label: 'Verify State',
      stage: '3. CSRF Check',
      title: 'Callback confirms returned state matches the stored nonce',
      explanation:
        'If an attacker tricks a victim into opening `/auth/callback?code=attacker_code`, the `state` will not match the victim\'s session nonce and your app rejects the callback immediately.',
      activeNodeIds: ['callback', 'backend'],
      nodeOverrides: {
        callback: {
          status: 'ok',
          fields: [
            { key: 'state match', value: 'Verified ✓', highlight: true, tone: 'ok' },
            { key: 'send', value: 'code + code_verifier', highlight: true, tone: 'info' }
          ]
        }
      },
      edges: [
        {
          id: 'e3',
          from: 'callback',
          fromSide: 'r',
          to: 'backend',
          toSide: 'l',
          packet: 'POST /token (code + verifier)',
          tone: 'info',
          active: true
        }
      ]
    },
    {
      id: 'exchange',
      label: 'PKCE Exchange',
      stage: '4. Tokens Issued',
      title: 'Token endpoint hashes code_verifier and issues access tokens',
      explanation:
        'Even if someone stole the authorization `code` from browser history, they cannot exchange it without the original `code_verifier` whose SHA-256 matches `code_challenge`.',
      snippetLabel: 'Token Exchange (RFC 7636 S256)',
      snippet: 'Base64URL(SHA256(code_verifier)) === stored_code_challenge  →  200 OK { access_token, expires_in: 900 }',
      activeNodeIds: ['backend', 'app'],
      nodeOverrides: {
        backend: {
          status: 'ok',
          fields: [
            { key: 'PKCE Proof', value: 'Matched ✓', highlight: true, tone: 'ok' },
            { key: 'Tokens', value: 'Issued (15m TTL)', highlight: true, tone: 'ok' }
          ]
        }
      },
      edges: [
        {
          id: 'e4',
          from: 'backend',
          fromSide: 't',
          to: 'app',
          toSide: 't',
          packet: 'Access Token ✓',
          tone: 'ok',
          bend: -36,
          active: true
        }
      ]
    }
  ]
};

export const RATE_LIMITING_TOKEN_BUCKET: FlowDiagram = {
  id: 'rate_limiting_token_bucket',
  title: 'Rate Limiting: Token Bucket & 429 Throttling',
  subtitle: 'Stopping credential stuffing and API abuse before traffic hits your database',
  category: 'security',
  nodes: [
    {
      id: 'traffic',
      kind: 'browser',
      title: 'Incoming Client Traffic',
      subtitle: 'Keyed by IP or userId',
      badge: 'Requests',
      x: 20,
      y: 100,
      w: 215,
      fields: [
        { key: 'Client Key', value: 'ip:203.0.113.42' },
        { key: 'Rate', value: 'Burst: 8 req / sec' }
      ]
    },
    {
      id: 'bucket',
      kind: 'gate',
      title: 'Token Bucket Limiter',
      subtitle: 'Capacity: 5 | Refill: 1/sec',
      badge: 'API Gateway',
      x: 315,
      y: 100,
      w: 235,
      fields: [
        { key: 'Tokens Left', value: '5 / 5' },
        { key: 'Refill', value: '+1 token every 1000ms' }
      ]
    },
    {
      id: 'api',
      kind: 'server',
      title: 'Protected API / DB',
      subtitle: 'Shielded from overload',
      badge: 'Backend',
      x: 625,
      y: 25,
      w: 230,
      fields: [
        { key: 'Status', value: '200 OK' },
        { key: 'X-RateLimit-Remaining', value: '4' }
      ]
    },
    {
      id: 'throttle',
      kind: 'api',
      title: '429 Throttle Response',
      subtitle: 'Fast reject with Retry-After',
      badge: '429 Blocked',
      x: 625,
      y: 205,
      w: 230,
      fields: [
        { key: 'Status', value: '429 Too Many Requests' },
        { key: 'Retry-After', value: '1 second' }
      ]
    }
  ],
  steps: [
    {
      id: 'refill',
      label: 'Check Bucket',
      stage: '1. Refill',
      title: 'Gateway refills tokens proportional to elapsed time (capped at capacity)',
      explanation:
        'Each client key (IP address, API key, or user ID) has a bucket that refills smoothly over time up to `capacity`, allowing short legitimate bursts while capping sustained load.',
      snippetLabel: 'Refill Math',
      snippet: 'tokens = Math.min(capacity, tokens + elapsedSec * refillPerSec);',
      activeNodeIds: ['traffic', 'bucket'],
      edges: [
        {
          id: 'e1',
          from: 'traffic',
          fromSide: 'r',
          to: 'bucket',
          toSide: 'l',
          packet: 'Request #1',
          tone: 'info',
          active: true
        }
      ]
    },
    {
      id: 'allow',
      label: 'Consume Token',
      stage: '2. Allowed',
      title: 'Bucket has >= 1 token → consume 1 and forward to API',
      explanation:
        'When tokens remain, the limiter deducts 1 token, lets the request reach your API, and attaches `X-RateLimit-Limit` and `X-RateLimit-Remaining` headers so well-behaved clients can pace themselves.',
      activeNodeIds: ['bucket', 'api'],
      nodeOverrides: {
        bucket: {
          status: 'ok',
          fields: [
            { key: 'Tokens Left', value: '4 / 5 (-1)', highlight: true, tone: 'ok' },
            { key: 'Decision', value: 'ALLOW ✓', highlight: true, tone: 'ok' }
          ]
        },
        api: { status: 'ok' }
      },
      edges: [
        {
          id: 'e2',
          from: 'bucket',
          fromSide: 'r',
          to: 'api',
          toSide: 'l',
          packet: 'Forward (200 OK)',
          tone: 'ok',
          active: true
        }
      ]
    },
    {
      id: 'exhausted',
      label: 'Bucket Empty',
      stage: '3. Burst Attack',
      title: 'Tokens hit 0 → Gateway rejects immediately with 429 Too Many Requests',
      explanation:
        'When a bot hammers `/auth/login` or scrapes your API, the bucket empties and the gateway returns `429 Too Many Requests` + `Retry-After` without ever touching your database or password hasher.',
      snippetLabel: '429 Header',
      snippet: 'HTTP/2 429 Too Many Requests\nRetry-After: 1\nX-RateLimit-Remaining: 0',
      activeNodeIds: ['traffic', 'bucket', 'throttle'],
      nodeOverrides: {
        bucket: {
          status: 'danger',
          fields: [
            { key: 'Tokens Left', value: '0 / 5 (empty)', highlight: true, tone: 'danger' },
            { key: 'Decision', value: 'THROTTLE 429 ✕', highlight: true, tone: 'danger' }
          ]
        },
        throttle: { status: 'danger' }
      },
      edges: [
        {
          id: 'e3',
          from: 'traffic',
          fromSide: 'r',
          to: 'bucket',
          toSide: 'l',
          packet: 'Burst Req #6',
          tone: 'danger',
          active: true
        },
        {
          id: 'e4',
          from: 'bucket',
          fromSide: 'r',
          to: 'throttle',
          toSide: 'l',
          packet: '429 + Retry-After',
          tone: 'danger',
          active: true
        }
      ],
      callouts: [
        {
          id: 'c1',
          anchorNodeId: 'api',
          side: 't',
          text: 'Database untouched during flood!',
          tone: 'ok'
        }
      ]
    },
    {
      id: 'backoff',
      label: 'Client Backoff',
      stage: '4. Recover',
      title: 'Client honors Retry-After and resumes cleanly once tokens refill',
      explanation:
        'Well-written clients read `Retry-After` and apply exponential backoff with jitter instead of immediately retrying in a tight loop.',
      activeNodeIds: ['throttle', 'traffic'],
      edges: [
        {
          id: 'e5',
          from: 'throttle',
          fromSide: 'b',
          to: 'traffic',
          toSide: 'b',
          packet: 'Wait Retry-After (1s)',
          tone: 'warn',
          bend: 32,
          active: true
        }
      ]
    }
  ]
};
