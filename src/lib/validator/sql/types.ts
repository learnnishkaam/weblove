export type SqlCell = string | number | boolean | null;

export interface SqlRow {
  [column: string]: SqlCell;
}

export interface SqlDatabaseSeed {
  tables: Record<string, SqlRow[]>;
  indexes?: Record<string, string[][]>;
}

export type SqlStatementType = 'SELECT' | 'INSERT' | 'UPDATE' | 'DELETE' | 'EXPLAIN';

export interface SqlExecutionResult {
  ok: boolean;
  columns: string[];
  rows: SqlRow[];
  affectedRows: number;
  plan?: string;
  error?: string;
  statementType?: SqlStatementType;
}

export interface SqlDiagnostic {
  from: number;
  to: number;
  message: string;
}

export const PARAM_SENTINEL_PREFIX = '__SQL_PARAM_';

export function sqlError(error: string): SqlExecutionResult {
  return {
    ok: false,
    columns: [],
    rows: [],
    affectedRows: 0,
    error
  };
}
