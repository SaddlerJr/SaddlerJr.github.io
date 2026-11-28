// Service worker: makes the site installable and fully usable without internet.
// Every file the app needs is served from this site and stored in the cache on first visit.
// Bump CACHE when any of the files below change so clients pick up the new version.
const CACHE = 'sfi-v8';

// Required for the app to work offline — install fails (and retries later) if any is missing.
const CORE = [
  '/',
  '/manifest.json',
  '/vendor/tailwind.js',
  '/vendor/lucide.min.js',
  '/vendor/fonts/inter.css',
  '/vendor/fonts/inter-latin.woff2',
  '/vendor/fonts/inter-latin-ext.woff2',
  '/vendor/fonts/inter-cyrillic.woff2',
  '/vendor/fonts/inter-cyrillic-ext.woff2',
];

// Nice to have offline.
const OPTIONAL = [
  '/icons/launchericon-48x48.png',
  '/icons/launchericon-72x72.png',
  '/icons/launchericon-96x96.png',
  '/icons/launchericon-144x144.png',
  '/icons/launchericon-192x192.png',
  '/icons/launchericon-512x512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await c.addAll(CORE.map((u) => new Request(u, { cache: 'reload' })));
    await Promise.all(OPTIONAL.map((u) => c.add(u).catch(() => null)));
    await self.skipWaiting();
  })());
});
