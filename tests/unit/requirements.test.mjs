import test from 'node:test';
import assert from 'node:assert/strict';
import { loadRC, plain } from './load.mjs';
const RC = loadRC();
const { req, model: M } = RC;
const met = (items) => req.allMet(items);
const pat = (rows) => { const p = M.emptyPattern(); for (const [k, on] of Object.entries(rows)) p[k] = M.row(on); return p; };

test('starter groove does not already satisfy the lessons', () => {
  const p = M.starterPattern();
  assert.equal(met(req.subdivision(p)), false);
  assert.equal(met(req.backbeat(p)), false);
});

test('subdivision needs hats on every beat and every and; extra 16ths are fine', () => {
  assert.equal(met(req.subdivision(pat({ hat: [0, 2, 4, 6, 8, 10, 12, 14] }))), true);
  assert.equal(met(req.subdivision(pat({ hat: [0, 1, 2, 3, 4, 6, 8, 10, 12, 14, 15] }))), true);
  const r = req.subdivision(pat({ hat: [0, 2, 4, 8, 10, 12] }));
  assert.equal(met(r), false);
  assert.match(r[1].hint, /"2 and"/);
  assert.match(r[1].hint, /"4 and"/);
});

test('backbeat accepts snare, clap, both, and ghost notes; rejects 1 or 3', () => {
  assert.equal(met(req.backbeat(pat({ snare: [4, 12] }))), true);
  assert.equal(met(req.backbeat(pat({ clap: [4, 12] }))), true);
  assert.equal(met(req.backbeat(pat({ snare: [4], clap: [12] }))), true);
  assert.equal(met(req.backbeat(pat({ snare: [4, 7, 12, 15] }))), true);
  assert.equal(met(req.backbeat(pat({ snare: [0, 4, 8, 12] }))), false);
  assert.equal(met(req.backbeat(pat({ snare: [4] }))), false);
  assert.equal(met(req.backbeat(pat({ snare: [5, 13] }))), false);
});

test('variation keeps the backbeat and changes kick or hat', () => {
  const a = pat({ kick: [0, 7, 10], snare: [4, 12], hat: [0, 2, 4, 6, 8, 10, 12, 14] });
  const same = JSON.parse(JSON.stringify(a));
  assert.equal(met(req.variation(a, same)), false);
  const b1 = pat({ kick: [0, 3, 8, 10], snare: [4, 12], hat: [0, 2, 4, 6, 8, 10, 12, 14] });
  assert.equal(met(req.variation(a, b1)), true);
  const b2 = pat({ kick: [0, 7, 10], clap: [4, 12], hat: [0, 1, 2, 3, 4, 6, 8, 10, 12, 14] });
  assert.equal(met(req.variation(a, b2)), true, 'clap backbeat plus hat change is valid');
  const b3 = pat({ kick: [0, 3, 8, 10], snare: [4], hat: [0, 2, 4, 6, 8, 10, 12, 14] });
  assert.equal(met(req.variation(a, b3)), false, 'losing beat 4 fails');
  const b4 = pat({ kick: [0, 7, 10, 14], snare: [4, 12], hat: [0, 2, 4, 6, 8, 10, 12, 14] });
  assert.equal(req.variation(a, b4)[1].met, false, 'a single changed step is not enough');
});

test('arrangement needs 4+ bars using both patterns, any order', () => {
  assert.equal(met(req.arrangement(['A', 'A', 'A', 'B'])), true);
  assert.equal(met(req.arrangement(['B', 'A', 'B', 'A', 'A', 'B'])), true);
  assert.equal(met(req.arrangement(['A', 'A', 'A', 'A'])), false);
  assert.equal(met(req.arrangement(['A', 'B', 'A'])), false);
});

test('call and response rules accept different valid answers', () => {
  const call = M.CALL;
  assert.equal(met(req.response(call, [64, 67, 72, null, 69, 67, 60, null])), true);
  assert.equal(met(req.response(call, [64, 67, null, 65, 64, null, 60, 'r'])), true);
  assert.equal(met(req.response(call, call.slice())), false, 'copying the call ends on the same note');
  assert.equal(req.response(call, [64, 67, 69, 67, 64, 62, null, null])[3].met, false);
  assert.equal(req.response(call, [60, 62, 64, 65, 67, 69, 71, 72])[1].met, false, 'must start like the call');
  assert.equal(req.response(call, [64, 65, 64, 65, 64, 65, 64, 65])[1].met, false);
  assert.equal(req.response(call, [64, 67, 69, 71, 72, null, null, null])[2].met, true, 'E to G is a leap');
});

test('bass lock, triads, progression and bass roots', () => {
  const kick = M.row([0, 7, 10]);
  assert.equal(met(req.bassLock(M.row([0, 7, 12]), kick)), true);
  assert.equal(met(req.bassLock(M.row([0, 4, 12]), kick)), true, 'beat 1 shares a kick');
  assert.equal(met(req.bassLock(M.row([2, 6, 12]), kick)), false);
  assert.equal(met(req.triad([60, 64, 67], 'C')), true);
  assert.equal(met(req.triad([64, 67, 72], 'C')), true, 'inversions count');
  assert.equal(met(req.triad([60, 63, 67], 'C')), false);
  assert.equal(met(req.triad([57, 60, 64, 69], 'Am')), true, 'doubling the root is still three different notes');
  assert.equal(met(req.progression(['C', 'F', 'G', 'C'])), true);
  assert.equal(met(req.progression(['C', 'Am', 'F', 'C'])), true);
  assert.equal(met(req.progression(['C', 'G', 'G', 'C'])), false);
  assert.equal(met(req.progression(['F', 'G', 'Am', 'C'])), false);
  const prog = ['C', 'F', 'G', 'C'];
  assert.equal(met(req.bassRoots(M.bassFromStyle('rootFifth'), prog)), true);
  assert.equal(met(req.bassRoots(M.bassFromStyle('octaves'), prog)), true);
  const bad = M.bassFromStyle('roots');
  bad[2][0] = '5';
  assert.equal(met(req.bassRoots(bad, prog)), false);
});

test('waltz and syncopation', () => {
  assert.equal(met(req.waltz({ bass: [1, 0, 0, 0, 0, 0], chord: [0, 0, 1, 0, 1, 0] })), true);
  assert.equal(met(req.waltz({ bass: [1, 0, 0, 0, 0, 1], chord: [0, 0, 1, 1, 1, 1] })), true, 'extra off-beat hits are fine');
  assert.equal(met(req.waltz({ bass: [1, 0, 1, 0, 1, 0], chord: [0, 0, 1, 0, 1, 0] })), false);
  assert.equal(met(req.waltz({ bass: [1, 0, 0, 0, 0, 0], chord: [1, 0, 1, 0, 0, 0] })), false);
  const k = [1, 0, 1, 0, 1, 0, 1, 0];
  assert.equal(met(req.syncopation({ kick: k, accent: [1, 0, 0, 1, 0, 0, 1, 0] })), true);
  assert.equal(met(req.syncopation({ kick: k, accent: [1, 0, 1, 0, 0, 1, 0, 0] })), true);
  assert.equal(met(req.syncopation({ kick: k, accent: [1, 0, 1, 0, 1, 0, 1, 0] })), false, 'all on the beat');
  assert.equal(met(req.syncopation({ kick: k, accent: [1, 1, 1, 1, 1, 1, 1, 1] })), false, 'off-beats followed by beats do not push');
  assert.equal(met(req.syncopation({ kick: k, accent: [0, 1, 1, 1, 1, 1, 1, 1] })), true, 'the 4-and pushes across the bar line to an empty beat 1');
  assert.equal(met(req.syncopation({ kick: [1, 0, 0, 0, 1, 0, 1, 0], accent: [1, 0, 0, 1, 0, 0, 1, 0] })), false);
});

test('kick design and song structure', () => {
  assert.equal(met(req.kicks({ decay: 0.8 }, { decay: 0.2 })), true);
  assert.equal(met(req.kicks({ decay: 0.5 }, { decay: 0.2 })), false);
  const draft = M.draftSong();
  assert.equal(met(req.song(draft)), false, 'Sam\'s draft must be fixed by the player');
  const S = (t, b, l, d, x) => M.section(t, b, l, d, x);
  const good1 = [S('intro', 2, ['drums', 'chords'], 'p'), S('verse', 4, ['drums', 'bass', 'chords'], 'mf'),
    S('chorus', 4, ['drums', 'bass', 'chords', 'melody'], 'f'), S('outro', 2, ['chords'], 'p')];
  assert.equal(met(req.song(good1)), true);
  const good2 = [S('intro', 2, ['chords'], 'mf'), S('verse', 4, ['drums', 'bass', 'chords', 'melody'], 'p'),
    S('chorus', 4, ['drums', 'bass', 'chords', 'melody'], 'mf'), S('break', 2, ['drums', 'bass'], 'f'),
    S('interlude', 4, ['bass', 'chords', 'melody'], 'mf'), S('chorus', 4, ['drums', 'bass', 'chords', 'melody'], 'f'), S('outro', 2, ['drums'], 'p')];
  assert.equal(met(req.song(good2)), true, 'louder-only contrast and an interlude are valid');
  const flat = [S('intro', 2, ['chords'], 'p'), S('verse', 4, ['drums', 'bass'], 'f'), S('chorus', 4, ['drums', 'bass'], 'f'), S('outro', 2, ['chords'], 'p')];
  assert.equal(req.song(flat).find((x) => x.id === 'contrast').met, false);
});

test('1.8.1: the answer may start with the call\'s two notes in another octave, as the hint names them', () => {
  const call = M.CALL;
  assert.equal(met(req.response(call, [76, 67, 72, null, 69, 67, 60, null])), true, 'E5 then G4 is "E then G"');
  assert.equal(met(req.response(call, [64, 69, 72, null, 69, 67, 60, null])), false, 'E then A is not');
});