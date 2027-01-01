"use strict";
/* Service worker for كمّل الكلمة — app shell only.
   NEVER caches: audio from cdn.islamic.network (cross-origin),
   user data, or activation codes (progress lives in localStorage). */
const CACHE = 'kammel-v1';
const SHELL = [
  '/kammel-el-kalima/',
  '/kammel-el-kalima/index.html',
  '/kammel-el-kalima/manifest.webmanifest',
  '/kammel-el-kalima/icons/icon-192.png',
  '/kammel-el-kalima/icons/icon-512.png',
  '/kammel-el-kalima/AmiriQuran.woff2',
  '/kammel-el-kalima/Cairo.woff2',
  '/kammel-el-kalima/CairoLatin.woff2'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Same-origin only: audio CDN and anything else cross-origin is never cached.
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    // Network-first for navigations, cache fallback when offline.
    event.respondWith(
      fetch(req).then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((cache) => cache.put('/kammel-el-kalima/index.html', copy));
        return res;
      }).catch(() => caches.match('/kammel-el-kalima/index.html'))
    );
    return;
  }

  const isShell = SHELL.some((p) => url.pathname === p);
  if (isShell) {
    // Cache-first for shell assets.
    event.respondWith(
      caches.match(req).then((cached) =>
        cached || fetch(req).then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(req, copy));
          return res;
        })
      )
    );
  }
});
