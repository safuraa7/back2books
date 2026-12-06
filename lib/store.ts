// Persistence layer. Default zero-config embedded store (JSON file on disk,
// atomic writes). Architecture keeps a Store interface so a PostgreSQL adapter
// can be dropped in without changing callers (see db/schema.sql + docs).
// SERVER-ONLY.

import { promises as fs } from "fs";
import path from "path";
import { randomUUID } from "crypto";

export interface Store {
  read<T>(collection: string): Promise<T[]>;
  write<T>(collection: string, items: T[]): Promise<void>;
  insert<T>(collection: string, item: T): Promise<T>;
  update<T extends { id: string }>(collection: string, id: string, patch: Partial<T>): Promise<T | null>;
  remove(collection: string, id: string): Promise<boolean>;
  clear(collection: string): Promise<void>;
}

export const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), "data");

class FileStore implements Store {
  private file(collection: string): string {
    const safe = collection.replace(/[^a-z0-9_-]/gi, "_");
    return path.join(DATA_DIR, safe + ".json");
  }

  async read<T>(collection: string): Promise<T[]> {
    try {
      const raw = await fs.readFile(this.file(collection), "utf-8");
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch { return []; }
  }

  async write<T>(collection: string, items: T[]): Promise<void> {
    await fs.mkdir(DATA_DIR, { recursive: true });
    const tmp = this.file(collection) + ".tmp";
    await fs.writeFile(tmp, JSON.stringify(items, null, 2), "utf-8");
    await fs.rename(tmp, this.file(collection));
  }

  async insert<T>(collection: string, item: T): Promise<T> {
    const items = await this.read<T>(collection);
    items.push(item);
    await this.write(collection, items);
    return item;
  }

  async update<T extends { id: string }>(collection: string, id: string, patch: Partial<T>): Promise<T | null> {
    const items = await this.read<T>(collection);
    const idx = items.findIndex((x) => x.id === id);
    if (idx < 0) return null;
    items[idx] = { ...items[idx], ...patch };
    await this.write(collection, items);
    return items[idx];
  }

  async remove(collection: string, id: string): Promise<boolean> {
    const items = await this.read<{ id: string }>(collection);
    const next = items.filter((x) => x.id !== id);
    if (next.length === items.length) return false;
    await this.write(collection, next);
    return true;
  }

  async clear(collection: string): Promise<void> { await this.write(collection, []); }
}

let store: Store | null = null;
export function getStore(): Store { if (!store) store = new FileStore(); return store; }

// ensure data dir exists
export async function ensureDataDir(): Promise<void> { await fs.mkdir(DATA_DIR, { recursive: true }); }

export function newId(prefix = ""): string { return prefix + randomUUID(); }

// secure uploads dir
export const UPLOADS_DIR = path.join(DATA_DIR, "uploads");
export async function saveUpload(subdir: string, filename: string, data: Buffer): Promise<string> {
  const dir = path.join(UPLOADS_DIR, subdir.replace(/[^a-z0-9_-]/gi, "_"));
  await fs.mkdir(dir, { recursive: true });
  const safe = filename.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 200);
  const full = path.join(dir, safe);
  await fs.writeFile(full, data);
  return full;
}

