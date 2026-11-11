// Renders src/static/icon.svg to the PNG icons the installable app needs (run by hand when the
// icon changes; the PNGs are kept in src/static). Uses the Playwright Chromium on this machine.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch (e) { pw = require('/opt/node-tools/node_modules/playwright'); }
const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src', 'static');
const svg = fs.readFileSync(path.join(dir, 'icon.svg'), 'utf8');
const b = await pw.chromium.launch();
for (const [name, size, pad] of [['icon-192.png', 192, 0], ['icon-512.png', 512, 0], ['apple-touch-icon.png', 180, 0], ['icon-maskable-512.png', 512, 0.1]]) {
  const p = await b.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
  const inner = Math.round(size * (1 - pad * 2));
  await p.setContent(`<html><body style="margin:0;background:#1B1838;display:grid;place-items:center;width:${size}px;height:${size}px">${svg.replace('<svg ', `<svg width="${inner}" height="${inner}" `)}</body></html>`);
  fs.writeFileSync(path.join(dir, name), await p.screenshot({ type: 'png' }));
  await p.close();
}
await b.close();
console.log('Icons written to ' + dir);
