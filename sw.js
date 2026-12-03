// SIM-SSB: network-first untuk dokumen dan aset aplikasi agar GitHub Pages selalu menyajikan versi terbaru.
const CACHE = "sim-ssb-cache-v28";
const FILES = [
  "./", "./index.html", "./galeri.html", "./app.js", "./supabase-config.js",
  "./assets/style.css", "./manifest.webmanifest"
];

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.all(FILES.map(async file => {
      try {
        const response = await fetch(new Request(file, {cache: "reload"}));
        if (response.ok) await cache.put(file, response);
      } catch (_) { /* Cache akan terisi saat jaringan tersedia. */ }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith("sim-ssb-cache-") && key !== CACHE).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  // Jangan pernah meng-cache Supabase, CDN, atau permintaan lintas domain.
  if (url.origin !== self.location.origin) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const isNavigation = request.mode === "navigate";
    try {
      // Network-first: selalu coba versi hosting terbaru terlebih dahulu.
      const response = await fetch(request, {cache: "no-store"});
      if (response && response.ok) {
        const key = isNavigation ? "./index.html" : request;
        await cache.put(key, response.clone());
      }
      return response;
    } catch (error) {
      // Jika offline, gunakan salinan terakhir yang pernah berhasil diunduh.
      const cached = await cache.match(request) || (isNavigation ? await cache.match("./index.html") : null);
      if (cached) return cached;
      throw error;
    }
  })());
});
