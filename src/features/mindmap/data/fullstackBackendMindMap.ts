import type { MindMapConfig } from '../mindMap';

export const FULLSTACK_BACKEND_MIND_MAP_CONFIG: MindMapConfig = {
  id: 'fullstack_backend',
  rootTitle: 'Backend REST APIs, Relational SQL & Server Security',
  title: 'Full-Stack HTTP/REST, Complete SQL & Server Security Mind Map',
  buttonLabel: 'Backend & SQL Map',
  shortLabel: 'Backend Map',
  tooltip: 'Complete HTTP methods & status codes, REST middleware, SQL clauses/JOINs/indexes, and Auth/OAuth/RBAC/Rate-Limiting reference',
  detailSectionLabel: 'Clauses, Codes & Defenses',
  theme: {
    accent: '#4F46E5',
    accentBorder: '#3730A3',
    codeBg: '#EEF2FF',
    codeText: '#1E1B4B',
    codeBorder: '#A5B4FC',
    palette: ['#4F46E5', '#2563EB', '#0284C7', '#059669', '#B91C1C', '#D97706']
  },
  categories: [
    {
      id: 'http_rest_contracts',
      title: 'HTTP Methods, Status Codes & REST Architecture',
      color: '#4F46E5',
      description: 'Verb semantics (safe & idempotent), complete 2xx-5xx status codes, middleware, caching, and retries.',
      items: [
        {
          key: 'HTTP Methods Matrix',
          label: 'GET, POST, PUT, PATCH, DELETE, HEAD, OPTIONS',
          summary: 'Pick the right verb based on safety (no side effects) and idempotency (repeating gives same state).',
          details: [
            { name: 'GET / HEAD / OPTIONS', values: 'safe + idempotent', note: 'Read-only lookups, header checks, and CORS preflights; never mutate data on GET' },
            { name: 'POST', values: 'non-idempotent', note: 'Creates resources or triggers actions; guard retries with Idempotency-Key header' },
            { name: 'PUT vs PATCH', values: 'full replace vs partial update', note: 'PUT is idempotent full replacement; PATCH modifies selected fields only' },
            { name: 'DELETE', values: 'idempotent removal', note: 'Usually returns 204 No Content with an empty response body' }
          ],
          example: 'POST   /api/tasks      -> 201 Created\nPATCH  /api/tasks/101  -> 200 OK\nDELETE /api/tasks/101  -> 204 No Content'
        },
        {
          key: 'HTTP Status Codes (2xx-5xx)',
          label: 'Exact Client, Auth, Redirect & Server Semantics',
          summary: 'Return accurate machine-readable status codes so clients and proxies behave predictably.',
          details: [
            { name: '200 / 201 / 204', values: 'Success', note: '200 OK, 201 Created (+ Location), 204 No Content (empty body)' },
            { name: '301 / 302 / 304 / 307 / 308', values: 'Redirects & Cache', note: '304 Not Modified reuses cached ETag; 307/308 preserve POST method & body' },
            { name: '400 / 401 / 403 / 404 / 405 / 409', values: 'Client & Access', note: '400 bad syntax, 401 AuthN, 403 AuthZ, 404 missing, 405 wrong verb, 409 conflict' },
            { name: '415 / 422 / 429', values: 'Media, Schema & Rate', note: '415 wrong Content-Type, 422 schema validation error, 429 Too Many Requests (+ Retry-After)' },
            { name: '500 / 502 / 503 / 504', values: 'Server & Proxy', note: '500 app crash, 502 bad upstream gateway (often HTML!), 503 overloaded, 504 upstream timeout' }
          ],
          example: 'HTTP/2 422 Unprocessable Entity\n{"error":"validation_failed","fields":["email"],"requestId":"req_49a1"}'
        },
        {
          key: 'Middleware, Validation, ETag & Pagination',
          label: 'Production API Patterns',
          summary: 'Layer request IDs, strict DTO validation, conditional caching, idempotency, and central error boundaries.',
          details: [
            { name: 'Validation & Mass Assignment', values: 'allowlist fields -> 422', note: 'Strip unknown properties (like role: "admin") before passing DTO to DB' },
            { name: 'ETag + If-None-Match', values: '304 Not Modified', note: 'Skip redundant JSON transfer when resource version hash matches' },
            { name: 'Cursor vs Offset Pagination', values: 'cap limit <= 100', note: 'Cursor pagination avoids skipped/duplicate rows on rapidly changing tables' },
            { name: 'Central Error Boundary', values: 'redact stack traces', note: 'Log full error + X-Request-Id privately; return clean public JSON error' }
          ],
          example: 'router.use(requestId, rateLimit, authenticate, validateBody(schema), errorBoundary);'
        },
        {
          key: 'Server Config, CORS & Structured Logs',
          label: 'Fail-Fast .env, Origin Allowlists & Redaction',
          summary: 'Validate required secrets at boot, enforce explicit CORS allowlists, and emit redacted JSON logs.',
          details: [
            { name: 'Fail-Fast Env Config', values: 'PORT, DATABASE_URL, JWT_SECRET', note: 'Throw immediately on boot if required env vars are missing or secrets are too short' },
            { name: 'Server CORS Middleware', values: 'Allow-Origin + Vary: Origin', note: 'Never echo arbitrary Origins with Access-Control-Allow-Credentials: true; answer OPTIONS with 204' },
            { name: 'Structured JSON Logs', values: 'requestId + redacted headers', note: 'Always mask Authorization, Cookie, and password keys before writing log lines' }
          ],
          example: 'Access-Control-Allow-Origin: https://haydermuhib.me\nVary: Origin\nAccess-Control-Allow-Credentials: true'
        },
        {
          key: 'Webhooks (HMAC) & Server-Sent Events',
          label: 'Signed Push Ingestion & Real-Time HTTP Streams',
          summary: 'Verify third-party webhooks with HMAC + timestamp windows and stream live server events via SSE.',
          details: [
            { name: 'HMAC Webhook Verification', values: 'timestamp + rawBody', note: 'Reject timestamps outside 5-minute window and compare HMAC digests in constant time' },
            { name: 'Server-Sent Events (SSE)', values: 'Content-Type: text/event-stream', note: 'Send id:, event:, and data: lines terminated by a blank line; EventSource auto-resumes with Last-Event-ID' }
          ],
          example: 'id: evt_42\nevent: task.updated\ndata: {"id":101,"done":true}\n\n'
        },
        {
          key: 'Frontend API Client Patterns',
          label: '422 Field Errors, 401 Refresh Queue & Rollback',
          summary: 'Connect frontend UI cleanly to REST endpoints with timeouts, single-flight token refresh, and optimistic rollback.',
          details: [
            { name: 'Typed fetch() Wrapper', values: 'AbortSignal.timeout + 422 map', note: 'Normalize network errors and map 422 validation errors straight to form field messages' },
            { name: 'Single-Flight 401 Refresh', values: '1 shared refresh promise', note: 'Deduplicate concurrent 401 responses so only one /auth/refresh call fires before replaying requests' },
            { name: 'Optimistic UI + Rollback', values: 'snapshot before PATCH', note: 'Update local state immediately for snappy UX and restore the pre-mutation snapshot on 5xx/409 failure' }
          ],
          example: 'const prev = [...tasks];\nsetTasks(applyPatch(prev));\ntry { await apiPatch(id, patch); } catch { setTasks(prev); }'
        }
      ]
    },
    {
      id: 'sql_query_core',
      title: 'Relational SQL: Clauses, Execution Order & JOINs',
      color: '#0284C7',
      description: 'Logical query evaluation order, DDL constraints, DML mutations, JOIN types, and aggregations.',
      items: [
        {
          key: 'SQL Logical Execution Order',
          label: 'FROM -> JOIN -> WHERE -> GROUP BY -> HAVING -> SELECT -> ORDER BY -> LIMIT',
          summary: 'SQL executes clauses in logical order rather than top-to-bottom written order.',
          details: [
            { name: '1. FROM / JOIN -> 2. WHERE', values: 'load & filter rows', note: 'WHERE filters individual rows BEFORE grouping (cannot use SUM/COUNT here)' },
            { name: '3. GROUP BY -> 4. HAVING', values: 'aggregate & filter groups', note: 'HAVING filters grouped buckets after aggregates are computed' },
            { name: '5. SELECT / DISTINCT -> 6. ORDER BY -> 7. LIMIT', values: 'project, sort & cap', note: 'Always list explicit columns (avoid SELECT * so password_hash never leaks!)' }
          ],
          example: 'SELECT name, score\nFROM users\nWHERE score >= 60\nORDER BY score DESC\nLIMIT 2;'
        },
        {
          key: 'DDL Constraints & DML Statements',
          label: 'Keys, INSERT, UPDATE, DELETE & UPSERT',
          summary: 'Enforce data integrity at the database schema level and write safe scoped mutations.',
          details: [
            { name: 'PRIMARY KEY / FOREIGN KEY ... REFERENCES', values: 'referential integrity', note: 'Prevents duplicate IDs and orphan child rows (ON DELETE CASCADE / RESTRICT)' },
            { name: 'NOT NULL / UNIQUE / CHECK / DEFAULT', values: 'column guards', note: 'Database rejects invalid rows even if an application bug slips through' },
            { name: 'INSERT / UPDATE / DELETE + RETURNING', values: 'DML mutations', note: 'Always include WHERE on UPDATE/DELETE! RETURNING returns modified rows atomically' },
            { name: 'ON CONFLICT (key) DO UPDATE', values: 'atomic UPSERT', note: 'Inserts or updates in one race-free statement' }
          ],
          example: 'INSERT INTO users (email, role) VALUES ($1, $2)\nON CONFLICT (email) DO UPDATE SET role = EXCLUDED.role\nRETURNING id, email;'
        },
        {
          key: 'All JOIN Types',
          label: 'INNER, LEFT, RIGHT, FULL OUTER & CROSS',
          summary: 'Combine normalized tables cleanly without accidentally dropping zero-match parent rows.',
          details: [
            { name: 'INNER JOIN', values: 'intersection only', note: 'Returns rows only when matching keys exist in BOTH tables' },
            { name: 'LEFT JOIN', values: 'all left + matched right', note: 'Preserves every left-table row (e.g. users with 0 orders); unmatched right cols are NULL' },
            { name: 'RIGHT / FULL OUTER / CROSS JOIN', values: 'right / union / cartesian', note: 'FULL OUTER preserves unmatched rows from both sides; CROSS produces all pairs' }
          ],
          example: 'SELECT u.name, COUNT(o.id) AS order_count, COALESCE(SUM(o.total), 0) AS revenue\nFROM users u\nLEFT JOIN orders o ON o.user_id = u.id\nGROUP BY u.id, u.name;'
        },
        {
          key: 'Aggregates & Expressions',
          label: 'COUNT, SUM, AVG, MIN, MAX, COALESCE, CASE',
          summary: 'Summarize grouped rows accurately and handle SQL NULL semantics cleanly.',
          details: [
            { name: 'COUNT(*) vs COUNT(o.id)', values: 'all rows vs non-null', note: 'In LEFT JOIN, COUNT(o.id) returns 0 for unmatched rows whereas COUNT(*) returns 1!' },
            { name: 'SUM / AVG / MIN / MAX', values: 'ignore NULLs', note: 'Return NULL when a group has no non-null values: wrap with COALESCE(SUM(x), 0)' },
            { name: 'IS NULL / IN / BETWEEN / LIKE / CASE WHEN', values: 'predicates & branching', note: 'Never write col = NULL (always UNKNOWN); use col IS NULL' }
          ],
          example: 'SELECT COALESCE(SUM(total), 0) AS revenue FROM orders WHERE status IN (\'paid\', \'shipped\');'
        }
      ]
    },
    {
      id: 'sql_perf_defense',
      title: 'SQL Indexes, ACID Transactions & Injection Defense',
      color: '#059669',
      description: 'B-Tree leftmost-prefix indexing, EXPLAIN plans, atomic transactions, and zero-SQLi prepared statements.',
      items: [
        {
          key: 'B-Tree Composite Indexes & EXPLAIN',
          label: 'Leftmost-Prefix Rule & Query Plans',
          summary: 'Turn O(N) full table scans into O(log N) index lookups by ordering composite columns carefully.',
          details: [
            { name: 'INDEX (tenant_id, status, created_at)', values: 'leftmost prefix', note: 'Serves WHERE tenant_id AND status, but skipping tenant_id falls back to FULL TABLE SCAN' },
            { name: 'EXPLAIN SELECT ...', values: 'query planner', note: 'Inspect whether the engine chose INDEX SCAN vs FULL TABLE SCAN before shipping' }
          ],
          example: 'EXPLAIN SELECT id, amount FROM orders WHERE tenant_id = \'acme\' AND status = \'paid\';'
        },
        {
          key: 'ACID Transactions',
          label: 'BEGIN, COMMIT & ROLLBACK',
          summary: 'Guarantee Atomicity, Consistency, Isolation, and Durability across multi-step writes.',
          details: [
            { name: 'BEGIN ... COMMIT', values: 'all-or-nothing', note: 'Debit + credit succeed together or leave zero partial mutations on failure' },
            { name: 'ROLLBACK', values: 'clean abort', note: 'Restores exact pre-transaction state whenever any constraint or check fails' }
          ],
          example: 'BEGIN;\nUPDATE accounts SET balance = balance - 40 WHERE id = $1 AND balance >= 40;\nUPDATE accounts SET balance = balance + 40 WHERE id = $2;\nCOMMIT;'
        },
        {
          key: 'Parameterized Queries ($1 / ?)',
          label: 'Structural SQL Injection Defense',
          summary: 'Compile the SQL AST first and bind untrusted values separately; allowlist dynamic identifiers.',
          details: [
            { name: 'Bound Values ($1 / ?)', values: 'PostgreSQL / SQLite & MySQL', note: 'Hostile payloads like \' OR \'1\'=\'1 are treated strictly as inert literal strings' },
            { name: 'Identifier Allowlists', values: 'ORDER BY / table / column', note: 'Placeholders cannot bind SQL identifiers: validate sortBy & ASC/DESC against a fixed server allowlist' }
          ],
          example: 'const ALLOWED_SORT = new Set(["created_at", "score"]);\ndb.query("SELECT id, email FROM users WHERE email = $1", [email]);'
        }
      ]
    },
    {
      id: 'server_security',
      title: 'AuthN, AuthZ/RBAC, OAuth 2.0 & Rate Limiting',
      color: '#B91C1C',
      description: 'Defense in depth: Rate Limit (429) -> AuthN (401) -> RBAC & Ownership (403) -> Parameterized DB.',
      items: [
        {
          key: 'Salted Password Hashing',
          label: 'Argon2id / scrypt / bcrypt + Constant-Time Compare',
          summary: 'Never store plaintext or plain SHA-256 passwords; use slow memory-hard KDFs with unique 16-byte salts.',
          details: [
            { name: 'Argon2id / scrypt / bcrypt', values: 'slow KDF + salt', note: 'Unique per-user random salt blocks rainbow tables and identical-hash correlation' },
            { name: 'timingSafeEqual(a, b)', values: 'constant-time compare', note: 'Prevents timing side-channel leaks when comparing hashes or HMAC tokens' }
          ],
          example: 'const salt = crypto.randomBytes(16).toString("hex");\nconst hash = await scryptAsync(password, salt, 64);'
        },
        {
          key: 'AuthN (401) vs AuthZ / RBAC / IDOR (403)',
          label: 'Identity, Permissions & Resource Ownership',
          summary: 'Prove identity first (401), then verify both role policy AND resource ownership (403) on every record.',
          details: [
            { name: 'Session Rotation & Revocation', values: 'stop fixation & replay', note: 'Mint a fresh session ID on login; delete server session & send Max-Age=0 on logout' },
            { name: 'RBAC + Ownership Check', values: 'stop IDOR / BOLA', note: 'Always check resource.ownerId === req.user.id || req.user.role === "admin"' }
          ],
          example: 'if (!req.user) return res.status(401).end();\nif (doc.ownerId !== req.user.id && req.user.role !== "admin") return res.status(403).end();'
        },
        {
          key: 'OAuth 2.0 + PKCE (S256)',
          label: 'Delegated Login Without Sharing Passwords',
          summary: 'Protect authorization code exchange with SHA-256 PKCE challenges and CSRF state nonces.',
          details: [
            { name: 'code_verifier & code_challenge', values: 'Base64URL(SHA256(verifier))', note: 'Stolen authorization codes are useless without the original secret code_verifier' },
            { name: 'state Nonce', values: 'login CSRF defense', note: 'Callback must verify returned state === saved session state before token exchange' }
          ],
          example: 'GET /authorize?response_type=code&client_id=weblove&code_challenge=...&code_challenge_method=S256&state=nonce'
        },
        {
          key: 'Token Bucket Rate Limiting',
          label: '429 Too Many Requests & Retry-After',
          summary: 'Throttle credential stuffing and scraping at the gateway before requests touch auth or DB.',
          details: [
            { name: 'Token Bucket Math', values: 'min(cap, tokens + dt * rate)', note: 'Allows short legitimate bursts while capping sustained request rate per IP/user' },
            { name: '429 + Retry-After', values: 'X-RateLimit-Remaining: 0', note: 'Tell legitimate clients exactly how many seconds to back off' }
          ],
          example: 'HTTP/2 429 Too Many Requests\nRetry-After: 30\nX-RateLimit-Remaining: 0'
        }
      ]
    }
  ]
};
