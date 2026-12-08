// Deterministic local embeddings for semantic-ish vector retrieval with zero
// external dependencies. Uses signed feature hashing over word unigrams,
// bigrams and character trigrams, L2-normalised. This is a real vector space
// (cosine similarity), works offline, and can be replaced by a hosted embedding
// provider later without changing the document schema.

export const EMBEDDING_DIM = 320;

function tokens(s: string): string[] {
  return s.toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter((w) => w.length > 1);
}

function fnv1a(str: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Embed text into a fixed-size, L2-normalised vector. */
export function embedText(text: string): number[] {
  const vec = new Array<number>(EMBEDDING_DIM).fill(0);
  const ws = tokens(text).slice(0, 2000);
  if (ws.length === 0) return vec;

  const add = (term: string, weight: number) => {
    const h = fnv1a(term);
    const idx = h % EMBEDDING_DIM;
    const sign = (h & 0x80000000) === 0 ? 1 : -1;
    vec[idx] += sign * weight;
  };

  for (let i = 0; i < ws.length; i++) {
    const w = ws[i];
    add(w, 1);
    if (i + 1 < ws.length) add(w + "_" + ws[i + 1], 0.6);
    if (w.length >= 4) {
      for (let j = 0; j <= w.length - 3; j++) add("#" + w.slice(j, j + 3), 0.15);
    }
  }

  let norm = 0;
  for (const v of vec) norm += v * v;
  norm = Math.sqrt(norm) || 1;
  for (let i = 0; i < vec.length; i++) vec[i] /= norm;
  return vec;
}

export function cosine(a: number[] | undefined, b: number[] | undefined): number {
  if (!a || !b || a.length === 0 || b.length === 0) return 0;
  const n = Math.min(a.length, b.length);
  let dot = 0;
  for (let i = 0; i < n; i++) dot += a[i] * b[i];
  return dot;
}
