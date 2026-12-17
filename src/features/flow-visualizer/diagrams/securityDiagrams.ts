import type { FlowDiagram } from '../types';

export const JWT_LIFECYCLE: FlowDiagram = {
  id: 'jwt_lifecycle',
  title: 'JWT Structure, Client Inspection & Server Verification',
  subtitle: 'Why Base64URL payloads are readable on the client and only the server can verify trust',
  category: 'security',
  nodes: [
    {
      id: 'issuer',
      kind: 'server',
      title: 'Auth Server (Issuer)',
      subtitle: 'Holds private signing secret',
      badge: 'Signer',
      x: 20,
      y: 95,
      w: 220,
      fields: [
        { key: 'alg', value: 'HS256 / RS256' },
        { key: 'secret', value: 'SERVER_ONLY_KEY' }
      ]
    },
    {
      id: 'token',
      kind: 'token',
      title: 'JWT String (3 Parts)',
      subtitle: 'header.payload.signature',
      badge: 'JWT',
      x: 315,
      y: 25,
      w: 240,
      fields: [
        { key: 'header', value: '{"alg":"HS256","typ":"JWT"}' },
        { key: 'payload', value: '{"sub":"u42","exp":17900}' },
        { key: 'signature', value: 'HMAC(h+"."+p, secret)' }
      ]
    },
    {
      id: 'client',
      kind: 'browser',
      title: 'Browser Client',
      subtitle: 'Stores & attaches token',
      badge: 'Client',
      x: 315,
      y: 225,
      w: 240,
      fields: [
        { key: 'storage', value: 'HttpOnly Cookie (safer)' },
        { key: 'decode', value: 'UI hints only (untrusted)' }
      ]
    },
    {
      id: 'api',
      kind: 'gate',
      title: 'API Verification Gate',
      subtitle: 'Verifies signature + exp + iss',
      badge: 'Verifier',
      x: 635,
      y: 95,
      w: 235,
      fields: [
        { key: 'alg check', value: 'Reject alg="none"' },
        { key: 'signature', value: 'Constant-time match' },
        { key: 'exp check', value: 'now < exp' }
      ]
    }
  ],
  steps: [
    {
      id: 'sign',
      label: 'Sign Token',
      stage: '1. Issue',
      title: 'Server encodes Header + Payload and computes Signature',
      explanation:
        'After login, the server Base64URL-encodes the JSON header and claims payload, then signs them with a server-side secret or private key. Changing even one byte invalidates the signature.',
      snippetLabel: 'JWT Format',
      snippet: 'eyJhbGciOiJIUzI1NiJ9 . eyJzdWIiOiJ1NDIiLCJleHAiOjE3OTAwfQ . SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c',
      activeNodeIds: ['issuer', 'token'],
      nodeOverrides: {
        token: {
          status: 'active',
          fields: [
            { key: '1. Header', value: 'Base64URL(alg, typ)', highlight: true, tone: 'info' },
            { key: '2. Payload', value: 'Base64URL(sub, role, exp)', highlight: true, tone: 'warn' },
            { key: '3. Signature', value: 'Cryptographic MAC/Sig', highlight: true, tone: 'ok' }
          ]
        }
      },
      edges: [
        {
          id: 'e1',
          from: 'issuer',
          fromSide: 'r',
          to: 'token',
          toSide: 'l',
          packet: 'Sign with secret',
          tone: 'ok',
          active: true
        }
      ]
    },
    {
      id: 'readable',
      label: 'Base64URL ≠ Crypto',
      stage: '2. Client Pitfall',
      title: 'Anyone on the client can Base64URL-decode the payload',
      explanation:
        'Base64URL is encoding, NOT encryption. Never put passwords, credit cards, or private secrets inside a JWT payload: anyone with DevTools can decode it in one line of JavaScript.',
      snippetLabel: 'Client Decode (UTF-8 Safe)',
      snippet: 'const b64 = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(token.split(".")[1].length / 4) * 4, "="); const payload = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))));',
      activeNodeIds: ['token', 'client'],
      nodeOverrides: {
        token: {
          status: 'warn',
          fields: [
            { key: 'header', value: '{"alg":"HS256","typ":"JWT"}' },
            { key: 'payload', value: 'PLAIN TEXT AFTER DECODE!', highlight: true, tone: 'danger' },
            { key: 'signature', value: 'Integrity only, not secrecy' }
          ]
        }
      },
      edges: [
        {
          id: 'e2',
          from: 'token',
          fromSide: 'b',
          to: 'client',
          toSide: 't',
          packet: 'Inspect payload',
          tone: 'warn',
          active: true
        }
      ],
      callouts: [
        {
          id: 'c1',
          anchorNodeId: 'token',
          side: 't',
          text: 'Never store secrets in JWT payload!',
          tone: 'danger'
        }
      ]
    },
    {
      id: 'transport',
      label: 'Safe Transport',
      stage: '3. Send Request',
      title: 'Browser attaches token over HTTPS',
      explanation:
        'Prefer HttpOnly + Secure + SameSite cookies so XSS cannot steal the token via localStorage. If using Authorization: Bearer in memory, pair short-lived access tokens with HttpOnly refresh cookies.',
      snippetLabel: 'Response vs Request Headers',
      snippet: '// 1. Server sets flags on Set-Cookie (response):\nSet-Cookie: session_jwt=eyJ...; HttpOnly; Secure; SameSite=Strict\n// 2. Browser sends ONLY name=value on requests:\nCookie: session_jwt=eyJ...',
      activeNodeIds: ['client', 'api'],
      nodeOverrides: {
        client: {
          status: 'ok',
          fields: [
            { key: 'Cookie', value: 'HttpOnly; Secure; SameSite', highlight: true, tone: 'ok' },
            { key: 'localStorage', value: 'Avoid (XSS-readable!)', highlight: true, tone: 'danger' }
          ]
        }
      },
      edges: [
        {
          id: 'e3',
          from: 'client',
          fromSide: 'r',
          to: 'api',
          toSide: 'l',
          packet: 'HTTPS Request + JWT',
          tone: 'info',
          active: true
        }
      ]
    },
    {
      id: 'verify',
      label: 'Verify Signature',
      stage: '4. Server Gate',
      title: 'API verifies algorithm, signature, and exp/nbf claims',
      explanation:
        'The server rejects alg: "none", recomputes the cryptographic signature using its own key, and checks exp (expiration), nbf (not before), and iss (issuer) before authorizing access.',
      snippetLabel: 'Validation',
      snippet: 'if (header.alg !== "HS256" || !validSig || payload.iss !== "haydermuhib.me" || nowSec >= payload.exp || (payload.nbf && nowSec < payload.nbf)) return 401;',
      activeNodeIds: ['api', 'client'],
      nodeOverrides: {
        api: {
          status: 'ok',
          fields: [
            { key: 'alg allowlist', value: 'HS256 only ✓', highlight: true, tone: 'ok' },
            { key: 'signature', value: 'Verified ✓', highlight: true, tone: 'ok' },
            { key: 'exp / nbf', value: 'Within valid window ✓', highlight: true, tone: 'ok' }
          ]
        }
      },
      edges: [
        {
          id: 'e4',
          from: 'api',
          fromSide: 'l',
          to: 'client',
          toSide: 'r',
          packet: '200 OK (Authorized)',
          tone: 'ok',
          bend: 42,
          active: true
        }
      ],
      callouts: [
        {
          id: 'c2',
          anchorNodeId: 'api',
          side: 't',
          text: 'Client exp checks are UX only; server enforces!',
          tone: 'info'
        }
      ]
    }
  ]
};

export const HTTPS_TLS_HANDSHAKE: FlowDiagram = {
  id: 'https_tls_handshake',
  title: 'HTTPS, TLS 1.3 Handshake & Mixed Content Defense',
  subtitle: 'How an encrypted channel is negotiated before HTTP data ever leaves the browser',
  category: 'security',
  nodes: [
    {
      id: 'browser',
      kind: 'browser',
      title: 'Browser (Client)',
      subtitle: 'window.isSecureContext',
      badge: 'Client',
      x: 20,
      y: 105,
      w: 220,
      fields: [
        { key: 'URL', value: 'https://haydermuhib.me' },
        { key: 'Secure Context', value: 'pending TLS...' }
      ]
    },
    {
      id: 'tls',
      kind: 'tls',
      title: 'TLS 1.3 Channel',
      subtitle: 'Certificate + Ephemeral Keys',
      badge: 'Transport',
      x: 320,
      y: 25,
      w: 235,
      fields: [
        { key: 'Cipher', value: 'TLS_AES_256_GCM_SHA384' },
        { key: 'Forward Secrecy', value: 'ECDHE (X25519)' }
      ]
    },
    {
      id: 'server',
      kind: 'server',
      title: 'Origin Server',
      subtitle: 'Holds TLS cert + private key',
      badge: 'Origin',
      x: 630,
      y: 105,
      w: 235,
      fields: [
        { key: 'Cert CN', value: 'haydermuhib.me' },
        { key: 'HSTS', value: 'max-age=31536000' }
      ]
    },
    {
      id: 'policy',
      kind: 'gate',
      title: 'Browser Security Policy',
      subtitle: 'HSTS Cache & Mixed Content',
      badge: 'Enforcement',
      x: 320,
      y: 225,
      w: 235,
      fields: [
        { key: 'HSTS', value: 'Auto-upgrade http → https' },
        { key: 'Mixed Script', value: 'Blocked on https:// page' }
      ]
    }
  ],
  steps: [
    {
      id: 'client-hello',
      label: 'ClientHello',
      stage: '1. Handshake',
      title: 'Browser sends ClientHello with TLS 1.3 cipher suites & key share',
      explanation:
        'Before sending cookies or HTTP headers, the browser initiates TLS 1.3 by sending supported ciphers, the target hostname (SNI), and an ephemeral public key share in a single flight.',
      snippetLabel: 'TLS 1.3',
      snippet: 'ClientHello { version: TLS 1.3, SNI: "haydermuhib.me", key_share: X25519 }',
      activeNodeIds: ['browser', 'tls', 'server'],
      edges: [
        {
          id: 'e1',
          from: 'browser',
          fromSide: 'r',
          to: 'tls',
          toSide: 'l',
          packet: 'ClientHello + KeyShare',
          tone: 'info',
          active: true
        },
        {
          id: 'e2',
          from: 'tls',
          fromSide: 'r',
          to: 'server',
          toSide: 'l',
          packet: 'SNI: haydermuhib.me',
          tone: 'info',
          active: true
        }
      ]
    },
    {
      id: 'server-hello',
      label: 'Cert & Keys',
      stage: '2. Authenticate',
      title: 'Server proves identity with signed CA certificate & derives session key',
      explanation:
        'The server responds with ServerHello, its X.509 certificate chain signed by a trusted Certificate Authority, and a signature proving it owns the private key. Both sides derive the exact same symmetric AES-GCM key without ever transmitting it.',
      snippetLabel: 'TLS 1.3',
      snippet: 'ServerHello + Certificate(haydermuhib.me) + CertificateVerify + Finished',
      activeNodeIds: ['server', 'tls', 'browser'],
      nodeOverrides: {
        tls: {
          status: 'ok',
          fields: [
            { key: 'Cert Chain', value: 'Trusted CA ✓', highlight: true, tone: 'ok' },
            { key: 'Session Key', value: 'AES-256-GCM Derived ✓', highlight: true, tone: 'ok' }
          ]
        },
        browser: {
          status: 'ok',
          fields: [
            { key: 'URL', value: 'https://haydermuhib.me' },
            { key: 'isSecureContext', value: 'true (WebCrypto unlocked!)', highlight: true, tone: 'ok' }
          ]
        }
      },
      edges: [
        {
          id: 'e3',
          from: 'server',
          fromSide: 'l',
          to: 'tls',
          toSide: 'r',
          packet: 'Cert + KeyShare',
          tone: 'ok',
          bend: 34,
          active: true
        },
        {
          id: 'e4',
          from: 'tls',
          fromSide: 'l',
          to: 'browser',
          toSide: 'r',
          packet: 'Verified ✓ (1-RTT)',
          tone: 'ok',
          bend: 34,
          active: true
        }
      ]
    },
    {
      id: 'encrypted-http',
      label: 'Encrypted HTTP',
      stage: '3. Application Data',
      title: 'HTTP request & response travel encrypted + tamper-proof',
      explanation:
        'Now HTTP paths, cookies, Authorization headers, and response bodies are encrypted and authenticated. Network eavesdroppers and Wi-Fi routers cannot read or inject scripts into the traffic.',
      snippetLabel: 'HTTP over TLS',
      snippet: 'GET /api/vault HTTP/2  [Encrypted AES-256-GCM]\n← 200 OK + Strict-Transport-Security: max-age=31536000; includeSubDomains',
      activeNodeIds: ['browser', 'tls', 'server'],
      nodeOverrides: {
        browser: {
          status: 'ok',
          fields: [
            { key: 'Secure APIs', value: 'crypto.subtle, SW, Geo ✓', highlight: true, tone: 'ok' },
            { key: 'Cookies', value: 'Secure flag allowed ✓' }
          ]
        },
        tls: { status: 'ok' },
        server: {
          status: 'ok',
          fields: [
            { key: 'Response', value: '200 OK (Encrypted)', highlight: true, tone: 'ok' },
            { key: 'HSTS Header', value: 'max-age=31536000', highlight: true, tone: 'info' }
          ]
        }
      },
      edges: [
        {
          id: 'e5',
          from: 'browser',
          fromSide: 'r',
          to: 'server',
          toSide: 'l',
          packet: 'Encrypted HTTP/2 Request',
          tone: 'ok',
          bend: -20,
          active: true
        },
        {
          id: 'e6',
          from: 'server',
          fromSide: 'l',
          to: 'browser',
          toSide: 'r',
          packet: 'Encrypted Response + HSTS',
          tone: 'info',
          bend: 28,
          active: true
        }
      ]
    },
    {
      id: 'hsts',
      label: 'HSTS Cache',
      stage: '4. Downgrade Defense',
      title: 'Browser caches HSTS to block SSL-stripping attacks',
      explanation:
        'Once the browser receives Strict-Transport-Security, future attempts to visit http://haydermuhib.me are rewritten internally to https:// BEFORE any plaintext packet ever touches the network.',
      snippetLabel: 'Response Header',
      snippet: 'Strict-Transport-Security: max-age=31536000; includeSubDomains; preload',
      activeNodeIds: ['server', 'policy', 'browser'],
      nodeOverrides: {
        policy: {
          status: 'ok',
          fields: [
            { key: 'HSTS', value: 'Cached 1 year ✓', highlight: true, tone: 'ok' },
            { key: 'http:// visit', value: '307 Internal Redirect → https://', highlight: true, tone: 'info' }
          ]
        }
      },
      edges: [
        {
          id: 'e7',
          from: 'server',
          fromSide: 'b',
          to: 'policy',
          toSide: 'r',
          packet: 'Store HSTS rule',
          tone: 'info',
          active: true
        },
        {
          id: 'e8',
          from: 'policy',
          fromSide: 'l',
          to: 'browser',
          toSide: 'b',
          packet: 'Force HTTPS',
          tone: 'ok',
          active: true
        }
      ]
    },
    {
      id: 'mixed-content',
      label: 'Mixed Content',
      stage: '5. Subresources',
      title: 'Active http:// scripts on an https:// page are blocked',
      explanation:
        'If an HTTPS page tries to load <script src="http://..."> or fetch("http://..."), an attacker on the network could alter that script and hijack the entire page. Browsers block active mixed content automatically.',
      snippetLabel: 'Blocked!',
      snippet: 'Mixed Content: Blocked loading active content "http://cdn.example/app.js" from https://haydermuhib.me',
      activeNodeIds: ['browser', 'policy'],
      nodeOverrides: {
        policy: {
          status: 'danger',
          fields: [
            { key: 'Active HTTP', value: 'script / fetch → BLOCKED ✕', highlight: true, tone: 'danger' },
            { key: 'Fix', value: 'Use https:// or CSP upgrade-insecure-requests', highlight: true, tone: 'ok' }
          ]
        }
      },
      edges: [
        {
          id: 'e9',
          from: 'browser',
          fromSide: 'b',
          to: 'policy',
          toSide: 'l',
          packet: 'http:// script blocked!',
          tone: 'danger',
          dashed: true,
          active: true
        }
      ],
      callouts: [
        {
          id: 'c1',
          anchorNodeId: 'policy',
          side: 'b',
          text: 'One insecure script compromises the whole HTTPS origin',
          tone: 'danger'
        }
      ]
    }
  ]
};
