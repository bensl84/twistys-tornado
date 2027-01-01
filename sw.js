// Twister — service worker (offline cache for the home-screen app)
// DEPLOY RULE: bump BUILD and the web twisty-build meta tag together on every deploy.
const BUILD = '2027-01-01-twisty-v25-store';
const CACHE = 'twisty-' + BUILD;
const ASSETS = ['./', './index.html', './metrics-config.js', './metrics-client.js', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // The two page URLs and sw.js can reach a browser cache at different times.
    // Do not retire a working offline build if one page still has yesterday's link.
    await cache.addAll(ASSETS.map(path => new Request(new URL(path, self.location.href), { cache: 'reload' })));
    for (const path of ['./', './index.html']) {
      const page = await cache.match(path);
      if (!page || !(await page.text()).includes('<meta name="twisty-build" content="' + BUILD + '">')) {
        await caches.delete(CACHE);
        throw new Error('Waiting for matching Twisty pages');
      }
    }
    // Keep an existing worker in charge until its last client closes. Forcing
    // activation now would trigger the previous page's reload during play.
  })());
});

// On activation discard older Twisty caches, then claim the first visit for offline use.
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('twisty-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Read only this version's cache, even when the next one is already waiting.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== self.location.origin) return;
  e.respondWith(caches.match(e.request, { cacheName: CACHE }).then(r => r || fetch(e.request)));
});
