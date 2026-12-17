import type { FlowDiagram } from '../types';

export const CSS_CASCADE_AND_BOX_MODEL: FlowDiagram = {
  id: 'css_cascade_and_box_model',
  title: 'CSS Cascade, Specificity & Box Model Resolution',
  subtitle: 'How the browser decides which CSS rule wins and computes the exact rendered box size',
  category: 'browser-api',
  nodes: [
    {
      id: 'rules',
      kind: 'dom',
      title: 'Matching CSS Rules',
      subtitle: 'Multiple selectors target <button>',
      badge: 'Stylesheets',
      x: 20,
      y: 95,
      w: 225,
      fields: [
        { key: 'button (0,0,1)', value: 'padding: 8px; width: 200px' },
        { key: '.cta (0,1,0)', value: 'padding: 16px; border: 2px' }
      ]
    },
    {
      id: 'cascade',
      kind: 'gate',
      title: 'Cascade & Specificity',
      subtitle: 'Origin -> @layer -> (ID, Class, Tag) -> Order',
      badge: 'Resolver',
      x: 315,
      y: 25,
      w: 245,
      fields: [
        { key: 'Winner', value: '.cta (0,1,0) > button (0,0,1)' },
        { key: 'Tie-Break', value: 'Later source order wins' }
      ]
    },
    {
      id: 'box',
      kind: 'canvas',
      title: 'Box Model Layout',
      subtitle: 'content-box vs border-box',
      badge: 'Geometry',
      x: 625,
      y: 95,
      w: 240,
      fields: [
        { key: 'content-box', value: '200 + 32 + 4 = 236px wide' },
        { key: 'border-box', value: '200px total (exact!)' }
      ]
    },
    {
      id: 'computed',
      kind: 'browser',
      title: 'Computed Style (DevTools)',
      subtitle: 'Final px values on DOM node',
      badge: 'Rendered',
      x: 315,
      y: 220,
      w: 245,
      fields: [
        { key: 'box-sizing', value: 'border-box' },
        { key: 'width', value: '200px (164px content)' }
      ]
    }
  ],
  steps: [
    {
      id: 'collect',
      label: '1. Match Rules',
      stage: '1. Selector Match',
      title: 'Browser collects every CSS rule whose selector matches the element',
      explanation:
        'A single element like <button class="cta"> often matches browser user-agent styles, tag rules, class rules, and utility classes all at once.',
      snippetLabel: 'CSS',
      snippet: 'button { padding: 8px; width: 200px; }\n.cta { padding: 16px; border: 2px solid #2563eb; box-sizing: border-box; }',
      activeNodeIds: ['rules', 'cascade'],
      edges: [
        {
          id: 'e1',
          from: 'rules',
          fromSide: 'r',
          to: 'cascade',
          toSide: 'l',
          packet: 'Candidate rules',
          tone: 'info',
          active: true
        }
      ]
    },
    {
      id: 'specificity',
      label: '2. Specificity',
      stage: '2. Cascade Win',
      title: 'Cascade compares @layer first, then Specificity (ID, Class, Tag), then order',
      explanation:
        'Specificity is a 3-column score: IDs beat classes, and classes beat tag selectors. Here .cta (0,1,0) overrides button (0,0,1) for padding, while width: 200px stays inherited from button.',
      snippetLabel: 'Specificity Tuple',
      snippet: '#submit (1,0,0)  >  .cta:hover (0,2,0)  >  .cta (0,1,0)  >  button (0,0,1)',
      activeNodeIds: ['cascade', 'computed'],
      nodeOverrides: {
        cascade: {
          status: 'ok',
          fields: [
            { key: '.cta (0,1,0)', value: 'Wins padding: 16px ✓', highlight: true, tone: 'ok' },
            { key: 'button (0,0,1)', value: 'Keeps width: 200px', highlight: true, tone: 'info' }
          ]
        }
      },
      edges: [
        {
          id: 'e2',
          from: 'cascade',
          fromSide: 'b',
          to: 'computed',
          toSide: 't',
          packet: 'Winning declarations',
          tone: 'ok',
          active: true
        }
      ]
    },
    {
      id: 'box-sizing',
      label: '3. Box Model',
      stage: '3. Sizing Math',
      title: 'border-box keeps width exact; content-box adds padding and border outside',
      explanation:
        'With default content-box, width: 200px + 16px left/right padding + 2px left/right border overflows to 236px! Setting box-sizing: border-box keeps the total rendered box at exactly 200px.',
      snippetLabel: 'Universal Reset',
      snippet: '*, *::before, *::after { box-sizing: border-box; }',
      activeNodeIds: ['computed', 'box'],
      nodeOverrides: {
        box: {
          status: 'ok',
          fields: [
            { key: 'content-box', value: '236px (overflows!)', highlight: true, tone: 'danger' },
            { key: 'border-box', value: '200px total ✓', highlight: true, tone: 'ok' }
          ]
        }
      },
      edges: [
        {
          id: 'e3',
          from: 'computed',
          fromSide: 'r',
          to: 'box',
          toSide: 'l',
          packet: 'Compute box dimensions',
          tone: 'ok',
          active: true
        }
      ],
      callouts: [
        {
          id: 'c1',
          anchorNodeId: 'box',
          side: 't',
          text: 'border-box includes padding + border inside width!',
          tone: 'ok'
        }
      ]
    },
    {
      id: 'devtools-check',
      label: '4. Inspect',
      stage: '4. Verify',
      title: 'Verify final resolved pixels in DevTools Computed & Box Model',
      explanation:
        'Whenever a layout looks off by a few pixels, open DevTools Elements -> Computed to confirm box-sizing, margin collapse, and which CSS selector actually won.',
      activeNodeIds: ['box', 'computed'],
      nodeOverrides: {
        computed: {
          status: 'ok',
          fields: [
            { key: 'Rendered Box', value: '200px exact (164 + 32 + 4)', highlight: true, tone: 'ok' },
            { key: 'Margin', value: 'Outside border (never in width)', highlight: true, tone: 'info' }
          ]
        }
      },
      edges: [
        {
          id: 'e4',
          from: 'box',
          fromSide: 'l',
          to: 'computed',
          toSide: 'r',
          packet: 'Final layout geometry',
          tone: 'info',
          bend: 30,
          active: true
        }
      ]
    }
  ]
};

export const DOM_EVENT_PROPAGATION: FlowDiagram = {
  id: 'dom_event_propagation',
  title: 'DOM Event Propagation: Capture, Target, Bubble & Delegation',
  subtitle: 'How a single click travels down the DOM tree, fires on the target, and bubbles up to a delegated listener',
  category: 'browser-api',
  nodes: [
    {
      id: 'doc',
      kind: 'browser',
      title: 'document / <body>',
      subtitle: 'Top of DOM tree',
      badge: 'Root',
      x: 20,
      y: 95,
      w: 215,
      fields: [
        { key: 'Capture', value: 'Phase 1 (top -> down)' },
        { key: 'Bubble', value: 'Phase 3 (bottom -> up)' }
      ]
    },
    {
      id: 'list',
      kind: 'dom',
      title: '<ul id="tasks">',
      subtitle: '1 delegated click listener',
      badge: 'Delegator',
      x: 315,
      y: 95,
      w: 235,
      fields: [
        { key: 'currentTarget', value: '<ul id="tasks">' },
        { key: 'Match', value: 'e.target.closest("button")' }
      ]
    },
    {
      id: 'btn',
      kind: 'api',
      title: '<button data-id="42">',
      subtitle: 'User clicks inner <span>',
      badge: 'Target',
      x: 625,
      y: 95,
      w: 235,
      fields: [
        { key: 'e.target', value: '<span>Delete</span>' },
        { key: 'closest("button")', value: '<button data-id="42">' }
      ]
    }
  ],
  steps: [
    {
      id: 'capture',
      label: '1. Capture',
      stage: '1. Capture Phase',
      title: 'Event travels DOWN from document through ancestors toward the clicked node',
      explanation:
        'Before reaching the clicked element, the browser dispatches the event down the ancestor chain. Only listeners registered with { capture: true } fire during this phase.',
      activeNodeIds: ['doc', 'list', 'btn'],
      edges: [
        {
          id: 'e1',
          from: 'doc',
          fromSide: 'r',
          to: 'list',
          toSide: 'l',
          packet: 'Capture down',
          tone: 'info',
          bend: -26,
          active: true
        },
        {
          id: 'e2',
          from: 'list',
          fromSide: 'r',
          to: 'btn',
          toSide: 'l',
          packet: 'Toward target',
          tone: 'info',
          bend: -26,
          active: true
        }
      ]
    },
    {
      id: 'target',
      label: '2. Target',
      stage: '2. Target Phase',
      title: 'Event hits the exact deepest element clicked (e.target)',
      explanation:
        'If the user clicks an icon or <span> inside a <button>, e.target is that inner <span>, NOT the <button>. That is why e.target.closest("button") is safer than checking e.target.tagName.',
      activeNodeIds: ['btn'],
      nodeOverrides: {
        btn: {
          status: 'active',
          fields: [
            { key: 'e.target', value: '<span>Delete</span> (deepest node)', highlight: true, tone: 'warn' },
            { key: 'closest("button")', value: 'Finds <button data-id="42"> ✓', highlight: true, tone: 'ok' }
          ]
        }
      },
      edges: []
    },
    {
      id: 'bubble',
      label: '3. Bubble & Delegate',
      stage: '3. Bubble Phase',
      title: 'Event bubbles UP to <ul>, where ONE delegated listener handles all rows',
      explanation:
        'Instead of attaching 500 click listeners to 500 list items (and re-binding when items are added), attach ONE listener on <ul> and check e.target.closest("button[data-id]").',
      snippetLabel: 'Event Delegation',
      snippet: 'list.addEventListener("click", (e) => {\n  const btn = e.target.closest("button[data-id]");\n  if (!btn) return;\n  removeTask(btn.dataset.id);\n});',
      activeNodeIds: ['btn', 'list'],
      nodeOverrides: {
        list: {
          status: 'ok',
          fields: [
            { key: 'e.currentTarget', value: '<ul id="tasks"> ✓', highlight: true, tone: 'ok' },
            { key: 'btn.dataset.id', value: '"42" -> removeTask("42")', highlight: true, tone: 'ok' }
          ]
        }
      },
      edges: [
        {
          id: 'e3',
          from: 'btn',
          fromSide: 'l',
          to: 'list',
          toSide: 'r',
          packet: 'Bubble up -> match closest()',
          tone: 'ok',
          bend: 28,
          active: true
        }
      ],
      callouts: [
        {
          id: 'c1',
          anchorNodeId: 'list',
          side: 't',
          text: 'Works automatically for dynamically added items!',
          tone: 'ok'
        }
      ]
    },
    {
      id: 'stop',
      label: '4. Control Flow',
      stage: '4. preventDefault vs stopPropagation',
      title: 'Know preventDefault() (cancel browser action) vs stopPropagation() (halt bubble)',
      explanation:
        'e.preventDefault() stops default browser behavior (like form reload or link navigation) while still letting the event bubble. e.stopPropagation() stops the event from bubbling to parent listeners.',
      snippetLabel: 'Two Distinct Controls',
      snippet: 'form.addEventListener("submit", (e) => e.preventDefault()); // keeps bubbling, stops page reload',
      activeNodeIds: ['list', 'doc'],
      nodeOverrides: {
        list: {
          status: 'warn',
          fields: [
            { key: 'preventDefault()', value: 'Stops reload / link nav', highlight: true, tone: 'info' },
            { key: 'stopPropagation()', value: 'Blocks bubble to document', highlight: true, tone: 'warn' }
          ]
        }
      },
      edges: [
        {
          id: 'e4',
          from: 'list',
          fromSide: 'l',
          to: 'doc',
          toSide: 'r',
          packet: 'Bubbles unless stopped',
          tone: 'warn',
          dashed: true,
          bend: 28,
          active: true
        }
      ]
    }
  ]
};

export const JS_EVENT_LOOP: FlowDiagram = {
  id: 'js_event_loop',
  title: 'JavaScript Event Loop: Call Stack, Microtasks & Macrotasks',
  subtitle: 'Why Promise.then() always runs before setTimeout(..., 0) even when scheduled later',
  category: 'browser-api',
  nodes: [
    {
      id: 'stack',
      kind: 'dom',
      title: 'JS Call Stack',
      subtitle: 'Single-threaded sync execution',
      badge: '1. Sync',
      x: 20,
      y: 95,
      w: 220,
      fields: [
        { key: 'Running', value: 'main()' },
        { key: 'Output', value: '(empty)' }
      ]
    },
    {
      id: 'webapis',
      kind: 'api',
      title: 'Browser Web APIs',
      subtitle: 'Timers, fetch(), DOM events',
      badge: 'Host',
      x: 315,
      y: 20,
      w: 235,
      fields: [
        { key: 'setTimeout(0)', value: 'Schedules macrotask' },
        { key: 'fetch()', value: 'Resolves Promise' }
      ]
    },
    {
      id: 'micro',
      kind: 'gate',
      title: 'Microtask Queue',
      subtitle: 'Promise.then / await / queueMicrotask',
      badge: 'High Priority',
      x: 625,
      y: 20,
      w: 240,
      fields: [
        { key: 'Rule', value: 'Drains 100% after stack!' },
        { key: 'Queued', value: '() => log("2: micro")' }
      ]
    },
    {
      id: 'macro',
      kind: 'storage',
      title: 'Macrotask Queue',
      subtitle: 'setTimeout / setInterval / I/O',
      badge: 'Next Turn',
      x: 625,
      y: 215,
      w: 240,
      fields: [
        { key: 'Rule', value: '1 task per loop turn' },
        { key: 'Queued', value: '() => log("3: macro")' }
      ]
    }
  ],
  steps: [
    {
      id: 'sync-run',
      label: '1. Call Stack',
      stage: '1. Synchronous',
      title: 'All synchronous code runs first on the Call Stack',
      explanation:
        'JavaScript executes console.log("1: sync") immediately, hands setTimeout(..., 0) to the Browser Timer API, and queues Promise.resolve().then(...) onto the Microtask Queue.',
      snippetLabel: 'JS',
      snippet: 'console.log("1: sync");\nsetTimeout(() => console.log("3: macro"), 0);\nPromise.resolve().then(() => console.log("2: micro"));',
      activeNodeIds: ['stack', 'webapis', 'micro'],
      nodeOverrides: {
        stack: {
          status: 'active',
          fields: [
            { key: 'Printed', value: '"1: sync" ✓', highlight: true, tone: 'ok' },
            { key: 'Status', value: 'Finishing main()...' }
          ]
        }
      },
      edges: [
        {
          id: 'e1',
          from: 'stack',
          fromSide: 'r',
          to: 'webapis',
          toSide: 'l',
          packet: 'setTimeout(cb, 0)',
          tone: 'info',
          active: true
        },
        {
          id: 'e2',
          from: 'webapis',
          fromSide: 'r',
          to: 'micro',
          toSide: 'l',
          packet: 'Promise.then -> Micro',
          tone: 'ok',
          active: true
        }
      ]
    },
    {
      id: 'enqueue-macro',
      label: '2. Timer Ready',
      stage: '2. Queues Filled',
      title: 'Web API timer completes and pushes its callback into the Macrotask Queue',
      explanation:
        'Now BOTH queues have work waiting: the Microtask Queue holds the Promise callback, and the Macrotask Queue holds the setTimeout callback. Once the Call Stack empties, which goes first?',
      activeNodeIds: ['webapis', 'macro'],
      nodeOverrides: {
        macro: {
          status: 'warn',
          fields: [
            { key: 'Waiting', value: '() => log("3: macro")', highlight: true, tone: 'warn' },
            { key: 'Blocked by', value: 'Microtask Queue first!' }
          ]
        }
      },
      edges: [
        {
          id: 'e3',
          from: 'webapis',
          fromSide: 'b',
          to: 'macro',
          toSide: 'l',
          packet: 'Timer expired -> Macro',
          tone: 'warn',
          active: true
        }
      ]
    },
    {
      id: 'drain-micro',
      label: '3. Microtasks First',
      stage: '3. Drain Microtasks',
      title: 'Event Loop drains EVERY microtask BEFORE touching setTimeout or painting',
      explanation:
        'As soon as the Call Stack is empty, the Event Loop runs all queued microtasks (including any new microtasks they schedule!). So "2: micro" ALWAYS prints before "3: macro".',
      activeNodeIds: ['micro', 'stack'],
      nodeOverrides: {
        micro: {
          status: 'ok',
          fields: [
            { key: 'Drained', value: 'Empty ✓', highlight: true, tone: 'ok' },
            { key: 'Order', value: 'Always before macrotasks' }
          ]
        },
        stack: {
          status: 'ok',
          fields: [
            { key: 'Printed', value: '"1: sync", "2: micro" ✓', highlight: true, tone: 'ok' }
          ]
        }
      },
      edges: [
        {
          id: 'e4',
          from: 'micro',
          fromSide: 'l',
          to: 'stack',
          toSide: 't',
          packet: 'Run microtask -> "2: micro"',
          tone: 'ok',
          bend: -24,
          active: true
        }
      ],
      callouts: [
        {
          id: 'c1',
          anchorNodeId: 'micro',
          side: 't',
          text: 'await resumes as a Microtask!',
          tone: 'ok'
        }
      ]
    },
    {
      id: 'run-macro',
      label: '4. Macrotask Turn',
      stage: '4. Next Turn',
      title: 'Macrotask Queue runs ONE timer callback, then checks microtasks & renders',
      explanation:
        'Only after the Microtask Queue is completely empty does the Event Loop pull the setTimeout callback onto the Call Stack, printing "3: macro".',
      snippetLabel: 'Guaranteed Output Order',
      snippet: '1: sync\n2: micro\n3: macro',
      activeNodeIds: ['macro', 'stack'],
      nodeOverrides: {
        macro: { status: 'ok', fields: [{ key: 'Dequeued', value: '() => log("3: macro") ✓', highlight: true, tone: 'ok' }] },
        stack: { status: 'ok', fields: [{ key: 'Final Output', value: '1: sync -> 2: micro -> 3: macro', highlight: true, tone: 'ok' }] }
      },
      edges: [
        {
          id: 'e5',
          from: 'macro',
          fromSide: 'l',
          to: 'stack',
          toSide: 'b',
          packet: 'Run macrotask -> "3: macro"',
          tone: 'info',
          active: true
        }
      ]
    }
  ]
};

export const TS_COMPILE_AND_NARROWING: FlowDiagram = {
  id: 'ts_compile_and_narrowing',
  title: 'TypeScript Control-Flow Narrowing & Zero-Cost Type Erasure',
  subtitle: 'How TypeScript catches bugs at compile time and erases all types into clean runtime JavaScript',
  category: 'browser-api',
  nodes: [
    {
      id: 'source',
      kind: 'dom',
      title: 'TypeScript Source (.ts)',
      subtitle: 'Interfaces, Unions & Generics',
      badge: 'Authoring',
      x: 20,
      y: 95,
      w: 225,
      fields: [
        { key: 'Input', value: 'Result<User> (union)' },
        { key: 'Check', value: 'Strict null & exhaustiveness' }
      ]
    },
    {
      id: 'checker',
      kind: 'gate',
      title: 'TS Type Checker',
      subtitle: 'Control-flow narrowing',
      badge: 'Compile Time',
      x: 320,
      y: 25,
      w: 235,
      fields: [
        { key: 'if (res.ok)', value: 'Narrows to { data: User }' },
        { key: 'else', value: 'Narrows to { error: string }' }
      ]
    },
    {
      id: 'emit',
      kind: 'api',
      title: 'Type Erasure (Emit)',
      subtitle: 'Strips type / interface / : T',
      badge: '0 B Overhead',
      x: 625,
      y: 95,
      w: 235,
      fields: [
        { key: 'Erased', value: 'interface, type, <T>' },
        { key: 'Kept', value: 'Runtime JS guards only' }
      ]
    },
    {
      id: 'runtime',
      kind: 'browser',
      title: 'Runtime JS Engine',
      subtitle: 'Runs plain JavaScript',
      badge: 'Browser / Node',
      x: 320,
      y: 215,
      w: 235,
      fields: [
        { key: 'External Data', value: 'Validate JSON at runtime!' },
        { key: 'Speed', value: '100% native JS speed' }
      ]
    }
  ],
  steps: [
    {
      id: 'annotate',
      label: '1. Model Union',
      stage: '1. Discriminated Union',
      title: 'Model valid states explicitly with a tagged union',
      explanation:
        'A discriminated union attaches a literal tag (ok: true vs ok: false) so invalid combinations like { ok: true, error: "fail" } become impossible to represent.',
      snippetLabel: 'TypeScript',
      snippet: 'type Result<T> = { ok: true; data: T } | { ok: false; error: string };',
      activeNodeIds: ['source', 'checker'],
      edges: [
        {
          id: 'e1',
          from: 'source',
          fromSide: 'r',
          to: 'checker',
          toSide: 'l',
          packet: 'Parse AST + Types',
          tone: 'info',
          active: true
        }
      ]
    },
    {
      id: 'narrow',
      label: '2. Narrowing',
      stage: '2. Control-Flow Check',
      title: 'Type Checker narrows each branch via if/switch/typeof/in checks',
      explanation:
        'Inside if (res.ok), TypeScript proves res.data exists and forbids res.error. Inside else, it proves res.error exists. Adding a third status without handling it fails compile-time exhaustiveness.',
      snippetLabel: 'Narrowing',
      snippet: 'if (res.ok) return res.data.name;\nreturn `Error: ${res.error}`;',
      activeNodeIds: ['checker'],
      nodeOverrides: {
        checker: {
          status: 'ok',
          fields: [
            { key: 'Branch 1', value: 'res.data.name verified ✓', highlight: true, tone: 'ok' },
            { key: 'Branch 2', value: 'res.error verified ✓', highlight: true, tone: 'ok' }
          ]
        }
      },
      edges: []
    },
    {
      id: 'erase',
      label: '3. Erase Types',
      stage: '3. Emit JS',
      title: 'Compiler strips all type annotations with zero runtime bundle bloat',
      explanation:
        'Interfaces, type aliases, and generic parameters vanish completely during compilation. Only real JavaScript logic remains.',
      snippetLabel: 'Emitted JS',
      snippet: 'if (res.ok) return res.data.name;\nreturn `Error: ${res.error}`;',
      activeNodeIds: ['checker', 'emit'],
      nodeOverrides: {
        emit: {
          status: 'ok',
          fields: [
            { key: 'Type Cost', value: '0 bytes at runtime ✓', highlight: true, tone: 'ok' },
            { key: 'JS Output', value: 'Standard ES module', highlight: true, tone: 'info' }
          ]
        }
      },
      edges: [
        {
          id: 'e2',
          from: 'checker',
          fromSide: 'r',
          to: 'emit',
          toSide: 'l',
          packet: 'Types valid -> strip annotations',
          tone: 'ok',
          active: true
        }
      ]
    },
    {
      id: 'boundary',
      label: '4. Runtime Guard',
      stage: '4. External Inputs',
      title: 'Remember: TypeScript cannot validate untrusted API JSON at runtime!',
      explanation:
        'Because types are erased before execution, external fetch() JSON or user input should be typed as unknown and validated with runtime checks (typeof, schema validators) at your app boundary.',
      activeNodeIds: ['emit', 'runtime'],
      nodeOverrides: {
        runtime: {
          status: 'warn',
          fields: [
            { key: 'Rule', value: 'Parse untrusted JSON as unknown', highlight: true, tone: 'warn' },
            { key: 'Guard', value: 'Runtime check -> narrow safely ✓', highlight: true, tone: 'ok' }
          ]
        }
      },
      edges: [
        {
          id: 'e3',
          from: 'emit',
          fromSide: 'b',
          to: 'runtime',
          toSide: 'r',
          packet: 'Execute plain JS',
          tone: 'info',
          active: true
        }
      ],
      callouts: [
        {
          id: 'c1',
          anchorNodeId: 'runtime',
          side: 'b',
          text: 'Types vanish at runtime: validate API payloads!',
          tone: 'warn'
        }
      ]
    }
  ]
};
