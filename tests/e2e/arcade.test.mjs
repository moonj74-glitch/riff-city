// Riff Arcade through the real interface: cabinets unlock with missions, levels are
// cleared with mouse, keyboard and touch, progress persists, the player's own music is
// never changed, audio stops when leaving, quizzes work with sound off, phone layout.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { launch, open, startMusic, state } from './harness.mjs';

let browser;
before(async () => { browser = await launch(); });
after(async () => { await browser.close(); });

const finish = (page, ids) => page.evaluate((list) => { list.forEach((id, i) => { RC.app.state.progress.done[id] = 1000 + i; }); RC.app.saveNow(); RC.app.go('map'); }, ids);
const cellIn = (page, r, s) => page.click(`.level-screen .stepgrid .cell[data-row="${r}"][data-step="${s}"]`);
const live = (page) => page.evaluate(() => ({ state: RC.transport.state, buses: RC.transport.stats.liveBuses }));

test('cabinets stay unplugged until their mission is done, then a level clears once and persists', { timeout: 90000 }, async () => {
  const { page, errors } = await open(browser);
  await startMusic(page);
  await page.click('.arcade-btn');
  await page.waitForSelector('.cab-grid');
  assert.equal(await page.$$eval('.cabinet.locked', (els) => els.length), 3, 'cabinets with no free play are unplugged');
  assert.deepEqual(await page.$$eval('.lv-btn', (b) => b.map((x) => x.dataset.level).sort()), ['copy-cat', 'four-floor', 'high-low', 'name-that-sound', 'tempo-check', 'up-or-down'], 'free play from the start');
  assert.equal(await page.$$eval('.lv-free', (b) => b.length), 6);
  await page.evaluate(() => RC.app.go('arcade', { level: 'half-time' }));
  await page.waitForSelector('.cab-grid');
  assert.equal(await page.$('.level-screen'), null, 'a locked level cannot be opened directly');
  await finish(page, ['block']);
  const compBefore = JSON.stringify((await state(page)).comp);
  await page.click('.m-place[data-place="arcade"]');
  await page.waitForSelector('.cabinet[data-cab="beat"]:not(.locked)');
  await page.click('.lv-btn[data-level="four-floor"]');
  await page.waitForSelector('.level-screen[data-level="four-floor"]');
  assert.equal(await page.$('.clear-card'), null);
  for (const s of [0, 4, 8]) await cellIn(page, 0, s);
  for (const s of [2, 6, 10, 14]) await cellIn(page, 3, s);
  await cellIn(page, 3, 0);
  assert.equal(await page.$('.clear-card'), null, 'not clear with a kick missing and a hat on the beat');
  assert.match(await page.textContent('.lv-check'), /Add a kick on beat 4/);
  assert.match(await page.textContent('.lv-check'), /Take the hi-hat off beat 1/);
  await cellIn(page, 0, 12);
  await cellIn(page, 3, 0);
  await page.waitForSelector('.clear-card');
  assert.match(await page.textContent('.clear-card'), /Level cleared: Four on the Floor/);
  let st = await state(page);
  const t = st.arcade.done['four-floor'];
  assert.ok(t > 0);
  assert.equal(JSON.stringify(st.comp), compBefore, 'the player\'s own music is untouched');
  // Undo breaks the goal; the card goes away and comes back without a second completion.
  await page.click('.level-screen button:has-text("Undo")');
  await page.waitForFunction(() => !document.querySelector('.clear-card'));
  await page.click('.level-screen button:has-text("Redo")');
  await page.waitForSelector('.clear-card');
  assert.match(await page.textContent('.clear-card'), /Cleared again/);
  await page.reload();
  await startMusic(page);
  st = await state(page);
  assert.equal(st.arcade.done['four-floor'], t, 'kept after reload, first time unchanged');
  await page.evaluate(() => RC.app.go('arcade'));
  assert.match(await page.textContent('.tickets'), /1 of 48 levels cleared/);
  assert.match(await page.getAttribute('.lv-btn[data-level="four-floor"]', 'aria-label'), /cleared/);
  assert.deepEqual(errors, []);
  await page.context().close();
});

test('a melody level with the keyboard only, and the copy level with its visual hint', { timeout: 90000 }, async () => {
  const { page, errors } = await open(browser);
  await startMusic(page);
  await finish(page, ['block', 'rooftop']);
  await page.evaluate(() => RC.app.go('arcade', { level: 'stairway' }));
  await page.waitForSelector('.level-screen .keyboard');
  for (const m of [64, 65, 67, 65, 64, 62, 60]) {
    await page.focus(`.level-screen .keyboard .key[data-midi="${m}"]`);
    await page.keyboard.press('Enter');
  }
  await page.waitForSelector('.clear-card');
  assert.deepEqual((await state(page)).arcade.done.stairway > 0, true);
  await page.evaluate(() => RC.app.go('arcade', { level: 'copy-cat' }));
  await page.waitForSelector('.copy-panel');
  await page.click('.copy-panel button:has-text("Show me")');
  const dots = await page.$$eval('.copy-hint .dotline', (rows) => rows.map((r) => [...r.children].map((c, i) => (c.classList.contains('on') ? i : -1)).filter((i) => i >= 0)));
  for (const [r, hits] of dots.entries()) for (const s of hits) await cellIn(page, r, s);
  await page.waitForSelector('.clear-card');
  assert.deepEqual(errors, []);
  await page.context().close();
});

test('quizzes can be finished with sound off using the visual hints', { timeout: 90000 }, async () => {
  const { page, errors } = await open(browser);
  await startMusic(page);
  await page.evaluate(() => RC.app.setSetting('muted', true));
  await finish(page, ['block', 'rooftop', 'laundromat', 'junction', 'studio']);
  for (const [lvl, read] of [
    ['threes-fours', async () => String(await page.$$eval('.meter-hint .mh-bar >> nth=0', (b) => b[0].children.length))],
    ['name-that-sound', async () => { const t = await page.textContent('.sound-hint p'); return /thump/.test(t) ? 'kick' : /tick/.test(t) ? 'hat' : /crack/.test(t) ? 'snare' : 'bell'; }],
    ['mix-ears', async () => {
      const cols = await page.$$('.mix-hint .mh-col');
      if (await page.$('.mix-hint.tex')) { const n = await Promise.all(cols.map((c) => c.$$eval('li', (l) => l.length))); return n[0] > n[1] ? 'a' : 'b'; }
      const hgt = await Promise.all(cols.map((c) => c.$eval('.mh-level', (e) => e.getBoundingClientRect().height)));
      return hgt[0] > hgt[1] ? 'a' : 'b';
    }],
  ]) {
    await page.evaluate((id) => RC.app.go('arcade', { level: id }), lvl);
    for (let q = 0; q < 4; q++) {
      await page.waitForSelector('.question');
      await page.click('.question button:has-text("Show me")');
      const ans = await read();
      await page.click(`.question .option[data-id="${ans}"]`);
      await page.waitForSelector('.question .option.right');
      await page.click('.quiz button.primary');
    }
    await page.waitForSelector('.clear-card');
  }
  const st = await state(page);
  assert.ok(st.arcade.done['threes-fours'] && st.arcade.done['name-that-sound'] && st.arcade.done['mix-ears']);
  assert.deepEqual(errors, []);
  await page.context().close();
});

test('audio: one transport, stopped when leaving a level; the visor unlocks at six levels', { timeout: 90000 }, async () => {
  const { page, errors } = await open(browser);
  await startMusic(page);
  await finish(page, ['block', 'rooftop', 'laundromat', 'junction', 'studio', 'festival']);
  await page.evaluate(() => { ['four-floor', 'half-time', 'sixteenths', 'copy-cat', 'stairway'].forEach((id, i) => RC.arcade.complete(RC.app.state.arcade, id, 10 + i)); RC.app.saveNow(); RC.app.go('arcade', { level: 'remix' }); });
  await page.waitForSelector('.level-screen .arranger');
  for (let i = 0; i < 5; i++) await page.click('.level-screen .btn.play');
  await page.waitForTimeout(700);
  let t = await live(page);
  assert.equal(t.state, 'playing');
  assert.equal(t.buses, 1, 'only one live sound bus');
  for (const bar of [1, 3, 4, 6]) await page.click(`.arranger .chip[data-bar="${bar}"]`);
  await page.waitForSelector('.clear-card');
  await page.waitForSelector('.toast');
  assert.match(await page.textContent('.toast >> nth=-1'), /Arcade visor unlocked/);
  await page.click('.level-screen button:has-text("Back to the arcade")');
  await page.waitForTimeout(700);
  t = await live(page);
  assert.notEqual(t.state, 'playing');
  assert.equal(t.buses, 0, 'no sound left running');
  await page.evaluate(() => RC.app.go('map'));
  await page.click('text=Change your look');
  const visor = await page.$('.dialog [data-v="visor"], .dialog button:has-text("Arcade visor")');
  assert.ok(visor, 'visor offered');
  assert.equal(await visor.isDisabled(), false, 'and not locked');
  assert.deepEqual(errors, []);
  await page.context().close();
});

test('phone size: arcade and levels fit, buttons are big enough, touch works', { timeout: 90000 }, async () => {
  const { page, errors } = await open(browser, { viewport: { width: 390, height: 844 }, mobile: true, touch: true });
  await startMusic(page);
  await finish(page, ['block', 'rooftop', 'laundromat']);
  const noSideScroll = () => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
  await page.tap('.arcade-btn');
  await page.waitForSelector('.cab-grid');
  assert.ok(await noSideScroll(), 'arcade floor');
  const small = await page.$$eval('.arcade button', (bs) => bs.filter((b) => b.offsetParent && b.getBoundingClientRect().height < 44).map((b) => b.textContent));
  assert.deepEqual(small, []);
  for (const id of ['half-time', 'big-leap', 'minor-mood', 'busy-bass']) {
    await page.evaluate((x) => RC.app.go('arcade', { level: x }), id);
    await page.waitForSelector('.level-screen');
    assert.ok(await noSideScroll(), 'level ' + id);
  }
  await page.evaluate(() => RC.app.go('arcade', { level: 'half-time' }));
  await page.waitForSelector('.level-screen .stepgrid');
  for (const [r, s] of [[1, 4], [1, 12], [1, 8]]) await page.tap(`.level-screen .stepgrid .cell[data-row="${r}"][data-step="${s}"]`);
  await page.waitForSelector('.clear-card');
  assert.deepEqual(errors, []);
  await page.context().close();
});

test('1.3: reading quizzes, chords and tempo can be finished with sound off from the pictures', { timeout: 120000 }, async () => {
  const { page, errors } = await open(browser);
  await startMusic(page);
  await page.evaluate(() => RC.app.setSetting('muted', true));
  await finish(page, ['block', 'rooftop', 'laundromat', 'junction', 'studio']);
  const readers = {
    'name-note': async () => {
      assert.match(await page.textContent('.staff-guide'), /E G B D F/);
      // 1.7.0: every note the quiz can ask is on the guide (middle C was missing, so a sound-off
      // player could not answer it, and this test failed whenever that question came up).
      const missing = await page.evaluate(() => {
        const guide = new Set([...document.querySelectorAll('.staff-guide ellipse.head')].map((e) => e.getAttribute('cy')));
        const pool = RC.arcade.LEVELS.find((l) => l.id === 'name-note').quiz;
        return pool.filter((q) => {
          const box = document.createElement('div');
          box.appendChild(RC.ed.staff([{ x: 0, midi: q.midi }], { width: 460, names: true }));
          return !guide.has(box.querySelector('ellipse.head').getAttribute('cy'));
        }).map((q) => q.midi);
      });
      assert.deepEqual(missing, [], 'pool notes missing from the guide');
      // Read it like a player: find the guide note at the same height as the question's note.
      return page.evaluate(() => {
        const cy = Number(document.querySelector('.q-show ellipse.head').getAttribute('cy'));
        const heads = [...document.querySelectorAll('.staff-guide ellipse.head')];
        const names = [...document.querySelectorAll('.staff-guide .st-name')].map((t) => t.textContent);
        return names[heads.findIndex((e) => Number(e.getAttribute('cy')) === cy)];
      });
    },
    'step-leap': async () => {
      // Read it like a player: next line-or-space up or down (half a staff gap) is a step.
      const ys = await page.$$eval('.q-show ellipse.head', (e) => e.map((x) => Number(x.getAttribute('cy'))));
      return Math.abs(ys[1] - ys[0]) === 6 ? 'step' : 'leap';
    },
    'major-minor': async () => (/major\./.test(await page.textContent('.chord-hint')) ? 'major' : 'minor'),
    'tempo-check': async () => { const bpm = await page.$$eval('.tempo-row small', (s) => s.map((x) => parseInt(x.textContent, 10))); return bpm[0] > bpm[1] ? 'a' : 'b'; },
  };
  for (const [lvl, read] of Object.entries(readers)) {
    await page.evaluate((id) => RC.app.go('arcade', { level: id }), lvl);
    for (let q = 0; q < 4; q++) {
      await page.waitForSelector('.question');
      await page.click('.question button:has-text("Show me")');
      if (lvl === 'name-note' || lvl === 'step-leap') assert.ok(await page.$('.question .q-show .staff'), 'the question shows its staff');
      await page.click(`.question .option[data-id="${await read()}"]`);
      await page.waitForSelector('.question .option.right');
      await page.click('.quiz button.primary');
    }
    await page.waitForSelector('.clear-card');
    assert.match(await page.textContent('.clear-card .cheer'), /:/, 'a crew member reacts');
  }
  assert.deepEqual(errors, []);
  await page.context().close();
});

test('1.3: chord building, the scale and the off-beat grid through the interface', { timeout: 90000 }, async () => {
  const { page, errors } = await open(browser);
  await startMusic(page);
  await finish(page, ['block', 'rooftop', 'laundromat', 'junction']);
  await page.evaluate(() => RC.app.go('arcade', { level: 'build-f' }));
  await page.waitForSelector('.level-screen .chordbuilder');
  for (const m of [53, 57, 59]) await page.click(`.chordbuilder .key[data-midi="${m}"]`);
  assert.match(await page.textContent('.lv-check'), /Not in this chord: B/);
  await page.click('.chordbuilder .key[data-midi="59"]');
  await page.click('.chordbuilder .key[data-midi="60"]');
  await page.waitForSelector('.clear-card');
  await page.evaluate(() => RC.app.go('arcade', { level: 'scale-climb' }));
  await page.waitForSelector('.level-screen .keyboard');
  for (const m of [60, 62, 64, 65, 67, 69, 71, 72]) await page.click(`.level-screen .keyboard .key[data-midi="${m}"]`);
  await page.waitForSelector('.clear-card');
  await page.evaluate(() => RC.app.go('arcade', { level: 'offbeat' }));
  await page.waitForSelector('.level-screen .stepgrid');
  assert.equal(await page.$$eval('.level-screen .stepgrid .cell[data-row="0"]', (c) => c.length), 8, 'eight steps');
  for (const s of [2, 6]) await cellIn(page, 0, s);
  for (const s of [1, 3, 5, 7]) await cellIn(page, 1, s);
  await page.waitForSelector('.clear-card');
  const st = await state(page);
  assert.ok(st.arcade.done['build-f'] && st.arcade.done['scale-climb'] && st.arcade.done.offbeat);
  assert.deepEqual(errors, []);
  await page.context().close();
});

test('1.3: around town, crew profiles, Juno, and the gold headphones at 20 levels', { timeout: 90000 }, async () => {
  const { page, errors } = await open(browser);
  await startMusic(page);
  assert.match(await page.textContent('.around-town'), /Dee: The speakers are hooked up/);
  await finish(page, ['block']);
  assert.match(await page.textContent('.around-town'), /Rosa: I could hear your groove/);
  assert.match(await page.textContent('.around-town'), /levels are waiting at the Riff Arcade/);
  await page.click('button.crew-member[aria-label="About Dee"]');
  await page.waitForSelector('.dialog .profile');
  assert.match(await page.textContent('.dialog'), /Block party DJ/);
  await page.click('.dialog-actions .btn');
  await page.click('.juno-btn');
  assert.match(await page.textContent('.dialog'), /arcade cabinets/);
  await page.click('.dialog-actions .btn');
  await page.evaluate(() => RC.app.go('arcade'));
  assert.match(await page.textContent('.juno-bubble'), /Juno:/);
  await finish(page, ['block', 'rooftop', 'laundromat', 'junction', 'studio', 'festival']);
  await page.evaluate(() => { RC.arcade.LEVELS.slice(0, 19).forEach((l, i) => RC.arcade.complete(RC.app.state.arcade, l.id, 10 + i)); RC.app.saveNow(); RC.app.go('arcade', { level: 'build-energy' }); });
  await page.waitForSelector('.level-screen .arranger');
  for (const bar of [5, 6, 7]) await page.click(`.arranger .chip[data-bar="${bar}"]`);
  await page.waitForSelector('.toast');
  assert.match(await page.textContent('.toast >> nth=-1'), /Gold headphones unlocked/);
  await page.evaluate(() => RC.app.go('map'));
  await page.click('text=Change your look');
  const gold = await page.$('.dialog button:has-text("Gold headphones")');
  assert.ok(gold && !(await gold.isDisabled()));
  assert.deepEqual(errors, []);
  await page.context().close();
});

test('1.4: the Rhythm Reader, read from the notation with sound off', { timeout: 120000 }, async () => {
  const { page, errors } = await open(browser);
  await startMusic(page);
  await page.evaluate(() => RC.app.setSetting('muted', true));
  await finish(page, ['block', 'rooftop']);
  await page.evaluate(() => RC.app.go('arcade'));
  assert.ok(await page.$('.cabinet[data-cab="rhythm"]:not(.locked)'), 'Rhythm Reader plugs in after Rooftop Reply');
  // Read each bar from its drawing: note heads (filled or hollow) are notes; their x position gives the beat.
  for (const id of ['read-quarters', 'read-eighths', 'read-half', 'read-rests']) {
    await page.evaluate((x) => RC.app.go('arcade', { level: x }), id);
    await page.waitForSelector('.notation-panel .rhythm-pic');
    await page.click('.notation-panel button');
    const labels = await page.$$eval('.notation-panel .rhythm-pic text', (t) => t.map((x) => x.textContent).filter((x) => ['1', '2', '½'].includes(x)));
    assert.ok(labels.length >= 4, id + ' shows beat counts');
    const steps = await page.evaluate(() => {
      const svg = document.querySelector('.notation-panel .rhythm-pic');
      const W = svg.viewBox.baseVal.width;
      const heads = [...svg.querySelectorAll('ellipse')].map((e) => Number(e.getAttribute('cx')));
      return heads.map((x) => Math.round(((x - 46) / (W - 36 - 14 - 20)) * 16));
    });
    for (const s of steps) await cellIn(page, 0, s);
    await page.waitForSelector('.clear-card');
  }
  // Which rhythm? Compare the dots in the hint with each choice's note positions.
  await page.evaluate(() => RC.app.go('arcade', { level: 'which-rhythm' }));
  for (let q = 0; q < 4; q++) {
    await page.waitForSelector('.question .rhythm-choices');
    await page.click('.question button:has-text("Show me")');
    const pick = await page.evaluate(() => {
      const dots = [...document.querySelectorAll('.q-assist .dotline span')].map((d, i) => (d.classList.contains('on') ? i : -1)).filter((i) => i >= 0).join(',');
      const choices = [...document.querySelectorAll('.rhythm-choice .rhythm-pic')].map((svg) => {
        const W = svg.viewBox.baseVal.width;
        return [...svg.querySelectorAll('ellipse')].map((e) => Math.round(((Number(e.getAttribute('cx')) - 46) / (W - 36 - 14 - 20)) * 16)).join(',');
      });
      return 'abc'[choices.indexOf(dots)];
    });
    assert.ok(pick, 'one choice matches the dots');
    await page.click(`.question .option[data-id="${pick}"]`);
    await page.waitForSelector('.question .option.right');
    await page.click('.quiz button.primary');
  }
  await page.waitForSelector('.clear-card');
  // How many beats? Add up the numbers in the hint.
  await page.evaluate(() => RC.app.go('arcade', { level: 'count-beats' }));
  for (let q = 0; q < 4; q++) {
    await page.waitForSelector('.question');
    await page.click('.question button:has-text("Show me")');
    const sum = await page.$$eval('.q-assist .rhythm-pic text', (t) => t.map((x) => x.textContent).filter((x) => ['1', '2', '½'].includes(x)).reduce((n, x) => n + (x === '½' ? 0.5 : Number(x)), 0));
    await page.click(`.question .option[data-id="${sum}"]`);
    await page.waitForSelector('.question .option.right');
    await page.click('.quiz button.primary');
  }
  await page.waitForSelector('.clear-card');
  const st = await state(page);
  assert.equal(['read-quarters', 'read-eighths', 'read-half', 'read-rests', 'which-rhythm', 'count-beats'].filter((id) => st.arcade.done[id]).length, 6);
  assert.deepEqual(errors, []);
  await page.context().close();
});

test('1.4.1: free play before any mission, and "by ear" is only given when it was by ear', { timeout: 120000 }, async () => {
  const { page, errors } = await open(browser);
  await startMusic(page);
  const answerAll = async (id, opts) => {
    await page.evaluate((x) => RC.app.go('arcade', { level: x }), id);
    assert.match(await page.textContent('.ear-rule'), /only a clear with sound on and no picture hints counts as by ear/);
    for (let q = 0; q < 4; q++) {
      await page.waitForSelector('.question');
      if (opts.pictures) await page.click('.question button:has-text("Show me")');
      const ans = await page.evaluate((x) => { const lv = RC.arcade.byId[x]; const qid = document.querySelector('.question').dataset.q; return RC.arcade.answer(lv, lv.quiz.find((q) => q.id === qid)); }, id);
      await page.click(`.question .option[data-id="${ans}"]`);
      await page.waitForSelector('.question .option.right');
      await page.click('.quiz button.primary');
    }
    await page.waitForSelector('.clear-card');
    return page.textContent('.clear-card');
  };
  // Sound on, no hints: by ear.
  assert.match(await answerAll('high-low', {}), /Cleared by ear/);
  // Hints opened: cleared, but described as reading the pictures.
  const withPics = await answerAll('up-or-down', { pictures: true });
  assert.match(withPics, /Cleared with the pictures/);
  assert.doesNotMatch(withPics, /by ear\./);
  // Muted: cleared, not by ear.
  await page.evaluate(() => RC.app.setSetting('muted', true));
  assert.match(await answerAll('tempo-check', {}), /Cleared with the pictures/);
  await page.evaluate(() => RC.app.setSetting('muted', false));
  const st = await state(page);
  assert.deepEqual(Object.keys(st.arcade.done).sort(), ['high-low', 'tempo-check', 'up-or-down']);
  assert.deepEqual(Object.keys(st.arcade.ear), ['high-low']);
  assert.deepEqual(st.progress.done, {}, 'no mission needed');
  await page.evaluate(() => RC.app.go('arcade'));
  assert.match(await page.textContent('.tickets'), /3 of 48 levels cleared · 🎧 1 by ear/);
  assert.match(await page.getAttribute('.lv-btn[data-level="high-low"]', 'aria-label'), /cleared by ear/);
  assert.doesNotMatch(await page.getAttribute('.lv-btn[data-level="up-or-down"]', 'aria-label'), /by ear/);
  assert.deepEqual(errors, []);
  await page.context().close();
});

test('1.4.2: beat groups are drawn as groups, not 4/4 bars, and replays ask different questions', { timeout: 120000 }, async () => {
  const { page, errors } = await open(browser);
  await startMusic(page);
  await finish(page, ['block', 'rooftop']);
  const play = async () => {
    await page.evaluate(() => RC.app.go('arcade', { level: 'count-beats' }));
    const asked = [];
    for (let q = 0; q < 4; q++) {
      await page.waitForSelector('.question .q-show .rhythm-pic');
      const info = await page.evaluate(() => {
        const svg = document.querySelector('.question .q-show .rhythm-pic');
        const qid = document.querySelector('.question').dataset.q;
        const lv = RC.arcade.byId['count-beats'];
        const q = lv.quiz.find((x) => x.id === qid);
        return { qid, answer: q.answer, group: svg.classList.contains('group'), timeSig: [...svg.querySelectorAll('text')].some((t) => t.textContent === '4') };
      });
      assert.ok(info.group, 'drawn as a group');
      assert.equal(info.timeSig, false, 'no 4/4 time signature on a group of ' + info.answer + ' beats');
      asked.push(info.qid);
      await page.click(`.question .option[data-id="${info.answer}"]`);
      await page.waitForSelector('.question .option.right');
      await page.click('.quiz button.primary');
    }
    await page.waitForSelector('.clear-card');
    return asked.join(',');
  };
  const runs = new Set();
  for (let k = 0; k < 3; k++) runs.add(await play());
  assert.ok(runs.size > 1, 'three replays did not all ask the same questions in the same order');
  // Reading levels that ARE bars keep their 4/4 time signature.
  await page.evaluate(() => RC.app.go('arcade', { level: 'read-half' }));
  await page.waitForSelector('.notation-panel .rhythm-pic');
  assert.ok(await page.$eval('.notation-panel .rhythm-pic', (svg) => !svg.classList.contains('group') && [...svg.querySelectorAll('text')].filter((t) => t.textContent === '4').length === 2));
  assert.deepEqual(errors, []);
  await page.context().close();
});
