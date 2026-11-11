// 1.6.0 "complete" additions from the unreleased 1.0 work: tap-along practice timing on the real
// transport, the Studio Practice tab, the P shortcut, About sections and the mix's headroom.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { launch, open, startMusic, noHorizontalScroll, SHOTS } from './harness.mjs';

let browser;
before(async () => { fs.mkdirSync(SHOTS, { recursive: true }); browser = await launch(); });
after(async () => { await browser.close(); });

test('tap-along practice judges taps against the scheduled beats, with the chosen window', { timeout: 60000 }, async () => {
  const { page, errors } = await open(browser);
  await startMusic(page);
  const r = await page.evaluate(async () => {
    const ctx = { comp: RC.model.newComp() };
    const t = RC.ed.TapAlong(ctx);
    document.body.appendChild(t.el);
    const before = t.judge(1);   // nothing playing yet
    const beats = [];
    const off = RC.bus.on('schedule', (it) => { if (it.src === t.src && it.step % it.info.perBeat === 0) beats.push(it.t); });
    RC.transport.play(t.src, { loop: true });
    await new Promise((res) => setTimeout(res, 900));
    const b = beats[beats.length - 1];
    const out = { before, onTime: t.judge(b + 0.01), late: t.judge(b + 0.12), far: t.judge(b + 0.35) };
    // A tight window turns the same 120 ms late tap into a miss but keeps a 30 ms one.
    Array.from(t.el.querySelectorAll('.seg-btn')).find((x) => x.textContent === 'Tight').click();
    out.tightEarly = t.judge(b - 0.03);
    out.tightLate = t.judge(b + 0.06);
    out.msg = t.el.querySelector('.tap-msg').textContent;
    RC.transport.stop();
    off(); t.dispose();
    return out;
  });
  assert.equal(r.before, null, 'no judging before practice starts');
  assert.equal(r.onTime.ok, true);
  assert.equal(r.late.ok, true, '120 ms late is inside the relaxed window');
  assert.equal(r.far, null, 'more than half a beat away is not counted as a tap on any beat');
  assert.equal(r.tightEarly.ok, true);
  assert.equal(r.tightLate.ok, false);
  assert.match(r.msg, /Late by 60 ms/);
  assert.deepEqual(errors, []);
  await page.context().close();
});

test('Studio Practice tab works on a phone: pad, meter, honest note about device delay', { timeout: 60000 }, async () => {
  const { page, errors } = await open(browser, { viewport: { width: 390, height: 844 }, touch: true, mobile: true });
  await startMusic(page);
  await page.evaluate(() => { RC.app.state.progress.done.block = 1; RC.app.saveNow(); RC.app.go('studio'); });
  await page.waitForSelector('.studio, .rig, [role="tab"]');
  await page.click('button:has-text("Practice")');
  await page.waitForSelector('.tap-pad');
  assert.match(await page.textContent('.tapalong'), /delay your device adds/);
  await page.click('.tapalong .btn.play');
  await page.waitForFunction(() => RC.transport.state === 'playing');
  await page.waitForTimeout(600);
  await page.focus('.tap-pad');
  await page.keyboard.press('Space');
  assert.notEqual((await page.textContent('.tap-msg')).trim(), '');
  assert.equal(await noHorizontalScroll(page), true);
  await page.screenshot({ path: `${SHOTS}/practice-phone.png` });
  await page.click('.tapalong .btn.play');
  await page.waitForFunction(() => RC.transport.state === 'stopped');
  assert.deepEqual(errors, []);
  await page.context().close();
});

test('P plays and stops the main music; it is ignored on Crate Lane, where letters walk', { timeout: 60000 }, async () => {
  const { page, errors } = await open(browser);
  await startMusic(page);
  await page.evaluate(() => { RC.app.state.progress.done.block = 1; RC.app.saveNow(); RC.app.go('place', { id: 'block' }); });
  await page.waitForSelector('#main .btn.play');
  await page.waitForFunction(() => RC.transport.state === 'playing');   // a finished place plays its soundtrack on arrival
  await page.keyboard.press('p');
  await page.waitForFunction(() => RC.transport.state === 'stopped');
  await page.keyboard.press('p');
  await page.waitForFunction(() => RC.transport.state === 'playing');
  assert.match(await page.textContent('#main .btn.play'), /Stop/);
  await page.keyboard.press('p');
  await page.waitForFunction(() => RC.transport.state === 'stopped');
  await page.evaluate(() => RC.app.go('town'));
  await page.waitForSelector('.town');
  await page.keyboard.press('p');
  await page.waitForTimeout(300);
  assert.equal(await page.evaluate(() => RC.transport.state), 'stopped');
  await page.evaluate(() => RC.app.go('map'));
  await page.click('button:has-text("About and sources")');
  await page.waitForSelector('.dialog');
  const about = await page.textContent('.dialog');
  assert.match(about, /For teachers and parents/);
  assert.match(about, /P plays or stops the main music/);
  assert.match(about, /Counting in Five/);
  assert.deepEqual(errors, []);
  await page.context().close();
});

test('the master chain leaves headroom: a dense full song never reaches full scale', { timeout: 60000 }, async () => {
  const { page, errors } = await open(browser);
  const r = await page.evaluate(async () => {
    const c = RC.model.newComp();
    c.patterns.A.snare = RC.model.row([4, 12]); c.patterns.A.clap = RC.model.row([4, 12]); c.patterns.A.hat = RC.model.row([0, 2, 4, 6, 8, 10, 12, 14]);
    c.patterns.B = RC.util.clone(c.patterns.A);
    c.melody.response = [64, 67, 72, null, 69, 67, 60, 'r'];
    c.progression = ['C', 'F', 'G', 'Am'];
    c.bass = RC.model.bassFromStyle('octaves');
    const S = (t, b, l, d) => RC.model.section(t, b, l, d);
    c.song = [S('intro', 2, ['chords'], 'p'), S('chorus', 4, ['drums', 'bass', 'chords', 'melody'], 'f')];
    const src = RC.sources.song(() => c, { ending: true });
    const w = RC.transport.walk(src, src.length(), 0);
    const items = w.items.map((x) => ({ time: x.time, ev: Object.assign({ stepDur: x.stepDur }, x.ev) }));
    const buf = await RC.audio.renderEvents(items, w.end + 2.5, 0.156, c.kicks, true);
    let peak = 0; let s = 0;
    const d = buf.getChannelData(0);
    d.forEach((v) => { peak = Math.max(peak, Math.abs(v)); s += v * v; });
    return { peak, rms: Math.sqrt(s / d.length) };
  });
  assert.ok(r.peak < 0.9, 'peak ' + r.peak.toFixed(3) + ' stays under 0.9');
  assert.ok(r.rms > 0.08, 'still clearly audible (RMS ' + r.rms.toFixed(3) + ')');
  assert.deepEqual(errors, []);
  await page.context().close();
});
