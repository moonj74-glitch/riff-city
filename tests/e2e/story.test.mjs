// 1.3 story threads: who talks about you on the map, what mentors say on visits as you
// progress, crew profiles, and the comic avatar and scene figures.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { launch, open, startMusic } from './harness.mjs';

let browser;
before(async () => { browser = await launch(); });
after(async () => { await browser.close(); });

test('visit lines change as the story moves on, and name the rest of the cast', { timeout: 90000 }, async () => {
  const { page, errors } = await open(browser);
  await startMusic(page);
  const visit = async (id) => { await page.evaluate((x) => RC.app.go('place', { id: x }), id); await page.waitForSelector('.visit'); return page.textContent('.visit-talk'); };
  await page.evaluate(() => { RC.app.state.progress.done.block = 1; });
  assert.match(await visit('block'), /Dee: The Block is still bouncing/);
  await page.evaluate(() => { RC.app.state.progress.done.rooftop = 2; });
  assert.match(await visit('block'), /Rosa says your answer is stuck in her head/);
  assert.match(await visit('rooftop'), /Rosa: The pigeons/);
  await page.evaluate(() => { const st = RC.app.state; st.progress.done.laundromat = 3; st.progress.done.junction = 4; st.progress.done.studio = 5; });
  assert.match(await visit('laundromat'), /Mo: Sam came by to record the dryers/);
  assert.match(await visit('studio'), /Sam: When you have a minute, go look at the window of Crate Lane Records/);
  await page.evaluate(() => { RC.app.state.town.evidence = ['sun']; });
  assert.match(await visit('studio'), /Sam: Your song is still on the big speakers/);
  assert.ok(await page.$('.visit .scene .fig.comic'), 'scene figures are comic figures');
  assert.deepEqual(errors, []);
  await page.context().close();
});

test('the map follows the story; the avatar picker shows the comic figure with unlocked extras', { timeout: 90000 }, async () => {
  const { page, errors } = await open(browser);
  await startMusic(page);
  const talk = () => page.textContent('.around-town');
  assert.match(await talk(), /Dee: The speakers are hooked up/);
  assert.match(await talk(), /Juno: A few games at the Riff Arcade are free play right now/);
  for (const [id, who] of [['block', /Rosa:/], ['rooftop', /Mo:/], ['laundromat', /Ines:/], ['junction', /Sam: Beats, melody/], ['studio', /Dee: The festival is on the roof/]]) {
    await page.evaluate((x) => { RC.app.state.progress.done[x] = Date.now(); RC.app.go('map'); }, id);
    assert.match(await page.textContent('.around-town li.main'), who);
  }
  await page.click('text=Change your look');
  await page.waitForSelector('.avatar-preview .av-fig');
  await page.click('.av-opt[aria-label="Headphones"]');
  assert.ok(await page.$('.avatar-preview .av-fig .cf-head'), 'comic figure in the preview');
  assert.deepEqual(errors, []);
  await page.context().close();
});

test('1.4: the Studio banner dances, and the neon shades wait for every level', { timeout: 90000 }, async () => {
  const { page, errors } = await open(browser);
  await startMusic(page);
  await page.evaluate(() => { RC.model.MISSIONS.forEach((id, i) => { RC.app.state.progress.done[id] = 1 + i; }); RC.app.go('studio'); });
  assert.equal(await page.$$eval('.studio-banner .fig.comic', (f) => f.length), 2, 'Sam and you');
  await page.click('#tab-melody');
  await page.click('#tab-beats');
  assert.equal(await page.$$eval('.studio-banner .fig.comic', (f) => f.length), 2, 'still there after switching tabs');
  await page.evaluate(() => RC.app.go('map'));
  await page.click('text=Change your look');
  const neon = await page.$('.dialog button:has-text("Neon shades")');
  assert.ok(neon && await neon.isDisabled(), 'locked until every level is cleared');
  await page.click('.dialog-actions .btn');
  await page.evaluate(() => { RC.arcade.LEVELS.forEach((l, i) => RC.arcade.complete(RC.app.state.arcade, l.id, 1 + i)); RC.app.go('map'); });
  await page.click('text=Change your look');
  assert.equal(await (await page.$('.dialog button:has-text("Neon shades")')).isDisabled(), false);
  await page.click('.dialog button:has-text("Neon shades")');
  assert.ok(await page.$('.avatar-preview rect[fill="#FF5FAB"]'), 'drawn on the comic figure');
  assert.deepEqual(errors, []);
  await page.context().close();
});
