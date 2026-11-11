// Rules and saving of the second Crate Lane case, "Counting in Five" (1.5.0, schema 5).
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadRC, plain } from './load.mjs';
const RC = loadRC();
const K = RC.kase2;
const C = RC.model.CASE2;
const cs = (edit) => { const t = RC.model.newCase2(); if (edit) edit(t); return t; };
const ALL = ['istanbul', 'take5', 'chart', 'quartet'];

function memoryStorage() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), _m: m };
}

test('case data and model ids agree; dated cards are in date order', () => {
  assert.deepEqual(plain(Object.keys(K.CARDS)), plain(C.CARDS));
  assert.deepEqual(plain(Object.keys(K.EXPLANATIONS)), plain(C.EXPLANATIONS));
  assert.deepEqual(plain(Object.keys(K.HEADLINES)), plain(C.HEADLINES));
  const years = C.ORDER.map((id) => Number(K.CARDS[id].year));
  assert.deepEqual(years, years.slice().sort((a, b) => a - b));
  for (const id of C.TIMELINE) assert.ok(K.CARDS[id].when, id);
  for (const id of C.CARDS) {
    const c = K.CARDS[id];
    assert.ok(c.title && c.by && c.facts.length && c.notes.length && c.source && c.refs.length, id);
    assert.equal(K.AT[c.where], id, 'each card sits at its own spot');
    assert.ok(K.hint(id));
  }
  assert.deepEqual(Object.keys(K.AT).sort(), Object.keys(RC.kase.AT).sort(), 'same four spots as the first case');
});

test('the facts the case depends on are worded as the sources support', () => {
  assert.equal(K.CARDS.take5.facts.find(([k]) => k === 'Written by')[1], 'Paul Desmond');
  assert.match(K.CARDS.take5.facts.find(([k]) => k === 'Counted')[1], /5\/4.*3 \+ 2/);
  assert.match(K.CARDS.istanbul.facts.find(([k]) => k === 'Counted')[1], /2 \+ 2 \+ 2 \+ 3/);
  assert.match(K.CARDS.chart.facts.find(([k]) => k === 'Highest place')[1], /No\. 25/);
  assert.match(K.CARDS.chart.notes.join(' '), /often described as/, 'the million-seller claim is attributed, not asserted');
  assert.match(K.CARDS.quartet.differ, /22 or 23/, 'the disputed count is shown as disputed');
  const text = JSON.stringify(K.CARDS);
  assert.doesNotMatch(text.replace(/often described as the first jazz single/g, ''), /first ever|first jazz single/i, 'only in its attributed form');
});

test('timeline: only date order passes, with a pointer otherwise', () => {
  assert.equal(K.checkTimeline(cs((t) => { t.timeline = ['istanbul', 'take5', 'chart']; })).right, true);
  assert.match(K.checkTimeline(cs((t) => { t.timeline = ['istanbul', 'chart', 'take5']; })).hint, /1959 comes before 1961/);
  assert.match(K.checkTimeline(cs((t) => { t.timeline = ['take5', 'istanbul', 'chart']; })).hint, /earliest date/);
  assert.match(K.checkTimeline(cs((t) => { t.timeline = ['istanbul', null, 'chart']; })).hint, /all three/);
});

test('statements: each accurate one passes with its evidence; inaccurate ones explain what to check', () => {
  const with_ = (exp, att) => K.checkExplanation(cs((t) => { t.evidence = ALL.slice(); t.explanation = exp; t.attached = att; }));
  for (const [id, e] of Object.entries(K.EXPLANATIONS)) {
    if (e.accurate) {
      assert.ok(e.needs.every((x) => e.allows.includes(x) && C.CARDS.includes(x)), id);
      assert.equal(with_(id, e.needs.slice()).ok, true, id);
      assert.equal(with_(id, []).ok, false, id + ' needs evidence');
      const outside = C.CARDS.find((x) => !e.allows.includes(x));
      if (outside) assert.match(with_(id, e.needs.concat(outside)).hint, /doesn't speak to this statement/, id);
    } else {
      assert.ok(e.fix && e.check.every((x) => C.CARDS.includes(x)), id);
      const r = with_(id, ALL.slice());
      assert.equal(r.ok, false, id);
      assert.equal(r.inaccurate, true, id);
    }
  }
  assert.ok(Object.values(K.EXPLANATIONS).filter((e) => e.accurate).length >= 3, 'several accurate statements');
  assert.match(with_('dates-prove-why', ['istanbul', 'take5']).hint, /order things happened, not the reasons/);
});

test('headlines: accurate ones pass; the others say what to check', () => {
  assert.ok(Object.values(K.HEADLINES).filter((x) => x.ok).length >= 2);
  for (const [id, x] of Object.entries(K.HEADLINES)) {
    const r = K.checkHeadline(id);
    assert.equal(r.ok, x.ok, id);
    if (!x.ok) assert.ok(r.hint && x.check.every((c) => C.CARDS.includes(c)), id);
  }
});

test('solving: readiness, install once, rearranging keeps the first completion time', () => {
  const t = cs();
  assert.equal(K.readiness(t).ready, false);
  assert.equal(K.install(t, 10), false);
  t.evidence = ALL.slice();
  t.timeline = C.ORDER.slice();
  t.explanation = 'stood-by-wright';
  t.attached = ['quartet'];
  t.headline = 'one-quartet';
  t.featured = 'quartet';
  assert.equal(K.readiness(t).ready, true);
  assert.equal(K.install(t, 100), true);
  assert.equal(t.completedAt, 100);
  assert.equal(t.shown, true);
  assert.equal(K.isComplete(t), true);
  t.headline = 'counting-five';
  t.featured = 'take5';
  assert.equal(K.install(t, 200), true);
  assert.equal(t.completedAt, 100);
  assert.deepEqual(plain(t.installed), { headline: 'counting-five', featured: 'take5', explanation: 'stood-by-wright' });
  t.headline = 'brubeck-topped';
  assert.equal(K.install(t, 300), false, 'an inaccurate headline never goes in the window');
});

test('repair: a solved case round-trips; junk is counted; it cannot be open before the first case', () => {
  const t = cs((x) => { x.opened = true; x.talked = ['sam']; x.evidence = ALL.slice(); x.timeline = C.ORDER.slice(); x.explanation = 'hit-later'; x.attached = ['take5', 'chart']; x.headline = 'five-and-a-hit'; x.featured = 'chart'; });
  K.install(t, 50);
  const back = K.repair(JSON.parse(JSON.stringify(t)), true);
  assert.equal(back.fixed, 0);
  assert.deepEqual(plain(back.cs), plain(t));
  const before = K.repair(JSON.parse(JSON.stringify(t)), false);
  assert.ok(before.fixed > 0);
  assert.deepEqual(plain(before.cs), plain(RC.model.newCase2()));
  const junk = K.repair({ opened: 'yes', evidence: ['take5', 'take5', 'elvis'], timeline: ['chart', 'quartet', null], featured: 'nobody', installed: { headline: 'always-four', featured: 'take5', explanation: 'desmond-wrote' }, shown: true, extra: 1 }, true);
  assert.ok(junk.fixed >= 7);
  assert.deepEqual(plain(junk.cs.evidence), ['take5']);
  assert.deepEqual(plain(junk.cs.timeline), [null, null, null], 'cards not found, and the quartet card is not dated');
  assert.equal(junk.cs.installed, null);
  assert.equal(junk.cs.shown, false);
  assert.equal(junk.cs.opened, true, 'found evidence means the case was opened');
  assert.deepEqual(plain(K.repair(undefined, true)), { cs: plain(RC.model.newCase2()), fixed: 0 });
});

test('storage: a 1.4 save (schema 4) is archived exactly, then updated; the second case is saved and restored', () => {
  const ls = memoryStorage();
  const R = loadRC({ localStorage: ls });
  const old = R.model.newState();
  delete old.case2;
  old.schema = 4; old.version = '1.4.2';
  old.progress.done.block = 1;
  old.town = R.kase.repairTown({ evidence: ['columbia', 'sun', 'decca', 'smith'], installed: { headline: 'came-back', featured: 'sun', explanation: 'came-back-in-four' }, completedAt: 7 }).town;
  const text = JSON.stringify(old);
  ls.setItem('riffcity.save.v2', text);
  ls.setItem('riffcity.v2.started', '1');
  const st = R.store.load();
  assert.equal(R.store.mode, 'normal');
  assert.match(R.store.notice, /updated for Riff City 1\.\d+\.\d+/);
  const arch = JSON.parse(ls.getItem('riffcity.migration.v2'));
  assert.equal(arch[arch.length - 1].kind, 'schema4');
  assert.equal(arch[arch.length - 1].main, text);
  assert.equal(ls.getItem('riffcity.save.v2'), text, 'nothing rewritten by loading');
  assert.equal(R.kase.isComplete(st.town), true);
  assert.deepEqual(plain(st.case2), plain(R.model.newCase2()));
  st.case2.opened = true;
  st.case2.evidence = ['take5', 'istanbul'];
  assert.equal(R.store.save(st), true);
  assert.equal(JSON.parse(ls.getItem('riffcity.save.v2')).schema, 5);
  const R2 = loadRC({ localStorage: ls });
  const again = R2.store.load();
  assert.equal(R2.store.notice, '');
  assert.deepEqual(plain(again.case2.evidence), ['take5', 'istanbul']);
  assert.equal(R2.store.importText(R2.store.exportCode(again)).state.case2.opened, true);
  // A schema 4 save never carries a second case: if one is there, it is counted and dropped.
  const odd = JSON.parse(text);
  odd.case2 = { opened: true };
  assert.ok(R2.store.importText('RIFFCITY2:' + Buffer.from(JSON.stringify(odd)).toString('base64')).fixed > 0);
});
