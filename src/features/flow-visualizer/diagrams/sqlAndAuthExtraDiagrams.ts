import type { FlowDiagram } from '../types';

export const SQL_EXECUTION_AND_INDEXES: FlowDiagram = {
  id: 'sql_execution_and_indexes',
  title: 'SQL Logical Execution Order & Composite B-Tree Index Scans',
  subtitle: 'Why FROM -> WHERE (Index) -> GROUP BY -> SELECT -> ORDER BY -> LIMIT runs in logical order',
  category: 'backend',
  nodes: [
    {
      id: 'from_join',
      kind: 'storage',
      title: '1. FROM & JOIN',
      subtitle: 'Load base table & combine rows',
      badge: 'Tables',
      x: 20,
      y: 95,
      w: 220,
      fields: [
        { key: 'Base Table', value: 'orders (1M rows)' },
        { key: 'Index', value: '(tenant_id, status, created_at)' }
      ]
    },
    {
      id: 'where_idx',
      kind: 'gate',
      title: '2. WHERE & B-Tree Index',
      subtitle: 'Leftmost prefix = O(log N)',
      badge: 'Planner',
      x: 315,
      y: 25,
      w: 240,
      fields: [
        { key: 'With tenant_id', value: 'INDEX SCAN ✓' },
        { key: 'Skip tenant_id', value: 'FULL TABLE SCAN ✕' }
      ]
    },
    {
      id: 'group_select',
      kind: 'api',
      title: '3. GROUP BY & SELECT',
      subtitle: 'Aggregate & explicit columns',
      badge: 'Project',
      x: 625,
      y: 95,
      w: 235,
      fields: [
        { key: 'Explicit Cols', value: 'id, status, amount' },
        { key: 'No SELECT *', value: 'Private cols stay hidden' }
      ]
    },
    {
      id: 'order_limit',
      kind: 'server',
      title: '4. ORDER BY & LIMIT',
      subtitle: 'Sort final rows & cap output',
      badge: 'Result Set',
      x: 315,
      y: 220,
      w: 240,
      fields: [
        { key: 'ORDER BY', value: 'amount DESC' },
        { key: 'LIMIT', value: 'Top 2 rows returned' }
      ]
    }
  ],
  steps: [
    {
      id: 'load-from',
      label: '1. FROM / JOIN',
      stage: '1. Load Tables',
      title: 'SQL starts at FROM and JOIN even though SELECT is written on line 1',
      explanation:
        'The database engine resolves tables and JOIN predicates (INNER vs LEFT JOIN) first. LEFT JOIN preserves unmatched left rows with NULLs on the right side.',
      snippetLabel: 'SQL',
      snippet: 'SELECT id, status, amount\nFROM orders\nWHERE tenant_id = \'acme\' AND status = \'paid\'\nORDER BY amount DESC LIMIT 2;',
      activeNodeIds: ['from_join', 'where_idx'],
      edges: [
        {
          id: 'e1',
          from: 'from_join',
          fromSide: 'r',
          to: 'where_idx',
          toSide: 'l',
          packet: 'Query planner inspects WHERE',
          tone: 'info',
          active: true
        }
      ]
    },
    {
      id: 'index-scan',
      label: '2. WHERE + Index',
      stage: '2. B-Tree Lookup',
      title: 'Filtering on leftmost index column (tenant_id) triggers O(log N) INDEX SCAN',
      explanation:
        'Because the composite index is sorted by (tenant_id, status, created_at), filtering WHERE tenant_id = \'acme\' AND status = \'paid\' jumps straight into the B-Tree. Skipping tenant_id forces a slow FULL TABLE SCAN.',
      activeNodeIds: ['where_idx', 'group_select'],
      nodeOverrides: {
        where_idx: {
          status: 'ok',
          fields: [
            { key: 'Plan', value: 'INDEX SCAN ON orders(tenant_id, status, created_at)', highlight: true, tone: 'ok' },
            { key: 'Rows Scanned', value: '42 instead of 1,000,000 ✓', highlight: true, tone: 'ok' }
          ]
        }
      },
      edges: [
        {
          id: 'e2',
          from: 'where_idx',
          fromSide: 'r',
          to: 'group_select',
          toSide: 'l',
          packet: 'Matched rows only',
          tone: 'ok',
          active: true
        }
      ],
      callouts: [
        {
          id: 'c1',
          anchorNodeId: 'where_idx',
          side: 't',
          text: 'Leftmost prefix rule: start WHERE with tenant_id!',
          tone: 'ok'
        }
      ]
    },
    {
      id: 'project',
      label: '3. GROUP & SELECT',
      stage: '3. Projection',
      title: 'GROUP BY aggregates rows, HAVING filters groups, and SELECT projects safe columns',
      explanation:
        'This is why WHERE cannot reference SELECT aliases or COUNT(): SELECT runs AFTER WHERE and GROUP BY! Listing explicit columns avoids leaking secret columns like password_hash.',
      activeNodeIds: ['group_select', 'order_limit'],
      nodeOverrides: {
        group_select: {
          status: 'ok',
          fields: [
            { key: 'Projected', value: '[id, status, amount] ✓', highlight: true, tone: 'ok' },
            { key: 'Aggregates', value: 'Use COALESCE(SUM(x), 0)', highlight: true, tone: 'info' }
          ]
        }
      },
      edges: [
        {
          id: 'e3',
          from: 'group_select',
          fromSide: 'b',
          to: 'order_limit',
          toSide: 'r',
          packet: 'Projected columns',
          tone: 'ok',
          active: true
        }
      ]
    },
    {
      id: 'sort-limit',
      label: '4. ORDER & LIMIT',
      stage: '4. Final Rows',
      title: 'ORDER BY sorts the projected result set and LIMIT caps rows sent over the wire',
      explanation:
        'Because ORDER BY runs after SELECT, it can sort by output aliases (like ORDER BY revenue DESC). Always pair ORDER BY with LIMIT so queries stay bounded.',
      activeNodeIds: ['order_limit', 'from_join'],
      nodeOverrides: {
        order_limit: {
          status: 'ok',
          fields: [
            { key: 'Sorted', value: 'amount DESC', highlight: true, tone: 'ok' },
            { key: 'Returned', value: '2 rows cleanly ✓', highlight: true, tone: 'ok' }
          ]
        }
      },
      edges: [
        {
          id: 'e4',
          from: 'order_limit',
          fromSide: 'l',
          to: 'from_join',
          toSide: 'b',
          packet: 'Bounded result table ✓',
          tone: 'ok',
          active: true
        }
      ]
    }
  ]
};

export const PASSWORD_HASHING_SALTS: FlowDiagram = {
  id: 'password_hashing_salts',
  title: 'Salted Password Hashing & Constant-Time Verification',
  subtitle: 'Why per-user 16-byte random salts + Argon2id/scrypt stop rainbow tables and timing attacks',
  category: 'security',
  nodes: [
    {
      id: 'input',
      kind: 'browser',
      title: 'Signup / Login Input',
      subtitle: 'Plaintext over HTTPS only',
      badge: 'Secret',
      x: 20,
      y: 95,
      w: 220,
      fields: [
        { key: 'Password', value: '"CorrectHorse99!"' },
        { key: 'Rule', value: 'Never log or store raw!' }
      ]
    },
    {
      id: 'kdf',
      kind: 'gate',
      title: 'Slow KDF + Random Salt',
      subtitle: 'Argon2id / scrypt / bcrypt',
      badge: 'Memory-Hard',
      x: 315,
      y: 25,
      w: 240,
      fields: [
        { key: 'Salt', value: '16 random bytes per user' },
        { key: 'Speed', value: 'Intentionally slow (~100ms)' }
      ]
    },
    {
      id: 'db',
      kind: 'storage',
      title: 'Users Table (DB)',
      subtitle: 'Stores salt + derived hash',
      badge: 'Database',
      x: 625,
      y: 95,
      w: 235,
      fields: [
        { key: 'User A', value: 'saltA$9f4c... (unique)' },
        { key: 'User B', value: 'saltB$2a8e... (different!)' }
      ]
    },
    {
      id: 'verify',
      kind: 'api',
      title: 'Constant-Time Verify',
      subtitle: 'timingSafeEqual(a, b)',
      badge: 'Login Gate',
      x: 315,
      y: 220,
      w: 240,
      fields: [
        { key: 'Re-hash', value: 'KDF(input, storedSalt)' },
        { key: 'Compare', value: 'Constant-time bytes ✓' }
      ]
    }
  ],
  steps: [
    {
      id: 'generate-salt',
      label: '1. Random Salt',
      stage: '1. Registration',
      title: 'Generate a fresh 16-byte CSPRNG salt unique to this user',
      explanation:
        'Two users with the exact same password receive completely different random salts. Even if the database leaks, attackers cannot use precomputed rainbow tables or spot duplicate passwords.',
      snippetLabel: 'Generate Salt',
      snippet: 'const salt = crypto.getRandomValues(new Uint8Array(16)); // Never hardcode a global salt!',
      activeNodeIds: ['input', 'kdf'],
      edges: [
        {
          id: 'e1',
          from: 'input',
          fromSide: 'r',
          to: 'kdf',
          toSide: 'l',
          packet: 'Password + 16B random salt',
          tone: 'info',
          active: true
        }
      ]
    },
    {
      id: 'kdf-store',
      label: '2. Slow KDF',
      stage: '2. Store Hash',
      title: 'Run memory-hard Argon2id/scrypt (never plain SHA-256!) and store salt + hash',
      explanation:
        'GPUs can try billions of plain SHA-256 hashes per second, but memory-hard KDFs like Argon2id or scrypt force expensive work per guess. The salt is not secret and is stored alongside the hash.',
      activeNodeIds: ['kdf', 'db'],
      nodeOverrides: {
        kdf: {
          status: 'ok',
          fields: [
            { key: 'Algorithm', value: 'Argon2id / scrypt ✓', highlight: true, tone: 'ok' },
            { key: 'Plain SHA-256?', value: 'Too fast -> UNSAFE ✕', highlight: true, tone: 'danger' }
          ]
        },
        db: {
          status: 'ok',
          fields: [
            { key: 'Stored', value: 'argon2id$saltA$9f4c... ✓', highlight: true, tone: 'ok' },
            { key: 'Plaintext', value: 'Discarded immediately', highlight: true, tone: 'ok' }
          ]
        }
      },
      edges: [
        {
          id: 'e2',
          from: 'kdf',
          fromSide: 'r',
          to: 'db',
          toSide: 'l',
          packet: 'Save salt + hash only',
          tone: 'ok',
          active: true
        }
      ],
      callouts: [
        {
          id: 'c1',
          anchorNodeId: 'kdf',
          side: 't',
          text: 'Plain SHA-256 is crackable at billions/sec on GPUs!',
          tone: 'danger'
        }
      ]
    },
    {
      id: 'login-rehash',
      label: '3. Re-Derive',
      stage: '3. Login Attempt',
      title: 'On login, read the user\'s stored salt and re-run the exact same KDF',
      explanation:
        'Passwords are one-way hashed (never decrypted). To verify a login attempt, fetch the stored salt from the DB and compute candidateHash = KDF(attempt, storedSalt).',
      activeNodeIds: ['input', 'db', 'verify'],
      edges: [
        {
          id: 'e3',
          from: 'input',
          fromSide: 'b',
          to: 'verify',
          toSide: 'l',
          packet: 'Login password attempt',
          tone: 'info',
          active: true
        },
        {
          id: 'e4',
          from: 'db',
          fromSide: 'b',
          to: 'verify',
          toSide: 'r',
          packet: 'Stored salt + hash',
          tone: 'info',
          active: true
        }
      ]
    },
    {
      id: 'constant-time',
      label: '4. Timing-Safe',
      stage: '4. Compare',
      title: 'Compare candidateHash vs storedHash in constant time (timingSafeEqual)',
      explanation:
        'Standard === string comparison exits on the first mismatched byte, leaking timing clues. Constant-time comparison checks every byte in equal time before returning 200 OK or generic 401.',
      snippetLabel: 'Constant-Time Compare',
      snippet: 'let diff = 0;\nfor (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];\nreturn diff === 0;',
      activeNodeIds: ['verify', 'input'],
      nodeOverrides: {
        verify: {
          status: 'ok',
          fields: [
            { key: 'Match', value: 'diff === 0 (constant time ✓)', highlight: true, tone: 'ok' },
            { key: 'On Fail', value: 'Generic "Invalid credentials"', highlight: true, tone: 'warn' }
          ]
        }
      },
      edges: [
        {
          id: 'e5',
          from: 'verify',
          fromSide: 'l',
          to: 'input',
          toSide: 'b',
          packet: 'Authenticated -> issue session ✓',
          tone: 'ok',
          bend: 28,
          active: true
        }
      ]
    }
  ]
};
