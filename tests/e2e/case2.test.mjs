// Crate Lane's second case, "Counting in Five", through the real interface: it opens only after
// the first case, Sam starts it, the same spots hold new cards, corrections, solving, switching
// cases and the shop window, reloads, Mo's counting-in-five demonstration, and a phone screen.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { launch, open, startMusic, noHorizontalScroll, SHOTS } from './harness.mjs';

let browser;
before(async () => { fs.mkdirSync(SHOTS, { recursive: true }); browser = await launch(); });
after(async () => { await browser.close(); });

const case2 = (page) => page.evaluate(() => JSON.parse(JSON.stringify(RC.app.state.case2)));
async function enter(page) {
  await page.click('.crate-btn');
  await page.waitForSelector('.town');
  if (await page.$('.town-caption:not([hidden])')) await page.click('.town-caption .icon-btn');
}
async function inspect(page, spot) {
  await page.click(`.go-btn[data-go="${spot}"]`);
  await page.waitForSelector('.dialog', { timeout: 10000 });
  const text = await page.textContent('.dialog');
  await page.click('.dialog-actions .btn >> nth=0');
  await page.waitForSelector('.dialog', { state: 'detached' });
  return text;
}
async function notebook(page, tab) {
  if (await page.$('.notebook[hidden]')) await page.click('.nb-toggle');
  await page.click('#nbtab-' + tab);
}
async function placeTimeline(page, order) {
  await notebook(page, 'timeline');
  for (let i = 0; i < 3; i++) { await page.click(`.tl-pool .c-${order[i]}`); await page.click(`.tl-slot >> nth=${i}`); }
}
async function closeNotebook(page) {
  if (!(await page.$('.notebook[hidden]'))) await page.click('.nb-head .icon-btn');
}
async function talk(page, who) {
  await page.click(`.go-btn[data-go="${who}"]`);
  await page.waitForSelector('.talk-panel');
  return page.textContent('.talk-panel');
}
// The first case, solved through the interface.
async function solveFirst(page) {
  for (const s of ['crate', 'counter', 'archive-table', 'binder']) await inspect(page, s);
  await placeTimeline(page, ['columbia', 'sun', 'decca']);
  await notebook(page, 'statement');
  await page.click('[data-st="essay-response"]');
  await page.click('[data-at="smith"]');
  await notebook(page, 'window');
  await page.click('[data-hl="came-back"]');
  await page.click('[data-ft="decca"]');
  await page.click('.nb-page .btn.primary.big');
  await page.waitForSelector('.dialog');
  await page.click('.dialog-actions .btn');
  await page.waitForSelector('.dialog', { state: 'detached' });
}

test('the second case opens after the first, and is solved with corrections along the way', { timeout: 180000 }, async () => {
  const { page, errors } = await open(browser);
  await startMusic(page);
  await enter(page);
  assert.equal(await page.$('.case-switch'), null, 'no second case before the first is solved');
  assert.doesNotMatch(await talk(page, 'sam'), /Take Five/);
  await page.click('.talk-panel .btn >> nth=1');
  await solveFirst(page);
  assert.match(await talk(page, 'sam'), /idea for the next one/);
  await page.click('.talk-panel .btn >> nth=0');
  assert.match(await page.textContent('.talk-panel'), /"Take Five," by the Dave Brubeck Quartet/);
  assert.equal(await page.getAttribute('.town', 'data-case'), 'five');
  assert.match(await page.textContent('.town-head .eyebrow'), /Counting in Five/);
  await page.click('.talk-panel .btn >> nth=0');
  let c = await case2(page);
  assert.equal(c.opened, true);
  // The same four spots now hold the second case's cards.
  const t5 = await inspect(page, 'crate');
  assert.match(t5, /Written by\s*Paul Desmond/);
  assert.match(t5, /July 1, 1959/);
  assert.match(await inspect(page, 'binder'), /Eugene Wright[\s\S]*Where sources differ: accounts give 22 or 23/);
  assert.match(await inspect(page, 'archive-table'), /2 \+ 2 \+ 2 \+ 3/);
  assert.match(await inspect(page, 'counter'), /No\. 25 on the Billboard Hot 100/);
  c = await case2(page);
  assert.deepEqual(c.evidence, ['take5', 'quartet', 'istanbul', 'chart']);
  assert.deepEqual((await page.evaluate(() => RC.app.state.town.evidence)).length, 4, 'the first case is untouched');
  // Timeline: wrong, then fixed by swapping.
  await placeTimeline(page, ['istanbul', 'chart', 'take5']);
  assert.match(await page.textContent('.nb-feedback'), /1959 comes before 1961/);
  assert.equal(await page.$('.tl-pool .c-quartet'), null, 'the quartet card has no date and is not on the timeline');
  await page.click('.tl-slot >> nth=1');
  await page.click('.tl-slot >> nth=2');
  assert.match(await page.textContent('.nb-feedback'), /In time order/);
  // Statements.
  await notebook(page, 'statement');
  await page.click('[data-st="brubeck-wrote"]');
  assert.match(await page.textContent('.nb-feedback'), /Written by/);
  await page.click('[data-st="dates-prove-why"]');
  assert.match(await page.textContent('.nb-feedback'), /not the reasons/);
  await page.click('[data-st="hit-later"]');
  await page.click('[data-at="take5"]');
  assert.match(await page.textContent('.nb-feedback'), /chart card/);
  await page.click('[data-at="chart"]');
  await page.click('[data-at="quartet"]');
  assert.match(await page.textContent('.nb-feedback'), /doesn't speak to this statement/);
  await page.click('[data-at="quartet"]');
  assert.match(await page.textContent('.nb-feedback'), /Backed up/);
  // Window.
  await notebook(page, 'window');
  await page.click('[data-hl="brubeck-topped"]');
  assert.match(await page.textContent('.nb-feedback'), /who wrote the tune/);
  assert.equal(await page.isDisabled('.nb-page .btn.primary.big'), true);
  await page.click('[data-hl="five-and-a-hit"]');
  await page.click('[data-ft="quartet"]');
  assert.ok(await page.$('.preview-box svg'));
  await page.click('.nb-page .btn.primary.big');
  await page.waitForSelector('.dialog');
  assert.match(await page.textContent('.dialog'), /Case solved: Counting in Five/);
  assert.match(await page.textContent('.dialog'), /New look unlocked: 5\/4 pin/);
  await page.screenshot({ path: `${SHOTS}/case2-solved.png` });
  await page.click('.dialog-actions .btn');
  c = await case2(page);
  assert.ok(c.completedAt);
  assert.equal(c.shown, true);
  assert.match(await page.textContent('#window-display'), /FIVE BEATS TO A BAR, AND A HIT/);
  assert.equal(await page.getAttribute('.town', 'data-complete2'), 'yes');
  // Switch back (by keyboard) and put the first display in the window again; both stay solved.
  await page.focus('.case-switch [data-case="blue"]');
  await page.keyboard.press('Enter');
  assert.match(await page.textContent('.town-head .eyebrow'), /The Song That Came Back/);
  await notebook(page, 'window');
  assert.match(await page.textContent('.nb-page .btn.primary.big'), /Put it back in the window/);
  await page.click('.nb-page .btn.primary.big');
  assert.match(await page.textContent('#window-display'), /THE SONG THAT CAME BACK/);
  c = await case2(page);
  assert.equal(c.shown, false);
  assert.ok(c.completedAt, 'the second case stays solved');
  await closeNotebook(page);
  // Reload: both solved, the first display in the window, the second case shown in the notebook.
  await page.reload();
  await startMusic(page);
  assert.match(await page.textContent('.crate-card'), /Both cases solved/);
  // The 5/4 pin is unlocked in the look picker and drawn on the figure.
  await page.click('button:has-text("Change your look")');
  await page.waitForSelector('.dialog');
  const pin = page.locator('.dialog .av-opt[aria-label="5/4 pin"]');
  assert.equal(await pin.isDisabled(), false);
  await pin.click();
  assert.ok(await page.$('.avatar-preview svg text'), 'the pin is drawn on the preview figure');
  await page.click('.dialog-actions .btn.primary');
  await page.waitForSelector('.dialog', { state: 'detached' });
  assert.equal(await page.evaluate(() => RC.app.state.avatar.accessory), 'five-pin');
  await enter(page);
  assert.equal(await page.getAttribute('.town', 'data-case'), 'five');
  assert.match(await page.textContent('#window-display'), /THE SONG THAT CAME BACK/);
  assert.match(await talk(page, 'neighbor-lamp'), /cancelled concerts rather than leave their bass player out/);
  assert.deepEqual(errors, []);
  await page.context().close();
});

test('Mo plays counting in five and in nine, labels it original, and stops when you leave', { timeout: 120000 }, async () => {
  const { page, errors } = await open(browser);
  await startMusic(page);
  await enter(page);
  await solveFirst(page);
  await talk(page, 'sam');
  await page.click('.talk-panel .btn >> nth=0');
  await page.click('.talk-panel .btn >> nth=0');
  assert.match(await talk(page, 'mo'), /counting in nine, grouped the way the Istanbul card says/);
  await page.click('.talk-panel .btn >> nth=0');
  await page.waitForSelector('.dialog .demo');
  assert.match(await page.textContent('.dialog'), /Original demonstration—not the historical recording/);
  assert.equal(await page.$$eval('.count-lights span', (s) => s.length), 5);
  await page.click('.dialog .demo button:has-text("Five, then nine")');
  await page.waitForFunction(() => /Now: In five/.test(document.querySelector('.demo-now').textContent), null, { timeout: 10000 });
  await page.waitForFunction(() => /Now: In nine/.test(document.querySelector('.demo-now').textContent), null, { timeout: 20000 });
  assert.equal(await page.$$eval('.count-lights span', (s) => s.length), 9);
  assert.deepEqual(await page.$$eval('.count-lights span.one', (s) => s.map((x) => x.textContent)), ['1', '3', '5', '7']);
  assert.match(await page.textContent('.demo-now'), /SEVEN/);
  assert.equal((await case2(page)).demoHeard, true);
  // 1.5.1: another button's music no longer makes an unpressed button say "Stop".
  await page.click('.dialog .demo .btn.play >> nth=2');
  await page.waitForFunction(() => RC.transport.state === 'stopped');
  await page.click('.dialog .demo .btn.play >> nth=0');
  await page.waitForFunction(() => /Now: In five/.test(document.querySelector('.demo-now').textContent));
  assert.deepEqual(await page.$$eval('.dialog .demo .btn.play', (b) => b.map((x) => x.textContent)), ['■ Stop', '▶ In nine', '▶ Five, then nine']);
  await page.click('.dialog .demo .btn.play >> nth=1');
  await page.waitForFunction(() => /Now: In nine/.test(document.querySelector('.demo-now').textContent), null, { timeout: 10000 });
  assert.deepEqual(await page.$$eval('.dialog .demo .btn.play', (b) => b.map((x) => x.textContent)), ['▶ In five', '■ Stop', '▶ Five, then nine']);
  await page.click('.dialog-actions .btn');
  await page.waitForFunction(() => RC.transport.state === 'stopped');
  assert.deepEqual(errors, []);
  await page.context().close();
});

test('a save that claims the second case before the first is repaired, and the original is kept', { timeout: 60000 }, async () => {
  const { page, errors } = await open(browser, { init: () => {
    if (localStorage.getItem('riffcity.save.v2')) return;
    const st = { schema: 5, version: '1.5.0', progress: { done: {}, plays: {}, found: [], glossary: [] }, case2: { opened: true, evidence: ['take5'] } };
    localStorage.setItem('riffcity.save.v2', JSON.stringify(st));
    localStorage.setItem('riffcity.v2.started', '1');
  } });
  assert.match(await page.textContent('.title-card'), /repaired/);
  await startMusic(page);
  const c = await case2(page);
  assert.equal(c.opened, false);
  assert.deepEqual(c.evidence, []);
  assert.ok(await page.evaluate(() => JSON.parse(localStorage.getItem('riffcity.recovery.v2')).length >= 1), 'the original is kept');
  assert.deepEqual(errors, []);
  await page.context().close();
});

test('phone size: the second case notebook and cards fit without sideways scrolling', { timeout: 150000 }, async () => {
  const { page, errors } = await open(browser, { viewport: { width: 375, height: 740 }, touch: true, mobile: true });
  await startMusic(page);
  await enter(page);
  await solveFirst(page);
  await talk(page, 'sam');
  await page.click('.talk-panel .btn >> nth=0');
  await page.click('.talk-panel .btn >> nth=0');
  await page.click('.go-btn[data-go="binder"]');
  await page.waitForSelector('.dialog');
  assert.equal(await noHorizontalScroll(page), true);
  await page.screenshot({ path: `${SHOTS}/case2-phone-card.png` });
  await page.click('.dialog-actions .btn >> nth=0');
  await page.waitForSelector('.dialog', { state: 'detached' });
  await notebook(page, 'evidence');
  assert.equal(await noHorizontalScroll(page), true);
  assert.match(await page.textContent('.notebook'), /Counting in Five/);
  await page.screenshot({ path: `${SHOTS}/case2-phone-notebook.png` });
  // Mo's nine count lights stay on one row at phone width.
  await page.click('.nb-head .icon-btn');
  await page.click('.go-btn[data-go="mo"]');
  await page.waitForSelector('.talk-panel');
  await page.click('.talk-panel .btn >> nth=0');
  await page.waitForSelector('.dialog .demo');
  await page.click('.dialog .demo .btn.play >> nth=1');
  await page.waitForFunction(() => document.querySelectorAll('.count-lights span').length === 9);
  assert.equal(await page.$$eval('.count-lights span', (s) => new Set(s.map((x) => Math.round(x.getBoundingClientRect().top))).size), 1, 'one row');
  assert.equal(await noHorizontalScroll(page), true);
  await page.click('.dialog-actions .btn');
  assert.deepEqual(errors, []);
  await page.context().close();
});
