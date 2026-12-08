// Persistent file storage adapter. Local disk by default; Vercel Blob (REST)
// when BLOB_READ_WRITE_TOKEN is configured. SERVER-ONLY.
//
// On Vercel the filesystem is read-only/ephemeral, so uploads deliberately fail
// with an actionable error unless durable blob storage is configured. We never
// report a successful upload that would disappear on the next deployment.

import { promises as fs } from "fs";
import path from "path";
import { DATA_DIR } from "./store";

const BLOB_TOKEN = process.env.BLOB_READ_WRITE_TOKEN;
const BLOB_HOST = "https://blob.vercel-storage.com";

export interface StoredFile { storagePath?: string; storageUrl?: string }

export function storageMode(): "blob" | "disk" {
  return BLOB_TOKEN ? "blob" : "disk";
}

export function durableStorageConfigured(): boolean {
  if (BLOB_TOKEN) return true;
  // A normal Node server with a writable DATA_DIR is durable. Vercel's
  // serverless filesystem is not.
  return !process.env.VERCEL;
}

function safeName(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 180) || "upload";
}

export function uploadKey(id: string, name: string): string {
  return `ssc/uploads/${id.replace(/[^a-z0-9_-]/gi, "_")}/${safeName(name)}`;
}

export async function persistFile(id: string, name: string, data: Buffer, contentType: string): Promise<StoredFile> {
  if (BLOB_TOKEN) {
    const key = uploadKey(id, name);
    const res = await fetch(`${BLOB_HOST}/${key}`, {
      method: "PUT",
      headers: {
        authorization: `Bearer ${BLOB_TOKEN}`,
        "x-content-type": contentType || "application/octet-stream",
        "x-add-random-suffix": "0",
        "x-cache-control-max-age": "31536000",
        "x-vercel-blob-access": "private",
      },
      body: new Uint8Array(data),
    });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(`Blob storage rejected the upload (${res.status}). ${text.slice(0, 200)}`);
    }
    const json = (await res.json()) as { url?: string };
    if (!json.url) throw new Error("Blob storage did not return a file URL.");
    return { storageUrl: json.url };
  }

  if (process.env.VERCEL) {
    throw new Error(
      "Persistent file storage is not configured. On Vercel add BLOB_READ_WRITE_TOKEN (Vercel → Storage → Blob), then redeploy. Metadata also needs DATABASE_URL for durable storage.",
    );
  }

  const dir = path.join(DATA_DIR, "uploads", id.replace(/[^a-z0-9_-]/gi, "_"));
  await fs.mkdir(dir, { recursive: true });
  const full = path.join(dir, safeName(name));
  await fs.writeFile(full, data);
  return { storagePath: full };
}

export async function readStoredFile(file: { storagePath?: string; storageUrl?: string }): Promise<Buffer | null> {
  try {
    if (file.storagePath) return await fs.readFile(file.storagePath);
    if (file.storageUrl) {
      // Private Vercel Blob stores require the read-write token, even for
      // server-side reads of the URL returned by an upload.
      const headers: Record<string, string> = {};
      if (BLOB_TOKEN && /(^|\.)blob\.vercel-storage\.com$/.test(new URL(file.storageUrl).hostname)) {
        headers.authorization = `Bearer ${BLOB_TOKEN}`;
      }
      const res = await fetch(file.storageUrl, { cache: "no-store", headers });
      if (!res.ok) return null;
      return Buffer.from(await res.arrayBuffer());
    }
  } catch { /* missing */ }
  return null;
}

export async function removeStoredFile(file: { storagePath?: string; storageUrl?: string }): Promise<void> {
  try {
    if (file.storagePath) await fs.unlink(file.storagePath);
    else if (file.storageUrl && BLOB_TOKEN) {
      await fetch(file.storageUrl, { method: "DELETE", headers: { authorization: `Bearer ${BLOB_TOKEN}` } });
    }
  } catch { /* already gone */ }
}
