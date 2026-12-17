import type { MindMapConfig } from '../mindMap';

export const JS_DOM_MIND_MAP_CONFIG: MindMapConfig = {
  id: 'js',
  rootTitle: 'JavaScript, DOM & Async',
  title: 'JavaScript & Browser APIs Mind Map',
  buttonLabel: 'JS Mind Map',
  shortLabel: 'JS Map',
  tooltip: 'Interactive JavaScript, DOM, and Async reference map',
  detailSectionLabel: 'Key Methods & Patterns',
  theme: {
    accent: '#CA8A04',
    accentBorder: '#A16207',
    codeBg: '#FEFCE8',
    codeText: '#713F12',
    codeBorder: '#FDE047',
    palette: ['#CA8A04', '#0284C7', '#059669', '#7C3AED', '#DC2626']
  },
  categories: [
    {
      id: 'core',
      title: 'Core Language & Collections',
      color: '#CA8A04',
      description: 'Block-scoped bindings, strict equality, closures, and immutable array pipelines.',
      items: [
        {
          key: 'const / let',
          label: 'Block Scope',
          summary: 'Prefer const by default and let only when reassigning; avoid var.',
          details: [
            { name: '===', values: 'strict equality', note: 'Compares type and value without coercion' },
            { name: '??', values: 'nullish coalescing', note: 'Falls back only on null or undefined' }
          ],
          example: 'const port = config.port ?? 3000;'
        },
        {
          key: 'map / filter / reduce',
          label: 'Functional Arrays',
          summary: 'Transform, narrow, and aggregate arrays without mutating inputs.',
          details: [
            { name: 'toSorted()', values: 'ES2023', note: 'Returns a sorted copy without mutating the original' },
            { name: 'Set / Map', values: 'collections', note: 'O(1) lookups and deduplication' }
          ],
          example: 'const total = prices.filter((p) => p > 0).reduce((a, b) => a + b, 0);'
        }
      ]
    },
    {
      id: 'dom',
      title: 'DOM, Events & Accessibility',
      color: '#0284C7',
      description: 'Query elements, delegate events, and keep interactive widgets keyboard-accessible.',
      items: [
        {
          key: 'addEventListener',
          label: 'Event Delegation',
          summary: 'Attach one listener on a container and match targets with event.target.closest().',
          details: [
            { name: 'textContent', values: 'safe sink', note: 'Inserts plain text without HTML/XSS parsing' },
            { name: 'aria-expanded', values: '"true" | "false"', note: 'Announces disclosure state to screen readers' }
          ],
          example: 'list.addEventListener("click", (e) => { const btn = e.target.closest("button"); });'
        },
        {
          key: '<dialog>.showModal()',
          label: 'Native Modals',
          summary: 'Opens an accessible top-layer modal with Escape dismissal and backdrop.',
          details: [
            { name: 'AbortController', values: 'signal', note: 'Cancels pending fetch requests or cleans up listeners' }
          ],
          example: 'const ctrl = new AbortController();\nfetch(url, { signal: ctrl.signal });'
        },
        {
          key: 'Canvas / Drag & Drop / Geo',
          label: 'HTML5 Browser APIs',
          summary: 'Immediate-mode 2D graphics, native DataTransfer drag-and-drop, and permission-gated Geolocation.',
          details: [
            { name: 'ctx.save() / restore()', values: 'Canvas 2D', note: 'Isolates translate/scale/rotate state per draw call' },
            { name: 'dragover preventDefault()', values: 'Drag & Drop', note: 'Required on drop zones so the drop event fires' },
            { name: 'navigator.geolocation', values: 'Secure Context', note: 'Requires HTTPS/localhost and explicit user permission' }
          ],
          example: 'zone.addEventListener("dragover", (e) => e.preventDefault());'
        }
      ]
    },
    {
      id: 'async',
      title: 'Promises & Async/Await',
      color: '#059669',
      description: 'Coordinate non-blocking work with structured error handling and concurrency helpers.',
      items: [
        {
          key: 'async / await',
          label: 'Async Control Flow',
          summary: 'Write sequential asynchronous steps with try/catch error boundaries.',
          details: [
            { name: 'Promise.all', values: 'fail-fast', note: 'Runs independent promises concurrently' },
            { name: 'Promise.allSettled', values: 'all results', note: 'Collects both fulfilled and rejected outcomes' }
          ],
          example: 'const [user, posts] = await Promise.all([fetchUser(id), fetchPosts(id)]);'
        }
      ]
    }
  ]
};

export const TS_OOP_MIND_MAP_CONFIG: MindMapConfig = {
  id: 'ts',
  rootTitle: 'TypeScript, OOP & Testing',
  title: 'TypeScript, OOP & Testing Mind Map',
  buttonLabel: 'TS Mind Map',
  shortLabel: 'TS Map',
  tooltip: 'Interactive TypeScript, OOP, and Testing reference map',
  detailSectionLabel: 'Type & Test Patterns',
  theme: {
    accent: '#3178C6',
    accentBorder: '#235A97',
    codeBg: '#EFF6FF',
    codeText: '#1E3A8A',
    codeBorder: '#93C5FD',
    palette: ['#3178C6', '#059669', '#7C3AED', '#D97706']
  },
  categories: [
    {
      id: 'types',
      title: 'Type System & Narrowing',
      color: '#3178C6',
      description: 'Model valid states explicitly with unions, generics, and strict null checks.',
      items: [
        {
          key: 'Discriminated Unions',
          label: 'Tagged States',
          summary: 'Attach a shared literal tag field so switch exhaustively narrows every branch.',
          details: [
            { name: 'unknown', values: 'safe top type', note: 'Forces runtime narrowing before property access' },
            { name: 'never', values: 'exhaustiveness', note: 'Catches unhandled union branches at compile time' }
          ],
          example: 'type Result<T> = { ok: true; data: T } | { ok: false; error: string };'
        },
        {
          key: 'Generics & Utilities',
          label: 'Reusable Contracts',
          summary: 'Preserve caller types with <T> and derive shapes with Partial, Pick, Omit, Record.',
          details: [
            { name: 'readonly', values: 'immutability', note: 'Prevents accidental mutation of shared state' },
            { name: 'keyof T', values: 'index query', note: 'Constrains keys to real properties of T' }
          ],
          example: 'function pluck<T, K extends keyof T>(item: T, key: K): T[K] { return item[key]; }'
        }
      ]
    },
    {
      id: 'testing',
      title: 'Testing & Debugging',
      color: '#059669',
      description: 'Prove behavior with deterministic unit tests, mocks, and Red-Green-Refactor cycles.',
      items: [
        {
          key: 'Arrange-Act-Assert',
          label: 'Unit Test Structure',
          summary: 'Set up inputs, invoke the unit under test, and assert exact observable outcomes.',
          details: [
            { name: 'Edge Cases', values: 'empty / 0 / null', note: 'Test boundary conditions before happy paths' },
            { name: 'Spies & Stubs', values: 'isolation', note: 'Replace clocks or network calls for deterministic tests' }
          ],
          example: 'expect(applyDiscount(100, 20)).toBe(80);'
        }
      ]
    }
  ]
};

export const SYSTEMS_MIND_MAP_CONFIG: MindMapConfig = {
  id: 'systems',
  rootTitle: 'Security, Offline & Performance',
  title: 'Security, Offline & Performance Mind Map',
  buttonLabel: 'Systems Map',
  shortLabel: 'Sys Map',
  tooltip: 'Interactive Frontend Security, IndexedDB, and Web Performance map',
  detailSectionLabel: 'Production Guarantees',
  theme: {
    accent: '#0F766E',
    accentBorder: '#115E59',
    codeBg: '#F0FDFA',
    codeText: '#134E4A',
    codeBorder: '#5EEAD4',
    palette: ['#DC2626', '#0F766E', '#475569', '#D97706']
  },
  categories: [
    {
      id: 'security',
      title: 'Frontend Security & Web Crypto',
      color: '#DC2626',
      description: 'Defend against XSS, CSRF, open redirects, and insecure storage.',
      items: [
        {
          key: 'CSP & Sanitization',
          label: 'XSS Defense',
          summary: 'Escape untrusted text, block javascript: and // URLs, and enforce strict CSP headers.',
          details: [
            { name: 'PBKDF2 + AES-GCM', values: 'Web Crypto', note: 'Derive non-extractable keys and use random 96-bit IVs' },
            { name: 'Uint8Array.fill(0)', values: 'buffer zeroing', note: 'Wipe sensitive bytes from RAM on vault lock' }
          ],
          example: 'const iv = crypto.getRandomValues(new Uint8Array(12));'
        },
        {
          key: 'JWT & HTTPS / TLS 1.3',
          label: 'Tokens & Transport',
          summary: 'JWT Base64URL payloads are readable on the client; verify signatures server-side and enforce HTTPS + HSTS.',
          details: [
            { name: 'header.payload.sig', values: 'JWT', note: 'Never store secrets in payloads; reject alg="none"; check exp in seconds' },
            { name: 'Strict-Transport-Security', values: 'HSTS', note: 'Prevents SSL-stripping downgrades and blocks mixed content' },
            { name: 'window.isSecureContext', values: 'HTTPS / localhost', note: 'Required for Web Crypto, Service Workers, and Geolocation' }
          ],
          example: 'Strict-Transport-Security: max-age=31536000; includeSubDomains; preload'
        }
      ]
    },
    {
      id: 'offline',
      title: 'Offline-First & Storage',
      color: '#0F766E',
      description: 'Persist structured client data in IndexedDB and cache assets via Service Workers.',
      items: [
        {
          key: 'IndexedDB + Cache API',
          label: 'Zero-Connectivity UX',
          summary: 'Queue mutations locally and replay them safely once the network returns.',
          details: [
            { name: 'Cache-First', values: 'static assets', note: 'Instant shell startup from Cache Storage' },
            { name: 'Stale-While-Revalidate', values: 'dynamic data', note: 'Serve cached data immediately while refreshing' }
          ],
          example: 'const cache = await caches.open("app-shell-v1");'
        }
      ]
    },
    {
      id: 'perf',
      title: 'Rendering & Core Web Vitals',
      color: '#475569',
      description: 'Keep LCP <= 2.5s, CLS <= 0.1, and INP <= 200ms with compositor-friendly updates.',
      items: [
        {
          key: 'Batch Reads & Writes',
          label: 'Avoid Layout Thrash',
          summary: 'Measure DOM geometry before mutating styles, and animate transform/opacity only.',
          details: [
            { name: 'Virtualization', values: 'visible window', note: 'Render only visible rows for large lists' },
            { name: 'Web Workers', values: 'off-main-thread', note: 'Move heavy CPU loops off the UI thread' }
          ],
          example: 'requestAnimationFrame(() => el.style.transform = `translateX(${x}px)`);'
        }
      ]
    }
  ]
};

export const SVELTE_TAURI_MIND_MAP_CONFIG: MindMapConfig = {
  id: 'svelte_tauri',
  rootTitle: 'Svelte 5, Tauri 2 & Release',
  title: 'Svelte 5, Tauri 2 & Production Workflow Mind Map',
  buttonLabel: 'App Map',
  shortLabel: 'App Map',
  tooltip: 'Interactive Svelte 5 Runes, Tauri 2 IPC, and Production Workflow map',
  detailSectionLabel: 'Architecture Patterns',
  theme: {
    accent: '#FF3E00',
    accentBorder: '#CC3200',
    codeBg: '#FFF7ED',
    codeText: '#7C2D12',
    codeBorder: '#FDBA74',
    palette: ['#FF3E00', '#0891B2', '#4F46E5']
  },
  categories: [
    {
      id: 'svelte5',
      title: 'Svelte 5 Runes',
      color: '#FF3E00',
      description: 'Fine-grained reactivity without a Virtual DOM.',
      items: [
        {
          key: '$state / $derived / $effect',
          label: 'Reactive Primitives',
          summary: 'Declare reactive state with $state, compute pure values with $derived, run side effects in $effect.',
          details: [
            { name: '$props()', values: 'component API', note: 'Typed props with explicit defaults' },
            { name: '{#snippet} / {@render}', values: 'composition', note: 'Pass reusable template blocks cleanly' }
          ],
          example: 'let count = $state(0);\nlet doubled = $derived(count * 2);'
        }
      ]
    },
    {
      id: 'tauri2',
      title: 'Tauri 2 Native Desktop & Release',
      color: '#0891B2',
      description: 'Least-privilege capabilities, Rust IPC commands, and automated CI/CD shipping.',
      items: [
        {
          key: 'invoke() + Capabilities',
          label: 'Safe IPC Bridge',
          summary: 'Call Rust commands via invoke() while locking filesystem access to scoped capability paths.',
          details: [
            { name: 'Path Normalization', values: 'security', note: 'Reject .. traversal and enforce trailing slash boundaries' },
            { name: 'CI Gates', values: 'lint + test + build', note: 'Block merges unless typecheck, tests, and bundle checks pass' }
          ],
          example: 'const result = await invoke("save_note", { path, body });'
        }
      ]
    }
  ]
};

export const DEVTOOLS_CURL_MIND_MAP_CONFIG: MindMapConfig = {
  id: 'devtools_curl',
  rootTitle: 'DevTools, HTTP & curl',
  title: 'Browser DevTools & curl Mastery Mind Map',
  buttonLabel: 'DevTools Map',
  shortLabel: 'Tools Map',
  tooltip: 'Interactive Browser DevTools and curl HTTP CLI reference map',
  detailSectionLabel: 'Commands & Panels',
  theme: {
    accent: '#059669',
    accentBorder: '#047857',
    codeBg: '#ECFDF5',
    codeText: '#064E3B',
    codeBorder: '#6EE7B7',
    palette: ['#059669', '#0284C7', '#D97706', '#7C3AED']
  },
  categories: [
    {
      id: 'devtools_panels',
      title: 'Browser DevTools Panels',
      color: '#0284C7',
      description: 'Inspect DOM, Box Model, runtime state, network waterfalls, client storage, and frame performance.',
      items: [
        {
          key: 'Elements & Computed',
          label: 'DOM & Box Model',
          summary: 'Inspect live DOM, box-sizing dimensions, winning specificity rules, and forced :hover/:focus states.',
          details: [
            { name: '$0', values: 'Console shortcut', note: 'References the node currently selected in Elements' },
            { name: ':hov', values: 'Force state', note: 'Locks :hover, :focus-visible, or :active for inspection' }
          ],
          example: 'getComputedStyle($0).boxSizing'
        },
        {
          key: 'Network & Sources',
          label: 'Wire & Breakpoints',
          summary: 'Read TTFB vs download timing bars, Copy as cURL, and pause bugs with conditional breakpoints.',
          details: [
            { name: 'Copy as cURL', values: 'Network panel', note: 'Reproduces exact HTTP method, headers, and body in terminal' },
            { name: 'Conditional Breakpoint', values: 'Sources panel', note: 'Pauses only when a JS expression like status >= 400 is true' }
          ],
          example: 'Right-click Network row -> Copy -> Copy as cURL'
        },
        {
          key: 'Security & Throttling',
          label: 'Headers & Slow 3G',
          summary: 'Audit HSTS, CSP, nosniff, and X-Frame-Options headers, and test Slow 3G / Offline / Device Mode resilience.',
          details: [
            { name: 'Security Headers', values: 'HSTS + CSP + nosniff', note: 'Verify HTTPS transport and clickjacking/XSS protections' },
            { name: 'Network Throttling', values: 'Slow 3G / Offline', note: 'Exposes missing spinners, double-submits, and race conditions' }
          ],
          example: 'curl -I https://api.haydermuhib.me/website'
        }
      ]
    },
    {
      id: 'curl_cli',
      title: 'curl Diagnostics & Authenticated Sessions',
      color: '#059669',
      description: 'Diagnose every 2xx–5xx response, measure DNS/TLS/TTFB latency, manage authenticated sessions, and test CORS from any terminal.',
      items: [
        {
          key: 'Response Diagnostics',
          label: '2xx–5xx & Timing (-w)',
          summary: 'Inspect status codes, Content-Type mismatches (HTML 502 traps), Retry-After, and DNS/TLS/TTFB timing via -o /dev/null -w.',
          details: [
            { name: '2xx / 304 / 3xx', values: 'Healthy & Redirects', note: 'Verify Content-Type matches JSON and follow Location with -L' },
            { name: '4xx / 5xx', values: '401/403/429 & 500/502/504', note: 'Separate client/auth bugs from reverse-proxy 502/504 upstream failures' }
          ],
          example: 'curl -sS -o /dev/null -w "code=%{http_code} ttfb=%{time_starttransfer}s total=%{time_total}s" https://api.haydermuhib.me/website'
        },
        {
          key: 'Authenticated Sessions',
          label: 'Login → Token → Logout',
          summary: 'Persist HttpOnly session cookies (-c/-b) or Bearer tokens across data requests, rotate on 401 refresh, and revoke on logout.',
          details: [
            { name: '-c / -b cookies.txt', values: 'Stateful Cookie Jar', note: 'Saves Set-Cookie on /auth/login and attaches Cookie on /auth/me' },
            { name: '401 vs 403 & Logout', values: 'AuthN vs AuthZ', note: '401 = missing/expired/revoked token; 403 = valid session, wrong role' }
          ],
          example: 'curl -i -b cookies.txt https://api.haydermuhib.me/auth/me'
        },
        {
          key: 'Uploads, Streams & CORS',
          label: '-F, -N & -X OPTIONS',
          summary: 'Send multipart file uploads (-F), stream SSE responses unbuffered (-N), and probe raw CORS headers with -X OPTIONS.',
          details: [
            { name: '-F & -N', values: 'Files & SSE', note: 'Multipart @file uploads and unbuffered streaming output' },
            { name: '-X OPTIONS + Origin', values: 'CORS preflight', note: 'Reveals raw Access-Control-Allow-* headers without browser blocking' }
          ],
          example: 'curl -i -X OPTIONS https://api.haydermuhib.me/cors -H "Origin: https://haydermuhib.me"'
        }
      ]
    }
  ]
};

export const FULLSTACK_BACKEND_MIND_MAP_CONFIG: MindMapConfig = {
  id: 'fullstack_backend',
  rootTitle: 'Backend APIs, SQL & Server Security',
  title: 'Full-Stack Backend, SQL & Server Security Mind Map',
  buttonLabel: 'Backend Map',
  shortLabel: 'Backend Map',
  tooltip: 'Interactive Backend REST APIs, Relational SQL, OAuth 2.0, RBAC & Rate Limiting reference map',
  detailSectionLabel: 'Patterns & Defenses',
  theme: {
    accent: '#4F46E5',
    accentBorder: '#3730A3',
    codeBg: '#EEF2FF',
    codeText: '#1E1B4B',
    codeBorder: '#A5B4FC',
    palette: ['#4F46E5', '#0284C7', '#B91C1C', '#059669']
  },
  categories: [
    {
      id: 'rest_architecture',
      title: 'Backend HTTP & REST Architecture',
      color: '#4F46E5',
      description: 'Structure servers with middleware chains, schema validation, ETag caching, idempotency, and central error boundaries.',
      items: [
        {
          key: 'Middleware & Validation',
          label: 'Safe API Boundaries',
          summary: 'Validate & strip unknown body fields (422), cap pagination limits, and hide stack traces behind a central error boundary.',
          details: [
            { name: 'Idempotency-Key', values: 'safe retries', note: 'Caches POST outcome so retried payment/order calls never double-execute' },
            { name: 'ETag + 304', values: 'conditional GET', note: 'Matches If-None-Match to skip redundant JSON transfers' }
          ],
          example: 'router.use(requestId, validateBody(schema), errorBoundary);'
        }
      ]
    },
    {
      id: 'sql_defense',
      title: 'Relational SQL & Injection Prevention',
      color: '#0284C7',
      description: 'Enforce primary/foreign keys, JOINs, composite B-Tree indexes, ACID transactions, and prepared statements.',
      items: [
        {
          key: 'Parameterized Queries ($1 / ?)',
          label: 'Zero SQL Injection',
          summary: 'Compile the SQL AST first and bind untrusted values separately; allowlist dynamic ORDER BY column identifiers.',
          details: [
            { name: 'ACID Transactions', values: 'BEGIN / ROLLBACK', note: 'Multi-step mutations commit atomically or roll back completely' },
            { name: 'Leftmost Index Prefix', values: 'B-Tree', note: 'Composite INDEX (a, b) serves WHERE a and WHERE a,b but not WHERE b alone' }
          ],
          example: 'db.query("SELECT id, email FROM users WHERE email = $1", [email]);'
        }
      ]
    },
    {
      id: 'server_security',
      title: 'AuthN, AuthZ/RBAC, OAuth 2.0 & Rate Limiting',
      color: '#B91C1C',
      description: 'Defense in depth: Rate Limit (429) -> Authentication (401) -> RBAC & Ownership (403) -> Parameterized DB.',
      items: [
        {
          key: 'AuthN (401) vs AuthZ (403)',
          label: 'Identity & Permissions',
          summary: 'Hash passwords with Argon2id/bcrypt + 16B salt, rotate session IDs on login, and verify resource.ownerId to stop IDOR.',
          details: [
            { name: 'OAuth 2.0 + PKCE', values: 'S256 + state', note: 'Prevents authorization code interception and login CSRF' },
            { name: 'Token Bucket (429)', values: 'Retry-After', note: 'Throttles brute force and scraping before traffic hits auth or DB' }
          ],
          example: 'if (doc.ownerId !== user.id && user.role !== "admin") return 403;'
        }
      ]
    }
  ]
};
