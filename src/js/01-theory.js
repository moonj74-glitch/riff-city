/* Music theory helpers used by editors, evaluators and the audio engine. Pure. */
(function (RC) {
  'use strict';

  const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
  const LETTER_PC = [0, 2, 4, 5, 7, 9, 11];

  const theory = {
    NAMES,
    LETTERS,
    pc(midi) { return ((midi % 12) + 12) % 12; },
    octave(midi) { return Math.floor(midi / 12) - 1; },
    name(midi) { return NAMES[theory.pc(midi)] + theory.octave(midi); },
    letter(midi) { return NAMES[theory.pc(midi)]; },
    freq(midi) { return 440 * Math.pow(2, (midi - 69) / 12); },
    isWhite(midi) { return LETTER_PC.includes(theory.pc(midi)); },
    midi(name) {
      const m = /^([A-G])(#?)(-?\d)$/.exec(name);
      if (!m) throw new Error('Bad note name ' + name);
      return (Number(m[3]) + 1) * 12 + LETTER_PC[LETTERS.indexOf(m[1])] + (m[2] ? 1 : 0);
    },
    // Diatonic (letter) index: C4 -> 4*7+0. Black keys share the index of the letter below.
    letterIndex(midi) {
      const pc = theory.pc(midi);
      let li = 0;
      for (let i = 0; i < 7; i++) if (LETTER_PC[i] <= pc) li = i;
      return theory.octave(midi) * 7 + li;
    },
    // Treble staff position: 0 = bottom line (E4), 1 = first space (F4) ... 8 = top line (F5).
    staffPos(midi) { return theory.letterIndex(midi) - theory.letterIndex(64); },
    // Movement between two notes counted in letters: 0 same, 1 step, 2+ leap.
    letterDistance(a, b) { return Math.abs(theory.letterIndex(b) - theory.letterIndex(a)); },
    moveKind(a, b) {
      const d = theory.letterDistance(a, b);
      if (d === 0) return a === b ? 'repeat' : 'step';
      return d === 1 ? 'step' : 'leap';
    },
    // C major white-key scale between two notes, inclusive.
    whiteKeys(lo, hi) {
      const out = [];
      for (let m = lo; m <= hi; m++) if (theory.isWhite(m)) out.push(m);
      return out;
    },
  };

  // The few triads the first release teaches, all built from the C major scale.
  const CHORDS = {
    C: { root: 0, quality: 'major', label: 'C major' },
    Dm: { root: 2, quality: 'minor', label: 'D minor' },
    Em: { root: 4, quality: 'minor', label: 'E minor' },
    F: { root: 5, quality: 'major', label: 'F major' },
    G: { root: 7, quality: 'major', label: 'G major' },
    Am: { root: 9, quality: 'minor', label: 'A minor' },
    // 1.8: for the key-of-G arcade levels only. Not in CHORD_ORDER, so the Rig and saves stay in C.
    D: { root: 2, quality: 'major', label: 'D major' },
  };
  const QUALITY = { major: [0, 4, 7], minor: [0, 3, 7] };
  theory.CHORDS = CHORDS;
  theory.CHORD_ORDER = ['C', 'Dm', 'Em', 'F', 'G', 'Am'];
  theory.chordPcs = (name) => QUALITY[CHORDS[name].quality].map((i) => (CHORDS[name].root + i) % 12);
  theory.chordLetters = (name) => theory.chordPcs(name).map((pc) => NAMES[pc]);
  // Voice a chord near a register; returns MIDI notes in root position.
  theory.chordMidi = (name, rootOctave) => {
    const base = (rootOctave + 1) * 12 + CHORDS[name].root;
    return QUALITY[CHORDS[name].quality].map((i) => base + i);
  };
  // Root of a chord as a MIDI note in a given octave.
  theory.chordRoot = (name, octave) => (octave + 1) * 12 + CHORDS[name].root;
  // Given a set of MIDI notes, name the triad they spell (any octave or order), or null.
  theory.identifyTriad = (midis) => {
    const pcs = Array.from(new Set(midis.map(theory.pc))).sort((a, b) => a - b);
    if (pcs.length !== 3) return null;
    for (const key of Object.keys(CHORDS)) {
      const want = theory.chordPcs(key).slice().sort((a, b) => a - b);
      if (want.every((v, i) => v === pcs[i])) return key;
    }
    for (let root = 0; root < 12; root++) {
      for (const q of Object.keys(QUALITY)) {
        const want = QUALITY[q].map((i) => (root + i) % 12).sort((a, b) => a - b);
        if (want.every((v, i) => v === pcs[i])) return NAMES[root] + (q === 'minor' ? 'm' : '');
      }
    }
    return null;
  };
  // Bass "degrees" relative to a chord: R = root, 3 = third, 5 = fifth, 8 = root an octave up.
  theory.bassMidi = (chord, degree, octave) => {
    const root = theory.chordRoot(chord, octave);
    const third = CHORDS[chord].quality === 'major' ? 4 : 3;
    return { R: root, 3: root + third, 5: root + 7, 8: root + 12 }[degree];
  };

  // Melody arrays: each slot is null (keep holding), 'r' (rest), or a MIDI number (new note).
  theory.melodyNotes = (slots) => slots.filter((s) => typeof s === 'number');
  // Expand slots into {step, midi, len} notes; holds extend the previous note.
  theory.melodyEvents = (slots) => {
    const out = [];
    let cur = null;
    slots.forEach((s, i) => {
      if (typeof s === 'number') { cur = { step: i, midi: s, len: 1 }; out.push(cur); }
      else if (s === 'r') cur = null;
      else if (cur) cur.len++;
    });
    return out;
  };

  RC.theory = theory;
})(globalThis.RC || (globalThis.RC = {}));
