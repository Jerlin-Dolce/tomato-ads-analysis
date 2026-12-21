import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { load as loadYaml } from 'js-yaml';
import { seedDatabase } from './data/seed.ts';

const DB_PATH = path.resolve(process.cwd(), 'data/tomato_ads.db');
const SEMANTIC_YAML_PATH = path.resolve(process.cwd(), 'semantic/tomato_ads_metrics.yaml');

let readOnlyDb: DatabaseSync | null = null;
let cachedSemanticYamlText: string | null = null;
let cachedSemanticObj: Record<string, unknown> | null = null;

export function getReadOnlyDb(): DatabaseSync {
  if (!fs.existsSync(DB_PATH)) {
    seedDatabase(true);
  }
  if (!readOnlyDb) {
    readOnlyDb = new DatabaseSync(DB_PATH, { readOnly: true });
  }
  return readOnlyDb;
}

export function getSemanticYamlText(): string {
  if (!cachedSemanticYamlText) {
    cachedSemanticYamlText = fs.readFileSync(SEMANTIC_YAML_PATH, 'utf8');
  }
  return cachedSemanticYamlText;
}

export function getSemanticLayer(): Record<string, unknown> {
  if (!cachedSemanticObj) {
    cachedSemanticObj = loadYaml(getSemanticYamlText()) as Record<string, unknown>;
  }
  return cachedSemanticObj;
}

const FORBIDDEN_SQL_REGEX =
  /\b(INSERT|UPDATE|DELETE|DROP|ALTER|CREATE|REPLACE|TRUNCATE|ATTACH|DETACH|PRAGMA|VACUUM|REINDEX|GRANT|REVOKE|LOAD_EXTENSION|BEGIN|COMMIT|ROLLBACK|SAVEPOINT|RELEASE|ANALYZE)\b/i;

export interface SqlValidationResult {
  valid: boolean;
  reason?: string;
  sanitizedSql?: string;
}

/**
 * Multi-layer validator enforcing strictly read-only, single-statement SELECT/WITH SQL.
 * DatabaseSync is also opened with { readOnly: true } at the SQLite C layer.
 */
export function validateReadOnlySql(rawSql: string): SqlValidationResult {
  const trimmed = rawSql
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/--[^\n]*/g, ' ')
    .trim()
    .replace(/;+\s*$/, '')
    .trim();

  if (!trimmed) {
    return { valid: false, reason: 'Empty SQL statement.' };
  }

  // Block stacked multi-statements
  const withoutStrings = trimmed.replace(/'(?:''|[^'])*'/g, "''");
  if (withoutStrings.includes(';')) {
    return { valid: false, reason: 'Only a single read-only SQL statement is allowed.' };
  }

  // Must start with SELECT or WITH
  if (!/^(SELECT|WITH)\b/i.test(withoutStrings)) {
    return { valid: false, reason: 'Only SELECT or WITH read-only queries are allowed.' };
  }

  // Block write/admin keywords outside string literals
  const match = withoutStrings.match(FORBIDDEN_SQL_REGEX);
  if (match) {
    return { valid: false, reason: `Blocked disallowed SQL keyword: ${match[1].toUpperCase()}.` };
  }

  // Block SQLite catalog tampering
  if (/\b(sqlite_master|sqlite_schema|sqlite_temp_master)\b/i.test(withoutStrings)) {
    return { valid: false, reason: 'System catalog queries are not permitted.' };
  }

  // Enforce safe row cap if query has no LIMIT
  const hasLimit = /\bLIMIT\s+\d+/i.test(withoutStrings);
  const sanitizedSql = hasLimit ? trimmed : `SELECT * FROM (${trimmed}) AS _q LIMIT 500`;

  return { valid: true, sanitizedSql };
}

export function runSafeQuery<T = Record<string, unknown>>(sql: string): { rows: T[]; sql: string } {
  const check = validateReadOnlySql(sql);
  if (!check.valid || !check.sanitizedSql) {
    throw new Error(check.reason ?? 'Invalid SQL');
  }
  const db = getReadOnlyDb();
  const stmt = db.prepare(check.sanitizedSql);
  const rows = stmt.all() as T[];
  return { rows, sql: sql.trim().replace(/;+\s*$/, '') };
}

export function queryTrusted<T = Record<string, unknown>>(sql: string, params: Array<string | number | null> = []): T[] {
  const db = getReadOnlyDb();
  const stmt = db.prepare(sql);
  return stmt.all(...params) as T[];
}
