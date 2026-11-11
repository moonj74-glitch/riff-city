// Builds Riff City from src/ into dist/:
//   dist/riff-city.html            page content for the claude.ai Artifact host (it adds the document skeleton)
//   dist/standalone/index.html     complete document for any static web host or local file
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = (p) => path.join(root, 'src', p);
const jsFiles = fs.readdirSync(src('js')).filter((f) => f.endsWith('.js')).sort();
const js = jsFiles.map((f) => `/* ---- ${f} ---- */\n` + fs.readFileSync(src('js/' + f), 'utf8')).join('\n');
const css = fs.readFileSync(src('styles.css'), 'utf8');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const staticBytes = fs.readdirSync(src('static')).sort().map((f) => fs.readFileSync(src('static/' + f)));
const hash = crypto.createHash('sha256').update(js + css).update(Buffer.concat(staticBytes)).digest('hex').slice(0, 8);
const build = `${pkg.version}+${hash}`;
const versionInJs = /RC\.VERSION = '([^']+)'/.exec(js)[1];
if (versionInJs !== pkg.version) throw new Error(`Version mismatch: package.json ${pkg.version} vs src ${versionInJs}`);
if (js.includes('</script')) throw new Error('JS contains </script');

const page = fs.readFileSync(src('page.html'), 'utf8')
  .replace('/*__CSS__*/', () => css)
  .replace('/*__JS__*/', () => js.replace("'__RC_BUILD__'", `'${build}'`));

// The standalone web version can also be installed as an app (icons, manifest, offline worker).
// The manifest link and the worker are added at run time only over https or localhost (26-install.js).
const appHead = '<meta name="theme-color" content="#1B1838">\n<meta name="apple-mobile-web-app-capable" content="yes">\n<meta name="mobile-web-app-capable" content="yes">\n' +
  '<meta name="apple-mobile-web-app-title" content="Riff City">\n<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">\n' +
  '<link rel="icon" href="icon.svg" type="image/svg+xml">\n<link rel="apple-touch-icon" href="apple-touch-icon.png">\n';
const standalone = '<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n' + appHead +
  page.replace(/<div id="app">/, '</head>\n<body>\n<div id="app">').replace('RC.app.boot();', 'RC.STANDALONE = true;\nRC.app.boot();\nRC.install.start();') + '\n</body>\n</html>\n';
if (!standalone.includes('RC.install.start();')) throw new Error('install hook missing');
const STATIC = ['icon.svg', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png'];
const manifest = {
  name: 'Riff City', short_name: 'Riff City', id: './', start_url: './', scope: './', display: 'standalone', orientation: 'any',
  description: 'A music game about rhythm, melody, harmony, meter, sound and music history. Everything is made in your browser.',
  background_color: '#121129', theme_color: '#1B1838', lang: 'en',
  icons: [
    { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
    { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
    { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml' },
  ],
};
// Offline worker: the page itself network-first (so a new upload is picked up when online),
// the icons and manifest cache-first, Google Fonts kept once fetched. One cache per build.
const sw = `/* Riff City offline worker, build ${build}. Written by tools/build.mjs. */
const CACHE = 'riffcity-${build}';
const CORE = ['./', './index.html', './manifest.webmanifest'].concat(${JSON.stringify(STATIC.map((f) => './' + f))});
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('riffcity-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (req.mode === 'navigate' || (url.origin === location.origin && /\\/(index\\.html)?$/.test(url.pathname))) {
    e.respondWith(fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put('./index.html', copy)); }
      return res;
    }).catch(() => caches.match('./index.html', { ignoreSearch: true }).then((r) => r || caches.match('./'))));
    return;
  }
  if (url.origin === location.origin) {
    e.respondWith(caches.match(req, { ignoreSearch: true }).then((r) => r || fetch(req)));
    return;
  }
  if (/^fonts\\.(googleapis|gstatic)\\.com$/.test(url.hostname)) {
    e.respondWith(caches.open(CACHE).then((c) => c.match(req).then((hit) => {
      const net = fetch(req).then((res) => { if (res.ok || res.type === 'opaque') c.put(req, res.clone()); return res; }).catch(() => hit);
      return hit || net;
    })));
  }
});
`;

fs.mkdirSync(path.join(root, 'dist', 'standalone'), { recursive: true });
fs.writeFileSync(path.join(root, 'dist', 'riff-city.html'), page);
fs.writeFileSync(path.join(root, 'dist', 'standalone', 'index.html'), standalone);
fs.writeFileSync(path.join(root, 'dist', 'standalone', 'manifest.webmanifest'), JSON.stringify(manifest, null, 2) + '\n');
fs.writeFileSync(path.join(root, 'dist', 'standalone', 'sw.js'), sw);
for (const f of STATIC) fs.copyFileSync(src('static/' + f), path.join(root, 'dist', 'standalone', f));
fs.writeFileSync(path.join(root, 'dist', 'BUILD.txt'), `Riff City ${build}\nBuilt ${new Date().toISOString()}\nFiles: ${jsFiles.join(', ')}\n`);
console.log(`Built Riff City ${build}: page ${(page.length / 1024).toFixed(0)} KB`);
