// 1.7.0 fixes and polish found by a phone-size sweep of every screen: the festival with a lost
// song, octave-row keyboards on phones, leaving Crate Lane with the street focused, path-finding
// that walks around things instead of jumping, and people who turn to face you.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { launch, open, startMusic, noHorizontalScroll, SHOTS } from './harness.mjs';

let browser;
before(async () => { fs.mkdirSync(SHOTS, { recursive: true }); browser = await launch(); });
after(async () => { await browser.close(); });

test('the festival opens even when a repaired save lost the Studio song', { timeout: 60000 }, async () => {
  const { page, errors } = await open(browser);
  await startMusic(page);
  await page.evaluate(() => {
    const st = RC.app.state;
    ['block', 'rooftop', 'laundromat', 'junction', 'studio'].forEach((id) => { st.progress.done[id] = 1; });
    st.comp.song = null;
    RC.app.saveNow();
    RC.runner.open('festival');
  });
  await page.waitForSelector('section.mission');
  assert.ok(await page.evaluate(() => Array.isArray(RC.app.state.runs.festival.comp.song) && RC.app.state.runs.festival.comp.song.length > 0), 'starts from Sam\'s draft');
  assert.deepEqual(errors, []);
  await page.context().close();
});

test('on a small phone the two-octave chord keyboard is two rows of big keys, and still builds chords', { timeout: 60000 }, async () => {
  const { page, errors } = await open(browser, { viewport: { width: 375, height: 667 }, touch: true, mobile: true });
  await startMusic(page);
  await page.evaluate(() => {
    const st = RC.app.state;
    ['block', 'rooftop'].forEach((id) => { st.progress.done[id] = 1; });
    RC.runner.open('laundromat');
    st.runs.laundromat.step = RC.missions.byId.laundromat.steps.findIndex((s) => s.id === 'triads');
    RC.runner.open('laundromat');
  });
  await page.waitForSelector('.keyboard-rows');
  assert.equal(await page.$$eval('.keyboard-rows .kb-row', (r) => r.length), 2);
  const w = await page.$$eval('.keyboard-rows .key', (k) => k.map((x) => [x.classList.contains('black'), x.getBoundingClientRect().width]));
  assert.ok(w.filter(([b]) => !b).every(([, x]) => x >= 40), 'white keys at least 40 px');
  assert.ok(w.filter(([b]) => b).every(([, x]) => x >= 28), 'black keys at least 28 px');
  assert.equal(w.length, 24, 'all 24 keys from C3 to B4');
  for (const m of [48, 52, 55]) await page.tap(`.keyboard .key[data-midi="${m}"]`);
  assert.deepEqual(await page.$$eval('.keyboard .key[aria-pressed="true"]', (k) => k.map((x) => Number(x.dataset.midi)).sort((a, b) => a - b)), [48, 52, 55]);
  assert.equal(await noHorizontalScroll(page), true);
  await page.screenshot({ path: `${SHOTS}/keyboard-rows-phone.png` });
  assert.deepEqual(errors, []);
  await page.context().close();
});

test('on a wide screen the keyboard stays one row', { timeout: 60000 }, async () => {
  const { page } = await open(browser);
  await startMusic(page);
  await page.evaluate(() => {
    const st = RC.app.state;
    ['block', 'rooftop'].forEach((id) => { st.progress.done[id] = 1; });
    RC.runner.open('laundromat');
    st.runs.laundromat.step = RC.missions.byId.laundromat.steps.findIndex((s) => s.id === 'triads');
    RC.runner.open('laundromat');
  });
  await page.waitForSelector('.keyboard');
  assert.equal(await page.$('.keyboard-rows'), null);
  await page.context().close();
});

test('Crate Lane: every place can be reached by a route, walking never jumps, people face you', { timeout: 120000 }, async () => {
  const { page, errors } = await open(browser);
  await startMusic(page);
  await page.evaluate(() => RC.app.go('town'));
  await page.waitForSelector('.town');
  if (await page.$('.town-caption:not([hidden])')) await page.click('.town-caption .icon-btn');
  // A route exists between every pair of places, and every waypoint is walkable.
  const routes = await page.evaluate(() => {
    const out = { missing: [], count: 0 };
    RC.town.SPOTS.forEach((a) => RC.town.SPOTS.forEach((b) => {
      if (a === b) return;
      const p = RC.town.findPath(a.stand, b.stand);
      out.count++;
      if (!p || !p.length) out.missing.push(a.id + '->' + b.id);
    }));
    return out;
  });
  assert.deepEqual(routes.missing, []);
  assert.equal(routes.count, 110);
  // Walk the longest trips: around the crate and the stage, with no jump bigger than one frame's step.
  for (const [from, to] of [['crate', 'mo'], ['binder', 'mo'], ['mo', 'window']]) {
    const r = await page.evaluate(async ([from, to]) => {
      const settle = () => new Promise((ok) => { const t0 = performance.now(); const f = () => { if (!RC.town.debug().walking || performance.now() - t0 > 9000) ok(); else requestAnimationFrame(f); }; f(); });
      const close = () => { if (document.querySelector('.shade')) RC.ui.closeDialog(); const b = document.querySelector('.talk-choices .btn:last-child'); if (b) b.click(); };
      RC.town.goTo(from); await settle(); close();
      const snaps = RC.town.debug().snaps;
      let last = RC.town.debug().pos; let jump = 0;
      const track = () => { const d = RC.town.debug(); if (!d) return; jump = Math.max(jump, Math.hypot(d.pos.x - last.x, d.pos.y - last.y)); last = d.pos; if (d.walking) requestAnimationFrame(track); };
      RC.town.goTo(to); requestAnimationFrame(track); await settle(); close();
      return { snaps: RC.town.debug().snaps - snaps, jump };
    }, [from, to]);
    assert.equal(r.snaps, 0, from + ' to ' + to + ' needed no jump');
    assert.ok(r.jump < 20, from + ' to ' + to + ': biggest step ' + r.jump.toFixed(1));
  }
  // Talking: the neighbor by the lamp turns toward you and nods; it stops when you close.
  await page.click('.go-btn[data-go="neighbor-lamp"]');
  await page.waitForSelector('.talk-panel');
  const t = await page.$eval('.actor[data-person="neighbor-lamp"]', (g) => [g.getAttribute('transform'), g.classList.contains('talking')]);
  assert.ok(t[1]);
  const me = await page.evaluate(() => RC.town.debug().pos.x);
  const lampX = 652;
  assert.match(t[0], me < lampX ? /scale\(-0\.7 0\.7\)/ : /scale\(0\.7 0\.7\)/);
  await page.click('.talk-panel .btn');
  assert.equal(await page.$eval('.actor[data-person="neighbor-lamp"]', (g) => g.classList.contains('talking')), false);
  // Leaving with the street focused does not throw (the blur used to touch cleared state).
  await page.focus('.town-world');
  await page.evaluate(() => RC.app.go('map'));
  await page.waitForSelector('.mapscreen');
  assert.deepEqual(errors, []);
  await page.context().close();
});

// ---------- 1.7.1 ----------
test('1.7.1 phone: the bottom bar shows checklist progress, follows the step, and jumps to the checklist', { timeout: 90000 }, async () => {
  const { page, errors } = await open(browser, { viewport: { width: 375, height: 667 }, touch: true, mobile: true });
  await startMusic(page);
  await page.evaluate(() => { const st = RC.app.state; RC.runner.open('block'); st.runs.block.step = RC.missions.byId.block.steps.findIndex((s) => s.id === 'subdivide'); RC.runner.open('block'); });
  await page.waitForSelector('.nav-progress');
  assert.equal(await page.textContent('.nav-progress'), '1/2 done');
  const bar = await page.$eval('.mission-nav', (n) => { const r = n.getBoundingClientRect(); return { pos: getComputedStyle(n).position, bottom: Math.round(r.bottom) }; });
  assert.equal(bar.pos, 'sticky');
  assert.ok(bar.bottom <= 667 && bar.bottom > 600, 'pinned to the bottom of the screen (' + bar.bottom + ')');
  for (const s of [2, 6, 10, 14]) await page.tap(`.step-content button.cell[data-row="3"][data-step="${s}"]`);
  assert.equal(await page.textContent('.nav-progress'), '✓ Ready');
  assert.equal(await page.isDisabled('.mission-nav .btn.primary'), false);
  await page.tap('.nav-progress');
  await page.waitForFunction(() => { const r = document.querySelector('.step-side').getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; });
  assert.equal(await noHorizontalScroll(page), true);
  assert.match(await page.getAttribute('.nav-progress', 'aria-label'), /Checklist complete/);
  assert.deepEqual(errors, []);
  await page.context().close();
});

test('1.7.1 phone: both record decks sit side by side; locked looks say so', { timeout: 60000 }, async () => {
  const { page, errors } = await open(browser, { viewport: { width: 375, height: 667 }, touch: true, mobile: true });
  await startMusic(page);
  await page.evaluate(() => { const st = RC.app.state; RC.runner.open('block'); st.runs.block.step = RC.missions.byId.block.steps.findIndex((s) => s.id === 'decks'); RC.runner.open('block'); });
  await page.waitForSelector('.deck');
  const tops = await page.$$eval('.deck', (d) => d.map((x) => Math.round(x.getBoundingClientRect().top)));
  assert.equal(tops.length, 2);
  assert.equal(tops[0], tops[1], 'same row');
  assert.equal(await noHorizontalScroll(page), true);
  await page.evaluate(() => RC.app.showAvatar(false));
  await page.waitForSelector('.av-opt');
  assert.equal(await page.getAttribute('.av-opt[aria-label^="Headphones"]', 'aria-label'), 'Headphones, locked');
  assert.match(await page.textContent('.dialog'), /Locked looks open up as you play/);
  assert.deepEqual(errors, []);
  await page.context().close();
});

test('1.7.2 phone: an arcade level shows its goal before the work, and the clear card comes into view', { timeout: 60000 }, async () => {
  const { page, errors } = await open(browser, { viewport: { width: 375, height: 667 }, touch: true, mobile: true });
  await startMusic(page);
  await page.evaluate(() => RC.app.go('arcade', { level: 'four-floor' }));
  await page.waitForSelector('.lv-side');
  const order = await page.evaluate(() => document.querySelector('.lv-side').getBoundingClientRect().top < document.querySelector('.lv-layout .rig, .lv-layout .sg-block, .lv-layout button.cell').getBoundingClientRect().top);
  assert.ok(order, 'goal above the grid');
  for (const s of [0, 4, 8, 12]) await page.tap(`.level-screen button.cell[data-row="0"][data-step="${s}"]`);
  for (const s of [2, 6, 10, 14]) await page.tap(`.level-screen button.cell[data-row="3"][data-step="${s}"]`);
  await page.waitForSelector('.clear-card');
  await page.waitForFunction(() => { const r = document.querySelector('.clear-card').getBoundingClientRect(); return r.top >= 0 && r.top < innerHeight; }, null, { timeout: 5000 });
  assert.equal(await noHorizontalScroll(page), true);
  assert.deepEqual(errors, []);
  await page.context().close();
});
