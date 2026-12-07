import type { MindMapConfig } from '../lib/mindMap';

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
