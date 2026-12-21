/* Phase 1 migration: copy the local PGlite database into the hosted Supabase PostgreSQL. */
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PGlite } from '@electric-sql/pglite';
import { Client } from 'pg';
import { env } from './env.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const migrationsDir = path.join(here, 'db', 'migrations');
const PROJECT_REF = 'ftucazokuypsfhnapckl';

const directUrl = process.env.DIRECT_URL;
const pooledUrl = process.env.DATABASE_URL;
if (!directUrl || !pooledUrl) throw new Error('DIRECT_URL and DATABASE_URL must be set in .env');

/** Minimal query surface shared by pg's Client and PGlite. */
interface Queryable {
  query(text: string, params?: unknown[]): Promise<{ rows: any[] }>;
}

// Always read the local embedded database, whatever DATABASE_URL says.
const local = new PGlite(path.join(env.dataDir, 'playverse-db'));
const source: Queryable = local as unknown as Queryable;

/* ---------- secret redaction ---------- */
const secretParts: string[] = [];
const blockedHosts: string[] = [];
for (const raw of [directUrl, pooledUrl]) {
  const parsed = new URL(raw);
  if (parsed.password) secretParts.push(parsed.password, decodeURIComponent(parsed.password));
  if (parsed.hostname) blockedHosts.push(parsed.hostname);
}
function redact(value: unknown): string {
  let text = String(value instanceof Error ? value.message : value);
  for (const part of secretParts) if (part) text = text.split(part).join('<redacted>');
  for (const host of blockedHosts) text = text.split(host).join('<db-host>');
  return text.replace(/postgres(ql)?:\/\/\S+/gi, '<connection-string>');
}

/* ---------- connection helpers ---------- */
function urlFacts(raw: string) {
  const parsed = new URL(raw);
  const hostRefMatches = parsed.hostname.includes(PROJECT_REF);
  const userRefMatches = decodeURIComponent(parsed.username).includes(PROJECT_REF);
  return {
    port: parsed.port,
    hostRefMatches,
    userRefMatches,
    refMatches: hostRefMatches || userRefMatches,
    isPooler: parsed.hostname.includes('pooler'),
    hasPassword: Boolean(parsed.password),
    sslMode: parsed.searchParams.get('sslmode'),
  };
}

async function connect(raw: string): Promise<Client> {
  const client = new Client({ connectionString: raw });
  await client.connect();
  return client;
}

/* ---------- schema migration ---------- */
async function applyMigrations(client: Client) {
  await client.query(
    `create table if not exists schema_migrations (
       id text primary key,
       applied_at timestamptz not null default now()
     )`,
  );
  const applied = new Set(
    (await client.query<{ id: string }>('select id from schema_migrations')).rows.map((row) => row.id),
  );
  const files = readdirSync(migrationsDir).filter((file) => file.endsWith('.sql')).sort();
  const newlyApplied: string[] = [];
  for (const file of files) {
    if (applied.has(file)) continue;
    const sqlText = readFileSync(path.join(migrationsDir, file), 'utf8');
    await client.query('begin');
    try {
      await client.query(sqlText);
      await client.query('insert into schema_migrations (id) values ($1)', [file]);
      await client.query('commit');
      newlyApplied.push(file);
    } catch (error) {
      await client.query('rollback');
      throw new Error(`Migration ${file} failed: ${redact(error)}`);
    }
  }
  return { totalFiles: files.length, alreadyApplied: applied.size, newlyApplied };
}

/* ---------- topology ---------- */
async function tableOrder(connection: Queryable): Promise<string[]> {
  const tables = (
    (await connection.query(
      `select table_name from information_schema.tables
       where table_schema = 'public' and table_type = 'BASE TABLE'
         and table_name <> 'schema_migrations' order by table_name`,
    )).rows as { table_name: string }[]
  ).map((row) => row.table_name);
  const edges = (
    (await connection.query(
      `select tc.table_name as child, ccu.table_name as parent
       from information_schema.table_constraints tc
       join information_schema.constraint_column_usage ccu
         on ccu.constraint_name = tc.constraint_name and ccu.table_schema = tc.table_schema
       where tc.constraint_type = 'FOREIGN KEY' and tc.table_schema = 'public'`,
    )).rows as { child: string; parent: string }[]
  );
  const parents = new Map<string, Set<string>>(tables.map((table) => [table, new Set()]));
  for (const edge of edges) {
    if (edge.child !== edge.parent) parents.get(edge.child)?.add(edge.parent);
  }
  const ordered: string[] = [];
  const remaining = new Set(tables);
  while (remaining.size > 0) {
    const next = [...remaining].find((table) =>
      [...(parents.get(table) ?? [])].every((parent) => !remaining.has(parent)),
    );
    if (!next) throw new Error(`Cycle or unknown dependency between: ${[...remaining].join(', ')}`);
    ordered.push(next);
    remaining.delete(next);
  }
  return ordered;
}

/* ---------- import ---------- */
interface TableMeta {
  columns: { name: string; dataType: string }[];
  primaryKey: string[];
}

async function tableMeta(connection: Queryable): Promise<Map<string, TableMeta>> {
  const meta = new Map<string, TableMeta>();
  const columns = (
    (await connection.query(
      `select table_name, column_name, data_type from information_schema.columns
       where table_schema = 'public' order by table_name, ordinal_position`,
    )).rows as { table_name: string; column_name: string; data_type: string }[]
  );
  for (const column of columns) {
    if (column.table_name === 'schema_migrations') continue;
    const entry = meta.get(column.table_name) ?? { columns: [], primaryKey: [] };
    entry.columns.push({ name: column.column_name, dataType: column.data_type });
    meta.set(column.table_name, entry);
  }
  const keys = (
    (await connection.query(
      `select tc.table_name, kcu.column_name
       from information_schema.table_constraints tc
       join information_schema.key_column_usage kcu
         on kcu.constraint_name = tc.constraint_name and kcu.table_schema = tc.table_schema
       where tc.constraint_type = 'PRIMARY KEY' and tc.table_schema = 'public'
       order by tc.table_name, kcu.ordinal_position`,
    )).rows as { table_name: string; column_name: string }[]
  );
  for (const key of keys) meta.get(key.table_name)?.primaryKey.push(key.column_name);
  return meta;
}

function prepareValue(value: unknown, dataType: string): unknown {
  if (value === null || value === undefined) return null;
  if (dataType === 'jsonb' || dataType === 'json') return JSON.stringify(value);
  if (value instanceof Date) {
    return dataType === 'date' ? value.toISOString().slice(0, 10) : value;
  }
  return value;
}

function canonical(row: Record<string, unknown>): string {
  return JSON.stringify(row, (_key, value) => (value instanceof Date ? value.toISOString() : value));
}

interface ImportResult {
  table: string;
  source: number;
  inserted: number;
  existingMatching: number;
  conflicts: { primaryKey: string; reason: string }[];
}

async function importTable(
  from: Queryable,
  to: Queryable,
  table: string,
  meta: TableMeta,
): Promise<ImportResult> {
  const rows = (await from.query(`select * from public."${table}"`)).rows as Record<string, unknown>[];
  const columns = meta.columns.map((column) => column.name);
  const types = new Map(meta.columns.map((column) => [column.name, column.dataType]));
  const quoted = columns.map((column) => `"${column.replaceAll('"', '""')}"`).join(', ');
  const placeholders = columns.map((_, index) => `$${index + 1}`).join(', ');
  const insertSql = `insert into public."${table}" (${quoted}) values (${placeholders})`;
  const whereSql = meta.primaryKey
    .map((column, index) => `"${column}" = $${index + 1}`)
    .join(' and ');

  const result: ImportResult = {
    table,
    source: rows.length,
    inserted: 0,
    existingMatching: 0,
    conflicts: [],
  };

  for (const row of rows) {
    const values = columns.map((column) => prepareValue(row[column], types.get(column) ?? ''));
    try {
      await to.query(insertSql, values);
      result.inserted += 1;
    } catch (error) {
      if ((error as { code?: string }).code !== '23505') {
        throw new Error(`${table}: ${redact(error)}`);
      }
      const primaryKey = meta.primaryKey.map((column) => row[column]);
      const existing = (
        await to.query(`select * from public."${table}" where ${whereSql}`, primaryKey)
      ).rows[0];
      if (!existing) {
        result.conflicts.push({ primaryKey: JSON.stringify(primaryKey), reason: 'duplicate key without visible row' });
        continue;
      }
      if (canonical(existing) === canonical(row)) {
        result.existingMatching += 1;
      } else {
        result.conflicts.push({ primaryKey: JSON.stringify(primaryKey), reason: 'existing row differs from source' });
      }
    }
  }
  return result;
}

/* ---------- verification ---------- */
async function verify(from: Queryable, to: Queryable, tables: string[]) {
  const report: Record<string, unknown> = {};
  let failures = 0;

  for (const table of tables) {
    const sourceRows = ((await from.query(`select to_jsonb(t)::text as row from public."${table}" t`)).rows as { row: string }[])
      .map((row) => row.row)
      .sort();
    const destinationRows = ((await to.query(`select to_jsonb(t)::text as row from public."${table}" t`)).rows as { row: string }[])
      .map((row) => row.row)
      .sort();
    const identical = JSON.stringify(sourceRows) === JSON.stringify(destinationRows);
    if (!identical) failures += 1;
    report[table] = {
      source: sourceRows.length,
      destination: destinationRows.length,
      fullContentIdentical: identical,
      missingInDestination: sourceRows.filter((row) => !destinationRows.includes(row)).length,
      extraInDestination: destinationRows.filter((row) => !sourceRows.includes(row)).length,
    };
  }

  const orphanChecks = (
    (await to.query(
      `select tc.table_name as child, kcu.column_name as column,
              ccu.table_name as parent, ccu.column_name as parent_column
       from information_schema.table_constraints tc
       join information_schema.key_column_usage kcu
         on kcu.constraint_name = tc.constraint_name and kcu.table_schema = tc.table_schema
       join information_schema.constraint_column_usage ccu
         on ccu.constraint_name = tc.constraint_name and ccu.table_schema = tc.table_schema
       where tc.constraint_type = 'FOREIGN KEY' and tc.table_schema = 'public'`,
    )).rows as { child: string; column: string; parent: string; parent_column: string }[]
  );
  const orphans: Record<string, number> = {};
  for (const check of orphanChecks) {
    const result = await to.query(
      `select count(*)::int as count from public."${check.child}" c
       left join public."${check.parent}" p on p."${check.parent_column}" = c."${check.column}"
       where c."${check.column}" is not null and p."${check.parent_column}" is null`,
    );
    const key = `${check.child}.${check.column} -> ${check.parent}.${check.parent_column}`;
    orphans[key] = result.rows[0]!.count as number;
    if (orphans[key]! > 0) failures += 1;
  }

  return { tables: report, foreignKeyOrphans: orphans, failures };
}

/* ---------- main ---------- */
async function main() {
  const facts = { direct: urlFacts(directUrl!), pooled: urlFacts(pooledUrl!) };
  const direct = await connect(directUrl!);
  const pooled = await connect(pooledUrl!);
  try {
    await direct.query("set time zone 'UTC'");
    const directInfo = (
      await direct.query<{ database: string; version: string }>(
        'select current_database() as database, version() as version',
      )
    ).rows[0]!;
    const pooledInfo = (
      await pooled.query<{ database: string; version: string }>(
        'select current_database() as database, version() as version',
      )
    ).rows[0]!;

    const connection = {
      direct: {
        ...facts.direct,
        database: directInfo.database,
        postgres: /PostgreSQL (\d+\.\d+)/.exec(directInfo.version)?.[1] ?? 'unknown',
      },
      pooled: {
        ...facts.pooled,
        database: pooledInfo.database,
        postgres: /PostgreSQL (\d+\.\d+)/.exec(pooledInfo.version)?.[1] ?? 'unknown',
      },
      sameProject: facts.direct.refMatches && facts.pooled.refMatches,
    };
    if (!connection.sameProject) throw new Error('Connection URLs do not point at the expected project.');

    const preTables = ((await direct.query<{ table_name: string }>(
      `select table_name from information_schema.tables
       where table_schema = 'public' and table_type = 'BASE TABLE' order by table_name`,
    )).rows).map((row) => row.table_name);

    const migrations = await applyMigrations(direct);

    const meta = await tableMeta(source);
    const order = await tableOrder(source);

    const imports: ImportResult[] = [];
    for (const table of order) {
      const tableMetaEntry = meta.get(table);
      if (!tableMetaEntry) throw new Error(`Missing metadata for ${table}`);
      imports.push(await importTable(source, direct, table, tableMetaEntry));
    }

    const conflicts = imports.flatMap((entry) =>
      entry.conflicts.map((conflict) => ({ table: entry.table, ...conflict })),
    );
    if (conflicts.length > 0) {
      console.log(JSON.stringify({ stage: 'import', conflicts }, null, 2));
      throw new Error('Conflicting records found; stopping before verification.');
    }

    const verification = await verify(source, direct, order);
    const migrationCounts = {
      source: (await source.query('select count(*)::int as count from schema_migrations')).rows[0]!.count as number,
      destination: (await direct.query<{ count: number }>('select count(*)::int as count from schema_migrations')).rows[0]!.count,
    };
    if (migrationCounts.source !== migrationCounts.destination) verification.failures += 1;
    if (verification.failures > 0) throw new Error('Verification failed; see the report.');

    const samples = {
      game: (await direct.query('select title, status from games order by title limit 2')).rows,
      anime: (await direct.query('select title, status from anime order by title limit 2')).rows,
      manga: (await direct.query('select title, status from manga order by title limit 2')).rows,
      journey: (await direct.query('select anime_hours_logged, game_hours_logged from user_settings')).rows,
    };

    console.log(
      JSON.stringify(
        {
          stage: 'complete',
          connection,
          preTables,
          migrations,
          imports: imports.map(({ table, source: sourceCount, inserted, existingMatching }) => ({
            table,
            source: sourceCount,
            inserted,
            existingMatching,
          })),
          conflicts,
          verification,
          migrationCounts,
          samples,
        },
        null,
        2,
      ),
    );
  } finally {
    await direct.end();
    await pooled.end();
    await local.close();
  }
}

main().catch((error) => {
  console.error(`PHASE 1 FAILED: ${redact(error)}`);
  process.exit(1);
});
