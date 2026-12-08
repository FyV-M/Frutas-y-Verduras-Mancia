"use strict";

const CACHE_NAME = "fyvm-cache-v2";
const APP_SHELL = ["./", "./index.html", "./dashboard.html", "./sw.js", "./manifest.webmanifest", "./icons/icon-192.png", "./icons/icon-512.png"];
const IMAGE_ASSETS = [
  "./img_fyvm/Tomate.jpg", "./img_fyvm/Aguacates.jpg", "./img_fyvm/Ajos.jpg",
  "./img_fyvm/Cebollablanca.jpg", "./img_fyvm/Cebollamorada.jpg", "./img_fyvm/Chileverde.jpg",
  "./img_fyvm/Elotes.jpg", "./img_fyvm/Guisquil.jpg", "./img_fyvm/Jalapeños.jpg",
  "./img_fyvm/Lechuga.jpg", "./img_fyvm/Limones.jpg", "./img_fyvm/Papas.jpg",
  "./img_fyvm/Pepino.jpg", "./img_fyvm/Platanoss.jpg", "./img_fyvm/Rabanos.jpg",
  "./img_fyvm/Repollo.jpg", "./img_fyvm/Zanahoria.jpg"
];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE_NAME)
    .then(cache => cache.addAll(APP_SHELL))
    .then(() => caches.open(CACHE_NAME))
    .then(cache => Promise.allSettled(IMAGE_ASSETS.map(url => cache.add(url))))
    .then(() => self.skipWaiting()));
});

self.addEventListener("activate", event => {
  event.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  // Supabase siempre debe consultar la red; no cachear autenticación ni datos remotos.
  if (url.hostname.includes("supabase.co")) return;

  if (request.mode === "navigate") {
    event.respondWith(fetch(request).then(response => {
      if (response && response.ok) caches.open(CACHE_NAME).then(cache => cache.put(request, response.clone()));
      return response;
    }).catch(async () => (await caches.match(request)) || (await caches.match("./index.html"))));
    return;
  }

  event.respondWith(caches.match(request).then(cached => {
    const network = fetch(request).then(response => {
      if (response && (response.ok || response.type === "opaque")) {
        caches.open(CACHE_NAME).then(cache => cache.put(request, response.clone())).catch(() => {});
      }
      return response;
    }).catch(() => cached);
    return cached || network;
  }));
});
