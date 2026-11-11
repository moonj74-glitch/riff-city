// Rules of the Crate Lane investigation "The Song That Came Back".
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadRC, plain } from './load.mjs';
const RC = loadRC();
const K = RC.kase;
const town = (edit) => { const t = RC.model.newTown(); if (edit) edit(t); return t; };
const ALL = ['columbia', 'sun', 'decca', 'smith'];

test('case data and model ids agree', () => {
  const C = RC.model.CASE;
  assert.deepEqual(plain(Object.keys(K.CARDS)), plain(C.CARDS));
  assert.deepEqual(plain(Object.keys(K.EXPLANATIONS)), plain(C.EXPLANATIONS));
  assert.deepEqual(plain(Object.keys(K.HEADLINES)), plain(C.HEADLINES));
  for (const id of C.RECORDINGS) assert.ok(K.CARDS[id].recorded && K.CARDS[id].countText);
});

test('timeline: only recorded order passes, with a pointer to the evidence otherwise', () => {
  assert.equal(K.checkTimeline(town((t) => { t.timeline = ['columbia', 'sun', 'decca']; })).right, true);
  const swapped = K.checkTimeline(town((t) => { t.timeline = ['columbia', 'decca', 'sun']; }));
  assert.equal(swapped.right, false);
  assert.match(swapped.hint, /July comes before September/);
  const late = K.checkTimeline(town((t) => { t.timeline = ['sun', 'columbia', 'decca']; }));
  assert.match(late.hint, /earliest recorded date/);
  assert.match(K.checkTimeline(town((t) => { t.timeline = ['columbia', null, 'decca']; })).hint, /all three/);
});

test('explanations: several accurate statements pass with the right evidence; others get useful correction', () => {
  const ok = (exp, att) => K.checkExplanation(town((t) => { t.evidence = ALL.slice(); t.explanation = exp; t.attached = att; }));
  assert.equal(ok('came-back-in-four', ['columbia', 'sun']).ok, true);
  assert.equal(ok('came-back-in-four', ['columbia', 'sun', 'decca']).ok, true);
  assert.equal(ok('monroe-again', ['sun', 'decca']).ok, true);
  assert.equal(ok('essay-response', ['smith']).ok, true);
  assert.match(ok('came-back-in-four', ['sun']).hint, /waltz in three/);
  assert.match(ok('came-back-in-four', ['columbia', 'sun', 'smith']).hint, /doesn't speak to this statement/);
  const wrote = ok('presley-wrote', ['columbia']);
  assert.equal(wrote.ok, false);
  assert.match(wrote.hint, /Who wrote the song/);
  assert.match(ok('dates-prove-why', ['sun', 'decca']).hint, /not the reasons/);
  assert.match(ok('monroe-first-1954', ['decca']).hint, /Which one was recorded first in 1954/);
});

test('headlines: three accurate viewpoints are accepted, inaccurate ones are corrected', () => {
  for (const id of ['three-arrangements', 'came-back', 'earliest-of-three']) assert.equal(K.checkHeadline(id).ok, true, id);
  assert.match(K.checkHeadline('elvis-wrote').hint, /who wrote the song/);
  assert.match(K.checkHeadline('same-every-time').hint, /how each recording card says the song is counted/);
});

const solved = (edit) => town((t) => {
  t.evidence = ALL.slice(); t.timeline = ['columbia', 'sun', 'decca'];
  t.explanation = 'monroe-again'; t.attached = ['sun', 'decca']; t.headline = 'came-back'; t.featured = 'decca';
  if (edit) edit(t);
});

test('install needs every part; completion is set once and survives rearranging', () => {
  const partial = solved((t) => { t.evidence = ['columbia', 'sun', 'decca']; });
  assert.equal(K.install(partial, 1000), false);
  assert.equal(partial.completedAt, null);
  const t = solved();
  assert.equal(K.readiness(t).ready, true);
  assert.equal(K.install(t, 1000), true);
  assert.equal(t.completedAt, 1000);
  t.headline = 'three-arrangements';
  t.featured = 'columbia';
  assert.equal(K.install(t, 2000), true);
  assert.equal(t.completedAt, 1000, 'rearranging never re-completes');
  assert.deepEqual(plain(t.installed), { headline: 'three-arrangements', featured: 'columbia', explanation: 'monroe-again' });
  t.headline = 'elvis-wrote';
  assert.equal(K.install(t, 3000), false, 'an inaccurate change is not installed');
  assert.equal(t.installed.headline, 'three-arrangements', 'the window keeps the last accurate display');
  assert.equal(K.isComplete(t), true);
});

test('stored town state is validated strictly', () => {
  const r = K.repairTown({
    evidence: ['sun', 'sun', 'bogus', 'columbia'], timeline: ['sun', 'decca', 'columbia'], attached: ['smith'],
    explanation: 'nope', headline: 'came-back', featured: 'smith', installed: { headline: 'elvis-wrote', featured: 'sun', explanation: 'monroe-again' },
    completedAt: -4, extra: 1,
  });
  assert.deepEqual(plain(r.town.evidence), ['sun', 'columbia']);
  assert.deepEqual(plain(r.town.timeline), ['sun', null, 'columbia'], 'only found, unique recordings stay on the timeline');
  assert.deepEqual(plain(r.town.attached), []);
  assert.equal(r.town.explanation, null);
  assert.equal(r.town.headline, 'came-back');
  assert.equal(r.town.featured, null);
  assert.equal(r.town.installed, null, 'an inaccurate installed display is not accepted');
  assert.equal(r.town.completedAt, null);
  assert.ok(r.fixed >= 6);
  const done = K.repairTown({ completedAt: 55 });
  assert.equal(done.town.completedAt, 55);
  assert.ok(done.town.installed, 'a completed case always has a display');
  assert.equal(K.repairTown(undefined).fixed, 0);
});
