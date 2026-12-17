import type { FlowDiagram } from '../types';

export const BACKEND_REQUEST_PIPELINE: FlowDiagram = {
  id: 'backend_request_pipeline',
  title: 'Full-Stack Backend Request & Middleware Pipeline',
  subtitle: 'How an HTTP request travels through validation, middleware, route handlers, and error boundaries',
  category: 'backend',
  nodes: [
    {
      id: 'client',
      kind: 'browser',
      title: 'Client (Browser / curl)',
      subtitle: 'POST /api/orders',
      badge: 'Request',
      x: 20,
      y: 95,
      w: 215,
      fields: [
        { key: 'Method', value: 'POST /api/orders' },
        { key: 'Idempotency', value: 'key-8f92a' }
      ]
    },
    {
      id: 'middleware',
      kind: 'gate',
      title: 'Middleware Chain',
      subtitle: 'Logger → JSON Parse → Validate',
      badge: 'next()',
      x: 305,
      y: 25,
      w: 235,
      fields: [
        { key: '1. Logger', value: 'Attach reqId' },
        { key: '2. Validate', value: 'Check schema (422)' }
      ]
    },
    {
      id: 'handler',
      kind: 'server',
      title: 'Route Controller',
      subtitle: 'Business logic + DB call',
      badge: 'Handler',
      x: 610,
      y: 25,
      w: 230,
      fields: [
        { key: 'Params', value: 'Validated DTO' },
        { key: 'Result', value: '201 Created' }
      ]
    },
    {
      id: 'error_mw',
      kind: 'api',
      title: 'Central Error Boundary',
      subtitle: 'Maps errors → safe JSON',
      badge: 'Error MW',
      x: 455,
      y: 215,
      w: 245,
      fields: [
        { key: 'Public', value: '{ code, message, reqId }' },
        { key: 'Internal', value: 'Stack stays in logs!' }
      ]
    }
  ],
  steps: [
    {
      id: 'incoming',
      label: 'HTTP In',
      stage: '1. Entry',
      title: 'Client sends JSON request to the API router',
      explanation:
        'An HTTP request enters the server with method, path, headers (like Authorization and Idempotency-Key), and raw body bytes.',
      snippetLabel: 'HTTP',
      snippet: 'POST /api/orders HTTP/2\nContent-Type: application/json\nIdempotency-Key: ord-8f92a',
      activeNodeIds: ['client', 'middleware'],
      edges: [
        {
          id: 'e1',
          from: 'client',
          fromSide: 'r',
          to: 'middleware',
          toSide: 'l',
          packet: 'POST /api/orders',
          tone: 'info',
          active: true
        }
      ]
    },
    {
      id: 'mw-chain',
      label: 'Middleware',
      stage: '2. Pipeline',
      title: 'Middleware chain logs, parses, and validates input before the handler',
      explanation:
        'Each middleware inspects req, attaches context (like reqId or user), and calls next() to pass control forward, or short-circuits immediately with 400/422 if the body fails schema validation.',
      snippetLabel: 'Middleware',
      snippet: 'router.use(requestId, parseJson, validateSchema(orderSchema));',
      activeNodeIds: ['middleware', 'handler'],
      nodeOverrides: {
        middleware: {
          status: 'ok',
          fields: [
            { key: '1. reqId', value: 'req_49a1 ✓', highlight: true, tone: 'ok' },
            { key: '2. Schema', value: 'Valid DTO ✓', highlight: true, tone: 'ok' }
          ]
        }
      },
      edges: [
        {
          id: 'e2',
          from: 'middleware',
          fromSide: 'r',
          to: 'handler',
          toSide: 'l',
          packet: 'next() → clean DTO',
          tone: 'ok',
          active: true
        }
      ]
    },
    {
      id: 'controller',
      label: 'Handler',
      stage: '3. Execute',
      title: 'Route controller runs domain logic and writes clean 201 JSON',
      explanation:
        'Because middleware already verified auth and validated the payload, the controller stays tiny, focused on domain rules, and returns explicit status codes (201 Created, 200 OK, 204 No Content).',
      activeNodeIds: ['handler', 'client'],
      nodeOverrides: {
        handler: {
          status: 'ok',
          fields: [
            { key: 'Order', value: 'Saved #ord_91 ✓', highlight: true, tone: 'ok' },
            { key: 'Status', value: '201 Created', highlight: true, tone: 'ok' }
          ]
        }
      },
      edges: [
        {
          id: 'e3',
          from: 'handler',
          fromSide: 't',
          to: 'client',
          toSide: 't',
          packet: '201 Created + JSON',
          tone: 'ok',
          bend: -34,
          active: true
        }
      ]
    },
    {
      id: 'error-boundary',
      label: 'Error Boundary',
      stage: '4. Failure Path',
      title: 'Thrown errors route to a single central error handler',
      explanation:
        'When a validator or database throws, the central error middleware logs the internal stack trace privately and sends a clean, predictable JSON error (never leaking SQL tables or file paths to clients).',
      snippetLabel: 'Safe Error JSON',
      snippet: 'HTTP/2 422 Unprocessable Entity\n{"error":"validation_failed","requestId":"req_49a1"}',
      activeNodeIds: ['middleware', 'error_mw', 'client'],
      nodeOverrides: {
        error_mw: {
          status: 'warn',
          fields: [
            { key: 'Public JSON', value: 'code + requestId only', highlight: true, tone: 'ok' },
            { key: 'Stack Trace', value: 'Redacted from client ✓', highlight: true, tone: 'warn' }
          ]
        }
      },
      edges: [
        {
          id: 'e4',
          from: 'middleware',
          fromSide: 'b',
          to: 'error_mw',
          toSide: 't',
          packet: 'throw ValidationError',
          tone: 'danger',
          dashed: true,
          active: true
        },
        {
          id: 'e5',
          from: 'error_mw',
          fromSide: 'l',
          to: 'client',
          toSide: 'b',
          packet: '422 Safe JSON',
          tone: 'warn',
          active: true
        }
      ]
    }
  ]
};

export const SQL_INJECTION_VS_PARAMETERIZED: FlowDiagram = {
  id: 'sql_injection_vs_parameterized',
  title: 'SQL Injection vs. Parameterized Prepared Statements',
  subtitle: 'Why string concatenation lets user input rewrite SQL syntax while bound parameters lock the query plan',
  category: 'backend',
  nodes: [
    {
      id: 'input',
      kind: 'browser',
      title: 'Untrusted User Input',
      subtitle: 'Login email field',
      badge: 'Attacker',
      x: 20,
      y: 100,
      w: 220,
      fields: [
        { key: 'email', value: "' OR '1'='1' --" }
      ]
    },
    {
      id: 'vuln',
      kind: 'gate',
      title: 'Unsafe String Concat',
      subtitle: 'Code & data mixed together',
      badge: 'Vulnerable',
      x: 320,
      y: 20,
      w: 245,
      fields: [
        { key: 'SQL', value: "WHERE email = '' OR '1'='1'" },
        { key: 'AST', value: 'Tautology injected! ✕' }
      ]
    },
    {
      id: 'safe',
      kind: 'gate',
      title: 'Parameterized Query',
      subtitle: 'Query plan compiled first',
      badge: 'Prepared',
      x: 320,
      y: 210,
      w: 245,
      fields: [
        { key: 'SQL', value: 'WHERE email = $1 (or ?)' },
        { key: 'Param $1', value: 'Inert literal string ✓' }
      ]
    },
    {
      id: 'db',
      kind: 'storage',
      title: 'Relational Database',
      subtitle: 'Executes compiled AST',
      badge: 'SQL Engine',
      x: 640,
      y: 100,
      w: 225,
      fields: [
        { key: 'Tables', value: 'users (id, email, hash)' },
        { key: 'Result', value: 'Pending...' }
      ]
    }
  ],
  steps: [
    {
      id: 'payload',
      label: 'Malicious Input',
      stage: '1. Input',
      title: "Attacker submits `' OR '1'='1' --` into an input field",
      explanation:
        'A single quote closes the SQL string literal, OR \'1\'=\'1\' makes the WHERE clause always true, and -- comments out the rest of the query (such as the password check).',
      snippetLabel: 'Payload',
      snippet: "email = \"' OR '1'='1' --\"",
      activeNodeIds: ['input'],
      edges: []
    },
    {
      id: 'concat-fail',
      label: 'Concatenation Attack',
      stage: '2. Vulnerable Path',
      title: 'String interpolation lets data become executable SQL code',
      explanation:
        'When your server builds SQL with template literals (`WHERE email = \'${email}\'`), the database parser cannot tell where your SQL ends and user input begins, returning every row in users!',
      snippetLabel: 'Vulnerable SQL',
      snippet: "SELECT * FROM users WHERE email = '' OR '1'='1' --' AND active = 1",
      activeNodeIds: ['input', 'vuln', 'db'],
      nodeOverrides: {
        vuln: { status: 'danger' },
        db: {
          status: 'danger',
          fields: [
            { key: 'Matched', value: 'ALL USERS LEAKED! ✕', highlight: true, tone: 'danger' },
            { key: 'Cause', value: 'Query syntax altered', highlight: true, tone: 'danger' }
          ]
        }
      },
      edges: [
        {
          id: 'e1',
          from: 'input',
          fromSide: 'r',
          to: 'vuln',
          toSide: 'l',
          packet: 'Raw string splice',
          tone: 'danger',
          active: true
        },
        {
          id: 'e2',
          from: 'vuln',
          fromSide: 'r',
          to: 'db',
          toSide: 'l',
          packet: 'Hijacked AST!',
          tone: 'danger',
          active: true
        }
      ],
      callouts: [
        {
          id: 'c1',
          anchorNodeId: 'vuln',
          side: 't',
          text: 'Never interpolate user input into SQL!',
          tone: 'danger'
        }
      ]
    },
    {
      id: 'prepare',
      label: 'Prepare Plan',
      stage: '3. Safe Defense',
      title: 'Prepared statement compiles SQL structure with $1 (PostgreSQL) or ? (SQLite) FIRST',
      explanation:
        'With a parameterized query, the database parses and locks the SQL AST (`WHERE email = $1`) BEFORE any user input arrives. The structure can never change.',
      snippetLabel: 'Parameterized',
      snippet: 'db.query("SELECT id, email FROM users WHERE email = $1", [userEmail]); // or ? in SQLite/MySQL',
      activeNodeIds: ['input', 'safe'],
      nodeOverrides: {
        safe: {
          status: 'active',
          fields: [
            { key: '1. Template', value: 'WHERE email = $1 (locked)', highlight: true, tone: 'info' },
            { key: '2. Bind $1', value: "' OR '1'='1' -- (data)", highlight: true, tone: 'ok' }
          ]
        }
      },
      edges: [
        {
          id: 'e3',
          from: 'input',
          fromSide: 'r',
          to: 'safe',
          toSide: 'l',
          packet: 'Bind as parameter',
          tone: 'ok',
          active: true
        }
      ]
    },
    {
      id: 'safe-exec',
      label: 'Inert Lookup',
      stage: '4. Defended',
      title: 'Database searches literally for that weird email string → 0 rows',
      explanation:
        'The engine treats the entire string as an inert literal value rather than SQL operators. For dynamic column names or ORDER BY directions (which cannot be bound as ?), always use a strict server-side allowlist.',
      activeNodeIds: ['safe', 'db'],
      nodeOverrides: {
        safe: { status: 'ok' },
        db: {
          status: 'ok',
          fields: [
            { key: 'Matched', value: '0 rows (attack neutralized ✓)', highlight: true, tone: 'ok' },
            { key: 'Identifiers', value: 'Use explicit allowlist', highlight: true, tone: 'info' }
          ]
        }
      },
      edges: [
        {
          id: 'e4',
          from: 'safe',
          fromSide: 'r',
          to: 'db',
          toSide: 'l',
          packet: 'Locked AST + Bound Data',
          tone: 'ok',
          active: true
        }
      ]
    }
  ]
};
