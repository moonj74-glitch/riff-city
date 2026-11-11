// 1.6.0: the standalone web version is installable and plays offline once loaded from a web
// address; opened from disk or as the claude.ai page, nothing about installing happens.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch, open, startMusic, SHOTS } from './harness.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const DIST = path.join(root, 'dist', 'standalone');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml' };
let browser; let server; let base;
before(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  browser = await launch();
  server = http.createServer((req, res) => {
    const u = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const f = path.join(DIST, u === '/' ? 'index.html' : u);
    if (!f.startsWith(DIST) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' });
    res.end(fs.readFileSync(f));
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  base = 'http://127.0.0.1:' + server.address().port + '/';
});
after(async () => { await browser.close(); server.close(); });

test('served from a web address: manifest, icons and an offline worker; it starts again offline', { timeout: 90000 }, async () => {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/fonts\.(googleapis|gstatic)|Failed to load resource/.test(m.text())) errors.push(m.text()); });
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.goto(base);
  await page.waitForFunction(() => RC.install && RC.install.state === 'offline-ready', null, { timeout: 30000 });
  assert.equal(await page.getAttribute('link[rel="manifest"]', 'href'), 'manifest.webmanifest');
  const m = await page.evaluate(() => fetch('manifest.webmanifest').then((r) => r.json()));
  assert.equal(m.name, 'Riff City');
  assert.equal(m.display, 'standalone');
  assert.equal(m.start_url, './');
  assert.ok(m.icons.some((i) => i.sizes === '512x512' && i.purpose === 'maskable'));
  const sizes = await page.evaluate((icons) => Promise.all(icons.filter((i) => i.type === 'image/png').map((i) => new Promise((res) => {
    const img = new Image(); img.onload = () => res(i.sizes + '=' + img.naturalWidth + 'x' + img.naturalHeight); img.onerror = () => res(i.sizes + '=error'); img.src = i.src;
  }))), m.icons);
  assert.deepEqual(sizes, ['192x192=192x192', '512x512=512x512', '512x512=512x512']);
  assert.ok(await page.$('link[rel="apple-touch-icon"]'));
  // Play a little, save, then go offline and reload: the game starts and the save is there.
  await startMusic(page);
  await page.evaluate(() => { RC.app.state.progress.done.block = 42; RC.app.saveNow(); });
  await ctx.setOffline(true);
  await page.reload();
  await page.waitForSelector('#start-music', { timeout: 15000 });
  assert.match(await page.textContent('.title-card'), /1 of 6 missions done/);
  await startMusic(page);
  assert.equal(await page.evaluate(() => RC.app.state.progress.done.block), 42);
  await page.evaluate(() => RC.app.showSettings());
  await page.waitForSelector('.app-section');
  assert.match(await page.textContent('.app-section'), /saved for offline play/);
  await page.screenshot({ path: `${SHOTS}/install-settings.png` });
  await ctx.setOffline(false);
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('opened from disk: no manifest link, no worker, nothing to install, and Settings says why', { timeout: 60000 }, async () => {
  const { page, errors } = await open(browser);
  await startMusic(page);
  assert.equal(await page.$('link[rel="manifest"]'), null);
  assert.equal(await page.evaluate(() => RC.install.state), 'off');
  await page.evaluate(() => RC.app.showSettings());
  await page.waitForSelector('.app-section');
  assert.match(await page.textContent('.app-section'), /cannot be installed/);
  assert.deepEqual(errors, []);
  await page.context().close();
});

test('the claude.ai page never registers a worker or links a manifest', () => {
  const host = fs.readFileSync(path.join(root, 'dist', 'riff-city.html'), 'utf8');
  assert.ok(!host.includes('RC.STANDALONE = true;'), 'no standalone flag');
  assert.ok(!host.includes('RC.install.start();'), 'no install start');
  assert.ok(!/<link rel="(manifest|apple-touch-icon|icon)"/.test(host), 'no app links in the page head');
  const sa = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8');
  assert.ok(sa.includes('RC.STANDALONE = true;\nRC.app.boot();\nRC.install.start();'));
});
