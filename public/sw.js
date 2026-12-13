/* Online-only PWA service worker. Bump SW_VERSION when this file changes. */
const SW_VERSION = "1";

self.addEventListener("install", () => {
  // Do not call skipWaiting() here. First install activates when no controller
  // exists; later updates wait until the client posts SKIP_WAITING.
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

// Pass-through fetch listener satisfies Chromium installability.
// Never cache navigations, HTML, or API responses.
self.addEventListener("fetch", () => {});

self.addEventListener("message", (event) => {
  if (event.data === "SKIP_WAITING" || event.data?.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

void SW_VERSION;
