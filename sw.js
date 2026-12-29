const CACHE = "muscu-v6-rest-floating";
const ASSETS = ["./index.html", "./manifest.json", "./styles.css", "./app.js"];
const scope = self.registration.scope;
const assetUrls = new Set(ASSETS.map((path) => new URL(path, scope).href));

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) =>
        cache.addAll(
          ASSETS.map(
            (path) => new Request(new URL(path, scope), { cache: "reload" }),
          ),
        ),
      )
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith("muscu-") && key !== CACHE)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET" || !request.url.startsWith(scope)) return;
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(
        async () =>
          (await (
            await caches.open(CACHE)
          ).match(new URL("./index.html", scope))) ?? Response.error(),
      ),
    );
  } else if (assetUrls.has(request.url)) {
    event.respondWith(
      fetch(request).catch(
        async () =>
          (await (await caches.open(CACHE)).match(request)) ?? Response.error(),
      ),
    );
  }
});
