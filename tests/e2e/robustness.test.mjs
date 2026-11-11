// Alternative solutions, bypass attempts, persistence, storage failures, reset
// protection, transport robustness, phone layout and keyboard use.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { launch, open, startMusic, cont, cell, answer, state, expectStep, continueDisabled, noHorizontalScroll, SHOTS } from './harness.mjs';

let browser;
before(async () => { fs.mkdirSync(SHOTS, { recursive: true }); browser = await launch(); });
after(async () => { await browser.close(); });

async function toBackbeat(page) {
  await page.click('.place-btn >> nth=0');
  await expectStep(page, 'start');
  await page.click('.step-content .btn.huge');
  await cont(page);
  await answer(page, 0, 'A'); await answer(page, 1, '4');
  await cont(page);
  for (const s of [2, 6, 10, 14]) await cell(page, 3, s);
  await cont(page);
  await expectStep(page, 'backbeat');
}

test('valid alternative solutions are accepted', { timeout: 60000 }, async () => {
  const { page, errors } = await open(browser);
  await startMusic(page);
  await toBackbeat(page);
  await cell(page, 2, 4);
  await cell(page, 1, 12);
  await cell(page, 1, 15);
  assert.equal(await continueDisabled(page), false, 'clap on 2, snare on 4 and a ghost snare is a valid backbeat');
  await cont(page);
  await expectStep(page, 'variation');
  await cell(page, 3, 1);
  await cell(page, 3, 3);
  assert.equal(await continueDisabled(page), false, 'changing only the hi-hat is a valid variation');
  await cont(page);
  await page.click('text=+ Add bar'); await page.click('text=+ Add bar');
  await page.click('.chip[data-bar="0"]'); await page.click('.chip[data-bar="2"]');
  assert.equal(await continueDisabled(page), false, 'B A B A is a valid arrangement');
  assert.deepEqual(errors, []);
  await page.context().close();
});

test('requirements cannot be bypassed', { timeout: 60000 }, async () => {
  const { page, errors } = await open(browser);
  await startMusic(page);
  await toBackbeat(page);
  assert.equal(await continueDisabled(page), true);
  await page.click('.mission-nav .btn.primary', { force: true }).catch(() => {});
  await page.evaluate(() => { const b = document.querySelector('.mission-nav .btn.primary'); b.disabled = false; b.click(); });
  await page.waitForTimeout(300);
  assert.equal(await page.getAttribute('section.mission', 'data-step'), 'backbeat', 'forcing the button does not skip the check');
  await page.evaluate(() => RC.app.go('mission', { id: 'festival' }));
  await page.waitForSelector('.mapscreen');
  const st = await state(page);
  assert.equal(st.runs.festival, undefined, 'a locked mission cannot be opened');
  assert.deepEqual(errors, []);
  await page.context().close();
});

test('mid-mission work survives a reload', { timeout: 60000 }, async () => {
  const { page, errors } = await open(browser);
  await startMusic(page);
  await toBackbeat(page);
  await cell(page, 1, 4);
  await page.waitForTimeout(600);
  await page.reload();
  await page.click('#start-music');
  await page.waitForSelector('.mapscreen');
  assert.match(await page.textContent('.next-card'), /Continue/);
  await page.click('.next-card .btn');
  await expectStep(page, 'backbeat');
  assert.equal(await page.getAttribute('.step-content button.cell[data-row="1"][data-step="4"]', 'aria-pressed'), 'true');
  assert.deepEqual(errors, []);
  await page.context().close();
});

test('blocked storage: the game still runs and says progress is not saved', { timeout: 60000 }, async () => {
  const { page, errors } = await open(browser, { storage: 'blocked' });
  assert.match(await page.textContent('.title-card'), /blocking saved data/);
  await startMusic(page);
  await page.click('.place-btn >> nth=0');
  await page.click('.step-content .btn.huge');
  await cont(page);
  await expectStep(page, 'pulse');
  await page.click('button[aria-label="Settings and saving"]');
  assert.match(await page.textContent('.dialog'), /Saving is blocked/);
  assert.deepEqual(errors, []);
  await page.context().close();
});

// 1.1.0: the damaged 1.0 save is no longer moved to riffcity.corrupt.v1; v1 keys are never
// written. It stays where it was and an exact copy goes into the migration archive.
test('damaged storage is recovered with a clear message', { timeout: 60000 }, async () => {
  const ctx = await browser.newContext();
  const { page, errors } = await open(browser, { context: ctx, init: () => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem('riffcity.save.v1', '{"schema":1, broken'); sessionStorage.setItem('seeded', '1'); } } });
  assert.match(await page.textContent('.title-card'), /could not be read/);
  await startMusic(page);
  assert.ok(await page.$('.mapscreen'));
  const kept = await page.evaluate(() => ({ main: localStorage.getItem('riffcity.save.v1'), arch: JSON.parse(localStorage.getItem('riffcity.migration.v2')) }));
  assert.equal(kept.main, '{"schema":1, broken', 'the damaged 1.0 save is left where it was');
  assert.equal(kept.arch[0].main, '{"schema":1, broken', 'and an exact copy is kept aside');
  assert.deepEqual(errors, []);
  await ctx.close();
});

// 1.1.0: codes now start RIFFCITY2: (RIFFCITY1: codes are still accepted; see saves.test.mjs).
test('erase needs a typed confirmation; save codes and backup restore work', { timeout: 60000 }, async () => {
  const { page, errors } = await open(browser);
  await startMusic(page);
  await page.evaluate(() => { RC.app.state.progress.done.block = Date.now(); RC.app.state.comp.arrangement = ['A', 'B', 'B', 'A']; RC.app.saveNow(); });
  await page.click('button[aria-label="Settings and saving"]');
  await page.click('text=Copy save code');
  const code = await page.inputValue('#save-code');
  assert.ok(code.startsWith('RIFFCITY2:'));
  assert.equal(await page.isDisabled('text=Erase everything'), true);
  await page.fill('#erase-confirm', 'erase');
  await page.click('text=Erase everything');
  await page.waitForSelector('.mapscreen');
  let st = await state(page);
  assert.equal(st.progress.done.block, undefined, 'progress erased');
  await page.click('button[aria-label="Settings and saving"]');
  await page.click('text=Restore previous save');
  await page.click('.dialog-actions .btn.danger');
  await page.waitForSelector('.mapscreen');
  st = await state(page);
  assert.ok(st.progress.done.block, 'backup restored');
  await page.evaluate(() => { RC.app.state.comp.arrangement = ['A', 'A', 'A', 'A']; });
  await page.click('button[aria-label="Settings and saving"]');
  await page.fill('#save-code', code);
  await page.click('text=Load save code');
  await page.click('.dialog-actions .btn.danger');
  await page.waitForSelector('.mapscreen');
  st = await state(page);
  assert.deepEqual(st.comp.arrangement, ['A', 'B', 'B', 'A'], 'save code loaded');
  await page.click('button[aria-label="Settings and saving"]');
  await page.fill('#save-code', 'not a code');
  await page.click('text=Load save code');
  await page.waitForSelector('.toast');
  assert.match(await page.textContent('.toast >> nth=-1'), /not a Riff City save code/);
  assert.deepEqual(errors, []);
  await page.context().close();
});

test('transport: repeated Start, tempo changes, backgrounding and resume', { timeout: 60000 }, async () => {
  const { page, errors } = await open(browser);
  await startMusic(page);
  await toBackbeat(page);
  for (let i = 0; i < 15; i++) await page.click('.rig-tools .btn.play');
  await page.waitForTimeout(800);
  let t = await page.evaluate(() => ({ state: RC.transport.state, live: RC.transport.stats.liveBuses }));
  assert.equal(t.state, 'playing', 'an odd number of presses leaves it playing');
  assert.equal(t.live, 1, 'only one transport is alive');
  await page.$eval('.tempo input', (el) => { el.value = '130'; el.dispatchEvent(new Event('input', { bubbles: true })); });
  await page.waitForTimeout(600);
  await page.$eval('.tempo input', (el) => { el.value = '72'; el.dispatchEvent(new Event('input', { bubbles: true })); });
  await cell(page, 0, 2);
  await page.waitForTimeout(1200);
  t = await page.evaluate(() => Object.assign({}, RC.transport.stats, { state: RC.transport.state }));
  assert.equal(t.late, 0, 'no step was scheduled late');
  assert.ok(t.minLead > 0.005, 'steps are scheduled ahead of the audio clock: ' + t.minLead);
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  t = await page.evaluate(() => ({ state: RC.transport.state, live: RC.transport.stats.liveBuses }));
  assert.equal(t.state, 'paused', 'backgrounding pauses');
  assert.match(await page.textContent('#nowplaying'), /Paused while you were away/);
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { value: false, configurable: true }); });
  await page.click('#nowplaying .btn');
  await page.waitForFunction(() => RC.transport.state === 'playing');
  await page.click('.wordmark');
  await page.waitForTimeout(500);
  t = await page.evaluate(() => ({ state: RC.transport.state, live: RC.transport.stats.liveBuses }));
  assert.equal(t.state, 'stopped', 'leaving a screen stops its music');
  assert.equal(t.live, 0, 'no stuck sound buses');
  await page.click('#mute-btn');
  assert.equal(await page.evaluate(() => RC.audio.graph.master.gain.value < 0.01 || RC.audio.muted), true);
  assert.deepEqual(errors, []);
  await page.context().close();
});

test('phone size with touch: screens fit with no sideways scrolling', { timeout: 90000 }, async () => {
  const { page, errors } = await open(browser, { viewport: { width: 390, height: 844 }, mobile: true, touch: true });
  assert.equal(await noHorizontalScroll(page), true, 'title');
  await page.tap('#start-music');
  await page.waitForSelector('.dialog');
  assert.equal(await noHorizontalScroll(page), true, 'avatar dialog');
  await page.tap('.dialog-actions .btn.primary');
  assert.equal(await noHorizontalScroll(page), true, 'map');
  await page.tap('.place-btn >> nth=0');
  await page.tap('.step-content .btn.huge');
  await page.waitForSelector('.mission-nav .btn.primary:not([disabled])');
  await page.tap('.mission-nav .btn.primary');
  await expectStep(page, 'pulse');
  assert.equal(await noHorizontalScroll(page), true, 'pulse step');
  await page.tap('.question >> nth=0 >> .option[data-id="A"]');
  await page.tap('.question >> nth=1 >> .option[data-id="4"]');
  await page.tap('.mission-nav .btn.primary');
  await expectStep(page, 'subdivide');
  for (const s of [2, 6, 10, 14]) await page.tap(`.step-content button.cell[data-row="3"][data-step="${s}"]`);
  assert.equal(await noHorizontalScroll(page), true, 'drum grid');
  const box = await page.$eval('.step-content button.cell[data-row="3"][data-step="2"]', (b) => { const r = b.getBoundingClientRect(); return { w: r.width, h: r.height }; });
  assert.ok(box.w >= 28 && box.h >= 36, 'grid cells are big enough to tap: ' + JSON.stringify(box));
  await page.screenshot({ path: `${SHOTS}/phone-subdivide.png`, fullPage: true });
  await page.tap('.mission-nav .btn.primary');
  await expectStep(page, 'backbeat');
  await page.tap('button[aria-label="Settings and saving"]');
  assert.equal(await noHorizontalScroll(page), true, 'settings');
  assert.deepEqual(errors, []);
  await page.context().close();
});

test('keyboard only: grid arrows and Space', { timeout: 60000 }, async () => {
  const { page, errors } = await open(browser);
  await startMusic(page);
  await toBackbeat(page);
  await page.focus('.step-content button.cell[tabindex="0"]');
  await page.keyboard.press('Home');
  await page.keyboard.press('ArrowDown');
  for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Space');
  assert.equal(await page.getAttribute('.step-content button.cell[data-row="1"][data-step="4"]', 'aria-pressed'), 'true');
  assert.equal(await page.evaluate(() => document.activeElement.dataset.step), '4');
  await page.keyboard.press('Escape');
  assert.deepEqual(errors, []);
  await page.context().close();
});
