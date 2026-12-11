// Versión de prueba: sin caché (siempre lo último) y sin avisos.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
