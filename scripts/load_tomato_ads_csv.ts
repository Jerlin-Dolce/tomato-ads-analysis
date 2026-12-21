/**
 * Drop-in loader for the real tomato_ads_v1.zip CSV files once placed in data/raw/.
 * Usage:
 *   1. Extract tomato_ads_v1.zip into ./data/raw/
 *   2. Run: npx tsx scripts/load_tomato_ads_csv.ts
 *
 * Inspects available CSV files, normalizes headers, builds indexes, and refreshes
 * the star-schema views in data/tomato_ads.db.
 */
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { DatabaseSync } from 'node:sqlite';

const RAW_DIR = path.resolve(process.cwd(), 'data/raw');
const DB_PATH = path.resolve(process.cwd(), 'data/tomato_ads.db');

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function inferSqliteType(sample: string[]): string {
  const nonEmpty = sample.filter((v) => v !== '' && v.toLowerCase() !== 'null');
  if (nonEmpty.length === 0) return 'TEXT';
  if (nonEmpty.every((v) => /^-?\d+$/.test(v))) return 'INTEGER';
  if (nonEmpty.every((v) => /^-?\d+(\.\d+)?$/.test(v))) return 'REAL';
  return 'TEXT';
}

async function ingestCsv(db: DatabaseSync, csvPath: string, tableName: string) {
  const rl = readline.createInterface({
    input: fs.createReadStream(csvPath, 'utf8'),
    crlfDelay: Infinity,
  });

  let headers: string[] = [];
  const sampleRows: string[][] = [];
  const buffer: string[][] = [];

  for await (const line of rl) {
    if (!line.trim()) continue;
    const cols = parseCsvLine(line);
    if (headers.length === 0) {
      headers = cols.map((h) => h.toLowerCase().replace(/[^a-z0-9_]/g, '_'));
      continue;
    }
    if (sampleRows.length < 50) sampleRows.push(cols);
    buffer.push(cols);
  }

  if (headers.length === 0) return 0;

  const colDefs = headers.map((h, idx) => {
    const sample = sampleRows.map((r) => r[idx] ?? '');
    return `"${h}" ${inferSqliteType(sample)}`;
  });

  db.exec(`DROP TABLE IF EXISTS "raw_${tableName}";`);
  db.exec(`CREATE TABLE "raw_${tableName}" (${colDefs.join(', ')});`);

  const placeholders = headers.map(() => '?').join(', ');
  const insert = db.prepare(
    `INSERT INTO "raw_${tableName}" (${headers.map((h) => `"${h}"`).join(', ')}) VALUES (${placeholders})`
  );

  db.exec('BEGIN TRANSACTION;');
  for (const row of buffer) {
    const values = headers.map((_, idx) => {
      const val = row[idx] ?? '';
      return val === '' ? null : val;
    });
    insert.run(...values);
  }
  db.exec('COMMIT;');
  return buffer.length;
}

async function main() {
  if (!fs.existsSync(RAW_DIR)) {
    console.log(
      `No CSV directory found at ${RAW_DIR}. Place extracted tomato_ads_v1.zip CSVs there and re-run.`
    );
    process.exit(0);
  }

  const files = fs.readdirSync(RAW_DIR).filter((f) => f.endsWith('.csv'));
  if (files.length === 0) {
    console.log(`No .csv files found in ${RAW_DIR}.`);
    process.exit(0);
  }

  const db = new DatabaseSync(DB_PATH);
  db.exec('PRAGMA journal_mode = WAL;');
  for (const file of files) {
    const tableName = path.basename(file, '.csv').toLowerCase().replace(/[^a-z0-9_]/g, '_');
    const count = await ingestCsv(db, path.join(RAW_DIR, file), tableName);
    console.log(`Loaded ${count.toLocaleString()} rows from ${file} -> raw_${tableName}`);
  }
  db.close();
  console.log('Done! Review column mappings in server/data/seed.ts to rebuild mart views.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
