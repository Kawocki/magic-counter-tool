// Erzeugt nach dem Build den Service Worker mit Liste aller Dateien (Offline-Fähigkeit).
import { readdirSync, statSync, writeFileSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { createHash } from 'node:crypto';

const dist = 'dist';
const files = [];
(function walk(d) { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else files.push(relative(dist, p).split('\\').join('/')); } })(dist);
const list = files.filter((f) => !/^(sw\.js|\.htaccess)$/.test(f) && !f.endsWith('.map') && !f.endsWith('.woff'));
const hash = createHash('sha1');
for (const f of list) hash.update(readFileSync(join(dist, f)));
const version = hash.digest('hex').slice(0, 10);
const sw = `// Automatisch erzeugt – Version ${version}
const CACHE = 'nahtwerk-${version}';
const FILES = ${JSON.stringify(['./', ...list.map((f) => './' + f)])};
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((r) => r || fetch(e.request).then((res) => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
    return res;
  }).catch(() => caches.match('./index.html'))));
});
`;
writeFileSync(join(dist, 'sw.js'), sw);
console.log(`Service Worker: ${list.length} Dateien, Version ${version}`);
