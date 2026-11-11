import test from 'node:test';
import assert from 'node:assert/strict';
import { loadRC, plain } from './load.mjs';
const RC = loadRC();
const T = RC.theory;

test('note names and frequencies', () => {
  assert.equal(T.name(60), 'C4');
  assert.equal(T.midi('A4'), 69);
  assert.equal(T.midi('F#3'), 54);
  assert.ok(Math.abs(T.freq(69) - 440) < 1e-9);
});

test('staff positions: E4 bottom line, F5 top line, C4 ledger below', () => {
  assert.equal(T.staffPos(64), 0);
  assert.equal(T.staffPos(77), 8);
  assert.equal(T.staffPos(60), -2);
});

test('steps and leaps are counted by letters', () => {
  assert.equal(T.moveKind(60, 62), 'step');
  assert.equal(T.moveKind(64, 67), 'leap');
  assert.equal(T.moveKind(67, 67), 'repeat');
  assert.equal(T.moveKind(71, 72), 'step');
});

test('triads are identified in any octave or order', () => {
  assert.equal(T.identifyTriad([60, 64, 67]), 'C');
  assert.equal(T.identifyTriad([69, 72, 76]), 'Am');
  assert.equal(T.identifyTriad([77, 69, 60]), 'F');
  assert.equal(T.identifyTriad([67, 71, 74, 79]), 'G');
  assert.equal(T.identifyTriad([60, 62, 64]), null);
  assert.equal(T.identifyTriad([62, 66, 69]), 'D');
});

test('melody events hold until the next note or rest', () => {
  const ev = T.melodyEvents([64, null, 67, 'r', null, 60, null, null]);
  assert.deepEqual(plain(ev.map((e) => [e.step, e.midi, e.len])), [[0, 64, 2], [2, 67, 1], [5, 60, 3]]);
});

test('bass degrees relative to chords', () => {
  assert.equal(T.bassMidi('C', 'R', 2), 36);
  assert.equal(T.bassMidi('Am', '3', 2), 48);
  assert.equal(T.bassMidi('G', '5', 2), 50);
  assert.equal(T.bassMidi('F', '8', 2), 53);
});

test('chord voicing stays between A3 and G#4', () => {
  for (const c of T.CHORD_ORDER) {
    const v = RC.sources.voiceChord(c);
    assert.equal(v.length, 3);
    assert.ok(v.every((m) => m >= 57 && m < 69), c + ' ' + v);
    assert.equal(T.identifyTriad(v), c);
  }
});
