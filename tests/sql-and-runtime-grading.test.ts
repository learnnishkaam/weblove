import { describe, it, expect } from 'vitest';
import {
  executeSql,
  getSqlDiagnostics,
  stripSqlComments,
  evaluateCode
} from '../src/lib/validator';
import { buildPreviewDocument } from '../src/features/studio/preview/previewDocument';

describe('Offline Relational SQL Engine & Runtime Grading (Phase 3)', () => {
  it('executes SELECT, WHERE, ORDER BY, LIMIT and strips SQL comments cleanly', () => {
    const seed = {
      tables: {
        users: [
          { id: 1, name: 'Amina', score: 50, password_hash: 'secret1' },
          { id: 2, name: 'Bilal', score: 90, password_hash: 'secret2' },
          { id: 3, name: 'Clara', score: 75, password_hash: 'secret3' }
        ]
      }
    };

    const sql = `
      -- Project explicit columns only
      SELECT name, score
      FROM users
      WHERE score >= 60
      ORDER BY score DESC
      LIMIT 2;
    `;

    expect(stripSqlComments(sql)).not.toContain('Project explicit');

    const res = executeSql(sql, seed);

    expect(res.ok).toBe(true);
    expect(res.columns).toEqual(['name', 'score']);
    expect(res.rows).toEqual([
      { name: 'Bilal', score: 90 },
      { name: 'Clara', score: 75 }
    ]);
  });

  it('executes LEFT JOIN with GROUP BY, COUNT, SUM, and COALESCE', () => {
    const seed = {
      tables: {
        users: [
          { id: 1, name: 'Amina' },
          { id: 2, name: 'Bilal' }
        ],
        orders: [
          { id: 101, user_id: 1, total: 40 },
          { id: 102, user_id: 1, total: 60 }
        ]
      }
    };

    const res = executeSql(
      `SELECT u.name, COUNT(o.id) AS order_count, COALESCE(SUM(o.total), 0) AS revenue
       FROM users u
       LEFT JOIN orders o ON o.user_id = u.id
       GROUP BY u.id, u.name
       ORDER BY u.name ASC;`,
      seed
    );

    expect(res.ok).toBe(true);
    expect(res.rows).toEqual([
      { name: 'Amina', order_count: 2, revenue: 100 },
      { name: 'Bilal', order_count: 0, revenue: 0 }
    ]);

    const emptyRight = executeSql(
      `SELECT u.name, COUNT(o.id) AS order_count, COALESCE(SUM(o.total), 0) AS revenue
       FROM users u
       LEFT JOIN orders o ON o.user_id = u.id
       GROUP BY u.id, u.name
       ORDER BY u.name ASC;`,
      { tables: { users: seed.tables.users, orders: [] } }
    );

    expect(emptyRight.ok).toBe(true);
    expect(emptyRight.rows).toEqual([
      { name: 'Amina', order_count: 0, revenue: 0 },
      { name: 'Bilal', order_count: 0, revenue: 0 }
    ]);
  });

  it('computes leftmost-prefix composite INDEX SCAN vs FULL TABLE SCAN plans and EXPLAIN output', () => {
    const seed = {
      tables: {
        orders: [
          { id: 1, tenant_id: 'acme', status: 'paid', amount: 120 },
          { id: 2, tenant_id: 'beta', status: 'paid', amount: 90 }
        ]
      },
      indexes: {
        orders: [['tenant_id', 'status', 'created_at']]
      }
    };

    const indexed = executeSql(
      "EXPLAIN SELECT id, amount FROM orders WHERE tenant_id = 'acme' AND status = 'paid';",
      seed
    );

    const fullScan = executeSql("EXPLAIN SELECT id, amount FROM orders WHERE status = 'paid';", seed);

    expect(indexed.ok).toBe(true);
    expect(indexed.plan).toContain('INDEX SCAN ON orders(tenant_id, status, created_at)');
    expect(fullScan.ok).toBe(true);
    expect(fullScan.plan).toContain('FULL TABLE SCAN ON orders');
  });

  it('keeps parameterized $1 bindings immune to SQL injection payloads', () => {
    const seed = {
      tables: {
        users: [
          { id: 1, email: 'student@haydermuhib.me', role: 'student' },
          { id: 2, email: 'admin@haydermuhib.me', role: 'admin' }
        ]
      }
    };

    const res = executeSql('SELECT id, email FROM users WHERE email = $1;', seed, ["' OR '1'='1"]);

    expect(res.ok).toBe(true);
    expect(res.rows).toEqual([]);

    const legit = executeSql('SELECT id, email FROM users WHERE email = $1;', seed, ['student@haydermuhib.me']);

    expect(legit.ok).toBe(true);
    expect(legit.rows).toEqual([{ id: 1, email: 'student@haydermuhib.me' }]);
  });

  it('reports live SQL syntax diagnostics and renders the SQL Result Table preview', () => {
    const diags = getSqlDiagnostics("SELECT name FROM users WHERE name = 'unterminated");

    expect(diags.length).toBeGreaterThan(0);
    expect(diags[0].message).toContain('Unterminated string literal');

    const preview = buildPreviewDocument({
      html: '',
      css: '',
      js: "SELECT id, name FROM users WHERE role = 'admin';",
      language: 'js',
      documentTitle: 'SQL Preview',
      sqlSeed: {
        tables: {
          users: [
            { id: 1, name: 'Amina', role: 'admin' },
            { id: 2, name: 'Bilal', role: 'member' }
          ]
        },
        indexes: { users: [['role']] }
      }
    });

    expect(preview).toContain('SQL Result Table');
    expect(preview).toContain('Amina');
    expect(preview).toContain('INDEX SCAN ON users(role)');
    expect(preview).not.toContain('Bilal');
  });

  it('grades sql_exec tests with forbidSelectStar and expectedPlanContains', async () => {
    const tests = [
      {
        description: 'Requires explicit columns and index scan',
        expected: { type: 'boolean', value: true },
        properties: {
          type: 'sql_exec',
          forbidSelectStar: true,
          sqlSeed: {
            tables: {
              orders: [
                { id: 1, tenant_id: 'acme', status: 'paid' },
                { id: 2, tenant_id: 'beta', status: 'paid' }
              ]
            },
            indexes: { orders: [['tenant_id', 'status']] }
          },
          expectedColumns: ['id', 'status'],
          expectedRows: [{ id: 1, status: 'paid' }],
          expectedPlanContains: 'INDEX SCAN'
        }
      }
    ];

    const selectStarFail = await evaluateCode('', '', "SELECT * FROM orders WHERE tenant_id = 'acme';", tests);

    expect(selectStarFail[0].passed).toBe(false);
    expect(selectStarFail[0].error).toContain('SELECT *');

    const fullScanFail = await evaluateCode('', '', "SELECT id, status FROM orders WHERE status = 'paid';", tests);

    expect(fullScanFail[0].passed).toBe(false);
    expect(fullScanFail[0].error).toContain('INDEX SCAN');

    const validPass = await evaluateCode(
      '',
      '',
      "SELECT id, status FROM orders WHERE tenant_id = 'acme' AND status = 'paid';",
      tests
    );

    expect(validPass[0].passed).toBe(true);
  });

  it('grades curl_exec tests semantically across equivalent flag orderings and quoting styles', async () => {
    const tests = [
      {
        description: 'Creates a task with POST JSON against offline container',
        expected: { type: 'boolean', value: true },
        properties: {
          type: 'curl_exec',
          commandCode: "buildPost('https://api.haydermuhib.me/tasks', { title: 'Phase 3' })",
          expectedStatus: 201,
          expectedMethod: 'POST',
          expectedPath: '/tasks',
          requestHeaderKey: 'content-type',
          requestHeaderIncludes: 'application/json',
          stdoutIncludes: ['"title": "Phase 3"', '"created": true']
        }
      }
    ];

    const altFlagOrder = `
      function buildPost(url, data) {
        return \`curl -d '\${JSON.stringify(data)}' -H "Content-Type: application/json" -X POST \${url}\`;
      }
    `;

    const passRes = await evaluateCode('', '', altFlagOrder, tests);

    expect(passRes[0].passed).toBe(true);

    const missingHeader = `
      function buildPost(url, data) {
        return \`curl -X POST -d '\${JSON.stringify(data)}' \${url}\`;
      }
    `;

    const failRes = await evaluateCode('', '', missingHeader, tests);

    expect(failRes[0].passed).toBe(false);
    expect(failRes[0].error).toContain('application/json');
  });

  it('executes parameterized INSERT ... RETURNING, UPDATE, and DELETE with affectedRows and live write preview', async () => {
    const seed = {
      tables: {
        tasks: [
          { id: 1, title: 'Schema', done: 1 },
          { id: 2, title: 'Index', done: 0 }
        ]
      }
    };

    const insRes = executeSql(
      'INSERT INTO tasks (title, done) VALUES ($1, $2) RETURNING id, title, done;',
      seed,
      ["Ship 'safe' SQL", 0]
    );

    expect(insRes.ok).toBe(true);
    expect(insRes.statementType).toBe('INSERT');
    expect(insRes.affectedRows).toBe(1);
    expect(insRes.columns).toEqual(['id', 'title', 'done']);
    expect(insRes.rows).toEqual([{ id: 3, title: "Ship 'safe' SQL", done: 0 }]);

    const insertPreview = buildPreviewDocument({
      html: '',
      css: '',
      js: 'INSERT INTO tasks (title, done) VALUES ($1, $2) RETURNING id, title, done;',
      language: 'js',
      documentTitle: 'SQL Write Preview',
      sqlSeed: seed,
      sqlParams: ['Deploy', 1]
    });

    expect(insertPreview).toContain('INSERT · 1 affected');
    expect(insertPreview).toContain('$1 = &quot;Deploy&quot;');
    expect(insertPreview).toContain('Deploy');

    const updateTests = [
      {
        description: 'Requires scoped WHERE so only 1 row is affected',
        expected: { type: 'boolean', value: true },
        properties: {
          type: 'sql_exec',
          requireParam: true,
          expectedStatementType: 'UPDATE' as const,
          expectedAffectedRows: 1,
          sqlSeed: seed,
          sqlParams: [1, 2],
          expectedRows: [
            { id: 1, title: 'Schema', done: 1 },
            { id: 2, title: 'Index', done: 1 }
          ]
        }
      }
    ];

    const unsafeUpdate = await evaluateCode('', '', 'UPDATE tasks SET done = $1;', updateTests);

    expect(unsafeUpdate[0].passed).toBe(false);
    expect(unsafeUpdate[0].error).toContain('1 affected rows (got 2)');

    const safeUpdate = await evaluateCode('', '', 'UPDATE tasks SET done = $1 WHERE id = $2;', updateTests);

    expect(safeUpdate[0].passed).toBe(true);

    const delRes = executeSql('DELETE FROM tasks WHERE id = $1;', seed, [1]);

    expect(delRes.ok).toBe(true);
    expect(delRes.statementType).toBe('DELETE');
    expect(delRes.affectedRows).toBe(1);
    expect(delRes.rows).toEqual([{ id: 2, title: 'Index', done: 0 }]);
  });

  it('ignores apostrophes inside SQL comments and parentheses inside string literals during syntax diagnostics', () => {
    const withCommentApostrophe = `
      -- Don't forget WHERE when updating rows
      /* User's note: keep explicit columns */
      SELECT id, note FROM notes WHERE note = ':)' OR note = '(ok';
    `;

    expect(getSqlDiagnostics(withCommentApostrophe)).toEqual([]);

    const execRes = executeSql(withCommentApostrophe, {
      tables: {
        notes: [
          { id: 1, note: ':)' },
          { id: 2, note: 'plain' }
        ]
      }
    });

    expect(execRes.ok).toBe(true);
    expect(execRes.rows).toEqual([{ id: 1, note: ':)' }]);
  });
});
