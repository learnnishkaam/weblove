import type { FlowDiagram } from '../types';

export const FULLSTACK_CRUD_LIFECYCLE: FlowDiagram = {
  id: 'fullstack_crud_lifecycle',
  title: 'End-to-End Full-Stack CRUD & Optimistic Rollback Flow',
  subtitle: 'How a frontend mutation travels through fetch, server middleware, CRUD repository SQL, and error recovery',
  category: 'backend',
  nodes: [
    {
      id: 'ui_client',
      kind: 'browser',
      title: 'Frontend UI & apiFetch()',
      subtitle: 'Optimistic state + retry queue',
      badge: 'Client',
      x: 20,
      y: 95,
      w: 220,
      fields: [
        { key: 'UI State', value: 'Snapshot saved' },
        { key: 'Auth', value: 'Single-flight 401 refresh' }
      ]
    },
    {
      id: 'api_mw',
      kind: 'gate',
      title: 'CORS, Auth & Validation',
      subtitle: 'Allowlist -> reqId -> 422',
      badge: 'Middleware',
      x: 295,
      y: 25,
      w: 230,
      fields: [
        { key: 'Origin', value: 'Allowlist + Vary' },
        { key: 'Schema', value: '422 field errors' }
      ]
    },
    {
      id: 'controller',
      kind: 'server',
      title: 'CRUD Controller',
      subtitle: 'Maps HTTP <-> Repo',
      badge: 'REST',
      x: 580,
      y: 25,
      w: 215,
      fields: [
        { key: 'Route', value: 'POST / PATCH / DELETE' },
        { key: 'Logs', value: 'JSON + redacted auth' }
      ]
    },
    {
      id: 'sql_repo',
      kind: 'storage',
      title: 'SQL Repository',
      subtitle: 'Parameterized $1 / $2',
      badge: 'SQL DB',
      x: 580,
      y: 215,
      w: 215,
      fields: [
        { key: 'Query', value: 'INSERT ... RETURNING' },
        { key: 'Scope', value: 'WHERE id = $1' }
      ]
    }
  ],
  steps: [
    {
      id: 'optimistic-send',
      label: 'Optimistic UI',
      stage: '1. Client Mutation',
      title: 'Client saves previous snapshot, updates UI immediately, and sends fetch()',
      explanation:
        'Before awaiting the network, the client records a rollback snapshot, applies the optimistic state change, and calls apiFetch() with an AbortSignal timeout and JSON headers.',
      snippetLabel: 'Client',
      snippet: 'const prev = [...tasks];\ntasks = applyOptimistic(prev, patch);\nconst res = await apiFetch("/api/tasks/101", { method: "PATCH", body: patch });',
      activeNodeIds: ['ui_client', 'api_mw'],
      edges: [
        {
          id: 'fc1',
          from: 'ui_client',
          fromSide: 'r',
          to: 'api_mw',
          toSide: 'l',
          packet: 'PATCH /api/tasks/101',
          tone: 'info',
          active: true
        }
      ]
    },
    {
      id: 'mw-check',
      label: 'Server Gates',
      stage: '2. Middleware',
      title: 'Middleware verifies CORS allowlist, attaches X-Request-Id, and validates DTO',
      explanation:
        'CORS checks the Origin header against an explicit allowlist, the logger assigns a correlation ID while redacting secrets, and validation rejects malformed payloads with 422 before hitting the database.',
      activeNodeIds: ['api_mw', 'controller'],
      nodeOverrides: {
        api_mw: {
          status: 'ok',
          fields: [
            { key: 'CORS', value: 'Origin allowed ✓', highlight: true, tone: 'ok' },
            { key: 'DTO', value: 'Validated ✓', highlight: true, tone: 'ok' }
          ]
        }
      },
      edges: [
        {
          id: 'fc2',
          from: 'api_mw',
          fromSide: 'r',
          to: 'controller',
          toSide: 'l',
          packet: 'Clean DTO + reqId',
          tone: 'ok',
          active: true
        }
      ]
    },
    {
      id: 'repo-sql',
      label: 'SQL Write',
      stage: '3. Persistence',
      title: 'Controller calls parameterized SQL repository and checks affectedRows',
      explanation:
        'The controller passes validated fields to the repository, which runs parameterized SQL (UPDATE ... WHERE id = $2 or INSERT ... RETURNING) so user input stays separated from SQL syntax.',
      snippetLabel: 'SQL',
      snippet: 'UPDATE tasks SET done = $1 WHERE id = $2;',
      activeNodeIds: ['controller', 'sql_repo'],
      nodeOverrides: {
        sql_repo: {
          status: 'ok',
          fields: [
            { key: 'Affected', value: '1 row updated ✓', highlight: true, tone: 'ok' },
            { key: 'Params', value: '$1=true, $2=101', highlight: true, tone: 'info' }
          ]
        }
      },
      edges: [
        {
          id: 'fc3',
          from: 'controller',
          fromSide: 'b',
          to: 'sql_repo',
          toSide: 't',
          packet: 'Parameterized SQL',
          tone: 'ok',
          active: true
        }
      ]
    },
    {
      id: 'confirm-json',
      label: '200 Commit',
      stage: '4. Success',
      title: 'Server returns canonical JSON and UI confirms the optimistic row',
      explanation:
        'When the database commits, the controller returns 200 OK (or 201 Created on POST) with the authoritative row, replacing any temporary client IDs.',
      activeNodeIds: ['controller', 'ui_client'],
      nodeOverrides: {
        ui_client: {
          status: 'ok',
          fields: [
            { key: 'UI State', value: 'Confirmed by server ✓', highlight: true, tone: 'ok' },
            { key: 'Snapshot', value: 'Cleared' }
          ]
        }
      },
      edges: [
        {
          id: 'fc4',
          from: 'controller',
          fromSide: 't',
          to: 'ui_client',
          toSide: 't',
          packet: '200 OK + Task JSON',
          tone: 'ok',
          bend: -34,
          active: true
        }
      ]
    },
    {
      id: 'rollback-path',
      label: '422 / 5xx Rollback',
      stage: '5. Failure Recovery',
      title: 'On 422 validation or 5xx error, UI restores previous snapshot cleanly',
      explanation:
        'If the API rejects the mutation (422 field errors, 409 conflict, or 500 failure), the frontend restores the saved pre-mutation snapshot and renders inline errors without corrupting local state.',
      activeNodeIds: ['api_mw', 'ui_client'],
      nodeOverrides: {
        api_mw: {
          status: 'danger',
          fields: [
            { key: 'Response', value: '422 / 500 JSON', highlight: true, tone: 'danger' },
            { key: 'Errors', value: '{ title: "Too short" }' }
          ]
        },
        ui_client: {
          status: 'warn',
          fields: [
            { key: 'Rollback', value: 'Restored prev state', highlight: true, tone: 'warn' },
            { key: 'Form', value: 'Inline field error shown' }
          ]
        }
      },
      edges: [
        {
          id: 'fc5',
          from: 'api_mw',
          fromSide: 'l',
          to: 'ui_client',
          toSide: 'r',
          packet: '422 / 5xx -> Rollback',
          tone: 'danger',
          active: true
        }
      ]
    }
  ]
};

export const WEBHOOK_AND_SSE_FLOW: FlowDiagram = {
  id: 'webhook_and_sse_flow',
  title: 'Signed Webhooks (HMAC) & Server-Sent Events (SSE)',
  subtitle: 'How servers verify incoming third-party webhooks and push live updates to browsers over HTTP',
  category: 'backend',
  nodes: [
    {
      id: 'provider',
      kind: 'api',
      title: 'External Provider',
      subtitle: 'Stripe / GitHub / Billing',
      badge: 'Webhook',
      x: 20,
      y: 95,
      w: 205,
      fields: [
        { key: 'Header', value: 'X-Signature: hmac' },
        { key: 'Timestamp', value: 'X-Timestamp: epoch' }
      ]
    },
    {
      id: 'verifier',
      kind: 'gate',
      title: 'HMAC & Replay Gate',
      subtitle: 'Raw body + timing-safe eq',
      badge: 'Verify',
      x: 285,
      y: 95,
      w: 220,
      fields: [
        { key: 'Window', value: '|now - ts| <= 300s' },
        { key: 'Digest', value: 'HMAC-SHA256(secret)' }
      ]
    },
    {
      id: 'sse_server',
      kind: 'server',
      title: 'SSE Stream Handler',
      subtitle: 'text/event-stream',
      badge: 'Server Push',
      x: 565,
      y: 25,
      w: 225,
      fields: [
        { key: 'Content-Type', value: 'text/event-stream' },
        { key: 'Frame', value: 'id / event / data \\n\\n' }
      ]
    },
    {
      id: 'browser_es',
      kind: 'browser',
      title: 'Browser EventSource',
      subtitle: 'Auto-reconnect + Last-Event-ID',
      badge: 'Live UI',
      x: 565,
      y: 215,
      w: 225,
      fields: [
        { key: 'Stream', value: 'GET /api/events' },
        { key: 'Resume', value: 'Last-Event-ID header' }
      ]
    }
  ],
  steps: [
    {
      id: 'webhook-arrive',
      label: 'Webhook POST',
      stage: '1. Inbound Event',
      title: 'External provider signs raw payload + timestamp and sends POST',
      explanation:
        'A payment or Git provider computes an HMAC-SHA256 signature over the timestamp and raw request body using a shared secret, attaching both in request headers.',
      snippetLabel: 'Headers',
      snippet: 'POST /webhooks/billing\nX-Timestamp: 1734432000\nX-Signature: <hex-hmac-sha256>',
      activeNodeIds: ['provider', 'verifier'],
      edges: [
        {
          id: 'ws1',
          from: 'provider',
          fromSide: 'r',
          to: 'verifier',
          toSide: 'l',
          packet: 'Signed Webhook POST',
          tone: 'info',
          active: true
        }
      ]
    },
    {
      id: 'hmac-verify',
      label: 'HMAC + Replay',
      stage: '2. Authenticate',
      title: 'Server verifies timestamp freshness and compares HMAC in constant time',
      explanation:
        'The server rejects stale timestamps (replay attack defense) and recomputes HMAC-SHA256 over the exact raw bytes, comparing digests in constant time to prevent timing leaks.',
      activeNodeIds: ['verifier', 'sse_server'],
      nodeOverrides: {
        verifier: {
          status: 'ok',
          fields: [
            { key: 'Replay', value: 'Fresh (<= 300s) ✓', highlight: true, tone: 'ok' },
            { key: 'Signature', value: 'Timing-safe match ✓', highlight: true, tone: 'ok' }
          ]
        }
      },
      edges: [
        {
          id: 'ws2',
          from: 'verifier',
          fromSide: 'r',
          to: 'sse_server',
          toSide: 'l',
          packet: 'Verified Event',
          tone: 'ok',
          active: true
        }
      ]
    },
    {
      id: 'sse-push',
      label: 'SSE Frame Push',
      stage: '3. Live Push',
      title: 'Server formats a text/event-stream frame terminated by a blank line',
      explanation:
        'For one-way live updates (notifications, build logs, order status), Server-Sent Events keep a standard HTTP response open and write id:, event:, and data: lines followed by \\n\\n.',
      snippetLabel: 'SSE Frame',
      snippet: 'id: evt_42\nevent: invoice.paid\ndata: {"orderId":101,"status":"paid"}\n\n',
      activeNodeIds: ['sse_server', 'browser_es'],
      nodeOverrides: {
        sse_server: {
          status: 'ok',
          fields: [
            { key: 'Header', value: 'text/event-stream', highlight: true, tone: 'ok' },
            { key: 'Flushed', value: 'id: evt_42 ✓', highlight: true, tone: 'ok' }
          ]
        }
      },
      edges: [
        {
          id: 'ws3',
          from: 'sse_server',
          fromSide: 'b',
          to: 'browser_es',
          toSide: 't',
          packet: 'event: invoice.paid',
          tone: 'ok',
          active: true
        }
      ]
    },
    {
      id: 'sse-resume',
      label: 'Reconnect Resume',
      stage: '4. Resilience',
      title: 'Browser EventSource reconnects automatically with Last-Event-ID',
      explanation:
        'If the network drops, the browser automatically reconnects to GET /api/events sending Last-Event-ID: evt_42 so the server can replay missed events cleanly.',
      activeNodeIds: ['browser_es', 'sse_server'],
      nodeOverrides: {
        browser_es: {
          status: 'ok',
          fields: [
            { key: 'UI', value: 'Order marked Paid ✓', highlight: true, tone: 'ok' },
            { key: 'Reconnect', value: 'Last-Event-ID: evt_42', highlight: true, tone: 'info' }
          ]
        }
      },
      edges: [
        {
          id: 'ws4',
          from: 'browser_es',
          fromSide: 'l',
          to: 'sse_server',
          toSide: 'l',
          packet: 'Last-Event-ID: evt_42',
          tone: 'info',
          bend: -45,
          active: true
        }
      ]
    }
  ]
};
