/**
 * BelKI IdeaForge - Service Worker
 * Cache-first for app shell, network-first for future API.
 */

const CACHE_NAME = "belki-ideaforge-v1";

const APP_SHELL = [
  "./",
  "./index.html",
  "./css/style.css",
  "./js/config.js",
  "./js/storage.js",
  "./js/engine.js",
  "./js/ui.js",
  "./js/app.js",
  "./data/ideas.json",
  "./manifest.json",
  "./favicon.svg",
  "./icons/icon.svg"
];

// Install: cache app shell
self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(APP_SHELL);
    })
  );
  self.skipWaiting();
});

// Activate: clean old caches
self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys
          .filter(function (key) {
            return key !== CACHE_NAME;
          })
          .map(function (key) {
            return caches.delete(key);
          })
      );
    })
  );
  self.clients.claim();
});

// Fetch: cache-first for app shell, network-first for API
self.addEventListener("fetch", function (event) {
  var url = new URL(event.request.url);

  // Network-first for API calls (future slot)
  if (url.pathname.includes("/api/") || url.hostname !== self.location.hostname) {
    event.respondWith(
      fetch(event.request)
        .then(function (response) {
          // Clone and cache successful API responses
          if (response.ok) {
            var clone = response.clone();
            caches.open(CACHE_NAME).then(function (cache) {
              cache.put(event.request, clone);
            });
          }
          return response;
        })
        .catch(function () {
          return caches.match(event.request);
        })
    );
    return;
  }

  // Cache-first for app shell
  event.respondWith(
    caches.match(event.request).then(function (cached) {
      return (
        cached ||
        fetch(event.request).then(function (response) {
          if (response.ok) {
            var clone = response.clone();
            caches.open(CACHE_NAME).then(function (cache) {
              cache.put(event.request, clone);
            });
          }
          return response;
        })
      );
    })
  );
});
