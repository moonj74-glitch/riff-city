// Shared Playwright setup for Riff City end-to-end tests.
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch (e) { pw = require('/opt/node-tools/node_modules/playwright'); }
export const { chromium } = pw;
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const PAGE = 'file://' + path.join(root, 'dist', 'standalone', 'index.html');
export const SHOTS = process.env.RC_SHOTS || path.join(root, 'tests', 'e2e', 'shots');

export async function launch() {
  return chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
}
// Opens the game; returns { page, errors }. opts.storage: 'blocked' | 'corrupt' | undefined
export async function open(browser, opts = {}) {
  const ctx = opts.context || await browser.newContext({ viewport: opts.viewport || { width: 1280, height: 860 }, deviceScaleFactor: 1, hasTouch: Boolean(opts.touch), isMobile: Boolean(opts.mobile) });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  // Resource failures are checked through requestfailed (web fonts are blocked on purpose in tests).
  page.on('console', (m) => { if (m.type() === 'error' && !/^Failed to load resource/.test(m.text())) errors.push('console: ' + m.text()); });
  page.on('requestfailed', (r) => { if (!/fonts\.(googleapis|gstatic)\.com/.test(r.url())) errors.push('requestfailed: ' + r.url()); });
  if (opts.storage === 'blocked') {
    await page.addInitScript(() => { Object.defineProperty(window, 'localStorage', { get() { throw new Error('SecurityError: blocked'); } }); });
  }
  if (opts.init) await page.addInitScript(opts.init);
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await page.goto(PAGE);
  return { page, errors, ctx };
}
export async function startMusic(page) {
  await page.click('#start-music');
  await page.waitForSelector('.mapscreen, .dialog', { timeout: 10000 });
  const dlg = await page.$('.dialog');
  if (dlg) await page.click('.dialog-actions .btn.primary');
}

// ---------- Mission helpers ----------
export const stepId = (page) => page.getAttribute('section.mission', 'data-step');
export async function cont(page) {
  const before = await stepId(page);
  await page.waitForSelector('.mission-nav .btn.primary:not([disabled])', { timeout: 15000 });
  await page.click('.mission-nav .btn.primary');
  await page.waitForFunction((b) => {
    const s = document.querySelector('section.mission');
    return !s || s.dataset.step !== b;
  }, before, { timeout: 10000 });
}
export async function cell(page, row, step, scope) {
  await page.click(`${scope || '.step-content'} button.cell[data-row="${row}"][data-step="${step}"]`);
}
export async function answer(page, qIndex, id) {
  await page.click(`.question >> nth=${qIndex} >> .option[data-id="${id}"]`);
}
export async function key(page, midi) {
  await page.click(`.keyboard .key[data-midi="${midi}"] >> visible=true`);
}
export const state = (page) => page.evaluate(() => JSON.parse(JSON.stringify(RC.app.state)));
export async function expectStep(page, id) {
  await page.waitForFunction((want) => document.querySelector('section.mission') && document.querySelector('section.mission').dataset.step === want, id, { timeout: 10000 });
}
export async function continueDisabled(page) {
  return page.$eval('.mission-nav .btn.primary', (b) => b.disabled);
}
export async function noHorizontalScroll(page) {
  return page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
}
