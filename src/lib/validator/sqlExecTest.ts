import type { LessonTest } from '../curriculum';
import { executeSql, stripSqlComments } from './sqlEngine';
import type { TestResult } from './types';

export interface SqlExecTestInput {
  index: number;
  description: string;
  sqlSource: string;
  props: NonNullable<LessonTest['properties']>;
  expected: NonNullable<LessonTest['expected']>;
}

/**
 * Evaluates a `sql_exec` lesson test against the offline relational SQL engine.
 */
export function evaluateSqlExecTest(input: SqlExecTestInput): TestResult {
  const { index, description, sqlSource, props, expected } = input;
  const rawSql = (sqlSource || '').trim();
  const strippedSql = stripSqlComments(rawSql).trim();
  const failures: string[] = [];

  if (!strippedSql) {
    return {
      index,
      description,
      passed: false,
      expected: expected.value ?? 'Valid SQL query',
      received: '(empty SQL)',
      error: 'Write a SQL query in the SQL editor first.'
    };
  }

  if (props.forbidSelectStar && /\bSELECT\s+\*/i.test(strippedSql)) {
    failures.push('explicit column projection (do not use SELECT *)');
  }

  if (props.requireParam && !/(\$\d+|\?)/.test(strippedSql)) {
    failures.push('a parameter placeholder ($1 or ?)');
  }

  if (!props.sqlSeed) {
    return {
      index,
      description,
      passed: false,
      expected: expected.value ?? true,
      received: 'Missing SQL seed dataset',
      error: 'SQL check failed: expected Missing SQL seed dataset'
    };
  }

  const sqlRes = executeSql(rawSql, props.sqlSeed, props.sqlParams || []);

  if (!sqlRes.ok) {
    failures.push(sqlRes.error || 'SQL execution failed');
  } else {
    if (props.expectedStatementType && sqlRes.statementType !== props.expectedStatementType) {
      failures.push(
        `statement type ${props.expectedStatementType} (got ${sqlRes.statementType || 'unknown'})`
      );
    }

    if (props.expectedAffectedRows !== undefined && sqlRes.affectedRows !== props.expectedAffectedRows) {
      failures.push(`${props.expectedAffectedRows} affected rows (got ${sqlRes.affectedRows})`);
    }

    if (props.expectedColumns && JSON.stringify(sqlRes.columns) !== JSON.stringify(props.expectedColumns)) {
      failures.push(
        `columns ${JSON.stringify(props.expectedColumns)} (got ${JSON.stringify(sqlRes.columns)})`
      );
    }

    if (props.expectedRowCount !== undefined && sqlRes.rows.length !== props.expectedRowCount) {
      failures.push(`${props.expectedRowCount} rows (got ${sqlRes.rows.length})`);
    }

    if (props.expectedRows !== undefined && JSON.stringify(sqlRes.rows) !== JSON.stringify(props.expectedRows)) {
      failures.push(
        `rows ${JSON.stringify(props.expectedRows)} (got ${JSON.stringify(sqlRes.rows)})`
      );
    }

    const planText = sqlRes.plan || '';

    if (props.expectedPlanContains && !planText.includes(props.expectedPlanContains)) {
      failures.push(`query plan containing "${props.expectedPlanContains}" (got "${planText}")`);
    }
  }

  let passed = failures.length === 0;

  if (expected.inverse) passed = !passed;

  const receivedDisplay = sqlRes.ok
    ? (props.expectedPlanContains ? sqlRes.plan : JSON.stringify(sqlRes.rows))
    : (sqlRes.error || 'SQL Error');

  return {
    index,
    description,
    passed,
    expected: expected.value ?? (props.expectedRows || props.expectedPlanContains || true),
    received: receivedDisplay,
    error: passed ? undefined : `SQL check failed: expected ${failures.join('; ')}`
  };
}
