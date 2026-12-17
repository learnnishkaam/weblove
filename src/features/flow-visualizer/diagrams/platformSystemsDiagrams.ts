import type { FlowDiagram } from '../types';

export const SERVICE_WORKER_CACHING: FlowDiagram = {
  id: 'service_worker_caching',
  title: 'Service Worker Lifecycle & Offline Caching Strategies',
  subtitle: 'How a programmable browser proxy intercepts fetch() to serve instant offline apps',
  category: 'browser-api',
  nodes: [
    {
      id: 'page',
      kind: 'browser',
      title: 'Web App Page',
      subtitle: 'fetch("/app.js") & /api/tasks',
      badge: 'Client',
      x: 20,
      y: 100,
      w: 220,
      fields: [
        { key: 'Context', value: 'HTTPS / localhost only' },
        { key: 'Status', value: 'Online or Offline' }
      ]
    },
    {
      id: 'sw',
      kind: 'gate',
      title: 'Service Worker Proxy',
      subtitle: 'install -> activate -> fetch',
      badge: 'SW Thread',
      x: 315,
      y: 100,
      w: 235,
      fields: [
        { key: 'State', value: 'activated & controlling' },
        { key: 'Hook', value: 'self.addEventListener("fetch")' }
      ]
    },
    {
      id: 'cache',
      kind: 'storage',
      title: 'Cache Storage + IDB',
      subtitle: 'Offline assets & outbox queue',
      badge: 'Local Disk',
      x: 625,
      y: 20,
      w: 235,
      fields: [
        { key: 'Cache', value: 'app-shell-v2 (0ms)' },
        { key: 'IndexedDB', value: 'Structured offline data' }
      ]
    },
    {
      id: 'network',
      kind: 'server',
      title: 'Origin Server',
      subtitle: 'https://api.haydermuhib.me',
      badge: 'Network',
      x: 625,
      y: 215,
      w: 235,
      fields: [
        { key: 'Fresh Data', value: '200 OK JSON' },
        { key: 'Offline?', value: 'Unreachable (fallback!)' }
      ]
    }
  ],
  steps: [
    {
      id: 'install-activate',
      label: '1. Install & Activate',
      stage: '1. Precache Shell',
      title: 'install caches static app shell; activate deletes outdated cache versions',
      explanation:
        'When registered over HTTPS, the install event precaches core HTML/CSS/JS files into Cache Storage. On activate, delete old cache keys (e.g. app-shell-v1) so stale bundles never linger.',
      snippetLabel: 'Service Worker',
      snippet: 'self.addEventListener("install", (e) => e.waitUntil(caches.open("v2").then((c) => c.addAll(["/", "/app.js"]))));',
      activeNodeIds: ['page', 'sw', 'cache'],
      edges: [
        {
          id: 'e1',
          from: 'page',
          fromSide: 'r',
          to: 'sw',
          toSide: 'l',
          packet: 'register("/sw.js")',
          tone: 'info',
          active: true
        },
        {
          id: 'e2',
          from: 'sw',
          fromSide: 'r',
          to: 'cache',
          toSide: 'l',
          packet: 'Precache shell (v2)',
          tone: 'ok',
          active: true
        }
      ]
    },
    {
      id: 'cache-first',
      label: '2. Cache-First',
      stage: '2. Static Assets',
      title: 'Cache-First serves hashed JS/CSS/fonts immediately in ~0ms',
      explanation:
        'For versioned static assets, the Service Worker checks caches.match(req) first and returns instantly without touching the network, falling back to fetch() only on a cache miss.',
      activeNodeIds: ['page', 'sw', 'cache'],
      nodeOverrides: {
        cache: {
          status: 'ok',
          fields: [
            { key: 'HIT', value: '/app.js (0ms offline ✓)', highlight: true, tone: 'ok' },
            { key: 'Network', value: 'Skipped completely', highlight: true, tone: 'info' }
          ]
        }
      },
      edges: [
        {
          id: 'e3',
          from: 'page',
          fromSide: 'r',
          to: 'sw',
          toSide: 'l',
          packet: 'GET /app.js',
          tone: 'info',
          active: true
        },
        {
          id: 'e4',
          from: 'cache',
          fromSide: 'l',
          to: 'sw',
          toSide: 'r',
          packet: 'Cache HIT (0ms)',
          tone: 'ok',
          bend: 26,
          active: true
        }
      ]
    },
    {
      id: 'swr',
      label: '3. Stale-While-Revalidate',
      stage: '3. Fast + Fresh API',
      title: 'Return cached JSON immediately while refreshing from the network in background',
      explanation:
        'Stale-While-Revalidate gives instant UI rendering from Cache Storage while quietly fetching a fresh response from the origin server and updating the cache for the next visit.',
      activeNodeIds: ['sw', 'cache', 'network'],
      nodeOverrides: {
        sw: { status: 'ok', fields: [{ key: 'Strategy', value: 'Serve cache + refresh', highlight: true, tone: 'ok' }] }
      },
      edges: [
        {
          id: 'e5',
          from: 'sw',
          fromSide: 'r',
          to: 'cache',
          toSide: 'l',
          packet: '1. Serve cached JSON',
          tone: 'ok',
          active: true
        },
        {
          id: 'e6',
          from: 'sw',
          fromSide: 'r',
          to: 'network',
          toSide: 'l',
          packet: '2. Background refresh',
          tone: 'info',
          dashed: true,
          active: true
        }
      ]
    },
    {
      id: 'offline-fallback',
      label: '4. Offline Fallback',
      stage: '4. Zero Connectivity',
      title: 'When offline, network fails gracefully to cached data + IndexedDB outbox',
      explanation:
        'If fetch() rejects because the user is in a tunnel or airplane mode, the Service Worker serves cached reads and the app queues mutations in IndexedDB for idempotent replay once online.',
      activeNodeIds: ['page', 'sw', 'cache', 'network'],
      nodeOverrides: {
        network: { status: 'danger', fields: [{ key: 'Status', value: 'Offline (ERR_INTERNET_DISCONNECTED)', highlight: true, tone: 'danger' }] },
        cache: { status: 'ok', fields: [{ key: 'Fallback', value: 'Served cached response ✓', highlight: true, tone: 'ok' }] }
      },
      edges: [
        {
          id: 'e7',
          from: 'sw',
          fromSide: 'r',
          to: 'network',
          toSide: 'l',
          packet: 'Network failed',
          tone: 'danger',
          dashed: true,
          active: true
        },
        {
          id: 'e8',
          from: 'cache',
          fromSide: 't',
          to: 'page',
          toSide: 't',
          packet: 'Offline UI still works ✓',
          tone: 'ok',
          bend: -34,
          active: true
        }
      ]
    }
  ]
};

export const BROWSER_RENDERING_PIPELINE: FlowDiagram = {
  id: 'browser_rendering_pipeline',
  title: 'Browser Critical Rendering Path & GPU Compositing',
  subtitle: 'Parse -> Style -> Layout -> Paint -> Composite: why transform/opacity stay at 60fps',
  category: 'devtools',
  nodes: [
    {
      id: 'parse',
      kind: 'dom',
      title: '1. Parse & Style',
      subtitle: 'DOM + CSSOM -> Render Tree',
      badge: 'Style',
      x: 20,
      y: 95,
      w: 215,
      fields: [
        { key: 'Inputs', value: 'HTML + CSS rules' },
        { key: 'Output', value: 'Styled Render Tree' }
      ]
    },
    {
      id: 'layout',
      kind: 'gate',
      title: '2. Layout (Reflow)',
      subtitle: 'Compute box x, y, w, h',
      badge: 'Expensive CPU',
      x: 310,
      y: 25,
      w: 230,
      fields: [
        { key: 'Triggered by', value: 'width, height, top, left' },
        { key: 'Risk', value: 'Layout thrash & CLS' }
      ]
    },
    {
      id: 'paint',
      kind: 'canvas',
      title: '3. Paint',
      subtitle: 'Rasterize pixels, text, shadows',
      badge: 'Pixels',
      x: 310,
      y: 215,
      w: 230,
      fields: [
        { key: 'Triggered by', value: 'color, background, shadow' },
        { key: 'Output', value: 'Painted layer bitmaps' }
      ]
    },
    {
      id: 'composite',
      kind: 'browser',
      title: '4. GPU Composite',
      subtitle: 'Assemble layers on screen',
      badge: '60-120fps GPU',
      x: 615,
      y: 95,
      w: 240,
      fields: [
        { key: 'Fast Props', value: 'transform & opacity only' },
        { key: 'Frame Budget', value: '16.6ms @ 60Hz' }
      ]
    }
  ],
  steps: [
    {
      id: 'render-tree',
      label: '1. Render Tree',
      stage: '1. Parse & Style',
      title: 'Browser parses HTML into DOM, CSS into CSSOM, and merges visible nodes',
      explanation:
        'Elements with display: none are excluded from the Render Tree (unlike visibility: hidden, which still occupies layout space). Render-blocking CSS pauses First Contentful Paint until downloaded.',
      activeNodeIds: ['parse', 'layout'],
      edges: [
        {
          id: 'e1',
          from: 'parse',
          fromSide: 'r',
          to: 'layout',
          toSide: 'l',
          packet: 'Visible Render Tree',
          tone: 'info',
          active: true
        }
      ]
    },
    {
      id: 'reflow-cost',
      label: '2. Layout Cost',
      stage: '2. Reflow Warning',
      title: 'Animating width/top/left forces expensive Layout + Paint on every frame',
      explanation:
        'Changing geometric properties forces the main thread to recalculate positions of sibling/parent boxes (Reflow) and repaint pixels. Reading offsetHeight right after writing style.width causes Layout Thrashing.',
      snippetLabel: 'Avoid Layout Thrash',
      snippet: '// Batch reads BEFORE writes:\nconst heights = cards.map((c) => c.offsetHeight);\ncards.forEach((c, i) => (c.style.minHeight = heights[i] + "px"));',
      activeNodeIds: ['layout', 'paint', 'composite'],
      nodeOverrides: {
        layout: {
          status: 'danger',
          fields: [
            { key: 'Mutated', value: 'el.style.left = "40px" ✕', highlight: true, tone: 'danger' },
            { key: 'Cost', value: 'Full Layout + Paint!', highlight: true, tone: 'danger' }
          ]
        }
      },
      edges: [
        {
          id: 'e2',
          from: 'layout',
          fromSide: 'b',
          to: 'paint',
          toSide: 't',
          packet: 'Recalculate + Repaint',
          tone: 'danger',
          active: true
        },
        {
          id: 'e3',
          from: 'paint',
          fromSide: 'r',
          to: 'composite',
          toSide: 'l',
          packet: 'Upload textures',
          tone: 'warn',
          active: true
        }
      ]
    },
    {
      id: 'gpu-fast-path',
      label: '3. GPU Fast Path',
      stage: '3. Composite Only',
      title: 'Animating transform and opacity skips Layout AND Paint completely',
      explanation:
        'The GPU compositor moves or fades pre-painted layers directly without touching CPU Layout or Paint, keeping animations locked at 60fps and preserving INP <= 200ms.',
      snippetLabel: 'Compositor-Friendly',
      snippet: '.card { transition: transform 200ms ease, opacity 200ms ease; }\n.card:hover { transform: translateY(-4px); }',
      activeNodeIds: ['parse', 'composite'],
      nodeOverrides: {
        composite: {
          status: 'ok',
          fields: [
            { key: 'transform / opacity', value: 'Skips Layout & Paint ✓', highlight: true, tone: 'ok' },
            { key: 'FPS', value: 'Smooth 60-120fps GPU', highlight: true, tone: 'ok' }
          ]
        }
      },
      edges: [
        {
          id: 'e4',
          from: 'parse',
          fromSide: 'r',
          to: 'composite',
          toSide: 'l',
          packet: 'Direct GPU Composite ✓',
          tone: 'ok',
          active: true
        }
      ],
      callouts: [
        {
          id: 'c1',
          anchorNodeId: 'composite',
          side: 't',
          text: 'Always animate transform & opacity, never top/left!',
          tone: 'ok'
        }
      ]
    },
    {
      id: 'cwv',
      label: '4. Web Vitals',
      stage: '4. Budgets',
      title: 'Core Web Vitals measure loading (LCP), responsiveness (INP), and stability (CLS)',
      explanation:
        'Keep LCP <= 2.5s (preload hero images), INP <= 200ms (split Long Tasks > 50ms), and CLS <= 0.1 (always reserve width/height or aspect-ratio on images and embeds).',
      activeNodeIds: ['layout', 'composite'],
      nodeOverrides: {
        layout: { status: 'ok', fields: [{ key: 'CLS <= 0.1', value: 'Explicit img width/height ✓', highlight: true, tone: 'ok' }] },
        composite: { status: 'ok', fields: [{ key: 'LCP / INP', value: '<= 2.5s / <= 200ms ✓', highlight: true, tone: 'ok' }] }
      },
      edges: [
        {
          id: 'e5',
          from: 'layout',
          fromSide: 'r',
          to: 'composite',
          toSide: 'l',
          packet: 'Zero unexpected shifts ✓',
          tone: 'ok',
          active: true
        }
      ]
    }
  ]
};

export const SVELTE5_REACTIVITY_SIGNALS: FlowDiagram = {
  id: 'svelte5_reactivity_signals',
  title: 'Svelte 5 Compile-Time Reactivity & Fine-Grained Signals',
  subtitle: 'No Virtual DOM diffing: how $state -> $derived updates only the exact DOM text node',
  category: 'browser-api',
  nodes: [
    {
      id: 'sfc',
      kind: 'dom',
      title: 'Component (.svelte)',
      subtitle: 'Compiled at build time',
      badge: 'Svelte 5',
      x: 20,
      y: 95,
      w: 220,
      fields: [
        { key: 'let count', value: '$state(0)' },
        { key: 'let doubled', value: '$derived(count * 2)' }
      ]
    },
    {
      id: 'signal',
      kind: 'api',
      title: '$state Signal Graph',
      subtitle: 'Tracks exact readers',
      badge: 'Signal',
      x: 315,
      y: 25,
      w: 235,
      fields: [
        { key: 'count', value: '0 -> 1 (version++)' },
        { key: 'subscribers', value: '[doubled, textNode]' }
      ]
    },
    {
      id: 'derived',
      kind: 'gate',
      title: '$derived Lazy Memo',
      subtitle: 'Recomputes only when read',
      badge: 'Computed',
      x: 315,
      y: 215,
      w: 235,
      fields: [
        { key: 'Status', value: 'Marked dirty -> recompute' },
        { key: 'doubled', value: '2' }
      ]
    },
    {
      id: 'dom',
      kind: 'browser',
      title: 'Targeted DOM Node',
      subtitle: 'Zero Virtual DOM diff!',
      badge: 'Direct DOM',
      x: 625,
      y: 95,
      w: 235,
      fields: [
        { key: 'Mutation', value: 'textNode.nodeValue = "1 / 2"' },
        { key: 'Other Nodes', value: 'Untouched (0 work!)' }
      ]
    }
  ],
  steps: [
    {
      id: 'compile',
      label: '1. Compile Time',
      stage: '1. Svelte Compiler',
      title: 'Compiler turns runes into fine-grained signal reads and surgical DOM hooks',
      explanation:
        'Unlike Virtual DOM frameworks that re-run the whole component function and diff trees in memory, Svelte 5 compiles template bindings directly to targeted update effects.',
      snippetLabel: 'Svelte 5',
      snippet: 'let count = $state(0);\nlet doubled = $derived(count * 2);\n<button onclick={() => (count += 1)}>{count} / {doubled}</button>',
      activeNodeIds: ['sfc', 'signal'],
      edges: [
        {
          id: 'e1',
          from: 'sfc',
          fromSide: 'r',
          to: 'signal',
          toSide: 'l',
          packet: 'Compile runes -> signals',
          tone: 'info',
          active: true
        }
      ]
    },
    {
      id: 'mutate',
      label: '2. $state Write',
      stage: '2. Click Event',
      title: 'Clicking the button increments count and marks dependent signals dirty',
      explanation:
        'Reassigning count += 1 (or mutating a nested property on a $state proxy like item.done = true) notifies ONLY the specific $derived memos and DOM effects that read count.',
      activeNodeIds: ['signal', 'derived'],
      nodeOverrides: {
        signal: {
          status: 'active',
          fields: [
            { key: 'count', value: '0 -> 1 ✓', highlight: true, tone: 'ok' },
            { key: 'Notify', value: 'Mark doubled dirty', highlight: true, tone: 'info' }
          ]
        }
      },
      edges: [
        {
          id: 'e2',
          from: 'signal',
          fromSide: 'b',
          to: 'derived',
          toSide: 't',
          packet: 'Mark $derived dirty',
          tone: 'warn',
          active: true
        }
      ]
    },
    {
      id: 'recompute',
      label: '3. $derived Eval',
      stage: '3. Lazy Compute',
      title: '$derived lazily recomputes doubled = 2 only when read by the template',
      explanation:
        'If doubled equals its previous value (e.g. an isEven boolean staying true), downstream DOM updates are skipped automatically. No manual useMemo dependency arrays needed!',
      activeNodeIds: ['derived', 'dom'],
      nodeOverrides: {
        derived: {
          status: 'ok',
          fields: [
            { key: 'Recomputed', value: '1 * 2 = 2 ✓', highlight: true, tone: 'ok' },
            { key: 'Deps', value: 'Tracked automatically', highlight: true, tone: 'info' }
          ]
        }
      },
      edges: [
        {
          id: 'e3',
          from: 'derived',
          fromSide: 'r',
          to: 'dom',
          toSide: 'l',
          packet: 'Push new value: 2',
          tone: 'ok',
          active: true
        }
      ]
    },
    {
      id: 'patch-dom',
      label: '4. Surgical DOM',
      stage: '4. Direct Update',
      title: 'Only the single text node updates; the rest of the page is untouched',
      explanation:
        'Svelte writes directly to the bound text node without re-creating the <button> or walking unrelated sibling elements, keeping UI updates fast even on large screens.',
      activeNodeIds: ['signal', 'dom'],
      nodeOverrides: {
        dom: {
          status: 'ok',
          fields: [
            { key: 'textNode', value: '"1 / 2" updated ✓', highlight: true, tone: 'ok' },
            { key: 'VDOM Diff', value: '0 nodes diffed!', highlight: true, tone: 'ok' }
          ]
        }
      },
      edges: [
        {
          id: 'e4',
          from: 'signal',
          fromSide: 'r',
          to: 'dom',
          toSide: 'l',
          packet: 'Direct DOM write ✓',
          tone: 'ok',
          active: true
        }
      ],
      callouts: [
        {
          id: 'c1',
          anchorNodeId: 'dom',
          side: 't',
          text: 'Fine-grained updates: zero Virtual DOM overhead!',
          tone: 'ok'
        }
      ]
    }
  ]
};

export const TAURI2_IPC_CAPABILITIES: FlowDiagram = {
  id: 'tauri2_ipc_capabilities',
  title: 'Tauri 2 Native Desktop IPC & Capability Security Gate',
  subtitle: 'How WebView invoke() crosses the capability allowlist into Rust commands and OS APIs safely',
  category: 'security',
  nodes: [
    {
      id: 'webview',
      kind: 'browser',
      title: 'Svelte WebView UI',
      subtitle: 'invoke("save_note", args)',
      badge: 'Frontend',
      x: 20,
      y: 95,
      w: 225,
      fields: [
        { key: 'Call', value: 'invoke("save_note", { path })' },
        { key: 'Transport', value: 'JSON IPC Bridge' }
      ]
    },
    {
      id: 'cap',
      kind: 'gate',
      title: 'Tauri Capability Gate',
      subtitle: 'src-tauri/capabilities/*.json',
      badge: 'Least Privilege',
      x: 315,
      y: 25,
      w: 240,
      fields: [
        { key: 'Window', value: 'main allowed ✓' },
        { key: 'Scope', value: '$APPDATA/notes/** only' }
      ]
    },
    {
      id: 'rust',
      kind: 'server',
      title: 'Rust #[tauri::command]',
      subtitle: 'Validates & canonicalizes path',
      badge: 'Rust Core',
      x: 625,
      y: 95,
      w: 235,
      fields: [
        { key: 'Path Guard', value: 'Reject ".." traversal!' },
        { key: 'Return', value: 'Result<SavedInfo, String>' }
      ]
    },
    {
      id: 'os',
      kind: 'storage',
      title: 'Native Linux / OS API',
      subtitle: 'Scoped filesystem / dialogs',
      badge: 'OS Sandbox',
      x: 315,
      y: 220,
      w: 240,
      fields: [
        { key: 'File', value: '$APPDATA/notes/lab.md' },
        { key: 'Flatpak', value: 'XDG Portal sandboxed' }
      ]
    }
  ],
  steps: [
    {
      id: 'invoke',
      label: '1. invoke()',
      stage: '1. Frontend IPC',
      title: 'WebView sends a JSON-serialized command request via invoke()',
      explanation:
        'Frontend JavaScript never gets raw OS filesystem access directly. Instead it calls invoke("save_note", payload), which returns a Promise over Tauri IPC.',
      snippetLabel: 'TypeScript',
      snippet: 'const info = await invoke<SavedInfo>("save_note", { path: "notes/lab.md", body });',
      activeNodeIds: ['webview', 'cap'],
      edges: [
        {
          id: 'e1',
          from: 'webview',
          fromSide: 'r',
          to: 'cap',
          toSide: 'l',
          packet: 'IPC invoke("save_note")',
          tone: 'info',
          active: true
        }
      ]
    },
    {
      id: 'capability-check',
      label: '2. Capability Gate',
      stage: '2. Permission Check',
      title: 'Tauri enforces deny-by-default capability files per window',
      explanation:
        'Even if an XSS bug happened in a secondary window, Tauri checks capabilities JSON first and denies any command or plugin scope not explicitly granted to that window.',
      activeNodeIds: ['cap', 'rust'],
      nodeOverrides: {
        cap: {
          status: 'ok',
          fields: [
            { key: 'Command', value: 'Allowed for "main" ✓', highlight: true, tone: 'ok' },
            { key: 'Scope', value: 'Scoped to $APPDATA/**', highlight: true, tone: 'ok' }
          ]
        }
      },
      edges: [
        {
          id: 'e2',
          from: 'cap',
          fromSide: 'r',
          to: 'rust',
          toSide: 'l',
          packet: 'Authorized -> Rust fn',
          tone: 'ok',
          active: true
        }
      ]
    },
    {
      id: 'rust-validate',
      label: '3. Rust Guard',
      stage: '3. Canonicalize Path',
      title: 'Rust command rejects "../" traversal and writes safely inside $APPDATA',
      explanation:
        'Rust deserializes strongly typed arguments via Serde, normalizes the target path against the allowed base directory (with trailing separator boundary!), and rejects any escape attempt.',
      snippetLabel: 'Rust',
      snippet: '#[tauri::command]\nfn save_note(path: String, body: String) -> Result<String, String> { /* verify base dir */ }',
      activeNodeIds: ['rust', 'os'],
      nodeOverrides: {
        rust: {
          status: 'ok',
          fields: [
            { key: 'Traversal Check', value: 'Inside $APPDATA/notes/ ✓', highlight: true, tone: 'ok' },
            { key: 'Result', value: 'Ok(savedPath)', highlight: true, tone: 'ok' }
          ]
        }
      },
      edges: [
        {
          id: 'e3',
          from: 'rust',
          fromSide: 'b',
          to: 'os',
          toSide: 'r',
          packet: 'Write scoped file',
          tone: 'ok',
          active: true
        }
      ],
      callouts: [
        {
          id: 'c1',
          anchorNodeId: 'rust',
          side: 't',
          text: 'Rejects "../../etc/passwd" before touching OS!',
          tone: 'ok'
        }
      ]
    },
    {
      id: 'resolve',
      label: '4. Promise Return',
      stage: '4. IPC Reply',
      title: 'Rust Ok(T) resolves the frontend Promise; Err(E) rejects cleanly',
      explanation:
        'Tauri serializes the Rust Result back to the WebView so your Svelte UI updates cleanly on Ok or displays a safe error message on Err.',
      activeNodeIds: ['os', 'webview'],
      nodeOverrides: {
        os: { status: 'ok', fields: [{ key: 'Disk', value: 'Saved atomically ✓', highlight: true, tone: 'ok' }] }
      },
      edges: [
        {
          id: 'e4',
          from: 'os',
          fromSide: 'l',
          to: 'webview',
          toSide: 'b',
          packet: 'Promise resolves Ok(info) ✓',
          tone: 'ok',
          active: true
        }
      ]
    }
  ]
};
