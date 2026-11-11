// Save compatibility through real pages served from one origin: the released v1.0.0 page
// (tests/fixtures) and this build. Migration, an old page saving after v2 exists, newer
// saves, damaged saves, failed writes, imports and backup files.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { fileURLToPath } from 'node:url';
import { launch } from './harness.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
let browser; let server; let base;
before(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rc-saves-'));
  fs.mkdirSync(path.join(dir, 'v1')); fs.mkdirSync(path.join(dir, 'v2')); fs.mkdirSync(path.join(dir, 'v11'));
  fs.copyFileSync(path.join(root, 'tests', 'fixtures', 'riff-city-v1.0.0.html'), path.join(dir, 'v1', 'index.html'));
  fs.copyFileSync(path.join(root, 'tests', 'fixtures', 'riff-city-v1.1.0.html'), path.join(dir, 'v11', 'index.html'));
  fs.mkdirSync(path.join(dir, 'v14'));
  fs.copyFileSync(path.join(root, 'tests', 'fixtures', 'riff-city-v1.4.0.html'), path.join(dir, 'v14', 'index.html'));
  fs.mkdirSync(path.join(dir, 'v142'));
  fs.copyFileSync(path.join(root, 'tests', 'fixtures', 'riff-city-v1.4.2.html'), path.join(dir, 'v142', 'index.html'));
  fs.copyFileSync(path.join(root, 'dist', 'standalone', 'index.html'), path.join(dir, 'v2', 'index.html'));
  server = http.createServer((req, res) => {
    const file = path.join(dir, decodeURIComponent(req.url.split('?')[0]));
    if (!file.startsWith(dir) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    fs.createReadStream(file).pipe(res);
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  base = 'http://127.0.0.1:' + server.address().port;
  browser = await launch();
});
after(async () => { await browser.close(); server.close(); });

async function page(ctx, which, opts = {}) {
  const p = await ctx.newPage();
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  await p.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  if (opts.init) await p.addInitScript(opts.init);
  await p.goto(`${base}/${which}/index.html`);
  p.errors = errors;
  return p;
}
async function start(p) {
  await p.click('#start-music');
  await p.waitForSelector('.mapscreen, .dialog');
  if (await p.$('.dialog')) await p.click('.dialog-actions .btn.primary');
  await p.waitForSelector('.mapscreen');
}
const ls = (p, k) => p.evaluate((key) => localStorage.getItem(key), k);
// Change storage from a page with no game on it, so no game page saves over the change on unload.
async function seed(ctx, items) {
  const p = await ctx.newPage();
  await p.goto(`${base}/blank`);
  await p.evaluate((it) => { for (const [k, v] of Object.entries(it)) { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } }, items);
  await p.close();
}
const snapshot = () => { window.__before = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); window.__before[k] = localStorage.getItem(k); } };

test('a real Riff City 1.0 save is migrated once; creations and progress are kept; the old keys are untouched', { timeout: 90000 }, async () => {
  const ctx = await browser.newContext();
  const old = await page(ctx, 'v1');
  assert.equal(await old.evaluate(() => RC.BUILD), '1.0.0+31fe47d7');
  await start(old);
  await old.evaluate(() => {
    const st = RC.app.state;
    st.progress.done.block = 1700000000000; st.progress.done.rooftop = 1700000001000;
    st.comp.arrangement = ['A', 'B', 'B', 'A']; st.comp.patterns.B = RC.util.clone(st.comp.patterns.A); st.comp.patterns.B.snare[4] = 1;
    st.comp.melody.response = [64, 67, 72, null, 69, 67, 60, 'r']; st.avatar.skin = 4; st.avatarChosen = true;
    RC.app.saveNow();
  });
  const v1comp = await old.evaluate(() => JSON.stringify(RC.app.state.comp));
  await old.close();
  const p = await page(ctx, 'v2', { init: snapshot });
  const v1main = await p.evaluate(() => window.__before['riffcity.save.v1']);
  assert.ok(v1main && JSON.parse(v1main).schema === 1);
  assert.match(await p.textContent('.title-card'), /copied into this version/);
  await start(p);
  const st = await p.evaluate(() => JSON.parse(JSON.stringify(RC.app.state)));
  assert.equal(st.schema, 5);
  assert.equal(JSON.stringify(st.comp), v1comp, 'every creation is identical');
  assert.deepEqual(Object.keys(st.progress.done), ['block', 'rooftop']);
  assert.equal(st.avatar.skin, 4);
  assert.equal(await ls(p, 'riffcity.save.v1'), v1main, 'the 1.0 save is untouched');
  const arch = JSON.parse(await ls(p, 'riffcity.migration.v2'));
  assert.equal(arch.length, 1);
  assert.equal(arch[0].main, v1main, 'the exact 1.0 bytes are archived');
  assert.deepEqual(p.errors, []);
  await ctx.close();
});

test('an old 1.0 page saving later never erases v2 town progress, and its changes are not imported', { timeout: 90000 }, async () => {
  const ctx = await browser.newContext();
  let p = await page(ctx, 'v2');
  await start(p);
  await p.evaluate(() => { RC.app.state.town.evidence = ['columbia', 'sun']; RC.app.state.town.timeline = ['columbia', 'sun', null]; RC.app.saveNow(); });
  await p.close();
  const read = async (k) => { const q = await ctx.newPage(); await q.goto(`${base}/blank`); const v = await ls(q, k); await q.close(); return v; };
  const v2before = await read('riffcity.save.v2');
  const old = await page(ctx, 'v1');
  await start(old);
  await old.evaluate(() => { RC.app.state.comp.arrangement = ['B', 'B', 'B', 'B']; RC.app.saveNow(); });
  await old.close();
  assert.match(await read('riffcity.save.v1'), /"arrangement":\["B","B","B","B"\]/, 'the old page did save its own copy');
  assert.equal(await read('riffcity.save.v2'), v2before, 'v2 bytes untouched by the old page');
  p = await page(ctx, 'v2');
  await start(p);
  const st = await p.evaluate(() => JSON.parse(JSON.stringify(RC.app.state)));
  assert.deepEqual(st.town.evidence, ['columbia', 'sun']);
  assert.deepEqual(st.town.timeline, ['columbia', 'sun', null]);
  assert.notDeepEqual(st.comp.arrangement, ['B', 'B', 'B', 'B']);
  assert.deepEqual(p.errors, []);
  await ctx.close();
});

test('a save from a newer version is left untouched and nothing is written', { timeout: 60000 }, async () => {
  const ctx = await browser.newContext();
  const future = JSON.stringify({ schema: 6, progress: { done: { block: 1 } }, somethingNew: true });
  await seed(ctx, { 'riffcity.save.v2': future });
  const p = await page(ctx, 'v2');
  assert.match(await p.textContent('.title-card'), /newer version/);
  await start(p);
  await p.evaluate(() => { RC.app.state.comp.arrangement = ['B', 'A', 'B', 'A']; RC.app.saveNow(); });
  assert.equal(await ls(p, 'riffcity.save.v2'), future);
  await p.click('button[aria-label="Settings and saving"]');
  assert.match(await p.textContent('.save-status'), /newer version/);
  assert.doesNotMatch(await p.textContent('.save-status'), /^Saved/);
  await p.close();
  assert.equal(await (async () => { const q = await ctx.newPage(); await q.goto(`${base}/blank`); const v = await ls(q, 'riffcity.save.v2'); await q.close(); return v; })(), future, 'still untouched after the page closes');
  await ctx.close();
});

test('a newer version saving in another tab is never overwritten by this tab', { timeout: 60000 }, async () => {
  const ctx = await browser.newContext();
  const p = await page(ctx, 'v2');
  await start(p);
  await p.evaluate(() => { RC.app.state.comp.arrangement = ['A', 'B', 'A', 'B']; RC.app.saveNow(); });
  const future = JSON.stringify({ schema: 6, fromTheFuture: true });
  await seed(ctx, { 'riffcity.save.v2': future });
  await p.evaluate(() => { RC.app.state.comp.arrangement = ['B', 'B', 'B', 'B']; RC.app.saveNow(); });
  assert.equal(await ls(p, 'riffcity.save.v2'), future);
  await p.click('button[aria-label="Settings and saving"]');
  assert.match(await p.textContent('.save-status'), /newer version/);
  await p.close();
  const q = await ctx.newPage(); await q.goto(`${base}/blank`);
  assert.equal(await ls(q, 'riffcity.save.v2'), future, 'unload did not overwrite it either');
  await ctx.close();
});

test('a damaged v2 save is kept aside and the player chooses to load the previous save', { timeout: 60000 }, async () => {
  const ctx = await browser.newContext();
  let p = await page(ctx, 'v2');
  await start(p);
  await p.evaluate(() => { RC.app.state.progress.done.block = 42; RC.app.saveNow(); });
  const good = await ls(p, 'riffcity.save.v2');
  await p.close();
  await seed(ctx, { 'riffcity.backup.v2': good, 'riffcity.save.v2': '{"schema":2, oops' });
  p = await page(ctx, 'v2');
  assert.match(await p.textContent('.title-card'), /could not be read/);
  assert.equal(await ls(p, 'riffcity.save.v2'), '{"schema":2, oops', 'nothing written before choosing');
  await p.click('.recovery .btn.primary');
  assert.match(await p.textContent('.recovery'), /previous save was loaded/);
  assert.equal(await p.evaluate(() => RC.app.state.progress.done.block), 42);
  const rec = JSON.parse(await ls(p, 'riffcity.recovery.v2'));
  assert.equal(rec[rec.length - 1].text, '{"schema":2, oops');
  await ctx.close();
});

test('failed writes are reported and never shown as saved', { timeout: 60000 }, async () => {
  const ctx = await browser.newContext();
  const p = await page(ctx, 'v2', { init: () => {
    const orig = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) { if (k === 'riffcity.save.v2' && window.__failWrites) throw new DOMException('full', 'QuotaExceededError'); return orig.call(this, k, v); };
  } });
  await start(p);
  await p.evaluate(() => { RC.app.state.comp.arrangement = ['A', 'B', 'A', 'B']; RC.app.saveNow(); });
  const good = await ls(p, 'riffcity.save.v2');
  await p.evaluate(() => { window.__failWrites = true; RC.app.state.comp.arrangement = ['B', 'B', 'B', 'B']; RC.app.saveNow(); });
  await p.waitForSelector('.toast.warn');
  assert.match(await p.textContent('.toast.warn'), /Saving failed/);
  assert.equal(await ls(p, 'riffcity.save.v2'), good, 'the last good save stays');
  await p.click('button[aria-label="Settings and saving"]');
  assert.match(await p.textContent('.save-status'), /Saving failed/);
  await ctx.close();
});

test('imports: junk is refused; a 1.0 code previews then replaces; a backup file round-trips', { timeout: 90000 }, async () => {
  const ctx = await browser.newContext({ acceptDownloads: true });
  const old = await page(ctx, 'v1');
  await start(old);
  await old.evaluate(() => { RC.app.state.progress.done.block = 7; RC.app.state.comp.arrangement = ['A', 'A', 'B', 'B']; RC.app.saveNow(); });
  const v1code = await old.evaluate(() => RC.store.exportCode(RC.app.state));
  assert.ok(v1code.startsWith('RIFFCITY1:'));
  await old.close();
  await seed(ctx, { 'riffcity.save.v1': null, 'riffcity.backup.v1': null });
  const p = await page(ctx, 'v2');
  await start(p);
  await p.click('button[aria-label="Settings and saving"]');
  await p.fill('#save-code', 'RIFFCITY2:not-really');
  await p.click('text=Load save code');
  await p.waitForSelector('.toast.warn');
  assert.match(await p.textContent('.toast.warn'), /incomplete or damaged/);
  await p.fill('#save-code', v1code);
  await p.click('text=Load save code');
  await p.waitForSelector('.preview-list');
  assert.match(await p.textContent('.dialog'), /comes from Riff City 1.0/);
  assert.match(await p.textContent('.preview-list'), /Block Party/);
  await p.click('.dialog-actions .btn.danger');
  await p.waitForSelector('.mapscreen');
  assert.deepEqual(await p.evaluate(() => RC.app.state.comp.arrangement), ['A', 'A', 'B', 'B']);
  assert.ok(await ls(p, 'riffcity.backup.v2'), 'the replaced save was kept as the previous save');
  // Backup file out and back in.
  await p.evaluate(() => { RC.app.state.town.evidence = ['smith']; RC.app.saveNow(); });
  await p.click('button[aria-label="Settings and saving"]');
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('text=Download a backup file')]);
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'rc-dl-')), dl.suggestedFilename());
  await dl.saveAs(file);
  assert.match(dl.suggestedFilename(), /^riff-city-backup-\d{4}-\d{2}-\d{2}\.txt$/);
  assert.match(fs.readFileSync(file, 'utf8'), /RIFFCITY2:/);
  await p.evaluate(() => { RC.app.state.town.evidence = []; RC.app.state.comp.arrangement = ['A', 'A']; RC.app.saveNow(); });
  await p.setInputFiles('#restore-file', file);
  await p.waitForSelector('.preview-list');
  await p.click('.dialog-actions .btn.danger');
  await p.waitForSelector('.mapscreen');
  const st = await p.evaluate(() => JSON.parse(JSON.stringify(RC.app.state)));
  assert.deepEqual(st.town.evidence, ['smith']);
  assert.deepEqual(st.comp.arrangement, ['A', 'A', 'B', 'B']);
  assert.deepEqual(p.errors, []);
  await ctx.close();
});

test('a real Riff City 1.1 save is updated after its exact text is archived; 1.1 then leaves it alone', { timeout: 90000 }, async () => {
  const ctx = await browser.newContext();
  const read = async (k) => { const q = await ctx.newPage(); await q.goto(`${base}/blank`); const v = await ls(q, k); await q.close(); return v; };
  const old = await page(ctx, 'v11');
  assert.equal(await old.evaluate(() => RC.BUILD), '1.1.0+5a5dc3a9');
  await start(old);
  await old.evaluate(() => { const st = RC.app.state; st.progress.done.block = 5; st.town.evidence = ['decca', 'smith']; st.comp.arrangement = ['A', 'B', 'A', 'B']; RC.app.saveNow(); });
  await old.close();
  const text11 = await read('riffcity.save.v2');
  assert.equal(JSON.parse(text11).schema, 2);
  const p = await page(ctx, 'v2');
  assert.match(await p.textContent('.title-card'), /updated for Riff City 1\.\d+\.\d+/);
  await start(p);
  const st = await p.evaluate(() => JSON.parse(JSON.stringify(RC.app.state)));
  assert.deepEqual(st.town.evidence, ['decca', 'smith']);
  assert.deepEqual(st.comp.arrangement, ['A', 'B', 'A', 'B']);
  assert.equal(st.progress.done.block, 5);
  await p.evaluate(() => { RC.arcade.complete(RC.app.state.arcade, 'four-floor', 9); RC.app.saveNow(); });
  await p.close();
  const arch = JSON.parse(await read('riffcity.migration.v2'));
  assert.equal(arch[arch.length - 1].main, text11, 'the exact 1.1 text is archived');
  const text12 = await read('riffcity.save.v2');
  assert.equal(JSON.parse(text12).schema, 5);
  // The 1.1 page now sees a newer save: it says so and never writes over it.
  const again = await page(ctx, 'v11');
  assert.match(await again.textContent('.title-card'), /newer version/);
  await start(again);
  await again.evaluate(() => { RC.app.state.comp.arrangement = ['B']; RC.app.saveNow(); });
  await again.close();
  assert.equal(await read('riffcity.save.v2'), text12, '1.1 did not overwrite the 1.2 save');
  await ctx.close();
});

test('a real 1.4.0 save keeps all its arcade progress; afterwards 1.4.0 leaves the newer save untouched', { timeout: 90000 }, async () => {
  const ctx = await browser.newContext();
  const read = async (k) => { const q = await ctx.newPage(); await q.goto(`${base}/blank`); const v = await ls(q, k); await q.close(); return v; };
  const old = await page(ctx, 'v14');
  assert.equal(await old.evaluate(() => RC.BUILD), '1.4.0+d64b1548');
  await start(old);
  await old.evaluate(() => { const st = RC.app.state; st.progress.done.block = 3; ['four-floor', 'read-half', 'neon-test'].forEach((id) => RC.arcade.complete(st.arcade, id, 77)); RC.app.saveNow(); });
  await old.close();
  const text14 = await read('riffcity.save.v2');
  assert.equal(JSON.parse(text14).schema, 3);
  const p = await page(ctx, 'v2');
  assert.match(await p.textContent('.title-card'), /updated for Riff City 1\.\d+\.\d+.*Older versions of Riff City cannot open the updated save; they leave it untouched/);
  await start(p);
  assert.deepEqual(await p.evaluate(() => Object.keys(RC.app.state.arcade.done).sort()), ['four-floor', 'read-half'], 'every level 1.4.0 knew about is kept');
  await p.evaluate(() => RC.app.saveNow());
  await p.close();
  const arch = JSON.parse(await read('riffcity.migration.v2'));
  assert.equal(arch[arch.length - 1].main, text14, 'the exact 1.4.0 text is archived');
  const text141 = await read('riffcity.save.v2');
  const again = await page(ctx, 'v14');
  assert.match(await again.textContent('.title-card'), /newer version/);
  await start(again);
  await again.evaluate(() => { RC.app.state.comp.arrangement = ['B']; RC.app.saveNow(); });
  await again.close();
  assert.equal(await read('riffcity.save.v2'), text141, '1.4.0 did not drop or overwrite anything');
  await ctx.close();
});

test('a real 1.4.2 save (schema 4) is archived and updated; the second case is kept; 1.4.2 then leaves it untouched', { timeout: 90000 }, async () => {
  const ctx = await browser.newContext();
  const read = async (k) => { const q = await ctx.newPage(); await q.goto(`${base}/blank`); const v = await ls(q, k); await q.close(); return v; };
  const old = await page(ctx, 'v142');
  assert.equal(await old.evaluate(() => RC.BUILD), '1.4.2+2a7b8d80');
  await start(old);
  await old.evaluate(() => {
    const st = RC.app.state;
    st.progress.done.block = 3;
    st.town = RC.kase.repairTown({ arrived: true, evidence: ['columbia', 'sun', 'decca', 'smith'], timeline: ['columbia', 'sun', 'decca'], installed: { headline: 'came-back', featured: 'sun', explanation: 'came-back-in-four' }, completedAt: 9 }).town;
    RC.arcade.complete(st.arcade, 'four-floor', 77);
    RC.app.saveNow();
  });
  await old.close();
  const text142 = await read('riffcity.save.v2');
  assert.equal(JSON.parse(text142).schema, 4);
  const p = await page(ctx, 'v2');
  assert.match(await p.textContent('.title-card'), /updated for Riff City 1\.\d+\.\d+/);
  await start(p);
  assert.equal(await p.evaluate(() => RC.kase.isComplete(RC.app.state.town)), true, 'the first case stays solved');
  await p.evaluate(() => { const c = RC.app.state.case2; c.opened = true; c.talked = ['sam']; c.evidence = ['take5']; RC.app.saveNow(); });
  await p.close();
  const arch = JSON.parse(await read('riffcity.migration.v2'));
  assert.equal(arch[arch.length - 1].kind, 'schema4');
  assert.equal(arch[arch.length - 1].main, text142, 'the exact 1.4.2 text is archived');
  const text15 = await read('riffcity.save.v2');
  assert.deepEqual(JSON.parse(text15).case2.evidence, ['take5']);
  const again = await page(ctx, 'v142');
  assert.match(await again.textContent('.title-card'), /newer version/);
  await start(again);
  await again.evaluate(() => { RC.app.state.comp.arrangement = ['B']; RC.app.saveNow(); });
  await again.close();
  assert.equal(await read('riffcity.save.v2'), text15, '1.4.2 did not drop or overwrite the second case');
  await ctx.close();
});
