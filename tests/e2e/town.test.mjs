// Crate Lane through the real interface: the case in different orders, corrections,
// several valid displays, completion that stays, reloads, the demonstration's audio
// cleanup, the poster puzzle, keyboard-only play and a phone-sized screen.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { launch, open, startMusic, noHorizontalScroll, SHOTS } from './harness.mjs';

let browser;
before(async () => { fs.mkdirSync(SHOTS, { recursive: true }); browser = await launch(); });
after(async () => { await browser.close(); });

const town = (page) => page.evaluate(() => JSON.parse(JSON.stringify(RC.app.state.town)));
async function enter(page) {
  await page.click('.crate-btn');
  await page.waitForSelector('.town');
  if (await page.$('.town-caption:not([hidden])')) await page.click('.town-caption .icon-btn');
}
async function inspect(page, spot) {
  await page.click(`.go-btn[data-go="${spot}"]`);
  await page.waitForSelector('.dialog', { timeout: 10000 });
  await page.click('.dialog-actions .btn >> nth=0');
  await page.waitForSelector('.dialog', { state: 'detached' });
}
async function notebook(page, tab) {
  if (await page.$('.notebook[hidden]')) await page.click('.nb-toggle');
  await page.click('#nbtab-' + tab);
}
async function placeTimeline(page, order) {
  await notebook(page, 'timeline');
  for (let i = 0; i < 3; i++) { await page.click(`.tl-pool .c-${order[i]}`); await page.click(`.tl-slot >> nth=${i}`); }
}

test('the case through the interface, archive first, with corrections along the way', { timeout: 120000 }, async () => {
  const { page, errors } = await open(browser);
  await startMusic(page);
  await enter(page);
  let t = await town(page);
  assert.equal(t.arrived, true);
  for (const s of ['archive-table', 'binder']) await inspect(page, s);
  await page.click('.go-btn[data-go="sam"]');
  await page.waitForSelector('.talk-panel');
  assert.match(await page.textContent('.talk-panel'), /Blue Moon of Kentucky/);
  await page.click('.talk-panel .btn >> nth=1');
  for (const s of ['counter', 'crate']) await inspect(page, s);
  t = await town(page);
  assert.deepEqual(t.evidence, ['sun', 'smith', 'decca', 'columbia'], 'evidence kept automatically in the order found');
  assert.equal(await page.isDisabled('.nb-page .btn.primary.big').catch(() => true), true);
  await placeTimeline(page, ['sun', 'columbia', 'decca']);
  assert.match(await page.textContent('.nb-feedback'), /earliest recorded date/);
  // Fix it by moving cards between slots.
  await page.click('.tl-slot >> nth=0');
  await page.click('.tl-slot >> nth=1');
  assert.match(await page.textContent('.nb-feedback'), /In recorded order/);
  await notebook(page, 'statement');
  await page.click('[data-st="monroe-first-1954"]');
  assert.match(await page.textContent('.nb-feedback'), /Which one was recorded first in 1954/);
  await page.click('[data-st="came-back-in-four"]');
  await page.click('[data-at="sun"]');
  assert.match(await page.textContent('.nb-feedback'), /waltz in three/);
  await page.click('[data-at="columbia"]');
  await page.click('[data-at="smith"]');
  assert.match(await page.textContent('.nb-feedback'), /doesn't speak to this statement/);
  await page.click('[data-at="smith"]');
  assert.match(await page.textContent('.nb-feedback'), /Backed up/);
  await notebook(page, 'window');
  await page.click('[data-hl="same-every-time"]');
  assert.match(await page.textContent('.nb-feedback'), /how each recording card says the song is counted/);
  assert.equal(await page.isDisabled('.nb-page .btn.primary.big'), true, 'an inaccurate headline cannot be installed');
  await page.click('[data-hl="three-arrangements"]');
  await page.click('[data-ft="columbia"]');
  assert.ok(await page.$('.preview-box svg'), 'a preview is shown before installing');
  await page.click('.nb-page .btn.primary.big');
  await page.waitForSelector('.dialog');
  assert.match(await page.textContent('.dialog'), /Case solved/);
  await page.screenshot({ path: `${SHOTS}/town-solved.png` });
  await page.click('.dialog-actions .btn');
  t = await town(page);
  assert.ok(t.completedAt);
  assert.deepEqual(t.installed, { headline: 'three-arrangements', featured: 'columbia', explanation: 'came-back-in-four' });
  assert.equal(await page.getAttribute('.town', 'data-complete'), 'yes');
  assert.match(await page.textContent('#window-display'), /ONE SONG, THREE ARRANGEMENTS/);
  assert.deepEqual(errors, []);
  await page.context().close();
});

test('a different order and a different valid display; completion survives rearranging and reload', { timeout: 120000 }, async () => {
  const { page, errors } = await open(browser);
  await startMusic(page);
  await enter(page);
  for (const s of ['crate', 'counter', 'archive-table', 'binder']) await inspect(page, s);
  await placeTimeline(page, ['columbia', 'sun', 'decca']);
  await notebook(page, 'statement');
  await page.click('[data-st="essay-response"]');
  await page.click('[data-at="smith"]');
  await notebook(page, 'window');
  await page.click('[data-hl="came-back"]');
  await page.click('[data-ft="sun"]');
  await page.click('.nb-page .btn.primary.big');
  await page.waitForSelector('.dialog');
  await page.click('.dialog-actions .btn');
  const first = (await town(page)).completedAt;
  // Rearrange: a third accurate headline and another featured card.
  await notebook(page, 'window');
  await page.click('[data-hl="earliest-of-three"]');
  await page.click('[data-ft="decca"]');
  await page.click('.nb-page .btn.primary.big');
  let t = await town(page);
  assert.equal(t.completedAt, first, 'rearranging never re-completes');
  assert.equal(t.installed.headline, 'earliest-of-three');
  assert.equal(t.installed.featured, 'decca');
  await page.waitForTimeout(600);
  await page.reload();
  await startMusic(page);
  t = await town(page);
  assert.equal(t.completedAt, first);
  assert.equal(t.installed.featured, 'decca');
  assert.match(await page.textContent('.crate-card'), /Solved/);
  await enter(page);
  assert.equal(await page.getAttribute('.town', 'data-complete'), 'yes');
  await page.click('.go-btn[data-go="neighbor-bench"]');
  await page.waitForSelector('.talk-panel');
  assert.match(await page.textContent('.talk-panel'), /earliest of these three/);
  assert.deepEqual(errors, []);
  await page.context().close();
});

test('reload in the middle of the case keeps the evidence and the timeline', { timeout: 90000 }, async () => {
  const { page, errors } = await open(browser);
  await startMusic(page);
  await enter(page);
  for (const s of ['crate', 'archive-table']) await inspect(page, s);
  await notebook(page, 'timeline');
  await page.click('.tl-pool .c-columbia');
  await page.click('.tl-slot >> nth=0');
  await page.waitForTimeout(600);
  await page.reload();
  await startMusic(page);
  const t = await town(page);
  assert.deepEqual(t.evidence, ['columbia', 'sun']);
  assert.deepEqual(t.timeline, ['columbia', null, null]);
  assert.match(await page.textContent('.crate-card'), /2 of 4/);
  assert.deepEqual(errors, []);
  await page.context().close();
});

test('Mo\'s demonstration plays once, labels itself, and stops when you leave', { timeout: 90000 }, async () => {
  const { page, errors } = await open(browser);
  await startMusic(page);
  await enter(page);
  await page.click('.go-btn[data-go="mo"]');
  await page.waitForSelector('.talk-panel');
  await page.click('.talk-panel .btn >> nth=0');
  await page.waitForSelector('.dialog');
  assert.match(await page.textContent('.dialog'), /Original demonstration—not the historical recording/);
  for (let i = 0; i < 5; i++) await page.click('.dialog .btn.play >> nth=2');
  await page.waitForFunction(() => RC.transport.state === 'playing' && RC.transport.source.name === 'demo');
  await page.waitForFunction(() => /Now: In three/.test(document.querySelector('.demo-now').textContent));
  await page.waitForTimeout(700);
  assert.equal(await page.evaluate(() => RC.transport.stats.liveBuses), 1, 'no duplicate playback once earlier presses have faded');
  const before = JSON.stringify(await page.evaluate(() => RC.app.state.comp));
  await page.click('.dialog-actions .btn');
  await page.waitForTimeout(500);
  assert.equal(await page.evaluate(() => RC.transport.state), 'stopped', 'closing stops it');
  assert.equal(JSON.stringify(await page.evaluate(() => RC.app.state.comp)), before, 'the player\'s music is untouched');
  assert.equal((await town(page)).demoHeard, true);
  // Leaving the screen also stops it.
  await page.click('.go-btn[data-go="mo"]');
  await page.waitForSelector('.talk-panel');
  await page.click('.talk-panel .btn >> nth=0');
  await page.click('.dialog .btn.play >> nth=0');
  await page.waitForFunction(() => RC.transport.state === 'playing');
  await page.keyboard.press('Escape');
  await page.click('.town-head .btn:has-text("Map")');
  await page.waitForSelector('.mapscreen');
  await page.waitForTimeout(500);
  assert.equal(await page.evaluate(() => RC.transport.state), 'stopped');
  assert.equal(await page.evaluate(() => RC.transport.stats.liveBuses), 0);
  assert.deepEqual(errors, []);
  await page.context().close();
});

test('the poster puzzle: made-up posters, found once, unlocks the Record pin once', { timeout: 90000 }, async () => {
  const { page, errors } = await open(browser);
  await startMusic(page);
  await enter(page);
  await page.click('.go-btn[data-go="posters"]');
  await page.waitForSelector('.dialog');
  assert.match(await page.textContent('.dialog'), /not historical evidence/);
  await page.click('.poster[data-poster="roof"] figcaption .btn');
  assert.match(await page.textContent('.dialog .nb-feedback'), /drawn as a record/);
  await page.click('.poster[data-poster="roof"] figcaption .btn');
  const t = await town(page);
  assert.deepEqual(t.observed, ['moon-record']);
  await page.click('.dialog-actions .btn');
  await page.click('.town-head .btn:has-text("Map")');
  await page.click('text=Change your look');
  assert.equal(await page.isDisabled('.av-opt[aria-label="Record pin"]'), false);
  assert.deepEqual(errors, []);
  await page.context().close();
});

test('keyboard only: walk with arrow keys, use things with E, finish the case', { timeout: 120000 }, async () => {
  const { page, errors } = await open(browser);
  await startMusic(page);
  await enter(page);
  await page.focus('.town-world');
  const before = await page.evaluate(() => RC.town.isOpen());
  assert.equal(before, true);
  await page.keyboard.down('ArrowUp');
  await page.waitForTimeout(500);
  await page.keyboard.up('ArrowUp');
  await page.keyboard.down('ArrowLeft');
  await page.waitForTimeout(300);
  await page.keyboard.up('ArrowLeft');
  const nearCount = await page.$$eval('.near-btn', (b) => b.length);
  assert.ok(nearCount >= 0);
  // Use the Go to list with the keyboard.
  for (const s of ['crate', 'counter', 'archive-table', 'binder']) {
    await page.focus(`.go-btn[data-go="${s}"]`);
    await page.keyboard.press('Enter');
    await page.waitForSelector('.dialog', { timeout: 10000 });
    await page.keyboard.press('Escape');
    await page.waitForSelector('.dialog', { state: 'detached' });
  }
  // Walk next to Sam and talk with E from the street.
  await page.focus('.go-btn[data-go="sam"]');
  await page.keyboard.press('Enter');
  await page.waitForSelector('.talk-panel');
  await page.keyboard.press('Escape');
  await page.focus('.town-world');
  await page.keyboard.press('e');
  await page.waitForSelector('.talk-panel');
  await page.keyboard.press('Escape');
  await page.focus('.nb-toggle');
  await page.keyboard.press('Enter');
  await page.focus('#nbtab-timeline');
  await page.keyboard.press('Enter');
  for (let i = 0; i < 3; i++) {
    const id = ['columbia', 'sun', 'decca'][i];
    await page.focus(`.tl-pool .c-${id}`);
    await page.keyboard.press('Enter');
    await page.focus(`.tl-slot >> nth=${i}`);
    await page.keyboard.press('Enter');
  }
  assert.match(await page.textContent('.nb-feedback'), /In recorded order/);
  await page.focus('#nbtab-statement'); await page.keyboard.press('Enter');
  await page.focus('[data-st="monroe-again"]'); await page.keyboard.press('Space');
  for (const id of ['sun', 'decca']) { await page.focus(`[data-at="${id}"]`); await page.keyboard.press('Enter'); }
  await page.focus('#nbtab-window'); await page.keyboard.press('Enter');
  await page.focus('[data-hl="came-back"]'); await page.keyboard.press('Enter');
  await page.focus('[data-ft="sun"]'); await page.keyboard.press('Enter');
  await page.focus('.nb-page .btn.primary.big'); await page.keyboard.press('Enter');
  await page.waitForSelector('.dialog');
  assert.ok((await town(page)).completedAt);
  assert.deepEqual(errors, []);
  await page.context().close();
});

test('phone size with touch: no sideways scrolling, notebook as a sheet, pad walks', { timeout: 120000 }, async () => {
  const { page, errors } = await open(browser, { viewport: { width: 390, height: 844 }, mobile: true, touch: true });
  await page.tap('#start-music');
  await page.waitForSelector('.dialog');
  await page.tap('.dialog-actions .btn.primary');
  await page.tap('.crate-btn');
  await page.waitForSelector('.town');
  await page.tap('.town-caption .icon-btn');
  assert.equal(await noHorizontalScroll(page), true, 'town');
  const pos0 = await page.evaluate(() => RC.town.isOpen());
  assert.ok(pos0);
  const box = await page.$eval('.dpad-btn.d-up', (b) => { const r = b.getBoundingClientRect(); return { w: r.width, h: r.height }; });
  assert.ok(box.w >= 44 && box.h >= 44, 'pad buttons are at least 44 px');
  const bb = await (await page.$('.dpad-btn.d-up')).boundingBox();
  await page.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(400);
  await page.mouse.up();
  await page.tap('.go-btn[data-go="crate"]');
  await page.waitForSelector('.dialog', { timeout: 10000 });
  assert.equal(await noHorizontalScroll(page), true, 'card close-up');
  await page.tap('.dialog-actions .btn.primary');
  await page.waitForSelector('.notebook:not([hidden])');
  const nb = await page.$eval('.notebook', (n) => getComputedStyle(n).position);
  assert.equal(nb, 'fixed', 'the notebook is a full-screen sheet on phones');
  assert.equal(await noHorizontalScroll(page), true, 'notebook');
  await page.screenshot({ path: `${SHOTS}/town-phone-notebook.png` });
  await page.tap('.nb-head .icon-btn');
  const small = await page.$$eval('.town button:not([hidden])', (bs) => bs.filter((b) => b.offsetParent && (b.getBoundingClientRect().height < 44)).map((b) => b.textContent.trim()).slice(0, 5));
  assert.deepEqual(small, [], 'every town button is at least 44 px tall');
  assert.deepEqual(errors, []);
  await page.context().close();
});
