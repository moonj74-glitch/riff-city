// Riff Arcade: every level starts unsolved, accepts valid solutions (several where the
// goal allows), rejects near misses with a useful hint, and saved progress is validated.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadRC, plain } from './load.mjs';

const RC = loadRC();
const A = RC.arcade;
const allMet = (items) => items.length > 0 && items.every((x) => x.met);
const pat = (rows, len) => A.pattern(rows, len);
const failing = (items) => plain(items.filter((x) => !x.met).map((x) => x.id));

test('every level is well formed and no level starts already solved', () => {
  assert.equal(A.LEVELS.length, 48);
  const ids = new Set();
  A.LEVELS.forEach((lv) => {
    assert.ok(!ids.has(lv.id), 'unique id ' + lv.id); ids.add(lv.id);
    assert.ok(A.cabinet(lv.cab), 'known cabinet for ' + lv.id);
    assert.ok(lv.title && lv.teach && lv.teach.length > 40, 'title and teaching text for ' + lv.id);
    if (lv.kind === 'quiz') {
      assert.ok(lv.quiz.length >= 3);
      lv.quiz.forEach((q) => assert.ok(lv.options.some(([id]) => id === A.answer(lv, q)), lv.id + ' answer is an option'));
    } else {
      const items = lv.check(lv.start());
      assert.equal(allMet(items), false, lv.id + ' must not start solved');
      items.filter((x) => !x.met).forEach((x) => assert.ok(x.hint, lv.id + '/' + x.id + ' has a hint'));
    }
  });
  A.CABINETS.forEach((c) => assert.ok(RC.model.MISSIONS.includes(c.unlock)));
  assert.ok(A.CABINETS.every((c) => A.LEVELS.some((l) => l.cab === c.id)), 'no empty cabinet');
});

test('Beat Machine: valid grooves pass, near misses get pointed hints', () => {
  const ff = A.byId['four-floor'];
  assert.ok(allMet(ff.check(pat({ kick: [0, 4, 8, 12], hat: [2, 6, 10, 14] }))));
  assert.ok(allMet(ff.check(pat({ kick: [0, 4, 8, 12], hat: [2, 6, 10, 14], clap: [4, 12] }))), 'extra claps are fine');
  const miss = ff.check(pat({ kick: [0, 4, 12], hat: [2, 6, 10, 14, 8] }));
  assert.deepEqual(failing(miss), ['kick', 'between']);
  assert.match(miss[0].hint, /beat 3/);

  const ht = A.byId['half-time'];
  assert.ok(allMet(ht.check(pat({ kick: [0], snare: [8] }))));
  assert.ok(allMet(ht.check(pat({ kick: [0, 3], clap: [8], hat: [0, 4, 8, 12] }))), 'clap works too');
  assert.deepEqual(failing(ht.check(pat({ kick: [0], snare: [8, 12] }))), ['not24']);

  const sx = A.byId.sixteenths;
  const all16 = Array.from({ length: 16 }, (_, i) => i);
  assert.ok(allMet(sx.check(pat({ kick: [0], snare: [4, 12], hat: all16 }))));
  assert.deepEqual(failing(sx.check(pat({ kick: [0], snare: [4, 12], hat: all16.slice(0, 15) }))), ['hat16']);

  const cc = A.byId['copy-cat'];
  assert.ok(allMet(cc.check(pat(A.COPY_TARGET))));
  const wrong = cc.check(pat({ kick: [0, 8], snare: [4, 12, 14], hat: A.COPY_TARGET.hat }));
  assert.deepEqual(failing(wrong), ['kick', 'snare']);
  assert.match(wrong[0].hint, /1 missing/);
  assert.match(wrong[1].hint, /1 extra/);
});

test('Melody Maze: steps, leaps that turn back, and mirror answers', () => {
  const sw = A.byId.stairway;
  assert.ok(allMet(sw.check([64, 65, 67, 65, 64, 62, 60, null])));
  assert.ok(allMet(sw.check([72, 71, 69, 69, 67, 69, 71, 72])), 'repeats and a high C are fine');
  const leap = sw.check([60, 64, 65, 64, 62, 60, null, 'r']);
  assert.deepEqual(failing(leap), ['steps']);
  assert.match(leap[1].hint, /C to E is a leap/);
  assert.deepEqual(failing(sw.check([60, 62, 64, 65, 67, 69, null, null])), ['home']);

  const bl = A.byId['big-leap'];
  assert.ok(allMet(bl.check([60, 67, 65, 64, 62, 60, null, 'r'])), 'C up to G, then step down');
  assert.ok(allMet(bl.check([72, 64, 65, 64, 62, 60, null, null])), 'C down to E, then up');
  assert.deepEqual(failing(bl.check([60, 67, 69, 67, 64, 60, null, null])), ['turn']);
  assert.deepEqual(failing(bl.check([60, 62, 64, 62, 60, null, null, null])), ['leap', 'turn']);

  const mi = A.byId.mirror;
  // Call: C D E G (rest) F E -> up up up down down.
  assert.ok(allMet(mi.check([72, 71, 69, 65, null, 67, 69, 'r'])));
  assert.ok(allMet(mi.check([67, 65, 64, 60, 62, 64, null, null])), 'any mirror with the right directions');
  const off = mi.check([72, 71, 72, 65, 67, 69, null, null]);
  assert.deepEqual(failing(off), ['mirror']);
  assert.match(off[1].hint, /Move 2 should go down/);
  assert.deepEqual(failing(mi.check([72, 71, 69, 65, 67, null, null, null])), ['count', 'mirror'], 'one note short');
});

test('Chord Lab: progressions and a busy bass line', () => {
  const mm = A.byId['minor-mood'];
  assert.ok(allMet(mm.check(['C', 'Am', 'F', 'C'])));
  assert.ok(allMet(mm.check(['C', 'Em', 'Dm', 'C'])));
  assert.deepEqual(failing(mm.check(['C', 'F', 'G', 'C'])), ['minor']);
  assert.deepEqual(failing(mm.check(['C', 'Am', 'Am', 'C'])), ['three']);
  const ch = A.byId['coming-home'];
  assert.ok(allMet(ch.check(['C', 'F', 'G', 'C'])));
  assert.deepEqual(failing(ch.check(['C', 'F', 'C', 'G'])), ['g', 'c']);
  const bb = A.byId['busy-bass'];
  const busy = ['R', 'R', '5', '8', 'R', null, '5', '3'];
  assert.ok(allMet(bb.check([busy, busy, busy, busy])));
  const thin = ['R', null, null, null, '5', null, null, null];
  assert.deepEqual(failing(bb.check([busy, thin, busy, busy])), ['four']);
  assert.deepEqual(failing(bb.check([busy, ['5', 'R', 'R', 'R', null, null, null, null], busy, busy])), ['roots']);
});

test('Meter Mixer: 3/4 grid, the push, and the meter quiz answers', () => {
  const op = A.byId['oom-pah-pah'];
  assert.ok(allMet(op.check(pat({ kick: [0], clap: [4, 8] }, 12))));
  assert.ok(allMet(op.check(pat({ kick: [0], snare: [4], clap: [8], hat: [0, 4, 8] }, 12))));
  assert.deepEqual(failing(op.check(pat({ kick: [0, 8], clap: [4, 8] }, 12))), ['only']);
  const pu = A.byId['the-push'];
  assert.ok(allMet(pu.check(pat({ kick: [0, 6], snare: [4, 12], hat: [0, 2, 4, 6, 8, 10, 12, 14] }))));
  assert.deepEqual(failing(pu.check(pat({ kick: [0, 6, 8], snare: [4, 12] }))), ['empty']);
  const tf = A.byId['threes-fours'];
  tf.quiz.forEach((q) => assert.equal(A.answer(tf, q), String(q.meter), q.id));
  assert.ok(tf.quiz.some((q) => q.meter === 3) && tf.quiz.some((q) => q.meter === 4));
});

test('Sound Check and Encore', () => {
  const ns = A.byId['name-that-sound'];
  ns.quiz.forEach((q) => { assert.equal(A.answer(ns, q), q.answer); assert.equal(q.play.voice || q.play.inst, q.answer, q.id); });
  assert.deepEqual([...new Set(ns.quiz.map((q) => q.answer))].sort(), ['bell', 'hat', 'kick', 'snare']);
  const mx = A.byId['mix-ears'];
  mx.quiz.filter((q) => q.type === 'dyn').forEach((q) => {
    const rank = { p: 0, mf: 1, f: 2 };
    assert.equal(A.answer(mx, q), rank[q.a] > rank[q.b] ? 'a' : 'b', 'the louder one is the answer');
  });
  mx.quiz.filter((q) => q.type === 'tex').forEach((q) => assert.equal(A.answer(mx, q), q.a.length > q.b.length ? 'a' : 'b'));
  const rx = A.byId.remix;
  assert.ok(allMet(rx.check(['A', 'B', 'A', 'B', 'B', 'A', 'B', 'A'])));
  assert.ok(allMet(rx.check(['A', 'A', 'B', 'B', 'A', 'B', 'B', 'A'])));
  assert.deepEqual(failing(rx.check(['A', 'B', 'B', 'B', 'A', 'B', 'A', 'A'])), ['runs']);
  assert.deepEqual(failing(rx.check(['A', 'B', 'A', 'B', 'A', 'A', 'B', 'B'])), ['ends', 'b3'].filter((x) => x !== 'b3'));
  const fg = A.byId['full-groove'];
  assert.ok(allMet(fg.check(pat({ kick: [0, 6], snare: [4, 12], hat: [0, 2, 4, 6, 8, 10, 12], open: [14] }))));
  assert.ok(allMet(fg.check(pat({ kick: [0, 6, 10], clap: [4, 12], hat: [0, 2, 4, 6, 8, 10, 12, 14], open: [14] }))));
  assert.deepEqual(failing(fg.check(pat({ kick: [0, 6], snare: [4, 12], hat: [0, 2, 4, 6, 8, 10, 12, 14] }))), ['open']);
});

test('completion is recorded once; cabinets open with missions; free play from the start; saved progress is validated', () => {
  const st = RC.model.newState();
  assert.equal(A.isOpen(st, A.byId['four-floor']), true, 'free play');
  assert.equal(A.isOpen(st, A.byId['half-time']), false);
  assert.ok(A.FREE.length >= 4 && A.FREE.length <= 8, 'a handful of free levels');
  st.progress.done.block = 1;
  assert.equal(A.isOpen(st, A.byId['half-time']), true);
  assert.equal(A.isOpen(st, A.byId.stairway), false);
  assert.equal(A.complete(st.arcade, 'four-floor', 100), true);
  assert.equal(A.complete(st.arcade, 'four-floor', 200), false);
  assert.equal(st.arcade.done['four-floor'], 100, 'first time kept');
  assert.equal(A.complete(st.arcade, 'not-a-level', 1), false);
  assert.equal(A.doneCount(st.arcade), 1);
  assert.deepEqual(plain(A.repair(undefined)), { arcade: { done: {}, ear: {} }, fixed: 0 });
  const r = A.repair({ done: { 'four-floor': 5, 'a-newer-level': 6, stairway: 'yesterday', mirror: -1, 'Bad Id!': 3 }, extra: true });
  assert.deepEqual(plain(r.arcade), { done: { 'four-floor': 5, 'a-newer-level': 6 }, ear: {} }, 'a level from a newer version is kept');
  assert.equal(r.fixed, 4);
  assert.equal(A.doneCount(r.arcade), 1, 'but only known levels are counted');
  assert.equal(A.repair([1, 2]).fixed, 1);
});

test('by ear: only listening levels, only after a clear, recorded once, validated on load', () => {
  const a = A.newArcade();
  assert.equal(A.completeEar(a, 'copy-cat', 5), false, 'not cleared yet');
  A.complete(a, 'copy-cat', 4);
  assert.equal(A.completeEar(a, 'copy-cat', 5), true);
  assert.equal(A.completeEar(a, 'copy-cat', 6), false, 'once');
  A.complete(a, 'four-floor', 7);
  assert.equal(A.completeEar(a, 'four-floor', 8), false, 'building a beat is not a listening level');
  assert.equal(A.earCount(a), 1);
  const listening = A.LEVELS.filter((l) => l.ear).map((l) => l.id);
  assert.ok(listening.every((id) => A.byId[id].kind === 'quiz' || A.byId[id].copy), 'ear levels are quizzes or copy levels');
  assert.ok(!listening.includes('name-note') && !listening.includes('step-leap') && !listening.includes('count-beats'), 'reading levels are not ear levels');
  const r = A.repair({ done: { 'copy-cat': 4 }, ear: { 'copy-cat': 5, 'threes-fours': 6, 'four-floor': 7, ghost: 8 } });
  assert.deepEqual(plain(r.arcade.ear), { 'copy-cat': 5 });
  assert.equal(r.fixed, 3);
});

// ---------- Levels added in 1.3 ----------
test('1.3 grid levels: rests, fills, off-beats and the harder copy', () => {
  const rs = A.byId['rest-stop'];
  assert.ok(allMet(rs.check(pat({ kick: [0], snare: [4, 12], hat: [0, 2, 4, 6, 10, 12, 14] }))));
  const noisy = rs.check(pat({ kick: [0, 8], snare: [4, 12], hat: [0, 2, 4, 6, 8, 10] }));
  assert.deepEqual(failing(noisy), ['rest']);
  assert.match(noisy[2].hint, /kick and hi-hat off beat 3/);
  assert.deepEqual(failing(rs.check(pat({ kick: [0], snare: [4, 12], hat: [0, 2] }))), ['busy']);
  const df = A.byId['drum-fill'];
  assert.ok(allMet(df.check(pat({ kick: [0, 8], snare: [4, 12, 13, 14, 15], hat: [0, 2, 4, 6, 8, 10] }))));
  const half = df.check(pat({ kick: [0], snare: [4, 12, 14] }));
  assert.deepEqual(failing(half), ['fill']);
  assert.match(half[2].hint, /"4 e" and "4 a"/);
  const ob = A.byId.offbeat;
  assert.ok(allMet(ob.check(pat({ kick: [0, 2, 4, 6], clap: [1, 3, 5, 7] }, 8))));
  assert.deepEqual(failing(ob.check(pat({ kick: [0, 2, 4, 6], clap: [1, 2, 3, 5, 7] }, 8))), ['off']);
  const cp = A.byId['copy-cat-pro'];
  assert.ok(allMet(cp.check(pat(A.COPY_PRO))));
  assert.deepEqual(failing(cp.check(pat(Object.assign({}, A.COPY_PRO, { open: [] })))), ['open']);
});

test('1.3 melody levels: the scale and the sequence', () => {
  const sc = A.byId['scale-climb'];
  assert.ok(allMet(sc.check([60, 62, 64, 65, 67, 69, 71, 72])));
  const skip = sc.check([60, 62, 64, 67, 69, 71, 72, null]);
  assert.deepEqual(failing(skip), ['eight', 'steps']);
  assert.match(skip[2].hint, /After E comes F/);
  assert.deepEqual(failing(sc.check([62, 64, 65, 67, 69, 71, 72, 74])), ['low', 'high']);
  const sq = A.byId.sequence;
  assert.ok(allMet(sq.check([64, 65, 67, 'r', 65, 67, 69, 'r'])));
  assert.ok(allMet(sq.check([64, 65, 67, 65, 67, 69, null, null])), 'rhythm is free');
  assert.deepEqual(failing(sq.check([62, 64, 65, 'r', 64, 65, 67, 'r'])), ['g1']);
  assert.deepEqual(failing(sq.check([64, 65, 67, 'r', 67, 69, 71, 'r'])), ['g2']);
  assert.deepEqual(failing(sq.check([64, 67, 69, 'r', 65, 67, 69, 'r'])), ['shape']);
});

test('1.3 chord levels: triads anywhere on the keyboard, wrong notes named', () => {
  const bf = A.byId['build-f'];
  assert.ok(allMet(bf.check([53, 57, 60])));
  assert.ok(allMet(bf.check([60, 65, 69])), 'an inversion is still F major');
  assert.match(bf.check([53, 57, 59]).find((x) => !x.met).hint, /Missing: C.*Not in this chord: B/);
  const dm = A.byId['build-dm'];
  assert.ok(allMet(dm.check([62, 65, 69])));
  assert.equal(allMet(dm.check([62, 66, 69])), false, 'D major is not D minor');
});

test('1.3 quizzes: every answer agrees with the music and the pictures', () => {
  const T = RC.theory;
  const dir = (a, b) => Math.sign(b - a);
  A.byId['up-or-down'].quiz.forEach((q) => {
    const d = q.notes.slice(1).map((m, i) => dir(q.notes[i], m));
    const first = d[0];
    const turns = d.some((x) => x !== first);
    const want = !turns ? (first > 0 ? 'up' : 'down') : first > 0 ? 'updown' : 'downup';
    assert.equal(q.answer, want, q.id);
  });
  A.byId['name-note'].quiz.forEach((q) => assert.equal(q.answer, T.letter(q.midi), q.id));
  A.byId['high-low'].quiz.forEach((q) => assert.equal(q.answer, q.notes[1] > q.notes[0] ? 'higher' : q.notes[1] < q.notes[0] ? 'lower' : 'same', q.id));
  A.byId['step-leap'].quiz.forEach((q) => assert.equal(q.answer, T.letterDistance(q.notes[0], q.notes[1]) === 1 ? 'step' : 'leap', q.id));
  const mm = A.byId['major-minor'];
  mm.quiz.forEach((q) => assert.equal(A.answer(mm, q), RC.theory.chordPcs(q.chord)[1] - RC.theory.chordPcs(q.chord)[0] === 4 || RC.theory.chordPcs(q.chord)[1] - RC.theory.chordPcs(q.chord)[0] === -8 ? 'major' : 'minor', q.chord));
  A.byId['tempo-check'].quiz.forEach((q) => assert.equal(q.answer, q.a > q.b ? 'a' : 'b', q.id));
  const wp = A.byId['whos-playing'];
  wp.quiz.forEach((q) => { assert.equal(q.answer, q.play.inst); assert.ok(wp.options.some(([id]) => id === q.answer)); });
  ['up-or-down', 'name-note', 'high-low', 'step-leap', 'major-minor', 'tempo-check', 'whos-playing', 'threes-fours', 'name-that-sound', 'mix-ears']
    .forEach((id) => assert.ok(A.byId[id].qtype, id + ' has a quiz type'));
});

test('1.3 arrangement and rewards', () => {
  const be = A.byId['build-energy'];
  assert.ok(allMet(be.check(['A', 'A', 'B', 'A', 'B', 'B', 'A', 'B'])));
  assert.ok(allMet(be.check(['A', 'A', 'A', 'A', 'B', 'B', 'B', 'B'])));
  assert.deepEqual(failing(be.check(['A', 'B', 'B', 'A', 'B', 'B', 'B', 'B'])), ['calm']);
  assert.deepEqual(failing(be.check(['A', 'A', 'A', 'A', 'B', 'A', 'B', 'A'])), ['busy', 'end']);
  assert.deepEqual(plain(A.REWARDS.map((r) => [r.at, r.accessory])), [[6, 'visor'], [20, 'gold-phones'], [39, 'neon-shades']]);
  assert.ok(A.REWARDS.every((r) => r.at <= A.LEVELS.length));
  assert.ok(A.CABINETS.find((c) => c.id === 'reader').unlock === 'rooftop');
});

// ---------- Rhythm Reader (1.4) ----------
test('rhythm notation: durations add up, note starts land on the right grid steps', () => {
  assert.deepEqual(plain(A.rhythmSteps(['q', 'q', 'qr', 'q'])), [0, 4, 12]);
  assert.deepEqual(plain(A.rhythmSteps(['h', 'e', 'e', 'q'])), [0, 8, 10, 12]);
  assert.deepEqual(plain(A.rhythmSteps(['er', 'e', 'q', 'er', 'e', 'q'])), [2, 4, 10, 12]);
  ['read-quarters', 'read-eighths', 'read-half', 'read-rests'].forEach((id) => {
    const lv = A.byId[id];
    assert.equal(A.rhythmBeats(lv.notation), 4, id + ' is one full bar of 4/4');
    assert.ok(allMet(lv.check(pat({ kick: A.rhythmSteps(lv.notation) }))), id + ' solved by reading');
    const steps = A.rhythmSteps(lv.notation);
    const shifted = lv.check(pat({ kick: steps.map((s) => (s + 1) % 16) }));
    assert.deepEqual(failing(shifted), ['notes', 'rests'], id + ' rejects a shifted rhythm');
  });
  const half = A.byId['read-half'].check(pat({ kick: [0, 4, 8, 10, 12] }));
  assert.deepEqual(failing(half), ['rests']);
  assert.match(half[1].hint, /beat 2/, 'a kick inside the half note is named');
});

test('rhythm quizzes: every choice is a full bar, choices differ, and the counts are right', () => {
  A.byId['which-rhythm'].quiz.forEach((q) => {
    q.options.forEach((tk) => assert.equal(A.rhythmBeats(tk), 4, q.id));
    const keys = q.options.map((tk) => A.rhythmSteps(tk).join(','));
    assert.equal(new Set(keys).size, 3, q.id + ' choices sound different');
  });
  A.byId['count-beats'].quiz.forEach((q) => assert.equal(Number(q.answer), A.rhythmBeats(q.tokens), q.id));
  assert.equal(A.CABINETS.length, 8);
});

// ---------- 1.4.2 ----------
test('replays ask a different selection and order from a larger pool, never repeating within a play', () => {
  let seed = 1;
  const rand = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
  A.LEVELS.filter((l) => l.kind === 'quiz').forEach((lv) => {
    assert.ok(lv.quiz.length >= 6, lv.id + ' has a pool of at least 6');
    const seen = new Set();
    for (let k = 0; k < 12; k++) {
      const asked = A.pickQuiz(lv, rand);
      assert.equal(asked.length, A.ASK);
      assert.equal(new Set(asked.map((q) => q.id)).size, A.ASK, 'no repeats within a play');
      seen.add(asked.map((q) => q.id).join(','));
    }
    assert.ok(seen.size > 6, lv.id + ' replays differ: ' + seen.size);
  });
});

test('"How Many Beats?" groups are 2 to 5 beats and every count is one of the choices', () => {
  const cb = A.byId['count-beats'];
  const beats = cb.quiz.map((q) => A.rhythmBeats(q.tokens));
  assert.ok(beats.some((b) => b !== 4), 'not every group is a 4/4 bar');
  cb.quiz.forEach((q) => assert.ok(cb.options.some(([id]) => id === q.answer)));
});

// ---------- 1.8 ----------
test('1.8 meters: 6/8 and 7/8 grids count pulses in their groups', () => {
  const six = A.byId['two-big-beats'];
  assert.deepEqual(plain([six.steps, six.perBeat, six.groups, six.meter]), [6, 2, [3, 3], '6/8']);
  assert.ok(allMet(six.check(pat({ kick: [0, 3], hat: [0, 1, 2, 3, 4, 5] }, 6))));
  assert.ok(allMet(six.check(pat({ kick: [0, 3], hat: [0, 1, 2, 3, 4, 5], clap: [3] }, 6))), 'extra clap is fine');
  const miss6 = six.check(pat({ kick: [0, 2], hat: [0, 1, 2, 3, 4] }, 6));
  assert.deepEqual(failing(miss6), ['starts', 'only', 'hats']);
  assert.match(miss6[0].hint, /pulse 4/);
  assert.match(miss6[1].hint, /pulse 3/);
  assert.match(miss6[2].hint, /pulse 6/);

  const seven = A.byId['two-two-three'];
  assert.deepEqual(plain([seven.steps, seven.groups, seven.meter]), [7, [2, 2, 3], '7/8']);
  assert.equal(seven.groups.reduce((a, b) => a + b), seven.steps, 'groups fill the bar');
  assert.ok(allMet(seven.check(pat({ kick: [0, 2, 4], hat: [0, 1, 2, 3, 4, 5, 6] }, 7))));
  assert.deepEqual(failing(seven.check(pat({ kick: [0, 3, 4], hat: [0, 1, 2, 3, 4, 5, 6] }, 7))), ['starts', 'only'], 'kick on 3+4+... grouping is wrong here');

  const g6 = A.byId['six-eight-groove'];
  assert.ok(allMet(g6.check(pat({ kick: [0], snare: [3], hat: [0, 3] }, 6))));
  assert.ok(allMet(g6.check(pat({ kick: [0, 5], clap: [3, 4] }, 6))), 'any two extra sounds');
  assert.deepEqual(failing(g6.check(pat({ kick: [0], snare: [3], hat: [1] }, 6))), ['more']);
  assert.deepEqual(failing(g6.check(pat({ kick: [0], snare: [2], hat: [1, 4] }, 6))), ['four']);

  const g7 = A.byId['seven-eight-groove'];
  assert.ok(allMet(g7.check(pat({ kick: [0, 2], clap: [4], hat: [6] }, 7))));
  assert.deepEqual(failing(g7.check(pat({ kick: [2], clap: [4], hat: [6, 1] }, 7))), ['one']);
});

test('1.8 "Twos or Threes?": every question is 3/4 or 6/8 and the pool is balanced', () => {
  const lv = A.byId['twos-or-threes'];
  const metres = lv.quiz.map((q) => A.answer(lv, q));
  assert.ok(metres.every((m) => m === '3/4' || m === '6/8'));
  assert.equal(metres.filter((m) => m === '6/8').length, metres.length / 2);
});

test('1.8 keys: G, D and A minor triads; D needs F sharp; home quiz ends on the named key', () => {
  const T = RC.theory;
  assert.ok(allMet(A.byId['build-g'].check([55, 59, 62])));
  assert.ok(allMet(A.byId['build-g'].check([59, 62, 67])), 'any inversion or octave');
  const d = A.byId['build-d'];
  assert.ok(allMet(d.check([50, 54, 57])));
  const natural = d.check([50, 53, 57]);
  assert.deepEqual(failing(natural), ['spell']);
  assert.match(natural[1].hint, /Missing: F#.*Not in this chord: F/);
  assert.ok(allMet(A.byId['build-am'].check([57, 60, 64])));
  assert.equal(T.identifyTriad([50, 54, 57]), 'D');
  assert.ok(!T.CHORD_ORDER.includes('D'), 'the Rig stays in C');
  const hq = A.byId['find-home'];
  hq.quiz.forEach((q) => {
    const end = { a: q.a[3], b: q.b[3] };
    assert.equal(end[q.answer], q.home, q.id + ' answer ends on home');
    assert.notEqual(end[q.answer === 'a' ? 'b' : 'a'], q.home, q.id + ' other version does not');
    [...q.a, ...q.b].forEach((c) => assert.ok(T.CHORDS[c], q.id + ' knows ' + c));
  });
});

test('1.8: neon shades stay at the 39 levels that existed before, so new levels never re-lock them', () => {
  assert.equal(A.REWARDS[A.REWARDS.length - 1].at, 39);
  assert.equal(RC.ui ? RC.ui.ACCESSORIES.find((a) => a.id === 'neon-shades').unlockArcade : 39, 39);
});
