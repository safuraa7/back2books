"use client";

import { useState } from "react";
import Link from "next/link";
import { useSettings } from "@/lib/settings";

interface Result { id: string; kind: string; title: string; snippet?: string; href: string; source?: string; }

export function SearchBar() {
  const { t } = useSettings();
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Result[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  async function run() {
    if (!q.trim()) { setResults([]); return; }
    setLoading(true);
    try { const r = await fetch(`/api/search?q=${encodeURIComponent(q)}`); const d = await r.json(); setResults(d.results ?? []); setOpen(true); }
    catch { setResults([]); } finally { setLoading(false); }
  }

  return (
    <div className="relative w-full max-w-2xl">
      <form onSubmit={(e) => { e.preventDefault(); run(); }} className="flex gap-2">
        <label className="sr-only">{t("search")}</label>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("searchPlaceholder")}
          className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base shadow-sm focus:border-brand-500" />
        <button type="submit" className="rounded-xl bg-brand-600 px-5 py-3 font-semibold text-white hover:bg-brand-700">{t("search")}</button>
      </form>
      {open && (
        <div className="absolute z-30 mt-2 max-h-96 w-full overflow-auto rounded-xl border bg-white p-2 shadow-lg" role="listbox">
          {loading && <p className="p-2 text-sm text-slate-500">{t("loading")}</p>}
          {!loading && results.length === 0 && <p className="p-2 text-sm text-slate-500">{t("noResults")}</p>}
          {results.map((r) => (
            <Link key={r.kind + r.id} href={r.href} onClick={() => setOpen(false)} className="block rounded-lg p-2 hover:bg-slate-100">
              <span className="text-xs uppercase text-slate-400">{r.kind}</span>
              <p className="font-medium">{r.title}</p>
              {r.snippet && <p className="text-xs text-slate-500">{r.snippet}</p>}
            </Link>
          ))}
          <button onClick={() => setOpen(false)} className="mt-1 w-full rounded-lg p-2 text-xs text-slate-500 hover:bg-slate-100">Close</button>
        </div>
      )}
    </div>
  );
}
