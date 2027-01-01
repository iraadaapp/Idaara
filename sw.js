// Garde l'application disponible sans Internet (jamais les donnees Supabase).
const CACHE = "idaara-v1";
const FICHIERS = ["./", "index.html", "config.js", "motdepasse.js", "rapide.js", "motif.js",
      "hors-ligne.js", "coran-hors-ligne.js", "Logo.png",
  "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.allSettled(FICHIERS.map(f => c.add(f)))));
  self.skipWaiting();
});
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));

self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || (url.origin !== location.origin && url.host !== "cdn.jsdelivr.net")) return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok || r.type === "opaque") {
      const copie = r.clone();
      caches.open(CACHE).then(c => c.put(e.request, copie));
    }
    return r;
  }).catch(() => caches.match(e.request, {ignoreSearch: true})));
});
