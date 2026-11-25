// Minimal servis çalışanı: PWA kurulabilirliği + çevrimdışı uyarı sayfası.
// API yanıtları ve kişisel veriler ÖNBELLEĞE ALINMAZ.
const CACHE = "anonayna-v1";
const OFFLINE_HTML = `<!doctype html><html lang="tr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>AnonAyna</title><body style="font-family:system-ui;background:#120a24;color:#fff;padding:40px;text-align:center"><h1>Bağlantı yok</h1><p>AnonAyna için internete bağlanman gerekiyor.</p></body></html>`;

self.addEventListener("install", (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((c) => c.put("/__offline", new Response(OFFLINE_HTML, { headers: { "Content-Type": "text/html; charset=utf-8" } }))));
});
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (e) => {
  if (e.request.mode !== "navigate") return;
  e.respondWith(fetch(e.request).catch(() => caches.match("/__offline")));
});
