// Content checks: missions are complete, history cards cite known sources,
// soundtracks play from a finished composition, and no placeholder text ships.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = path.join(root, 'src', 'js');
const files = fs.readdirSync(SRC).filter((f) => f.endsWith('.js') && f !== '20-app.js').sort();
const sandbox = { console, TextEncoder, TextDecoder, btoa, atob, setTimeout, clearTimeout, Float32Array };
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
for (const f of files) vm.runInContext(fs.readFileSync(path.join(SRC, f), 'utf8'), sandbox, { filename: f });
const RC = sandbox.RC;
const allSrc = files.concat(['20-app.js']).map((f) => fs.readFileSync(path.join(SRC, f), 'utf8')).join('\n');

test('six missions are registered in campaign order and fully defined', () => {
  assert.deepEqual(RC.missions.list.map((m) => m.id), RC.model.MISSIONS);
  const comp = RC.model.newComp();
  for (const m of RC.missions.list) {
    for (const k of ['title', 'place', 'mentor', 'scene', 'summary', 'outro', 'visitText']) assert.ok(typeof m[k] === 'string' && m[k].length >= 2, m.id + '.' + k);
    assert.ok(m.learned.length >= 3, m.id + ' lists what was learned');
    assert.equal(typeof m.soundtrack, 'function', m.id + ' has a soundtrack');
    assert.ok(m.steps.length >= 3, m.id + ' has steps');
    const ids = m.steps.map((s) => s.id);
    assert.equal(new Set(ids).size, ids.length, m.id + ' step ids are unique');
    m.steps.forEach((s) => { assert.ok(s.title && s.say, m.id + '/' + s.id + ' has a title and dialogue'); assert.equal(typeof s.build, 'function', m.id + '/' + s.id + ' builds'); });
    m.owns.forEach((k) => assert.ok(k in comp, m.id + ' owns ' + k));
    assert.ok(RC.ui.MENTORS[m.mentor], m.id + ' mentor exists');
  }
});

test('every glossary term used by a step exists', () => {
  for (const m of RC.missions.list) for (const s of m.steps) [s.term].concat(s.terms || []).filter(Boolean).forEach((t) => assert.ok(RC.GLOSSARY[t], t));
});

test('history cards: at least three missions carry sourced history; every reference exists', () => {
  const cards = [...allSrc.matchAll(/RC\.historyCard\(\{\s*kind:\s*'(\w+)',\s*title:\s*'((?:[^'\\]|\\.)+)'(?:,\s*refs:\s*\[([^\]]*)\])?/g)];
  assert.ok(cards.length >= 12, 'found ' + cards.length + ' cards');
  for (const [, kind, title, refs] of cards) {
    assert.ok(['real', 'debate', 'game'].includes(kind), title);
    const ids = (refs || '').split(',').map((x) => x.trim().replace(/'/g, '')).filter(Boolean);
    if (kind !== 'game') assert.ok(ids.length >= 1, '"' + title + '" cites at least one source');
    ids.forEach((id) => assert.ok(RC.REFS[id], 'unknown source ' + id + ' in "' + title + '"'));
  }
  const perFile = files.filter((f) => /^1[3-8]-m\d/.test(f)).filter((f) => /kind: 'real'/.test(fs.readFileSync(path.join(SRC, f), 'utf8')));
  assert.ok(perFile.length >= 3, 'missions with real history: ' + perFile.join(', '));
  for (const r of Object.values(RC.REFS)) assert.match(r.url, /^https:\/\//);
});

test('history wording guards: no invented quotes from real people, game cards say what is invented', () => {
  assert.doesNotMatch(allSrc, /Herc (said|says)|Flash (said|says)|Strauss (said|says)/, 'no invented speech from historical people');
  const gameCards = [...allSrc.matchAll(/kind: 'game', title: '[^']+',\s*body: \[([^\]]+)\]/g)].map((m) => m[1]);
  assert.ok(gameCards.length >= 3);
  gameCards.forEach((b) => assert.match(b, /invented|original|simplif/i));
});

test('every soundtrack plays from a finished composition', () => {
  const c = RC.model.newComp();
  c.patterns.B = JSON.parse(JSON.stringify(c.patterns.A));
  c.song = RC.model.draftSong();
  c.bass = RC.model.bassFromStyle('roots');
  for (const m of RC.missions.list) {
    const src = m.soundtrack(() => c);
    const w = RC.transport.walk(src, Math.min(40, src.length()), 0);
    assert.ok(w.items.length > 4, m.id + ' soundtrack has events');
    assert.ok(w.items.every((x) => Number.isFinite(x.time)), m.id + ' times are finite');
  }
});

test('the built page has no placeholder or unfinished text', () => {
  const page = fs.readFileSync(path.join(root, 'dist', 'riff-city.html'), 'utf8');
  assert.doesNotMatch(page, /TODO|FIXME|lorem ipsum|coming soon|not implemented|\bTBD\b|__RC_BUILD__/i);
  const standalone = fs.readFileSync(path.join(root, 'dist', 'standalone', 'index.html'), 'utf8');
  assert.match(standalone, /^<!doctype html>/);
  const version = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).version;
  assert.ok(page.includes("RC.VERSION = '" + version + "'"), 'page carries the package version ' + version);
  assert.doesNotMatch(page, /<!doctype|<html|<body/i, 'the Artifact page has no document skeleton of its own');
});
