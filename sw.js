/* ============================================================================
   ZSA Łomża — Service Worker (PWA / PWABuilder / Android TWA / iOS Safari)
   - App Shell (HTML/CSS/JS): Network-First z fallbackiem offline (zawsze świeże
     aktualizacje z informationtechjaz.github.io/aszlomza + pełne działanie offline)
   - Zasoby statyczne (ikony, obrazy, czcionki, 3D, audio): Cache-First
   - Zewnętrzne API (Librus Worker, Supabase, Kiedy Przyjedzie, Tłumacz):
     zawsze prosto z sieci (nigdy nie cachuje wrażliwych danych ani POST-ów)
   ============================================================================ */
"use strict";

const CACHE_SHELL = "zsa-shell-v20";
const CACHE_ASSETS = "zsa-assets-v1";
const ACTIVE_CACHES = [CACHE_SHELL, CACHE_ASSETS];

const CORE_SHELL_FILES = [
  "./",
  "./index.html",
  "./manifest.json",
  "./favicon.ico",
  "./style.css",
  "./tv-kiosk.css",
  "./design-craft.css",
  "./motion-craft.css",
  "./raytracing-craft.css",
  "./simplified-mode.css",
  "./access-gate.js",
  "./base.js",
  "./admin.js",
  "./librus.js",
  "./calculator.js",
  "./buses.js",
  "./settings.js",
  "./school-bg-3d.js",
  "./nav-osk.js",
  "./intro.js",
  "./tv-kiosk.js",
  "./capacitor-bridge.js",
  "./updater.js",
  "./motion-craft.js",
  "./raytracing-craft.js",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./icons/apple-touch-icon.png"
];

const BYPASS_HOSTS = [
  "supabase.co",
  "workers.dev",
  "kiedyprzyjedzie.pl",
  "librus.pl",
  "translate.googleapis.com",
  "mymemory.translated.net",
  "api.qrserver.com",
  "allorigins.win",
  "corsproxy.io"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_SHELL)
      .then((cache) =>
        Promise.allSettled(
          CORE_SHELL_FILES.map((url) =>
            cache.add(new Request(url, { cache: "reload" })).catch(() => {})
          )
        )
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => !ACTIVE_CACHES.includes(k))
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

function shouldBypassHost(hostname) {
  return BYPASS_HOSTS.some((h) => hostname === h || hostname.endsWith("." + h));
}

function isStaticMediaAsset(pathname) {
  return /\.(?:png|jpe?g|gif|webp|svg|ico|woff2?|ttf|mp3|wav|ogg|glb|gltf)$/i.test(pathname);
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  let url;
  try {
    url = new URL(req.url);
  } catch (_) {
    return;
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") return;
  if (shouldBypassHost(url.hostname)) return;
  if (url.pathname.endsWith("/version.json")) return;

  const isSameOrigin = url.origin === self.location.origin;

  // 1. Nawigacja strony (otwarcie aplikacji / odświeżenie): Network-First -> offline fallback index.html
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_SHELL).then((c) => c.put("./index.html", copy)).catch(() => {});
          }
          return res;
        })
        .catch(async () => {
          const cached = await caches.match("./index.html");
          return cached || new Response("Brak połączenia z internetem.", {
            status: 503,
            headers: { "Content-Type": "text/plain; charset=utf-8" }
          });
        })
    );
    return;
  }

  // 2. Pliki zewnętrzne (np. Google Fonts): Stale-While-Revalidate
  if (!isSameOrigin) {
    if (url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com") {
      event.respondWith(
        caches.open(CACHE_ASSETS).then((cache) =>
          cache.match(req).then((cached) => {
            const net = fetch(req)
              .then((res) => {
                if (res && res.ok) cache.put(req, res.clone()).catch(() => {});
                return res;
              })
              .catch(() => cached);
            return cached || net;
          })
        )
      );
    }
    return;
  }

  // 3. Zasoby statyczne tej samej domeny (ikony, obrazy, audio, 3D): Cache-First
  if (isStaticMediaAsset(url.pathname)) {
    event.respondWith(
      caches.open(CACHE_ASSETS).then((cache) =>
        cache.match(req).then((cached) => {
          if (cached) return cached;
          return fetch(req).then((res) => {
            if (res && res.ok) cache.put(req, res.clone()).catch(() => {});
            return res;
          });
        })
      )
    );
    return;
  }

  // 4. Kod aplikacji (HTML, CSS, JS, manifest.json): Network-First -> Cache Fallback
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE_SHELL).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req))
  );
});
