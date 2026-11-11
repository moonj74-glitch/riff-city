// Plays the whole first-release campaign through the real UI in Chromium:
// all six missions, completion, soundtrack visits, reload persistence and free creation.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { launch, open, startMusic, cont, cell, answer, key, state, expectStep, continueDisabled, noHorizontalScroll, SHOTS } from './harness.mjs';

let browser; let page; let errors;
const shot = (name) => page.screenshot({ path: `${SHOTS}/campaign-${name}.png`, fullPage: true });
before(async () => { fs.mkdirSync(SHOTS, { recursive: true }); browser = await launch(); ({ page, errors } = await open(browser)); await startMusic(page); });
after(async () => { await browser.close(); });

async function openMission(id) {
  await page.click('.wordmark');
  await page.waitForSelector('.mapscreen');
  await page.click(`.place-btn:has-text("${{ block: 'Block Party', rooftop: 'Rooftop Reply', laundromat: 'Bass and Harmony', junction: 'Rhythm Junction', studio: 'Studio Time', festival: 'Rooftop Festival' }[id]}")`);
  await page.waitForSelector('section.mission');
}
async function finish() {
  await page.waitForSelector('.mission-nav .btn.primary:not([disabled])');
  await page.click('.mission-nav .btn.primary');
  await page.waitForSelector('.complete');
  // 1.6.0: every mission shows a card of what the player made, and the confetti is visible.
  const card = await page.$('.complete .track-card');
  assert.ok(card, 'a summary card of what you made');
  assert.ok(await page.$('.complete .track-card svg, .complete .track-card .chordstrip, .complete .track-card .songstrip'), 'the card draws the music');
  const conf = await page.$$eval('.confetti i', (n) => n.slice(0, 3).map((x) => x.getBoundingClientRect().width));
  assert.ok(conf.length && conf.every((w) => w > 4), 'confetti pieces have a size, so they show');
}

test('Mission 1: Block Party', { timeout: 120000 }, async () => {
  await openMission('block');
  await expectStep(page, 'start');
  assert.equal(await continueDisabled(page), true, 'cannot continue before starting the music');
  await page.click('.step-content .btn.huge');
  await page.waitForFunction(() => RC.transport.state === 'playing');
  await shot('m1-start');
  await cont(page);
  await expectStep(page, 'pulse');
  await answer(page, 0, 'B');
  assert.equal(await continueDisabled(page), true, 'a wrong answer does not unlock');
  await answer(page, 0, 'A');
  await answer(page, 1, '4');
  // 1.6.0: the optional tap-along practice opens inside this step and never blocks Continue.
  await page.click('.practice summary');
  await page.waitForSelector('.practice .tap-pad');
  assert.equal(await continueDisabled(page), false);
  await cont(page);
  await expectStep(page, 'subdivide');
  for (const s of [2, 6, 10]) await cell(page, 3, s);
  assert.equal(await continueDisabled(page), true, 'three of four "and"s is not enough');
  await cell(page, 3, 14);
  await cont(page);
  await expectStep(page, 'backbeat');
  await cell(page, 1, 4);
  await cell(page, 1, 0);
  await cell(page, 1, 12);
  assert.equal(await continueDisabled(page), true, 'a snare on beat 1 blocks the backbeat check');
  await cell(page, 1, 0);
  await page.click('.seg-btn[data-id="before"]');
  await page.click('.rig-tools .btn.play');
  await page.waitForFunction(() => RC.transport.state === 'playing');
  await shot('m1-backbeat');
  await cont(page);
  await expectStep(page, 'variation');
  await cell(page, 0, 3);
  await cell(page, 0, 14);
  await cont(page);
  await expectStep(page, 'arrange');
  await page.click('text=+ Add bar');
  await page.click('text=+ Add bar');
  await page.click('.chip[data-bar="3"]');
  await cont(page);
  await expectStep(page, 'history1');
  assert.ok(await page.$('.hcard.real'), 'real history cards shown');
  await cont(page);
  await expectStep(page, 'decks');
  await page.click('text=Drop the needle on copy 1');
  const deckBtn = (deck, label) => page.click(`.deck[data-deck="${deck}"] >> text=${label}`);
  const best = () => page.evaluate(() => RC.app.state.runs.block.data.decks.best || 0);
  let live = 'A';
  for (let round = 1; round <= 3; round++) {
    const other = live === 'A' ? 'B' : 'A';
    await page.waitForFunction((o) => !document.querySelector(`.deck[data-deck="${o}"] .btn`).disabled, other, { timeout: 15000 });
    await deckBtn(other, 'Cue to break');
    await deckBtn(other, 'Drop it');
    await page.waitForFunction((r) => (RC.app.state.runs.block.data.decks.best || 0) >= r, round, { timeout: 20000 });
    live = other;
  }
  assert.ok((await best()) >= 3);
  await shot('m1-decks');
  await cont(page);
  await expectStep(page, 'history2');
  assert.ok(await page.$('.hcard.debate'), 'disagreements card shown');
  assert.ok(await page.$('.hcard.game'), 'simplification card shown');
  await answer(page, 0, 'loud');
  await answer(page, 0, 'cue');
  await cont(page);
  await expectStep(page, 'soundtrack');
  await finish();
  await shot('m1-complete');
  assert.match(await page.textContent('.complete'), /New in the Riff Arcade: the Beat Machine cabinet is plugged in/);
  const st = await state(page);
  assert.ok(st.progress.done.block);
  assert.deepEqual(st.comp.arrangement, ['A', 'A', 'A', 'B']);
  assert.equal(st.comp.patterns.A.snare[4], 1);
  assert.equal(st.comp.patterns.B.kick[3], 1);
  assert.equal(st.runs.block, undefined);
});

test('The Block now plays the player\'s arrangement', async () => {
  await page.click('text=Hear The Block play your music');
  await page.waitForSelector('.visit');
  await page.waitForFunction(() => RC.transport.state === 'playing' && RC.transport.source.name === 'arrangement');
  const len = await page.evaluate(() => RC.transport.source.length());
  assert.equal(len, 4);
});

test('Mission 2: Rooftop Reply', { timeout: 60000 }, async () => {
  await openMission('rooftop');
  await expectStep(page, 'updown');
  await answer(page, 0, 'up'); await answer(page, 1, 'down'); await answer(page, 2, 'up');
  await cont(page);
  await expectStep(page, 'names');
  await key(page, 62);
  for (const m of [60, 64, 67, 69]) await key(page, m);
  await cont(page);
  await expectStep(page, 'steps');
  await answer(page, 0, 'step'); await answer(page, 1, 'leap'); await answer(page, 2, 'step');
  await cont(page);
  await expectStep(page, 'echo');
  for (const m of [64, 62, 60]) await key(page, m);
  for (const m of [67, 69, 67, 64]) await key(page, m);
  await cont(page);
  await expectStep(page, 'answer');
  for (const m of [64, 67, 72]) await key(page, m);
  assert.equal(await continueDisabled(page), true, 'three notes are not enough');
  for (const m of [69, 67, 60]) await key(page, m);
  await shot('m2-answer');
  await cont(page);
  await expectStep(page, 'soundtrack');
  await finish();
  const st = await state(page);
  assert.deepEqual(st.comp.melody.response.slice(0, 6), [64, 67, 72, 69, 67, 60]);
});

test('Mission 3: Bass and Harmony', { timeout: 60000 }, async () => {
  await openMission('laundromat');
  await expectStep(page, 'role');
  await answer(page, 0, '2');
  await cont(page);
  await expectStep(page, 'lock');
  for (const s of [0, 7, 12]) await cell(page, 1, s);
  await cont(page);
  await expectStep(page, 'triads');
  const chords = [[[60, 64, 67], 'major'], [[53, 57, 60], 'major'], [[55, 59, 62], 'major'], [[57, 60, 64], 'minor']];
  for (const [notes, q] of chords) {
    for (const m of notes) await key(page, m);
    await page.click(`.question .option[data-id="${q}"]`);
    await page.waitForTimeout(1100);
  }
  await cont(page);
  await expectStep(page, 'changes');
  await answer(page, 0, '3');
  await cont(page);
  await expectStep(page, 'home');
  await answer(page, 0, '1');
  await cont(page);
  await expectStep(page, 'progression');
  await page.click('.prog-slot[data-bar="1"]');
  await page.click('.chordchip:has-text("F")');
  await page.click('.chordchip:has-text("G")');
  await cont(page);
  await expectStep(page, 'bass');
  assert.equal(await continueDisabled(page), true, 'an empty bass line does not pass');
  await page.click('text=Root and fifth');
  await shot('m3-bass');
  await cont(page);
  await expectStep(page, 'soundtrack');
  await finish();
  const st = await state(page);
  assert.deepEqual(st.comp.progression, ['C', 'F', 'G', 'C']);
  assert.equal(st.comp.bass[2][4], '5');
});

test('Mission 4: Rhythm Junction', { timeout: 60000 }, async () => {
  await openMission('junction');
  await expectStep(page, 'meter');
  assert.equal(await page.$eval('.beat-lights', (e) => e.hidden), true, 'beat lights hidden for the meter quiz');
  await answer(page, 0, '4'); await answer(page, 1, '3'); await answer(page, 2, '3');
  await cont(page);
  await expectStep(page, 'waltzhistory');
  await cont(page);
  await expectStep(page, 'waltz');
  assert.equal(await page.$$eval('.step-content .sg-count.beat', (els) => els.length), 3, '3/4 grid shows three beats');
  await cell(page, 0, 0); await cell(page, 1, 2); await cell(page, 1, 4);
  await cont(page);
  await expectStep(page, 'sync');
  await cell(page, 1, 0); await cell(page, 1, 3); await cell(page, 1, 6);
  await cont(page);
  await expectStep(page, 'beyond');
  await answer(page, 0, 'off');
  await cont(page);
  await expectStep(page, 'soundtrack');
  await finish();
});

test('Mission 5: Studio Time', { timeout: 60000 }, async () => {
  await openMission('studio');
  await expectStep(page, 'timbre');
  await answer(page, 0, 'bell');
  await page.click('.seg-btn:has-text("Lead synth")');
  await cont(page);
  await expectStep(page, 'tr808');
  await cont(page);
  await expectStep(page, 'kicklab');
  const setRange = (sel, v) => page.$eval(sel, (el, val) => { el.value = String(val); el.dispatchEvent(new Event('input', { bubbles: true })); }, v);
  await setRange('#kl-boom-decay', 0.8);
  assert.equal(await continueDisabled(page), true);
  await setRange('#kl-tight-decay', 0.2);
  await page.waitForTimeout(300);
  await shot('m5-kicklab');
  await cont(page);
  await expectStep(page, 'dynamics');
  await answer(page, 0, '1');
  await cont(page);
  await expectStep(page, 'song');
  assert.equal(await continueDisabled(page), true, 'Sam\'s draft is not accepted as is');
  await page.click('.section-card[data-si="0"] .layer.l-drums');
  await page.click('.section-card[data-si="0"] .layer.l-bass');
  await page.selectOption('#add-type', 'outro');
  await page.click('text=+ Add section');
  await page.click('.section-card[data-si="3"] .seg-btn:text-is("f")');
  await shot('m5-song');
  await cont(page);
  await expectStep(page, 'soundtrack');
  await finish();
  const st = await state(page);
  assert.equal(st.comp.song[0].type, 'intro');
  assert.equal(st.comp.song[st.comp.song.length - 1].type, 'outro');
  assert.equal(st.comp.melodyInstrument, 'lead');
  assert.ok(st.comp.kicks.boom.decay >= 0.6 && st.comp.kicks.tight.decay <= 0.25);
});

test('Mission 6: Rooftop Festival, with a full performance to the final hit', { timeout: 120000 }, async () => {
  await openMission('festival');
  await expectStep(page, 'soundcheck');
  await page.$eval('#' + (await page.$eval('.tempo input', (e) => e.id)), (el) => { el.value = '130'; el.dispatchEvent(new Event('input', { bubbles: true })); });
  await cont(page);
  await expectStep(page, 'show');
  assert.equal(await continueDisabled(page), true, 'cannot bow before the show');
  await page.click('.stagebox .btn.huge');
  await page.waitForFunction(() => document.querySelector('.now-playing').textContent.startsWith('Now playing'));
  await page.click('.stagebox .btn:has-text("Drum fill")');
  await shot('m6-show');
  await page.waitForFunction(() => document.querySelector('.now-playing').textContent === 'That\'s the show!', null, { timeout: 90000 });
  await cont(page);
  await expectStep(page, 'bow');
  await finish();
  await shot('m6-complete');
  const st = await state(page);
  for (const id of ['block', 'rooftop', 'laundromat', 'junction', 'studio', 'festival']) assert.ok(st.progress.done[id], id + ' done');
  assert.equal(st.comp.bpm, 130);
});

test('Everything survives a reload; studio and visits work after the campaign', { timeout: 60000 }, async () => {
  const before = await state(page);
  await page.reload();
  await page.click('#start-music');
  await page.waitForSelector('.mapscreen');
  const afterReload = await state(page);
  assert.deepEqual(afterReload.comp, before.comp, 'final composition retained');
  assert.deepEqual(afterReload.progress.done, before.progress.done);
  assert.equal(await page.$$eval('.m-place.done', (e) => e.length), 6);
  await page.click('text=Open the Studio');
  await page.waitForSelector('.studio');
  for (const tab of ['Beats', 'Melody', 'Harmony', 'Meter', 'Sounds', 'Song']) {
    await page.click(`.tab:has-text("${tab}")`);
    await page.waitForSelector('.studio-panel .rig, .studio-panel .seg');
    assert.equal(await noHorizontalScroll(page), true, tab + ' fits');
  }
  await page.click('.tab:has-text("Beats")');
  await cell(page, 4, 1, '.studio-panel');
  const st = await state(page);
  assert.equal(st.comp.patterns.A.open[1], 1, 'free edits save to the composition');
  await shot('studio-beats');
  await page.click('.tab:has-text("Song")');
  await page.click('.studio-panel .btn.play');
  await page.waitForFunction(() => RC.transport.state === 'playing' && RC.transport.source.name === 'song');
  for (const id of ['rooftop', 'laundromat', 'junction', 'studio', 'festival']) {
    await page.click('.wordmark');
    await page.waitForSelector('.mapscreen');
    await page.click(`.place-btn >> nth=${['block', 'rooftop', 'laundromat', 'junction', 'studio', 'festival'].indexOf(id)}`);
    await page.waitForSelector('.visit');
    await page.waitForFunction(() => RC.transport.state === 'playing');
  }
});

test('Replay keeps the earlier version when the player chooses it', { timeout: 60000 }, async () => {
  await page.click('.wordmark');
  await page.click('.place-btn >> nth=1');
  await page.waitForSelector('.visit');
  await page.click('text=Replay this mission');
  await page.click('.dialog-actions .btn.primary');
  await expectStep(page, 'updown');
  for (let i = 0; i < 5; i++) await page.click('.mission-nav .btn.primary:not([disabled]), .mission-nav').catch(() => {});
  const runStep = await page.evaluate(() => RC.app.state.runs.rooftop.step);
  assert.equal(runStep, 0, 'replay steps stay gated');
  await page.evaluate(() => { const r = RC.app.state.runs.rooftop; r.step = 4; r.comp.melody.response = [64, 67, 74, 72, null, 71, 69, 'r']; });
  await page.click('.wordmark');
  await page.click('.place-btn >> nth=1');
  await expectStep(page, 'answer');
  await cont(page);
  await finish().catch(() => {});
  await page.waitForSelector('text=Keep my earlier version');
  await page.click('text=Keep my earlier version');
  const st = await state(page);
  assert.deepEqual(st.comp.melody.response.slice(0, 6), [64, 67, 72, 69, 67, 60]);
  assert.equal(st.progress.plays.rooftop, 2);
});

test('No script errors during the campaign', () => {
  assert.deepEqual(errors, []);
});
