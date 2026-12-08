"use client";

import { useEffect } from "react";

export function RegisterSW() {
  useEffect(() => {
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;

    // The offline cache is a production feature. In development it would serve
    // stale HTML/chunks and hide new code, so make sure no worker controls the
    // page while running `next dev`.
    if (process.env.NODE_ENV !== "production") {
      navigator.serviceWorker.getRegistrations?.()
        .then((regs) => Promise.all(regs.map((r) => r.unregister())))
        .then(() => caches?.keys?.().then((keys) => Promise.all(keys.map((k) => caches.delete(k)))))
        .catch(() => { /* best effort */ });
      return;
    }

    navigator.serviceWorker.register("/sw.js").catch(() => { /* offline caching optional */ });
  }, []);
  return null;
}
