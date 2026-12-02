/* SIM-SSB Tunas Muda PWA Service Worker
 * Naikkan APP_VERSION setiap kali merilis perubahan aplikasi.
 * Cache hanya berisi aset frontend; data Supabase/localStorage tidak pernah dihapus.
 */
const APP_VERSION = "2026.12.02.1";
const CACHE_PREFIX = "sim-ssb-static-";
const CACHE_NAME = `${CACHE_PREFIX}${APP_VERSION}`;
const APP_SHELL = [
  "./",
  "./index.html",
  "./app.js?v=16",
  "./supabase-config.js?v=12",
  "./assets/style.css?v=16",
  "./manifest.webmanifest",
  "./app-version.json",
  "./pwa-update.js?v=1",
  "./icons/icon-192.png",
  "./icons/icon-512.png"
];

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    // Jangan gagalkan instalasi SW jika satu aset eksternal/opsional gagal.
    await Promise.all(APP_SHELL.map(async url => {
      try {
        const response = await fetch(new Request(url, {cache: "reload"}));
        if (response.ok) await cache.put(url, response);
      } catch (error) {
        // Aset yang gagal diunduh tetap dapat dimuat saat online berikutnya.
      }
    }));
    // Biarkan worker baru menunggu sampai semua tab versi lama ditutup.
    // Ini mencegah reload paksa saat pengguna sedang menyimpan data.
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter(key => (key.startsWith(CACHE_PREFIX) || key.startsWith("sim-ssb-cache-")) && key !== CACHE_NAME)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

async function networkFirst(request) {
  const cache = await caches.open(CACHE_NAME);
  try {
    const response = await fetch(request);
    if (response && response.ok) {
      await cache.put(request, response.clone());
      // Simpan juga salinan tanpa query agar aset dengan cache-busting tetap
      // memiliki fallback offline.
      const cleanUrl = new URL(request.url);
      cleanUrl.search = "";
      cleanUrl.hash = "";
      await cache.put(new Request(cleanUrl.href), response.clone());
    }
    return response;
  } catch (error) {
    const cached = await caches.match(request) || await caches.match(stripQuery(request));
    if (cached) return cached;
    throw error;
  }
}

function stripQuery(request) {
  const url = new URL(request.url);
  url.search = "";
  url.hash = "";
  return new Request(url.href, {method: "GET"});
}

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);

  // Jangan pernah meng-cache API Supabase, autentikasi, CDN, atau data pengguna.
  if (url.origin !== self.location.origin) return;

  const isAppDocument = request.mode === "navigate" ||
    /\\.(html|js|css|webmanifest|json|png|svg)$/i.test(url.pathname);

  if (isAppDocument) {
    event.respondWith(networkFirst(request));
  }
});

