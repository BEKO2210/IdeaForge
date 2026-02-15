/**
 * BelKI IdeaForge - Main Application Entry
 * Initializes the app and registers the service worker.
 */
(function () {
  "use strict";

  // Register Service Worker
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", function () {
      navigator.serviceWorker
        .register("service-worker.js")
        .then(function (reg) {
          console.log("Service Worker registered:", reg.scope);
        })
        .catch(function (err) {
          console.warn("Service Worker registration failed:", err);
        });
    });
  }

  // Initialize UI when DOM is ready
  document.addEventListener("DOMContentLoaded", function () {
    UI.init();
  });
})();
