import type { SqlCell, SqlDatabaseSeed } from '../../lib/validator/sqlEngine';

export const PLAYGROUND_SQL_SEED: SqlDatabaseSeed = {
  tables: {
    users: [
      { id: 1, name: 'Amina', email: 'amina@haydermuhib.me', role: 'admin' },
      { id: 2, name: 'Bilal', email: 'bilal@haydermuhib.me', role: 'member' },
      { id: 3, name: 'Clara', email: 'clara@haydermuhib.me', role: 'member' },
      { id: 4, name: 'Daniyal', email: 'daniyal@haydermuhib.me', role: 'viewer' }
    ],
    tasks: [
      { id: 101, owner_id: 1, title: 'Configure CORS allowlist', done: 1 },
      { id: 102, owner_id: 2, title: 'Write parameterized SQL repo', done: 0 },
      { id: 103, owner_id: 2, title: 'Add 429 rate-limit test', done: 1 },
      { id: 104, owner_id: 3, title: 'Build Svelte 5 task board', done: 0 }
    ],
    orders: [
      { id: 501, user_id: 1, tenant_id: 'acme', status: 'paid', total: 120 },
      { id: 502, user_id: 1, tenant_id: 'acme', status: 'paid', total: 80 },
      { id: 503, user_id: 2, tenant_id: 'acme', status: 'pending', total: 45 },
      { id: 504, user_id: 3, tenant_id: 'beta', status: 'paid', total: 210 }
    ]
  },
  indexes: {
    users: [['email']],
    tasks: [['owner_id', 'done']],
    orders: [['tenant_id', 'status']]
  }
};

export const PLAYGROUND_SQL_PARAMS: SqlCell[] = ['Ship Offline Release', 0, 2];
