// Service worker: laat de app ook openen zonder internet (bijvoorbeeld in de winkel).
// - Eigen bestanden: eerst het netwerk (zodat updates meteen binnenkomen), anders de opgeslagen versie.
// - Vaste versies van externe bibliotheken (Firebase, Claude-SDK): uit de opslag als ze er al zijn.
// De gedeelde lijst zelf wordt offline bewaard door Firebase; die verzoeken gaan hier niet langs.

const CACHE = "boodschappen-v27";
const SHELL = [
  "./", "index.html", "style.css", "app.js", "catalog.js", "learn.js", "vision.js", "recipes.js", "textlist.js",
  "sync.js", "icons.js", "firebase-config.js", "manifest.webmanifest",
  "icon.svg", "icon-192.png", "icon-512.png", "apple-touch-icon.png",
];
const LIBRARIES = ["https://www.gstatic.com/firebasejs/", "https://esm.sh/"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  if (url.origin === location.origin) {
    // "no-cache": altijd even bij de server navragen of er een nieuwere versie is (goedkoop: 304 als er niets veranderde).
    event.respondWith(
      fetch(req.url, { cache: "no-cache", credentials: "same-origin" })
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit || caches.match("index.html"))),
    );
    return;
  }

  if (LIBRARIES.some((prefix) => req.url.startsWith(prefix))) {
    event.respondWith(
      caches.match(req).then((hit) => hit || fetch(req).then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      })),
    );
  }
});

// Tik op de melding "Claude is klaar": open Mulschappen (of ga naar het open venster).
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      const open = list.find((c) => c.url.startsWith(self.registration.scope));
      return open ? open.focus() : self.clients.openWindow(self.registration.scope);
    }),
  );
});
