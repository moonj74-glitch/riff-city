// 1.8.0: 6/8 and 7/8 levels with grouped grids, levels in other keys, song codes and the
// printable teacher guide.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { launch, open, startMusic, noHorizontalScroll, state, SHOTS } from './harness.mjs';

let browser;
before(async () => { fs.mkdirSync(SHOTS, { recursive: true }); browser = await launch(); });
after(async () => { await browser.close(); });
const finishAll = (page) => page.evaluate(() => { RC.model.MISSIONS.forEach((id, i) => { RC.app.state.progress.done[id] = 1 + i; }); RC.app.saveNow(); });

test('7/8: the grid shows 2 + 2 + 3, playback loops every seven pulses, and the level clears by keyboard', { timeout: 90000 }, async () => {
  const { page, errors } = await open(browser);
  await startMusic(page);
  await finishAll(page);
  await page.evaluate(() => RC.app.go('arcade', { level: 'two-two-three' }));
  await page.waitForSelector('.level-screen .stepgrid');
  assert.deepEqual(await page.$$eval('.level-screen .stepgrid .sg-count', (c) => c.map((e) => e.textContent + (e.classList.contains('beat') ? '*' : ''))),
    ['1*', '2', '3*', '4', '5*', '6', '7']);
  assert.equal(await page.getAttribute('.level-screen button.cell[data-row="0"][data-step="4"]', 'aria-label'), 'Kick, pulse 5, start of group 3');
  // Scheduled audio: seven steps per bar of 7/8, then back to the first pulse.
  const sched = await page.evaluate(async () => {
    const got = [];
    const off = RC.bus.on('schedule', (it) => { if (it.src.name === 'arcade') got.push(it.step + ':' + it.info.meter + ':' + it.info.steps); });
    document.querySelector('.level-screen .rig-tools .btn').click();
    await new Promise((r) => setTimeout(r, 3600));
    RC.transport.stop(); off();
    return got;
  });
  assert.ok(sched.length >= 9, 'scheduled more than one bar: ' + sched.length);
  assert.deepEqual(sched.slice(0, 9).map((s) => s.split(':')[0]), ['0', '1', '2', '3', '4', '5', '6', '0', '1']);
  assert.ok(sched.every((s) => s.endsWith(':7/8:7')));
  // Keyboard only: kicks on 1, 3, 5; hi-hats on all seven (row 3).
  const press = async (row, step) => { await page.focus(`.level-screen button.cell[data-row="${row}"][data-step="${step}"]`); await page.keyboard.press('Enter'); };
  for (const s of [0, 2, 4]) await press(0, s);
  for (let s = 0; s < 7; s++) await press(3, s);
  await page.waitForSelector('.clear-card');
  assert.ok((await state(page)).arcade.done['two-two-three'] > 0);
  assert.deepEqual(errors, []);
  await page.context().close();
});

test('6/8 on a phone: no sideways scrolling; "Twos or Threes?" clears with sound off using the pictures', { timeout: 90000 }, async () => {
  const { page, errors } = await open(browser, { viewport: { width: 375, height: 667 }, touch: true, mobile: true });
  await startMusic(page);
  await finishAll(page);
  await page.evaluate(() => RC.app.go('arcade', { level: 'two-big-beats' }));
  await page.waitForSelector('.level-screen .group-dots');
  assert.ok(await noHorizontalScroll(page));
  await page.screenshot({ path: SHOTS + '/18-six-eight-phone.png' });
  await page.evaluate(() => { RC.app.setSetting('muted', true); RC.app.go('arcade', { level: 'twos-or-threes' }); });
  for (let i = 0; i < 4; i++) {
    await page.waitForSelector('.quiz .question');
    const qid = await page.getAttribute('.quiz .question', 'data-q');
    await page.click('.quiz .question button[aria-expanded]');
    assert.ok(await page.$('.quiz .group-dots'), 'picture hint shows the groups');
    const ans = await page.evaluate((id) => RC.arcade.SIXES_QUIZ.find((q) => q.id === id).meter, qid);
    await page.click(`.quiz .option[data-id="${ans}"]`);
    await page.click('.quiz button:has-text("' + (i < 3 ? 'Next question' : 'Finish') + '")');
  }
  await page.waitForSelector('.clear-card');
  const st = await state(page);
  assert.ok(st.arcade.done['twos-or-threes'] > 0);
  assert.equal(st.arcade.ear['twos-or-threes'], undefined, 'a picture clear is not called "by ear"');
  assert.deepEqual(errors, []);
  await page.context().close();
});

test('keys: D major needs F sharp on the keyboard, and the home quiz names the key', { timeout: 60000 }, async () => {
  const { page, errors } = await open(browser);
  await startMusic(page);
  await finishAll(page);
  await page.evaluate(() => RC.app.go('arcade', { level: 'build-d' }));
  await page.waitForSelector('.level-screen .keyboard');
  for (const m of [50, 53, 57]) await page.click(`.level-screen .keyboard .key[data-midi="${m}"] >> visible=true`);
  assert.equal(await page.$('.clear-card'), null, 'F natural is not D major');
  await page.click('.level-screen .keyboard .key[data-midi="53"] >> visible=true');
  await page.click('.level-screen .keyboard .key[data-midi="54"] >> visible=true');
  await page.waitForSelector('.clear-card');
  await page.evaluate(() => RC.app.go('arcade', { level: 'find-home' }));
  await page.waitForSelector('.quiz .question');
  assert.match(await page.textContent('.quiz .q-prompt'), /^Key: (G major|F major|A minor|C major)\. Which version ends at home\?/);
  assert.deepEqual(errors, []);
  await page.context().close();
});

test('song codes: share one song into a fresh browser; a damaged code changes nothing', { timeout: 90000 }, async () => {
  const a = await open(browser);
  await startMusic(a.page);
  await finishAll(a.page);
  await a.page.evaluate(() => { const c = RC.app.state.comp; c.bpm = 121; c.arrangement = ['A', 'B', 'A', 'B']; c.patterns.B = RC.model.starterPattern(); c.progression = ['C', 'Am', 'F', 'G']; RC.app.saveNow(); RC.app.go('studio'); });
  await a.page.click('#tab-share');
  await a.page.fill('#song-title', '<b>Rooftop</b>');
  await a.page.click('button:has-text("Copy my song code")');
  const code = await a.page.inputValue('#song-code-out');
  assert.ok(code.startsWith('RIFFSONG1:'));
  const sentComp = (await state(a.page)).comp;
  await a.ctx.close();

  const b = await open(browser);
  await startMusic(b.page);
  await b.page.evaluate(() => { RC.app.state.progress.done.block = 5; RC.app.state.avatar.hair = 3; RC.app.saveNow(); RC.app.go('studio'); });
  await b.page.click('#tab-share');
  // Opening the Studio fills an empty Pattern B and autosaves (sometimes again a moment later), so
  // compare the saved content without its updatedAt time stamp.
  const savedNow = () => b.page.evaluate(() => { const s = JSON.parse(localStorage.getItem('riffcity.save.v2')); delete s.updatedAt; return JSON.stringify(s); });
  await b.page.evaluate(() => RC.app.saveNow());
  const saved = await savedNow();
  await b.page.fill('#song-code-in', 'RIFFSONG1:' + code.slice(10, 60));
  await b.page.click('button:has-text("Open this song")');
  await b.page.waitForSelector('.toast');
  assert.equal(await savedNow(), saved, 'a damaged code leaves the save alone');
  assert.equal(await b.page.$('.dialog'), null);

  await b.page.fill('#song-code-in', code);
  await b.page.click('button:has-text("Open this song")');
  await b.page.waitForSelector('.dialog');
  assert.equal(await b.page.textContent('.dialog h2'), 'Song: <b>Rooftop</b>', 'title shown as text');
  assert.equal(await b.page.$('.dialog h2 b'), null);
  assert.match(await b.page.textContent('.dialog .preview-list'), /121 BPM/);
  await b.page.click('.dialog-actions button:has-text("Put it in my Studio")');
  await b.page.waitForFunction(() => !document.querySelector('.dialog'));
  await b.page.reload();
  await startMusic(b.page);
  const st = await state(b.page);
  assert.equal(JSON.stringify(st.comp), JSON.stringify(Object.assign({}, sentComp, { melody: { call: sentComp.melody.call, response: sentComp.melody.response } })), 'the song arrives intact after reload');
  assert.equal(st.progress.done.block, 5, 'progress untouched');
  assert.equal(st.avatar.hair, 3, 'look untouched');
  // Actual recovery, not just a message: Settings > Restore previous save brings the old song back.
  await b.page.evaluate(() => RC.app.showSettings());
  await b.page.click('.dialog button:has-text("Restore previous save")');
  await b.page.click('.dialog-actions button:has-text("Restore")');
  await b.page.waitForFunction(() => RC.app.state.comp.bpm === 96);
  const back = await state(b.page);
  assert.deepEqual(back.comp.arrangement, ['A', 'A'], 'the previous Studio song is back');
  assert.equal(back.avatar.hair, 3);
  assert.equal(back.progress.done.block, 5);
  assert.deepEqual(a.errors.concat(b.errors), []);
  await b.ctx.close();
});

test('song codes with storage blocked: the dialog does not promise a backup it cannot make (Vibe RCv42)', { timeout: 60000 }, async () => {
  const { page, errors } = await open(browser, { storage: 'blocked' });
  await startMusic(page);
  const code = await page.evaluate(() => { RC.app.state.progress.done.block = 1; const c = RC.util.clone(RC.app.state.comp); c.bpm = 101; RC.app.go('studio'); return RC.store.exportSong(c, ''); });
  await page.click('#tab-share');
  await page.fill('#song-code-in', code);
  await page.click('button:has-text("Open this song")');
  await page.waitForSelector('.dialog');
  const text = await page.textContent('.dialog');
  assert.match(text, /cannot keep a copy of your Studio song/);
  assert.doesNotMatch(text, /a copy of your current save is kept first/);
  assert.equal(await page.$('.dialog-actions button:has-text("Put it in my Studio")'), null, 'listen only: no replacing without a copy (GPT RCv44)');
  assert.ok(await page.$('.dialog button:has-text("Play this song")'));
  await page.click('.dialog-actions button:has-text("Close")');
  await page.waitForFunction(() => !document.querySelector('.dialog'));
  assert.equal(await page.evaluate(() => RC.app.state.comp.bpm), 96, 'the Studio song is unchanged');
  assert.deepEqual(errors, []);
  await page.context().close();
});

test('teacher guide: opens from About, prints only the guide, and holds no player data', { timeout: 60000 }, async () => {
  const { page, errors } = await open(browser);
  await startMusic(page);
  await page.evaluate(() => { RC.app.state.comp.bpm = 117; RC.app.saveNow(); RC.app.showAbout(); });
  await page.click('.dialog button:has-text("Open the printable teacher guide")');
  await page.waitForSelector('.dialog .guide');
  const text = await page.textContent('.dialog .guide');
  assert.match(text, /Two, Two, Three ★/);
  assert.match(text, /Which One Ends at Home\? 🎧 ★/);
  assert.match(text, /song code/);
  assert.doesNotMatch(text, /RIFFCITY2:|RIFFSONG1:|117 BPM/);
  await page.evaluate(() => document.body.classList.add('print-guide'));
  await page.emulateMedia({ media: 'print' });
  assert.equal(await page.$eval('#app', (m) => getComputedStyle(m).display), 'none', 'the game behind the guide is not printed');
  assert.notEqual(await page.$eval('.dialog .guide', (g) => getComputedStyle(g).display), 'none');
  assert.equal(await page.$eval('.dialog-head button', (b) => getComputedStyle(b).display), 'none');
  await page.pdf({ path: SHOTS + '/18-teacher-guide.pdf' });
  assert.deepEqual(errors, []);
  await page.context().close();
});

test('1.8.1: "Next" after a free level skips levels that are still locked', { timeout: 60000 }, async () => {
  const { page, errors } = await open(browser);
  await startMusic(page);
  await page.evaluate(() => RC.app.go('arcade', { level: 'four-floor' }));
  await page.waitForSelector('.level-screen .stepgrid');
  for (const s of [0, 4, 8, 12]) await page.click(`.level-screen button.cell[data-row="0"][data-step="${s}"]`);
  for (const s of [2, 6, 10, 14]) await page.click(`.level-screen button.cell[data-row="3"][data-step="${s}"]`);
  await page.waitForSelector('.clear-card');
  const next = await page.$('.clear-card .btn.primary');
  assert.ok(next, 'a Next button is offered');
  const target = await page.evaluate(() => { const b = document.querySelector('.clear-card .btn.primary'); return b.textContent.replace('Next: ', ''); });
  const open18 = await page.evaluate((t) => { const lv = RC.arcade.LEVELS.find((l) => l.title === t); return Boolean(lv && RC.arcade.isOpen(RC.app.state, lv)); }, target);
  assert.ok(open18, 'Next leads to an open level, not ' + target);
  await next.click();
  await page.waitForSelector('.level-screen .arcade-title');
  assert.equal(await page.textContent('.level-screen .arcade-title'), target);
  assert.deepEqual(errors, []);
  await page.context().close();
});