// PostgreSQL-backed Store adapter. Enabled automatically when DATABASE_URL is
// set, so the same code runs on Vercel/Supabase/Neon with durable metadata.
// The schema is intentionally simple (one JSONB collection per table row) so
// existing code keeps working without migrations per feature.
// SERVER-ONLY.

import { Pool, type PoolClient } from "pg";
import type { Store } from "./store";

let pool: Pool | null = null;
let schemaReady: Promise<void> | null = null;

function getPool(): Pool {
  if (pool) return pool;
  const connectionString = process.env.DATABASE_URL as string;
  const isLocal = /localhost|127\.0\.0\.1/.test(connectionString);
  pool = new Pool({
    connectionString,
    max: 5,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
    ssl: isLocal ? undefined : { rejectUnauthorized: false },
  });
  return pool;
}

async function ensureSchema(): Promise<void> {
  if (!schemaReady) {
    schemaReady = (async () => {
      const client = await getPool().connect();
      try {
        await client.query(`
          CREATE TABLE IF NOT EXISTS app_collections (
            name text PRIMARY KEY,
            items jsonb NOT NULL DEFAULT '[]'::jsonb,
            updated_at timestamptz NOT NULL DEFAULT now()
          )
        `);
      } finally {
        client.release();
      }
    })().catch((e) => { schemaReady = null; throw e; });
  }
  return schemaReady;
}

/** Serialise read-modify-write operations per collection, across every app
 *  instance, using a PostgreSQL transaction-scoped advisory lock. */
async function withCollectionTransaction<T>(collection: string, fn: (client: PoolClient) => Promise<T>): Promise<T> {
  await ensureSchema();
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(hashtext($1))", [collection]);
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (e) {
    try { await client.query("ROLLBACK"); } catch { /* connection already gone */ }
    throw e;
  } finally {
    client.release();
  }
}

async function readCollection<T>(client: PoolClient, collection: string): Promise<T[]> {
  const res = await client.query<{ items: T[] }>("SELECT items FROM app_collections WHERE name = $1", [collection]);
  const items = res.rows[0]?.items;
  return Array.isArray(items) ? items : [];
}

async function writeCollection(client: PoolClient, collection: string, items: unknown[]): Promise<void> {
  await client.query(
    `INSERT INTO app_collections (name, items, updated_at)
     VALUES ($1, $2::jsonb, now())
     ON CONFLICT (name) DO UPDATE SET items = EXCLUDED.items, updated_at = now()`,
    [collection, JSON.stringify(items)],
  );
}

export class PgStore implements Store {
  async read<T>(collection: string): Promise<T[]> {
    await ensureSchema();
    const res = await getPool().query<{ items: T[] }>("SELECT items FROM app_collections WHERE name = $1", [collection]);
    const items = res.rows[0]?.items;
    return Array.isArray(items) ? items : [];
  }

  async write<T>(collection: string, items: T[]): Promise<void> {
    await withCollectionTransaction(collection, (client) => writeCollection(client, collection, items));
  }

  async insert<T>(collection: string, item: T): Promise<T> {
    return withCollectionTransaction(collection, async (client) => {
      const items = await readCollection<T>(client, collection);
      items.push(item);
      await writeCollection(client, collection, items);
      return item;
    });
  }

  async update<T extends { id: string }>(collection: string, id: string, patch: Partial<T>): Promise<T | null> {
    return withCollectionTransaction(collection, async (client) => {
      const items = await readCollection<T>(client, collection);
      const idx = items.findIndex((x) => x.id === id);
      if (idx < 0) return null;
      items[idx] = { ...items[idx], ...patch };
      await writeCollection(client, collection, items);
      return items[idx];
    });
  }

  async remove(collection: string, id: string): Promise<boolean> {
    return withCollectionTransaction(collection, async (client) => {
      const items = await readCollection<{ id: string }>(client, collection);
      const next = items.filter((x) => x.id !== id);
      if (next.length === items.length) return false;
      await writeCollection(client, collection, next);
      return true;
    });
  }

  async clear(collection: string): Promise<void> {
    await withCollectionTransaction(collection, (client) => writeCollection(client, collection, []));
  }
}
