import type { MindMapConfig } from '../mindMap';

export const SYSTEMS_MIND_MAP_CONFIG: MindMapConfig = {
  id: 'systems',
  rootTitle: 'Security, Web Crypto, Offline & Performance',
  title: 'Frontend Security, Web Crypto, IndexedDB, SW & Performance Mind Map',
  buttonLabel: 'Systems Map',
  shortLabel: 'Sys Map',
  tooltip: 'Complete Frontend Security, Web Crypto, IndexedDB, Service Workers, Rendering & Core Web Vitals map',
  detailSectionLabel: 'APIs, Budgets & Guarantees',
  theme: {
    accent: '#0F766E',
    accentBorder: '#115E59',
    codeBg: '#F0FDFA',
    codeText: '#134E4A',
    codeBorder: '#5EEAD4',
    palette: ['#DC2626', '#7C3AED', '#0F766E', '#0284C7', '#475569']
  },
  categories: [
    {
      id: 'frontend_security',
      title: 'Frontend Security & Browser Defenses',
      color: '#DC2626',
      description: 'Defending against XSS, open redirects, CSRF, clickjacking, and supply-chain tampering.',
      items: [
        {
          key: 'XSS & Safe Sinks',
          label: 'Output Encoding & URL Validation',
          summary: 'Prevent untrusted text from executing as HTML or JavaScript inside the DOM.',
          details: [
            { name: 'textContent / createTextNode', values: 'safe default', note: 'Escapes <, >, &, quotes automatically; avoid innerHTML/document.write' },
            { name: 'URL Protocol Allowlist', values: 'https:, http:, mailto:', note: 'Reject javascript:, data:, and protocol-relative //evil.com redirects' },
            { name: 'HTML Sanitization', values: 'DOMPurify', note: 'When rich HTML is unavoidable, strip <script>, on* handlers, and SVG XSS vectors' }
          ],
          example: 'const u = new URL(raw, location.origin);\nif (u.protocol !== "https:") throw new Error("Unsafe URL");'
        },
        {
          key: 'CSP, CSRF, CORS & SRI',
          label: 'Security Headers & Isolation',
          summary: 'Layered browser policies limit blast radius even if a bug slips through.',
          details: [
            { name: 'Content-Security-Policy', values: "default-src 'self'; object-src 'none'; frame-ancestors 'none'", note: 'Blocks inline injected scripts and clickjacking iframes' },
            { name: 'CSRF Defense', values: 'SameSite=Lax|Strict + CSRF Token', note: 'Prevents cross-site forged POST/PUT requests carrying cookies' },
            { name: 'CORS & SRI', values: 'Access-Control-Allow-Origin / integrity="sha384-..."', note: 'Explicit origin allowlist (never * with credentials); SRI verifies CDN bundles' }
          ],
          example: "Content-Security-Policy: default-src 'self'; script-src 'self'; frame-ancestors 'none'"
        },
        {
          key: 'JWT & HTTPS / TLS 1.3 / HSTS',
          label: 'Tokens & Encrypted Transport',
          summary: 'JWT payloads are readable Base64URL text; enforce TLS 1.3 + HSTS and verify signatures server-side.',
          details: [
            { name: 'JWT (header.payload.sig)', values: 'integrity, not secrecy', note: 'Never put secrets in payloads; reject alg="none"; server enforces exp/nbf/iss' },
            { name: 'Strict-Transport-Security', values: 'max-age=31536000; includeSubDomains; preload', note: 'Forces browser auto-upgrade to HTTPS before any plaintext packet leaves' },
            { name: 'window.isSecureContext', values: 'HTTPS / localhost', note: 'Required for crypto.subtle, Service Workers, Geolocation, and Clipboard APIs' }
          ],
          example: 'Strict-Transport-Security: max-age=31536000; includeSubDomains; preload'
        }
      ]
    },
    {
      id: 'web_crypto',
      title: 'Web Crypto API (crypto.subtle)',
      color: '#7C3AED',
      description: 'Native constant-time browser cryptography for hashing, PBKDF2 key derivation, AES-GCM, and signing.',
      items: [
        {
          key: 'Randomness & SHA-256',
          label: 'getRandomValues, randomUUID & digest',
          summary: 'Use CSPRNG (never Math.random!) for tokens, salts, nonces, and IVs.',
          details: [
            { name: 'crypto.getRandomValues(Uint8Array)', values: 'CSPRNG bytes', note: 'Generate 12-byte AES-GCM IVs and 16-byte salts safely' },
            { name: 'crypto.randomUUID()', values: 'UUID v4', note: 'Collision-safe request IDs, idempotency keys, and entity IDs' },
            { name: 'crypto.subtle.digest("SHA-256", bytes)', values: 'ArrayBuffer hash', note: 'Use TextEncoder().encode(str) -> digest for PKCE S256 or checksums' }
          ],
          example: 'const iv = crypto.getRandomValues(new Uint8Array(12));\nconst hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));'
        },
        {
          key: 'PBKDF2 + AES-GCM',
          label: 'Authenticated Encryption in RAM',
          summary: 'Derive non-extractable keys from passphrases and encrypt with unique random IVs per message.',
          details: [
            { name: 'importKey + deriveKey (PBKDF2)', values: 'SHA-256, >= 100k iterations, 16B salt', note: 'Set extractable: false so JS cannot export raw key bytes' },
            { name: 'subtle.encrypt / decrypt (AES-GCM)', values: '{ name: "AES-GCM", iv }', note: 'Provides confidentiality AND tamper-detecting authentication tag; NEVER reuse an IV with the same key' },
            { name: 'Uint8Array.fill(0)', values: 'buffer zeroing', note: 'Overwrite plaintext/key typed arrays in memory when locking a vault' }
          ],
          example: 'const cipher = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, plaintextBytes);'
        }
      ]
    },
    {
      id: 'offline_storage',
      title: 'Offline-First, IndexedDB & Service Workers',
      color: '#0F766E',
      description: 'Transactional client databases, Cache Storage API, Service Worker lifecycle, and sync queues.',
      items: [
        {
          key: 'IndexedDB API',
          label: 'Structured Transactional Storage',
          summary: 'Async, indexed, gigabyte-scale browser database for offline-first apps.',
          details: [
            { name: 'indexedDB.open(name, version)', values: 'onupgradeneeded', note: 'Create object stores (createObjectStore) and indexes (createIndex) during schema upgrade' },
            { name: 'db.transaction(store, mode)', values: '"readonly" | "readwrite"', note: 'All store operations (get, put, add, delete, getAll) run atomically inside transactions' },
            { name: 'Offline Mutation Queue', values: 'outbox store + replay', note: 'Persist edits locally first, then replay with Idempotency-Key once navigator.onLine returns' }
          ],
          example: 'const tx = db.transaction("notes", "readwrite");\ntx.objectStore("notes").put({ id: 1, title: "Offline Note" });'
        },
        {
          key: 'Service Worker & Cache API',
          label: 'Lifecycle & 5 Caching Strategies',
          summary: 'Programmable network proxy that delivers instant offline startup and resilient API reads.',
          details: [
            { name: 'Lifecycle', values: 'register -> install -> activate -> fetch', note: 'Precache app shell in install; prune old cache versions in activate' },
            { name: 'Cache-First', values: 'hashed static assets', note: 'Instant startup from caches.match(req), falling back to network' },
            { name: 'Network-First', values: 'fresh HTML / API', note: 'Try fetch() first, serve cached copy only when offline' },
            { name: 'Stale-While-Revalidate', values: 'fast + fresh', note: 'Return cached response immediately while updating cache in the background' }
          ],
          example: 'const cache = await caches.open("app-shell-v2");\nawait cache.addAll(["/", "/index.html", "/app.js"]);'
        }
      ]
    },
    {
      id: 'rendering_perf',
      title: 'Browser Rendering & Core Web Vitals',
      color: '#475569',
      description: 'Critical Rendering Path stages, Core Web Vitals budgets, virtualization, and Web Workers.',
      items: [
        {
          key: 'Critical Rendering Path',
          label: 'Parse -> Style -> Layout -> Paint -> Composite',
          summary: 'Skip Layout and Paint during animations by only animating GPU-composited properties.',
          details: [
            { name: 'DOM + CSSOM -> Render Tree', values: 'parse & match', note: 'Render-blocking <link rel="stylesheet"> delays First Contentful Paint' },
            { name: 'Layout (Reflow) Thrashing', values: 'avoid interleaved read/write', note: 'Batch geometry reads (getBoundingClientRect) BEFORE style writes (style.width)' },
            { name: 'Compositor-Only Motion', values: 'transform & opacity', note: 'Runs smoothly at 60-120fps on GPU thread without recalculating layout' }
          ],
          example: 'requestAnimationFrame(() => { card.style.transform = `translate3d(${x}px, 0, 0)`; });'
        },
        {
          key: 'Core Web Vitals Budgets',
          label: 'LCP, INP & CLS Thresholds',
          summary: 'Measure real user loading speed, interaction responsiveness, and visual stability.',
          details: [
            { name: 'LCP <= 2.5s', values: 'Largest Contentful Paint', note: 'Preload hero image with fetchpriority="high", compress assets, minimize TTFB' },
            { name: 'INP <= 200ms', values: 'Interaction to Next Paint', note: 'Break up Long Tasks (> 50ms) so clicks and typing paint promptly' },
            { name: 'CLS <= 0.1', values: 'Cumulative Layout Shift', note: 'Always set width/height or aspect-ratio on images, ads, and embeds' }
          ],
          example: 'new PerformanceObserver((list) => console.log(list.getEntries())).observe({ type: "largest-contentful-paint", buffered: true });'
        },
        {
          key: 'Workers, Virtualization & Memory',
          label: 'Off-Main-Thread & Leak Prevention',
          summary: 'Keep the UI thread responsive under large datasets and long-lived sessions.',
          details: [
            { name: 'List Virtualization', values: 'render visible window only', note: 'Render ~25 visible rows instead of 50,000 DOM nodes' },
            { name: 'Web Workers', values: 'new Worker(), postMessage()', note: 'Offload heavy parsing, crypto, or search indexing off the UI thread' },
            { name: 'Memory Leak Guards', values: 'cleanup listeners & timers', note: 'Always clearInterval, AbortController.abort(), and release detached DOM references' }
          ],
          example: 'const worker = new Worker(new URL("./search.worker.ts", import.meta.url), { type: "module" });'
        }
      ]
    }
  ]
};
