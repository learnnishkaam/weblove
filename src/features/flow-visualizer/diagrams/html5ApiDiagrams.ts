import type { FlowDiagram } from '../types';

export const CANVAS_RENDER_PIPELINE: FlowDiagram = {
  id: 'canvas_render_pipeline',
  title: 'HTML5 Canvas 2D State Stack & Paint Pipeline',
  subtitle: 'How immediate-mode drawing transforms coordinates and rasterizes pixels',
  category: 'browser-api',
  nodes: [
    {
      id: 'js',
      kind: 'api',
      title: 'Canvas 2D Context',
      subtitle: 'canvas.getContext("2d")',
      badge: 'JS API',
      x: 20,
      y: 90,
      w: 225,
      fields: [
        { key: 'fillStyle', value: '#2563eb' },
        { key: 'lineWidth', value: '3' }
      ]
    },
    {
      id: 'stack',
      kind: 'storage',
      title: 'Drawing State Stack',
      subtitle: 'save() / restore() snapshots',
      badge: 'State',
      x: 320,
      y: 20,
      w: 235,
      fields: [
        { key: 'matrix', value: 'identity (0, 0, 1x)' },
        { key: 'depth', value: '0 saved frames' }
      ]
    },
    {
      id: 'bitmap',
      kind: 'canvas',
      title: 'Pixel Bitmap Buffer',
      subtitle: 'Immediate-mode raster grid',
      badge: 'GPU / Buffer',
      x: 625,
      y: 90,
      w: 235,
      fields: [
        { key: 'size', value: '300 × 150 px' },
        { key: 'pixels', value: 'cleared (transparent)' }
      ]
    }
  ],
  steps: [
    {
      id: 'acquire',
      label: 'getContext',
      stage: '1. Init',
      title: 'Acquire the 2D rendering context',
      explanation:
        'A <canvas> element is just a rectangular pixel buffer. Calling canvas.getContext("2d") returns the stateful drawing controller used for paths, fills, strokes, and transforms.',
      snippetLabel: 'JS',
      snippet: 'const ctx = canvas.getContext("2d");\nctx.fillStyle = "#2563eb";',
      activeNodeIds: ['js'],
      edges: []
    },
    {
      id: 'save',
      label: 'save & transform',
      stage: '2. Transform',
      title: 'Push state with ctx.save() before translating or scaling',
      explanation:
        'Canvas transforms (translate, rotate, scale) accumulate onto the current matrix. Calling ctx.save() snapshots the clean coordinate system so later shapes are not shifted unexpectedly.',
      snippetLabel: 'JS',
      snippet: 'ctx.save();\nctx.translate(40, 24);\nctx.scale(2, 2);',
      activeNodeIds: ['js', 'stack'],
      nodeOverrides: {
        stack: {
          status: 'active',
          fields: [
            { key: 'matrix', value: 'translate(40,24) scale(2)', highlight: true, tone: 'info' },
            { key: 'depth', value: '1 saved frame', highlight: true, tone: 'ok' }
          ]
        }
      },
      edges: [
        {
          id: 'e1',
          from: 'js',
          fromSide: 'r',
          to: 'stack',
          toSide: 'l',
          packet: 'save() + translate()',
          tone: 'info',
          active: true
        }
      ]
    },
    {
      id: 'paint',
      label: 'Rasterize',
      stage: '3. Paint',
      title: 'Paths are rasterized immediately onto the bitmap',
      explanation:
        'Unlike SVG DOM nodes, Canvas is immediate-mode: fillRect() and stroke() stamp pixels into the bitmap and forget the shape object. To animate, clear and redraw on each frame.',
      snippetLabel: 'JS',
      snippet: 'ctx.beginPath();\nctx.arc(30, 30, 20, 0, Math.PI * 2);\nctx.fill();',
      activeNodeIds: ['js', 'bitmap'],
      nodeOverrides: {
        stack: { status: 'ok' },
        bitmap: {
          status: 'active',
          fields: [
            { key: 'size', value: '300 × 150 px' },
            { key: 'pixels', value: 'Circle @ (40+30*2, 24+30*2) = (100,84)', highlight: true, tone: 'ok' }
          ]
        }
      },
      edges: [
        {
          id: 'e2',
          from: 'js',
          fromSide: 'r',
          to: 'bitmap',
          toSide: 'l',
          packet: 'fill() / stroke()',
          tone: 'ok',
          active: true
        }
      ],
      callouts: [
        {
          id: 'c1',
          anchorNodeId: 'bitmap',
          side: 'b',
          text: 'Pixels only: no DOM elements created',
          tone: 'info'
        }
      ]
    },
    {
      id: 'restore',
      label: 'restore()',
      stage: '4. Cleanup',
      title: 'Pop the saved state with ctx.restore()',
      explanation:
        'Calling ctx.restore() resets the transform matrix, fillStyle, and lineWidth back to the snapshot taken by save(), keeping the next drawing operation isolated.',
      snippetLabel: 'JS',
      snippet: 'ctx.restore(); // Back to identity matrix (0, 0, 1x)',
      activeNodeIds: ['stack', 'js', 'bitmap'],
      nodeOverrides: {
        stack: {
          status: 'ok',
          fields: [
            { key: 'matrix', value: 'identity (0, 0, 1x)', highlight: true, tone: 'ok' },
            { key: 'depth', value: '0 saved frames', highlight: true, tone: 'ok' }
          ]
        },
        bitmap: { status: 'ok' }
      },
      edges: [
        {
          id: 'e3',
          from: 'stack',
          fromSide: 'l',
          to: 'js',
          toSide: 'r',
          packet: 'restore() state',
          tone: 'ok',
          bend: 34,
          active: true
        }
      ]
    }
  ]
};

export const DRAG_DROP_LIFECYCLE: FlowDiagram = {
  id: 'drag_drop_lifecycle',
  title: 'HTML5 Drag & Drop Event Lifecycle',
  subtitle: 'How DataTransfer carries payloads from draggable sources into drop zones',
  category: 'browser-api',
  nodes: [
    {
      id: 'source',
      kind: 'dom',
      title: 'Draggable Source',
      subtitle: 'draggable="true"',
      badge: 'Source',
      x: 20,
      y: 90,
      w: 215,
      fields: [
        { key: 'id', value: 'task-42' },
        { key: 'draggable', value: '"true"' }
      ]
    },
    {
      id: 'transfer',
      kind: 'storage',
      title: 'DataTransfer Store',
      subtitle: 'Browser drag clipboard',
      badge: 'Payload',
      x: 310,
      y: 20,
      w: 230,
      fields: [
        { key: 'text/plain', value: '(empty)' },
        { key: 'effectAllowed', value: 'move' }
      ]
    },
    {
      id: 'dropzone',
      kind: 'gate',
      title: 'Target Drop Zone',
      subtitle: 'Must cancel dragover!',
      badge: 'Drop Target',
      x: 615,
      y: 90,
      w: 235,
      fields: [
        { key: 'dragover', value: 'default: reject drop' },
        { key: 'children', value: '0 tasks' }
      ]
    }
  ],
  steps: [
    {
      id: 'dragstart',
      label: 'dragstart',
      stage: '1. Pick Up',
      title: 'Source fires dragstart and writes DataTransfer payload',
      explanation:
        'When the user begins dragging an element with draggable="true", the dragstart listener stores the item identifier in event.dataTransfer.setData("text/plain", id).',
      snippetLabel: 'JS',
      snippet: 'card.addEventListener("dragstart", (e) => {\n  e.dataTransfer.setData("text/plain", card.id);\n  e.dataTransfer.effectAllowed = "move";\n});',
      activeNodeIds: ['source', 'transfer'],
      nodeOverrides: {
        transfer: {
          status: 'active',
          fields: [
            { key: 'text/plain', value: '"task-42"', highlight: true, tone: 'ok' },
            { key: 'effectAllowed', value: '"move"', highlight: true, tone: 'info' }
          ]
        }
      },
      edges: [
        {
          id: 'e1',
          from: 'source',
          fromSide: 'r',
          to: 'transfer',
          toSide: 'l',
          packet: 'setData("text/plain", "task-42")',
          tone: 'info',
          active: true
        }
      ]
    },
    {
      id: 'dragover',
      label: 'dragover Gate',
      stage: '2. Allow Drop',
      title: 'Drop zone calls e.preventDefault() inside dragover',
      explanation:
        'By default, browsers reject drops on every element. Calling event.preventDefault() inside the dragover handler signals that this drop zone accepts the dragged payload.',
      snippetLabel: 'JS',
      snippet: 'zone.addEventListener("dragover", (e) => {\n  e.preventDefault(); // Required to allow drop!\n  e.dataTransfer.dropEffect = "move";\n});',
      activeNodeIds: ['transfer', 'dropzone'],
      nodeOverrides: {
        transfer: { status: 'ok', fields: [{ key: 'text/plain', value: '"task-42"' }, { key: 'dropEffect', value: '"move"' }] },
        dropzone: {
          status: 'warn',
          fields: [
            { key: 'dragover', value: 'preventDefault() ✓', highlight: true, tone: 'ok' },
            { key: 'children', value: 'ready to receive' }
          ]
        }
      },
      edges: [
        {
          id: 'e2',
          from: 'transfer',
          fromSide: 'r',
          to: 'dropzone',
          toSide: 'l',
          packet: 'dragover (continuous)',
          tone: 'warn',
          active: true
        }
      ],
      callouts: [
        {
          id: 'c1',
          anchorNodeId: 'dropzone',
          side: 't',
          text: 'Forgetting preventDefault() blocks drop!',
          tone: 'warn'
        }
      ]
    },
    {
      id: 'drop',
      label: 'drop & Read',
      stage: '3. Drop',
      title: 'Drop zone reads payload with getData() and moves the node',
      explanation:
        'On drop, call event.preventDefault() (stops browsers from opening links/files), read the ID via event.dataTransfer.getData("text/plain"), and append the moved element.',
      snippetLabel: 'JS',
      snippet: 'zone.addEventListener("drop", (e) => {\n  e.preventDefault();\n  const id = e.dataTransfer.getData("text/plain");\n  zone.appendChild(document.getElementById(id));\n});',
      activeNodeIds: ['transfer', 'dropzone'],
      nodeOverrides: {
        transfer: {
          status: 'ok',
          fields: [
            { key: 'text/plain', value: '"task-42"', highlight: true, tone: 'ok' },
            { key: 'dropEffect', value: '"move"' }
          ]
        },
        dropzone: {
          status: 'ok',
          fields: [
            { key: 'getData()', value: '"task-42"', highlight: true, tone: 'ok' },
            { key: 'children', value: '1 task (#task-42)', highlight: true, tone: 'ok' }
          ]
        }
      },
      edges: [
        {
          id: 'e3',
          from: 'transfer',
          fromSide: 'r',
          to: 'dropzone',
          toSide: 'l',
          packet: 'getData() → "task-42"',
          tone: 'ok',
          active: true
        }
      ]
    },
    {
      id: 'dragend',
      label: 'dragend',
      stage: '4. Cleanup',
      title: 'Source fires dragend to clean up visual state',
      explanation:
        'Whether the drop succeeded or was canceled with Esc, dragend always fires on the source element so you can remove dragging classes and hover highlights.',
      snippetLabel: 'JS',
      snippet: 'card.addEventListener("dragend", () => {\n  card.classList.remove("is-dragging");\n});',
      activeNodeIds: ['source', 'dropzone'],
      nodeOverrides: {
        source: { status: 'ok', subtitle: 'Dragging state cleared' },
        dropzone: {
          status: 'ok',
          fields: [
            { key: 'status', value: 'DOM updated cleanly', highlight: true, tone: 'ok' },
            { key: 'children', value: '1 task (#task-42)' }
          ]
        }
      },
      edges: [
        {
          id: 'e4',
          from: 'dropzone',
          fromSide: 'b',
          to: 'source',
          toSide: 'b',
          packet: 'dragend cleanup',
          tone: 'ok',
          bend: 38,
          active: true
        }
      ]
    }
  ]
};

export const GEOLOCATION_PERMISSION_FLOW: FlowDiagram = {
  id: 'geolocation_permission_flow',
  title: 'Browser Geolocation Security & Async Flow',
  subtitle: 'How secure contexts, user consent, and error codes guard device coordinates',
  category: 'browser-api',
  nodes: [
    {
      id: 'app',
      kind: 'browser',
      title: 'Web App (JS)',
      subtitle: 'navigator.geolocation',
      badge: 'Caller',
      x: 20,
      y: 95,
      w: 220,
      fields: [
        { key: 'origin', value: 'https://haydermuhib.me' },
        { key: 'timeout', value: '5000 ms' }
      ]
    },
    {
      id: 'gate',
      kind: 'gate',
      title: 'Secure Context & Consent',
      subtitle: 'HTTPS + User Permission Prompt',
      badge: 'Privacy Gate',
      x: 315,
      y: 95,
      w: 235,
      fields: [
        { key: 'isSecureContext', value: 'true (HTTPS)' },
        { key: 'permission', value: 'prompt → allow / deny' }
      ]
    },
    {
      id: 'provider',
      kind: 'api',
      title: 'OS Location Provider',
      subtitle: 'GPS / Wi-Fi / IP triangulation',
      badge: 'Device',
      x: 625,
      y: 20,
      w: 230,
      fields: [
        { key: 'latitude', value: '37.7749' },
        { key: 'longitude', value: '-122.4194' }
      ]
    },
    {
      id: 'error',
      kind: 'dom',
      title: 'Error Fallback Path',
      subtitle: 'Structured GeolocationPositionError',
      badge: 'Fallback',
      x: 625,
      y: 200,
      w: 230,
      fields: [
        { key: 'code 1', value: 'PERMISSION_DENIED' },
        { key: 'code 3', value: 'TIMEOUT' }
      ]
    }
  ],
  steps: [
    {
      id: 'call',
      label: 'Request',
      stage: '1. Call API',
      title: 'App calls getCurrentPosition(onSuccess, onError, options)',
      explanation:
        'Geolocation is asynchronous and callback-based. Always check that navigator.geolocation exists and pass a sensible timeout so requests never hang forever.',
      snippetLabel: 'JS',
      snippet: 'navigator.geolocation.getCurrentPosition(onSuccess, onError, {\n  enableHighAccuracy: true, timeout: 5000, maximumAge: 60000\n});',
      activeNodeIds: ['app', 'gate'],
      edges: [
        {
          id: 'e1',
          from: 'app',
          fromSide: 'r',
          to: 'gate',
          toSide: 'l',
          packet: 'getCurrentPosition()',
          tone: 'info',
          active: true
        }
      ]
    },
    {
      id: 'consent',
      label: 'Permission Gate',
      stage: '2. Consent',
      title: 'Browser enforces HTTPS and prompts the user',
      explanation:
        'Browsers block Geolocation on insecure http:// origins (except localhost) and show an explicit permission dialog. JavaScript cannot bypass or auto-accept this prompt.',
      activeNodeIds: ['app', 'gate'],
      nodeOverrides: {
        gate: {
          status: 'warn',
          fields: [
            { key: 'isSecureContext', value: 'true ✓', highlight: true, tone: 'ok' },
            { key: 'prompt', value: 'Allow location access?', highlight: true, tone: 'warn' }
          ]
        }
      },
      edges: [
        {
          id: 'e1',
          from: 'app',
          fromSide: 'r',
          to: 'gate',
          toSide: 'l',
          label: 'Waiting on user',
          tone: 'warn',
          dashed: true,
          active: true
        }
      ],
      callouts: [
        {
          id: 'c1',
          anchorNodeId: 'gate',
          side: 't',
          text: 'Blocked automatically on plain HTTP!',
          tone: 'danger'
        }
      ]
    },
    {
      id: 'success',
      label: 'Coords Returned',
      stage: '3a. Allowed',
      title: 'Permission granted: OS returns GeolocationPosition',
      explanation:
        'When allowed, the browser resolves latitude, longitude, and accuracy (in meters) and passes a position object to your onSuccess callback.',
      snippetLabel: 'Callback',
      snippet: 'const { latitude, longitude, accuracy } = position.coords;',
      activeNodeIds: ['gate', 'provider', 'app'],
      nodeOverrides: {
        gate: { status: 'ok', fields: [{ key: 'permission', value: 'granted ✓', highlight: true, tone: 'ok' }] },
        provider: {
          status: 'ok',
          fields: [
            { key: 'latitude', value: '37.7749', highlight: true, tone: 'ok' },
            { key: 'longitude', value: '-122.4194', highlight: true, tone: 'ok' },
            { key: 'accuracy', value: '±18m', highlight: true, tone: 'info' }
          ]
        }
      },
      edges: [
        {
          id: 'e2',
          from: 'gate',
          fromSide: 'r',
          to: 'provider',
          toSide: 'l',
          packet: 'Read coords',
          tone: 'ok',
          active: true
        },
        {
          id: 'e3',
          from: 'provider',
          fromSide: 't',
          to: 'app',
          toSide: 't',
          packet: 'onSuccess(position)',
          tone: 'ok',
          bend: -34,
          active: true
        }
      ]
    },
    {
      id: 'denied',
      label: 'Error Fallback',
      stage: '3b. Denied / Timeout',
      title: 'Permission denied (Gate) or GPS timeout (Provider) triggers onError(err)',
      explanation:
        'Production apps must handle err.code === 1 (PERMISSION_DENIED from the Privacy Gate) as well as code 2 (POSITION_UNAVAILABLE) and code 3 (TIMEOUT) from the OS Location Provider, falling back gracefully to manual city search.',
      snippetLabel: 'Error Handling',
      snippet: 'if (err.code === 1) showManualCityPicker("Location permission denied");',
      activeNodeIds: ['gate', 'provider', 'error', 'app'],
      nodeOverrides: {
        gate: { status: 'danger', fields: [{ key: 'code 1', value: 'PERMISSION_DENIED', highlight: true, tone: 'danger' }] },
        provider: { status: 'warn', fields: [{ key: 'code 2 / 3', value: 'UNAVAILABLE / TIMEOUT', highlight: true, tone: 'warn' }] },
        error: {
          status: 'danger',
          fields: [
            { key: 'code 1', value: 'PERMISSION_DENIED (Gate)', highlight: true, tone: 'danger' },
            { key: 'code 2', value: 'POSITION_UNAVAILABLE (OS)' },
            { key: 'code 3', value: 'TIMEOUT (OS)', highlight: true, tone: 'warn' }
          ]
        }
      },
      edges: [
        {
          id: 'e4',
          from: 'gate',
          fromSide: 'r',
          to: 'error',
          toSide: 'l',
          packet: 'code 1 (denied)',
          tone: 'danger',
          active: true
        },
        {
          id: 'e4b',
          from: 'provider',
          fromSide: 'b',
          to: 'error',
          toSide: 't',
          packet: 'code 2 / 3 (OS fail)',
          tone: 'warn',
          dashed: true,
          active: true
        },
        {
          id: 'e5',
          from: 'error',
          fromSide: 'b',
          to: 'app',
          toSide: 'b',
          packet: 'onError(err) → fallback UI',
          tone: 'warn',
          bend: 32,
          active: true
        }
      ]
    }
  ]
};
