import type { FlowDiagram } from '../types';

export const DEVTOOLS_DEBUGGING_WORKFLOW: FlowDiagram = {
  id: 'devtools_debugging_workflow',
  title: 'Complete Browser DevTools Debugging Workflow',
  subtitle: 'Choosing the right DevTools panel to isolate CSS, JS, Network, Storage, and Perf bugs fast',
  category: 'devtools',
  nodes: [
    {
      id: 'elements',
      kind: 'dom',
      title: 'Elements & Computed',
      subtitle: 'Live DOM + Box Model + :hover',
      badge: '1. Layout',
      x: 20,
      y: 25,
      w: 225,
      fields: [
        { key: 'Box Model', value: 'margin / border / padding' },
        { key: 'Computed', value: 'Winning specificity rule' }
      ]
    },
    {
      id: 'console_sources',
      kind: 'api',
      title: 'Console & Sources',
      subtitle: 'Breakpoints, Call Stack & $0',
      badge: '2. Runtime',
      x: 315,
      y: 25,
      w: 230,
      fields: [
        { key: 'Breakpoint', value: 'Pause before mutation' },
        { key: 'Watch', value: 'Inspect closure scope' }
      ]
    },
    {
      id: 'network',
      kind: 'server',
      title: 'Network & Copy as cURL',
      subtitle: 'Headers, Status & Waterfall',
      badge: '3. Wire',
      x: 615,
      y: 25,
      w: 235,
      fields: [
        { key: 'Status', value: '200 / 304 / 401 / 429' },
        { key: 'Export', value: 'Copy as cURL → CLI' }
      ]
    },
    {
      id: 'application',
      kind: 'storage',
      title: 'Application & Storage',
      subtitle: 'localStorage, Cookies, IDB',
      badge: '4. State',
      x: 165,
      y: 215,
      w: 235,
      fields: [
        { key: 'Cookies', value: 'HttpOnly / SameSite' },
        { key: 'Cache', value: 'SW + IndexedDB' }
      ]
    },
    {
      id: 'perf',
      kind: 'canvas',
      title: 'Performance & Memory',
      subtitle: 'Flame Chart, CLS & Heap',
      badge: '5. Profiling',
      x: 475,
      y: 215,
      w: 235,
      fields: [
        { key: 'Main Thread', value: 'Long tasks > 50ms' },
        { key: 'Heap', value: 'Detached DOM leaks' }
      ]
    }
  ],
  steps: [
    {
      id: 'layout',
      label: 'Elements',
      stage: '1. UI & CSS',
      title: 'Inspect DOM, Box Model, and Computed specificity',
      explanation:
        'Start in Elements for misaligned UI or overridden CSS. Check the Box Model for unexpected margin/padding, force :hover/:focus states, and check Computed to see which selector actually won.',
      snippetLabel: 'DevTools Tip',
      snippet: '$0 // References the currently selected node in Elements right inside Console',
      activeNodeIds: ['elements'],
      edges: []
    },
    {
      id: 'sources',
      label: 'Sources',
      stage: '2. JS State',
      title: 'Pause execution with conditional breakpoints & Call Stack',
      explanation:
        'Instead of scattering console.log() everywhere, set a breakpoint (or conditional breakpoint like user.id === 42) in Sources to freeze execution, inspect local/closure variables, and step line by line.',
      snippetLabel: 'Sources',
      snippet: 'Conditional breakpoint: response.status >= 400  // Pauses only on failing requests',
      activeNodeIds: ['elements', 'console_sources'],
      edges: [
        {
          id: 'e1',
          from: 'elements',
          fromSide: 'r',
          to: 'console_sources',
          toSide: 'l',
          packet: '$0 + Event Listeners',
          tone: 'info',
          active: true
        }
      ]
    },
    {
      id: 'network',
      label: 'Network',
      stage: '3. HTTP Wire',
      title: 'Verify exact HTTP status, headers, payload & Copy as cURL',
      explanation:
        'Never guess whether a bug is frontend or backend. Open Network, inspect the request payload and response status/headers, and right-click → Copy as cURL to reproduce the exact call from your terminal.',
      snippetLabel: 'Reproduce',
      snippet: 'Right-click request → Copy → Copy as cURL  →  Paste in terminal',
      activeNodeIds: ['console_sources', 'network'],
      edges: [
        {
          id: 'e2',
          from: 'console_sources',
          fromSide: 'r',
          to: 'network',
          toSide: 'l',
          packet: 'fetch() / XHR',
          tone: 'ok',
          active: true
        }
      ]
    },
    {
      id: 'storage',
      label: 'Application',
      stage: '4. Client Storage',
      title: 'Audit cookies, localStorage, sessionStorage & Service Workers',
      explanation:
        'When auth breaks after refresh or stale data persists, inspect Application → Cookies (check Secure/SameSite/Domain), localStorage keys, and Service Worker cache versions.',
      activeNodeIds: ['network', 'application'],
      edges: [
        {
          id: 'e3',
          from: 'network',
          fromSide: 'b',
          to: 'application',
          toSide: 'r',
          packet: 'Set-Cookie / Cache',
          tone: 'warn',
          active: true
        }
      ]
    },
    {
      id: 'perf',
      label: 'Performance',
      stage: '5. Profiling',
      title: 'Record flame charts for long tasks, CLS & memory leaks',
      explanation:
        'For janky scrolling or slow interactions, record a Performance trace to spot Long Tasks (>50ms), Layout Thrashing, and Layout Shifts, or take Heap Snapshots in Memory to catch leaked listeners.',
      activeNodeIds: ['console_sources', 'perf'],
      edges: [
        {
          id: 'e4',
          from: 'console_sources',
          fromSide: 'b',
          to: 'perf',
          toSide: 't',
          packet: 'Main thread + Heap',
          tone: 'ok',
          active: true
        }
      ]
    }
  ]
};

export const NETWORK_WATERFALL_LIFECYCLE: FlowDiagram = {
  id: 'network_waterfall_lifecycle',
  title: 'Browser Network Panel: Request Timing & Caching Waterfall',
  subtitle: 'Reading DNS, TLS, TTFB, Content Download, and 304 ETag revalidation',
  category: 'devtools',
  nodes: [
    {
      id: 'browser',
      kind: 'browser',
      title: 'Browser Fetch / Loader',
      subtitle: 'Initiator & Disk Cache check',
      badge: 'Initiator',
      x: 20,
      y: 95,
      w: 220,
      fields: [
        { key: 'Cache', value: 'Check If-None-Match' },
        { key: 'Queue', value: 'HTTP/2 multiplexed' }
      ]
    },
    {
      id: 'connect',
      kind: 'tls',
      title: 'DNS + TCP + TLS 1.3',
      subtitle: 'Connection setup (first hop)',
      badge: 'Setup',
      x: 315,
      y: 25,
      w: 230,
      fields: [
        { key: 'DNS', value: '12 ms' },
        { key: 'TLS', value: '28 ms (reused later)' }
      ]
    },
    {
      id: 'ttfb',
      kind: 'server',
      title: 'Server TTFB (Waiting)',
      subtitle: 'Time To First Byte',
      badge: 'Backend',
      x: 620,
      y: 95,
      w: 235,
      fields: [
        { key: 'TTFB', value: '84 ms (green bar)' },
        { key: 'ETag', value: '"users-v1-a8f3"' }
      ]
    },
    {
      id: 'download',
      kind: 'storage',
      title: 'Download & 304 Cache',
      subtitle: 'Blue bar vs. 0-byte 304',
      badge: 'Response',
      x: 315,
      y: 215,
      w: 230,
      fields: [
        { key: '200 OK', value: '14.2 KB (gzip)' },
        { key: '304 Hit', value: '0 B body reused' }
      ]
    }
  ],
  steps: [
    {
      id: 'queue',
      label: 'Queue & Cache',
      stage: '1. Initiator',
      title: 'Browser checks memory/disk cache before opening a socket',
      explanation:
        'If a fresh Cache-Control max-age entry exists, Network shows "(memory cache)" or "(disk cache)" in 0ms. Otherwise, the browser attaches If-None-Match (ETag) for conditional revalidation.',
      snippetLabel: 'Request Header',
      snippet: 'GET /users HTTP/2\nIf-None-Match: "users-v1-a8f3"',
      activeNodeIds: ['browser'],
      edges: []
    },
    {
      id: 'handshake',
      label: 'DNS & TLS',
      stage: '2. Connect',
      title: 'DNS Lookup, TCP SYN/ACK & TLS Handshake',
      explanation:
        'The first request to an origin pays DNS + TCP + TLS setup time. Keep-alive and HTTP/2 multiplexing reuse that connection so subsequent requests skip straight to Waiting (TTFB).',
      activeNodeIds: ['browser', 'connect', 'ttfb'],
      edges: [
        {
          id: 'e1',
          from: 'browser',
          fromSide: 'r',
          to: 'connect',
          toSide: 'l',
          packet: 'DNS + TLS 1.3',
          tone: 'info',
          active: true
        },
        {
          id: 'e2',
          from: 'connect',
          fromSide: 'r',
          to: 'ttfb',
          toSide: 'l',
          packet: 'GET /users',
          tone: 'info',
          active: true
        }
      ]
    },
    {
      id: 'ttfb',
      label: 'Waiting (TTFB)',
      stage: '3. Backend',
      title: 'Green Waiting bar measures server computation + latency',
      explanation:
        'A long green TTFB bar in DevTools means the server (slow database query, cold start, or distant region) took a long time before sending byte 1, not that your JSON payload was huge.',
      activeNodeIds: ['ttfb'],
      nodeOverrides: {
        ttfb: {
          status: 'warn',
          fields: [
            { key: 'Waiting (TTFB)', value: '84 ms (backend time)', highlight: true, tone: 'warn' },
            { key: 'ETag Check', value: 'Compare If-None-Match', highlight: true, tone: 'info' }
          ]
        }
      },
      edges: [],
      callouts: [
        {
          id: 'c1',
          anchorNodeId: 'ttfb',
          side: 't',
          text: 'High TTFB = slow backend or DB query',
          tone: 'warn'
        }
      ]
    },
    {
      id: 'download',
      label: 'Download / 304',
      stage: '4. Transfer',
      title: 'Content Download (blue bar) or 304 Not Modified',
      explanation:
        'When the ETag matches, the server returns 304 Not Modified with an empty body so the browser reuses its cached payload. On a fresh 200 OK, gzip/Brotli compression shrinks the blue download bar.',
      snippetLabel: 'Response',
      snippet: 'HTTP/2 304 Not Modified\nETag: "users-v1-a8f3"\nCache-Control: public, max-age=60',
      activeNodeIds: ['ttfb', 'download', 'browser'],
      nodeOverrides: {
        download: {
          status: 'ok',
          fields: [
            { key: 'Status', value: '304 Not Modified ✓', highlight: true, tone: 'ok' },
            { key: 'Transferred', value: '0 B body', highlight: true, tone: 'ok' }
          ]
        }
      },
      edges: [
        {
          id: 'e3',
          from: 'ttfb',
          fromSide: 'b',
          to: 'download',
          toSide: 'r',
          packet: '304 Not Modified',
          tone: 'ok',
          active: true
        },
        {
          id: 'e4',
          from: 'download',
          fromSide: 'l',
          to: 'browser',
          toSide: 'b',
          packet: 'Reuse cached JSON',
          tone: 'ok',
          active: true
        }
      ]
    }
  ]
};
