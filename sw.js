// 離線可玩：有網路時一律拿最新版，連不上才用上次存的版本
const CACHE = "memory-palace-v2";
const FILES = ["./", "manifest.webmanifest", "icon-192.png", "icon-512.png", "apple-touch-icon.png"];
self.addEventListener("install", e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(
  // 只清自己的舊快取；同網域的其他網站也有快取
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("memory-palace-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return; // Google 的連線不經過快取
  // 只有遊戲首頁共用 "./" 這份快取；隱私權政策等其他頁面各存各的
  const root = new URL("./", self.registration.scope).pathname;
  const key = e.request.mode === "navigate" && (url.pathname === root || url.pathname === root + "index.html") ? "./" : e.request;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE), saved = await cache.match(key);
    const fresh = fetch(e.request).then(async r => { if (r.ok) await cache.put(key, r.clone()); return r; });
    e.waitUntil(fresh.catch(() => {}));
    if (!saved) return fresh;
    // 網路太慢（3 秒）或斷線時先用存好的版本
    return Promise.race([fresh, new Promise((_, no) => setTimeout(no, 3000))]).then(r => r.ok ? r : saved).catch(() => saved);
  })());
});
