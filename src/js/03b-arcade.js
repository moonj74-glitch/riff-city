/* Riff Arcade: short replayable challenge levels. Pure data and checks (no DOM),
   so every check is unit tested. The screen lives in 24-arcade.js. */
(function (RC) {
  'use strict';
  const T = RC.theory;
  const M = RC.model;
  const req = RC.req;
  const { filled } = RC.util;

  const item = (id, label, met, hint) => ({ id, label, met: Boolean(met), hint: met ? '' : hint });
  const on = (row, i) => Boolean(row && row[i]);
  const back = (p, i) => on(p.snare, i) || on(p.clap, i);
  const beatName = (i, perBeat) => {
    const b = Math.floor(i / perBeat) + 1;
    const sub = i % perBeat;
    if (sub === 0) return 'beat ' + b;
    return '"' + b + ' ' + (perBeat === 4 ? ['', 'e', 'and', 'a'][sub] : 'and') + '"';
  };
  const list = (xs) => (xs.length <= 1 ? xs.join('') : xs.slice(0, -1).join(', ') + ' and ' + xs[xs.length - 1]);
  const steps16 = (fn) => Array.from({ length: 16 }, (_, i) => i).filter(fn);
  const ROW_NAME = { kick: 'kick', snare: 'snare', clap: 'clap', hat: 'hi-hat', open: 'open hi-hat', perc: 'percussion' };
  const EIGHTHS = [0, 2, 4, 6, 8, 10, 12, 14];

  // A pattern with any rows; missing rows are empty. len = 16 (4/4) or 12 (3/4).
  const pattern = (rows, len) => {
    const p = {};
    M.ALL_ROWS.forEach((k) => { p[k] = filled(len || 16, 0); });
    Object.entries(rows || {}).forEach(([k, hits]) => hits.forEach((i) => { p[k][i] = 1; }));
    return p;
  };

  // Melody helpers: slots hold MIDI numbers, null (hold) or 'r' (rest).
  const notesOf = (slots) => T.melodyNotes(slots);
  const moves = (notes) => notes.slice(1).map((m, i) => ({ from: notes[i], to: m, d: T.letterIndex(m) - T.letterIndex(notes[i]) }));
  const isC = (m) => T.pc(m) === 0;
  const dir = (d) => (d > 0 ? 1 : d < 0 ? -1 : 0);
  // Kick hits must match the notes in the notation exactly.
  function readCheck(p, tokens) {
    const want = rhythmSteps(tokens);
    const missing = want.filter((i) => !on(p.kick, i));
    const extra = Array.from({ length: 16 }, (_, i) => i).filter((i) => on(p.kick, i) && !want.includes(i));
    return [
      item('notes', 'A kick on every note', !missing.length, 'Add a kick on ' + list(missing.map((i) => beatName(i, 4))) + '.'),
      item('rests', 'Nothing where there is a rest or a held note', !extra.length, 'Take the kick off ' + list(extra.map((i) => beatName(i, 4))) + '.'),
    ];
  }
  const nextWhite = (m) => { let x = m + 1; while (!T.isWhite(x)) x++; return x; };

  // ------------------------------------------------------------------
  // Cabinets unlock as missions finish. Each level is short and untimed.
  const CABINETS = [
    { id: 'beat', title: 'Beat Machine', unlock: 'block', color: '#E4577F' },
    { id: 'melody', title: 'Melody Maze', unlock: 'rooftop', color: '#2E8C99' },
    { id: 'reader', title: 'Note Reader', unlock: 'rooftop', color: '#3E6FB8' },
    { id: 'rhythm', title: 'Rhythm Reader', unlock: 'rooftop', color: '#C8463A' },
    { id: 'harmony', title: 'Chord Lab', unlock: 'laundromat', color: '#E9B44C' },
    { id: 'meter', title: 'Meter Mixer', unlock: 'junction', color: '#7A5CC8' },
    { id: 'sound', title: 'Sound Check', unlock: 'studio', color: '#3B8A4E' },
    { id: 'encore', title: 'Encore', unlock: 'festival', color: '#D9682B' },
  ];

  const COPY_TARGET = { kick: [0, 6, 8], snare: [4, 12], hat: [0, 2, 4, 6, 8, 10, 12, 14] };
  const MIRROR_CALL = [60, 62, 64, 67, null, 65, 64, 'r'];
  const BASS_PROG = ['C', 'Am', 'F', 'G'];

  // Listening questions. Each has its own visual hint, so they can all be answered with sound off.
  const METER_QUIZ = [
    { id: 'q1', meter: 3, bpm: 100, prompt: 'Is this beat grouped in threes or in fours?' },
    { id: 'q2', meter: 4, bpm: 92, prompt: 'And this one?' },
    { id: 'q3', meter: 4, bpm: 120, prompt: 'This one is faster. Threes or fours?' },
    { id: 'q4', meter: 3, bpm: 132, prompt: 'Threes or fours?' },
    { id: 'q5', meter: 3, bpm: 88, prompt: 'A slow one. Threes or fours?' },
    { id: 'q6', meter: 4, bpm: 104, prompt: 'Threes or fours?' },
    { id: 'q7', meter: 3, bpm: 116, prompt: 'Count from the strong beat. Threes or fours?' },
    { id: 'q8', meter: 4, bpm: 140, prompt: 'A fast one. Threes or fours?' },
  ];
  // shape: how a sound looks in the visual hint (attack/decay length 0..1, brightness 0..1).
  const SOUND_QUIZ = [
    { id: 's1', play: { kind: 'drum', voice: 'kick' }, answer: 'kick', shape: { len: 0.35, bright: 0.1, noise: 0 } },
    { id: 's2', play: { kind: 'drum', voice: 'hat' }, answer: 'hat', shape: { len: 0.08, bright: 0.95, noise: 1 } },
    { id: 's3', play: { kind: 'note', inst: 'bell', midi: 76 }, answer: 'bell', shape: { len: 0.95, bright: 0.75, noise: 0 } },
    { id: 's4', play: { kind: 'drum', voice: 'snare' }, answer: 'snare', shape: { len: 0.25, bright: 0.6, noise: 0.7 } },
    { id: 's5', play: { kind: 'note', inst: 'bell', midi: 81 }, answer: 'bell', shape: { len: 0.95, bright: 0.8, noise: 0 } },
    { id: 's6', play: { kind: 'drum', voice: 'kick' }, answer: 'kick', shape: { len: 0.35, bright: 0.1, noise: 0 } },
  ];
  const SOUND_OPTIONS = [['kick', 'Kick drum'], ['snare', 'Snare'], ['hat', 'Hi-hat'], ['bell', 'Bell']];
  const MIX_QUIZ = [
    { id: 'd1', type: 'dyn', a: 'p', b: 'f', answer: 'b', prompt: 'Which version is louder, A or B?' },
    { id: 'd2', type: 'dyn', a: 'f', b: 'mf', answer: 'a', prompt: 'Which version is louder this time?' },
    { id: 't1', type: 'tex', a: ['drums'], b: ['drums', 'bass', 'chords'], answer: 'b', prompt: 'Which version has the thicker texture (more layers at once)?' },
    { id: 't2', type: 'tex', a: ['drums', 'bass', 'chords', 'melody'], b: ['drums', 'melody'], answer: 'a', prompt: 'Which has more layers this time?' },
    { id: 'd3', type: 'dyn', a: 'p', b: 'mf', answer: 'b', prompt: 'Which version is louder, A or B?' },
    { id: 'd4', type: 'dyn', a: 'f', b: 'p', answer: 'a', prompt: 'Which version is louder?' },
    { id: 't3', type: 'tex', a: ['drums', 'bass'], b: ['drums'], answer: 'a', prompt: 'Which version has more layers at once?' },
    { id: 't4', type: 'tex', a: ['drums'], b: ['drums', 'chords', 'melody'], answer: 'b', prompt: 'Which has the thicker texture?' },
  ];

  // Rhythm notation, one bar of 4/4 on a single line. Durations in sixteenth steps.
  const DUR = { q: 4, qr: 4, h: 8, hr: 8, e: 2, er: 2 };
  const REST = { qr: true, hr: true, er: true };
  // The grid steps where each note (not rest) starts.
  const rhythmSteps = (tokens) => {
    const out = [];
    let t = 0;
    tokens.forEach((k) => { if (!REST[k]) out.push(t); t += DUR[k]; });
    return out;
  };
  const rhythmBeats = (tokens) => tokens.reduce((n, k) => n + DUR[k], 0) / 4;
  const R_QUARTERS = ['q', 'q', 'qr', 'q'];
  const R_EIGHTHS = ['q', 'e', 'e', 'q', 'e', 'e'];
  const R_HALF = ['h', 'e', 'e', 'q'];
  const R_RESTS = ['er', 'e', 'q', 'er', 'e', 'q'];
  const WHICH_QUIZ = [
    { id: 'w1', options: [['q', 'q', 'q', 'q'], ['h', 'q', 'q'], ['q', 'e', 'e', 'h']], answer: 'b' },
    { id: 'w2', options: [['e', 'e', 'q', 'e', 'e', 'q'], ['q', 'q', 'e', 'e', 'q'], ['q', 'qr', 'q', 'qr']], answer: 'a' },
    { id: 'w3', options: [['h', 'h'], ['q', 'q', 'h'], ['qr', 'q', 'qr', 'q']], answer: 'c' },
    { id: 'w4', options: [['q', 'e', 'e', 'q', 'q'], ['e', 'e', 'e', 'e', 'h'], ['q', 'q', 'q', 'e', 'e']], answer: 'c' },
    { id: 'w5', options: [['h', 'q', 'q'], ['q', 'q', 'h'], ['q', 'h', 'q']], answer: 'b' },
    { id: 'w6', options: [['e', 'e', 'e', 'e', 'q', 'q'], ['q', 'q', 'e', 'e', 'e', 'e'], ['q', 'e', 'e', 'q', 'e', 'e']], answer: 'a' },
  ];
  const COUNT_QUIZ = [
    { id: 'b1', tokens: ['h', 'q'], answer: '3' },
    { id: 'b2', tokens: ['q', 'e', 'e', 'q', 'q'], answer: '4' },
    { id: 'b3', tokens: ['e', 'e', 'q'], answer: '2' },
    { id: 'b4', tokens: ['h', 'qr', 'e', 'e', 'q'], answer: '5' },
    { id: 'b5', tokens: ['q', 'q', 'q'], answer: '3' },
    { id: 'b6', tokens: ['h', 'h'], answer: '4' },
    { id: 'b7', tokens: ['e', 'e', 'e', 'e', 'q'], answer: '3' },
    { id: 'b8', tokens: ['q', 'qr'], answer: '2' },
    { id: 'b9', tokens: ['h', 'q', 'e', 'e', 'q'], answer: '5' },
  ];

  // 1.8: meters counted in eighth-note pulses, grouped unequally where the meter needs it.
  const SIX = { steps: 6, perBeat: 2, groups: [3, 3], meter: '6/8' };
  const SEVEN = { steps: 7, perBeat: 2, groups: [2, 2, 3], meter: '7/8' };
  const pulse = (i) => 'pulse ' + (i + 1);
  const allPulses = (n) => Array.from({ length: n }, (_, i) => i);
  const hitCount = (p, n) => allPulses(n).reduce((t, i) => t + M.ALL_ROWS.filter((k) => on(p[k], i)).length, 0);
  // Kick exactly on the group starts and a hi-hat on every pulse.
  const groupCheck = (p, g, n) => {
    const missing = g.filter((i) => !on(p.kick, i));
    const extra = allPulses(n).filter((i) => on(p.kick, i) && !g.includes(i));
    const hats = allPulses(n).filter((i) => !on(p.hat, i));
    return [
      item('starts', 'Kick on ' + list(g.map(pulse)), !missing.length, 'Add a kick on ' + list(missing.map(pulse)) + '.'),
      item('only', 'Kick only where each group starts', !extra.length, 'Take the kick off ' + list(extra.map(pulse)) + '.'),
      item('hats', 'Hi-hat on every pulse', !hats.length, 'Add a hi-hat on ' + list(hats.map(pulse)) + '.'),
    ];
  };
  // Both bars have six eighth notes; 3/4 groups them 2+2+2, 6/8 groups them 3+3.
  const SIXES_QUIZ = [
    { id: 'x1', meter: '6/8', bpm: 96 }, { id: 'x2', meter: '3/4', bpm: 92 }, { id: 'x3', meter: '6/8', bpm: 120 },
    { id: 'x4', meter: '3/4', bpm: 116 }, { id: 'x5', meter: '3/4', bpm: 84 }, { id: 'x6', meter: '6/8', bpm: 84 },
    { id: 'x7', meter: '6/8', bpm: 108 }, { id: 'x8', meter: '3/4', bpm: 104 },
  ];

  // 1.8: home chords. Each key's home is the chord named after it; one version ends there.
  const HOME_QUIZ = [
    { id: 'k1', key: 'G major', home: 'G', a: ['G', 'C', 'D', 'G'], b: ['G', 'C', 'G', 'D'], answer: 'a' },
    { id: 'k2', key: 'F major', home: 'F', a: ['F', 'Dm', 'F', 'C'], b: ['F', 'Dm', 'C', 'F'], answer: 'b' },
    { id: 'k3', key: 'A minor', home: 'Am', a: ['Am', 'F', 'G', 'Am'], b: ['Am', 'Dm', 'Em', 'F'], answer: 'a' },
    { id: 'k4', key: 'C major', home: 'C', a: ['C', 'Am', 'F', 'G'], b: ['C', 'F', 'G', 'C'], answer: 'b' },
    { id: 'k5', key: 'G major', home: 'G', a: ['G', 'Em', 'C', 'D'], b: ['G', 'Em', 'D', 'G'], answer: 'b' },
    { id: 'k6', key: 'A minor', home: 'Am', a: ['Am', 'Dm', 'Em', 'Am'], b: ['Am', 'G', 'F', 'Em'], answer: 'a' },
  ];

  const COPY_PRO = { kick: [0, 3, 8, 10], snare: [4, 12], hat: [0, 2, 4, 6, 8, 10, 12], open: [14] };
  const SEQ_CALL = [60, 62, 64, 'r', 62, 64, 65, 'r'];
  const CONTOUR_QUIZ = [
    { id: 'c1', notes: [60, 62, 64, 67], answer: 'up' },
    { id: 'c2', notes: [72, 69, 67, 64], answer: 'down' },
    { id: 'c3', notes: [60, 64, 67, 64, 60], answer: 'updown' },
    { id: 'c4', notes: [69, 65, 62, 64, 67], answer: 'downup' },
    { id: 'c5', notes: [60, 62, 64, 65, 67], answer: 'up' },
    { id: 'c6', notes: [74, 72, 71, 69], answer: 'down' },
    { id: 'c7', notes: [62, 67, 71, 67], answer: 'updown' },
    { id: 'c8', notes: [71, 64, 62, 67], answer: 'downup' },
  ];
  const NOTE_QUIZ = [
    { id: 'n1', midi: 64, answer: 'E' }, { id: 'n2', midi: 69, answer: 'A' },
    { id: 'n3', midi: 72, answer: 'C' }, { id: 'n4', midi: 67, answer: 'G' },
    { id: 'n5', midi: 74, answer: 'D' }, { id: 'n6', midi: 65, answer: 'F' },
    { id: 'n7', midi: 71, answer: 'B' }, { id: 'n8', midi: 76, answer: 'E' }, { id: 'n9', midi: 60, answer: 'C' },
  ];
  const HIGHLOW_QUIZ = [
    { id: 'h1', notes: [60, 67], answer: 'higher' }, { id: 'h2', notes: [72, 65], answer: 'lower' },
    { id: 'h3', notes: [64, 64], answer: 'same' }, { id: 'h4', notes: [71, 69], answer: 'lower' },
    { id: 'h5', notes: [65, 62], answer: 'lower' }, { id: 'h6', notes: [67, 67], answer: 'same' },
    { id: 'h7', notes: [60, 72], answer: 'higher' }, { id: 'h8', notes: [69, 71], answer: 'higher' },
  ];
  const STEPLEAP_QUIZ = [
    { id: 'l1', notes: [64, 65], answer: 'step' }, { id: 'l2', notes: [62, 67], answer: 'leap' },
    { id: 'l3', notes: [71, 72], answer: 'step' }, { id: 'l4', notes: [60, 64], answer: 'leap' },
    { id: 'l5', notes: [67, 69], answer: 'step' }, { id: 'l6', notes: [65, 71], answer: 'leap' },
    { id: 'l7', notes: [72, 71], answer: 'step' }, { id: 'l8', notes: [69, 64], answer: 'leap' },
  ];
  const CHORD_QUIZ = [
    { id: 'k1', chord: 'C' }, { id: 'k2', chord: 'Am' }, { id: 'k3', chord: 'F' }, { id: 'k4', chord: 'Em' },
    { id: 'k5', chord: 'Dm' }, { id: 'k6', chord: 'G' },
  ];
  const TEMPO_QUIZ = [
    { id: 'm1', a: 90, b: 124, answer: 'b' }, { id: 'm2', a: 138, b: 100, answer: 'a' },
    { id: 'm3', a: 84, b: 108, answer: 'b' }, { id: 'm4', a: 128, b: 104, answer: 'a' },
    { id: 'm5', a: 100, b: 116, answer: 'b' }, { id: 'm6', a: 96, b: 72, answer: 'a' },
    { id: 'm7', a: 132, b: 148, answer: 'b' }, { id: 'm8', a: 112, b: 90, answer: 'a' },
  ];
  const VOICE_QUIZ = [
    { id: 'v1', play: { kind: 'note', inst: 'pluck', midi: 64 }, answer: 'pluck', shape: { len: 0.3, bright: 0.35, noise: 0 } },
    { id: 'v2', play: { kind: 'note', inst: 'horn', midi: 60 }, answer: 'horn', shape: { len: 0.75, bright: 0.7, noise: 0, hold: true } },
    { id: 'v3', play: { kind: 'note', inst: 'bell', midi: 76 }, answer: 'bell', shape: { len: 0.95, bright: 0.75, noise: 0 } },
    { id: 'v4', play: { kind: 'note', inst: 'horn', midi: 67 }, answer: 'horn', shape: { len: 0.75, bright: 0.7, noise: 0, hold: true } },
    { id: 'v5', play: { kind: 'note', inst: 'bell', midi: 81 }, answer: 'bell', shape: { len: 0.95, bright: 0.8, noise: 0 } },
    { id: 'v6', play: { kind: 'note', inst: 'pluck', midi: 57 }, answer: 'pluck', shape: { len: 0.3, bright: 0.3, noise: 0 } },
  ];

  const LEVELS = [
    // ---------------- Beat Machine ----------------
    {
      id: 'four-floor', free: true, cab: 'beat', kind: 'grid', title: 'Four on the Floor',
      teach: 'A kick on every beat is called "four on the floor." You hear it in disco and house music. Let the hi-hat bounce in between.',
      rows: ['kick', 'snare', 'clap', 'hat'], start: () => pattern({}),
      check: (p) => {
        const kicks = [0, 4, 8, 12].filter((i) => !on(p.kick, i));
        const ands = [2, 6, 10, 14].filter((i) => !on(p.hat, i));
        const hatBeats = [0, 4, 8, 12].filter((i) => on(p.hat, i));
        return [
          item('kick', 'Kick on every beat: 1, 2, 3 and 4', !kicks.length, 'Add a kick on ' + list(kicks.map((i) => beatName(i, 4))) + '.'),
          item('ands', 'Hi-hat on every "and"', !ands.length, 'Add a hi-hat on ' + list(ands.map((i) => beatName(i, 4))) + '.'),
          item('between', 'Hi-hat only between the kicks, not on the beats', !hatBeats.length, 'Take the hi-hat off ' + list(hatBeats.map((i) => beatName(i, 4))) + '.'),
        ];
      },
    },
    {
      id: 'half-time', cab: 'beat', kind: 'grid', title: 'Half-Time',
      teach: 'Here is a backbeat. Move the snare from beats 2 and 4 to beat 3 only. The tempo stays the same, but the groove feels half as fast.',
      rows: ['kick', 'snare', 'clap', 'hat'], start: () => pattern({ kick: [0, 10], snare: [4, 12], hat: [0, 2, 4, 6, 8, 10, 12, 14] }),
      check: (p) => {
        const stray = [4, 12].filter((i) => back(p, i));
        return [
          item('three', 'Snare or clap on beat 3', back(p, 8), 'Put the snare or clap on beat 3.'),
          item('not24', 'No snare or clap on beats 2 and 4', !stray.length, 'Take the snare and clap off ' + list(stray.map((i) => beatName(i, 4))) + '.'),
          item('one', 'Kick on beat 1', on(p.kick, 0), 'Start the bar with a kick on beat 1.'),
        ];
      },
    },
    {
      id: 'sixteenths', cab: 'beat', kind: 'grid', title: 'Sixteen Steps',
      teach: 'Sixteenth notes split each beat into four: "1 e and a." Fill the whole hi-hat row and keep a backbeat on 2 and 4.',
      rows: ['kick', 'snare', 'clap', 'hat'], start: () => pattern({ kick: [0, 10], hat: [0, 4, 8, 12] }),
      check: (p) => {
        const gaps = steps16((i) => !on(p.hat, i));
        return [
          item('hat16', 'Hi-hat on all 16 steps', !gaps.length, gaps.length + ' hi-hat step' + (gaps.length === 1 ? ' is' : 's are') + ' still empty, starting at ' + beatName(gaps[0] || 0, 4) + '.'),
        ].concat(req.backbeat(p));
      },
    },
    {
      id: 'copy-cat', free: true, ear: true, cab: 'beat', kind: 'grid', title: 'Copy Cat', copy: COPY_TARGET,
      teach: 'Listen to the mystery beat, then build the same beat on the grid. "Show me" draws it as dots if you would rather read it.',
      rows: ['kick', 'snare', 'hat'], start: () => pattern({}),
      check: (p) => ['kick', 'snare', 'hat'].map((k) => {
        const want = COPY_TARGET[k];
        const missing = want.filter((i) => !on(p[k], i)).length;
        const extra = steps16((i) => on(p[k], i) && !want.includes(i)).length;
        const name = { kick: 'Kick', snare: 'Snare', hat: 'Hi-hat' }[k];
        const bits = [];
        if (missing) bits.push(missing + ' missing');
        if (extra) bits.push(extra + ' extra');
        return item(k, name + ' matches the mystery beat', !missing && !extra, name + ': ' + bits.join(', ') + '.');
      }),
    },

    // ---------------- Melody Maze ----------------
    {
      id: 'stairway', cab: 'melody', kind: 'melody', title: 'Stairway',
      teach: 'Write a melody that only moves by step (to the next letter name) or repeats a note. No leaps. End on C so it sounds finished.',
      start: () => filled(8, null),
      check: (slots) => {
        const n = notesOf(slots);
        const leap = moves(n).find((x) => Math.abs(x.d) > 1);
        return [
          item('six', 'At least 6 notes', n.length >= 6, 'Add ' + (6 - n.length) + ' more note' + (6 - n.length === 1 ? '' : 's') + '.'),
          item('steps', 'Only steps or repeated notes', n.length > 1 && !leap,
            leap ? T.letter(leap.from) + ' to ' + T.letter(leap.to) + ' is a leap. Fill in the letters between them, or choose a closer note.' : 'Add notes first.'),
          item('home', 'Ends on C', n.length > 0 && isC(n[n.length - 1]), 'Make the last note a C.'),
        ];
      },
    },
    {
      id: 'big-leap', cab: 'melody', kind: 'melody', title: 'Big Leap',
      teach: 'Include one big leap: five letter names or more, like C up to G. Then use a common melody-writing habit: after a big leap, turn around and move the other way. End on C.',
      start: () => filled(8, null),
      check: (slots) => {
        const n = notesOf(slots);
        const mv = moves(n);
        const li = mv.findIndex((x) => Math.abs(x.d) >= 4);
        const after = li >= 0 ? mv[li + 1] : null;
        return [
          item('five', 'At least 5 notes', n.length >= 5, 'Add ' + (5 - n.length) + ' more note' + (5 - n.length === 1 ? '' : 's') + '.'),
          item('leap', 'One leap of five letter names or more', li >= 0, 'Try a jump like C to G, D to A, or E to C.'),
          item('turn', 'After the leap, the next note moves the other way', Boolean(after) && dir(after.d) === -dir(mv[li].d),
            li < 0 ? 'Make the leap first.' : !after ? 'Add a note after the leap.' : 'You leapt ' + (mv[li].d > 0 ? 'up' : 'down') + ', so the next note should go ' + (mv[li].d > 0 ? 'down' : 'up') + '.'),
          item('home', 'Ends on C', n.length > 0 && isC(n[n.length - 1]), 'Make the last note a C.'),
        ];
      },
    },
    {
      id: 'mirror', cab: 'melody', kind: 'melody', title: 'Mirror Melody', call: MIRROR_CALL,
      teach: 'The top bar is a call. Write a mirror answer: wherever the call goes up, yours goes down, and wherever it goes down, yours goes up. Use the same number of notes. Flipping a melody upside down like this is called inversion.',
      start: () => filled(8, null),
      check: (slots) => {
        const callMoves = moves(notesOf(MIRROR_CALL));
        const n = notesOf(slots);
        const mv = moves(n);
        const wrong = callMoves.map((c, i) => (mv[i] && dir(mv[i].d) !== -dir(c.d) ? i : -1)).filter((i) => i >= 0);
        const need = callMoves.length + 1;
        return [
          item('count', 'Same number of notes as the call (' + need + ')', n.length === need,
            n.length < need ? 'Add ' + (need - n.length) + ' more note' + (need - n.length === 1 ? '' : 's') + '.' : 'Remove ' + (n.length - need) + ' note' + (n.length - need === 1 ? '' : 's') + '.'),
          item('mirror', 'Every move goes the opposite way', n.length >= 2 && !wrong.length && mv.length >= callMoves.length,
            wrong.length ? 'Move ' + (wrong[0] + 1) + ' should go ' + (callMoves[wrong[0]].d > 0 ? 'down' : callMoves[wrong[0]].d < 0 ? 'up' : 'nowhere (repeat the note)') + ', because the call goes ' + (callMoves[wrong[0]].d > 0 ? 'up' : callMoves[wrong[0]].d < 0 ? 'down' : 'nowhere') + ' there.' : 'Write all the moves first.'),
        ];
      },
    },

    // ---------------- Chord Lab ----------------
    {
      id: 'minor-mood', cab: 'harmony', kind: 'prog', title: 'Minor Mood',
      teach: 'Write four bars that start and end on C, use at least one minor chord, and use at least three different chords. Listen to how the minor chord changes the mood.',
      start: () => ['C', 'C', 'C', 'C'],
      check: (prog) => [
        item('start', 'Starts on C', prog[0] === 'C', 'Set bar 1 to C.'),
        item('end', 'Ends on C', prog[3] === 'C', 'Set bar 4 to C.'),
        item('minor', 'At least one minor chord (Am, Dm or Em)', prog.some((c) => T.CHORDS[c] && T.CHORDS[c].quality === 'minor'), 'Try Am in bar 2 or 3.'),
        item('three', 'At least three different chords', new Set(prog).size >= 3, 'Bars 2 and 3 need two different chords that are not C.'),
      ],
    },
    {
      id: 'coming-home', cab: 'harmony', kind: 'prog', title: 'Coming Home',
      teach: 'G moving to C at the very end sounds like arriving home. Start on C, use F somewhere, and finish with G then C.',
      start: () => ['C', 'C', 'C', 'C'],
      check: (prog) => [
        item('start', 'Starts on C', prog[0] === 'C', 'Set bar 1 to C.'),
        item('f', 'Uses F', prog.includes('F'), 'Put F in bar 2.'),
        item('g', 'Bar 3 is G', prog[2] === 'G', 'Set bar 3 to G.'),
        item('c', 'Bar 4 is C', prog[3] === 'C', 'Set bar 4 to C.'),
      ],
    },
    {
      id: 'busy-bass', cab: 'harmony', kind: 'bass', title: 'Busy Bass', prog: BASS_PROG,
      teach: 'The chords are C, Am, F and G. Write a busy bass line: start every bar on its root and play at least four notes in every bar.',
      start: () => [0, 1, 2, 3].map(() => filled(8, null)),
      check: (bass) => {
        const thin = bass.map((bar, i) => (bar.filter((x) => x && x !== 'r').length < 4 ? i + 1 : 0)).filter(Boolean);
        return [req.bassRoots(bass, BASS_PROG)[0],
          item('four', 'At least 4 bass notes in every bar', !thin.length, 'Add notes to bar ' + list(thin.map(String)) + '.')];
      },
    },

    // ---------------- Meter Mixer ----------------
    {
      id: 'threes-fours', ear: true, cab: 'meter', kind: 'quiz', qtype: 'meter', title: 'Threes or Fours?', quiz: METER_QUIZ,
      teach: 'Listen for the strong beat. Count from each strong beat to the next: is it 1 2 3, 1 2 3, or 1 2 3 4, 1 2 3 4?',
      options: [['3', 'Threes (3/4)'], ['4', 'Fours (4/4)']],
      answerOf: (q) => String(q.meter),
    },
    {
      id: 'oom-pah-pah', cab: 'meter', kind: 'grid', steps: 12, perBeat: 4, title: 'Oom-pah-pah',
      teach: 'This grid has three beats per bar: 3/4. Kick on beat 1 only (oom), then claps or snares on beats 2 and 3 (pah, pah).',
      rows: ['kick', 'snare', 'clap', 'hat'], start: () => pattern({}, 12),
      check: (p) => {
        const pahs = [4, 8].filter((i) => !back(p, i));
        const kicks = [4, 8].filter((i) => on(p.kick, i));
        return [
          item('oom', 'Kick on beat 1', on(p.kick, 0), 'Put the kick on beat 1.'),
          item('pah', 'Snare or clap on beats 2 and 3', !pahs.length, 'Add a snare or clap on ' + list(pahs.map((i) => beatName(i, 4))) + '.'),
          item('only', 'No kick on beats 2 and 3', !kicks.length, 'Take the kick off ' + list(kicks.map((i) => beatName(i, 4))) + '.'),
        ];
      },
    },
    {
      id: 'the-push', cab: 'meter', kind: 'grid', title: 'The Push',
      teach: 'A kick just before beat 3, with beat 3 itself left empty, pushes the groove forward. That is syncopation. Keep the backbeat on 2 and 4.',
      rows: ['kick', 'snare', 'clap', 'hat'], start: () => pattern({ kick: [0, 8], snare: [4, 12], hat: [0, 2, 4, 6, 8, 10, 12, 14] }),
      check: (p) => [
        item('one', 'Kick on beat 1', on(p.kick, 0), 'Keep the kick on beat 1.'),
        item('push', 'Kick on "2 and"', on(p.kick, 6), 'Add a kick on "2 and", just before beat 3.'),
        item('empty', 'No kick on beat 3', !on(p.kick, 8), 'Take the kick off beat 3 so the push stands out.'),
      ].concat(req.backbeat(p)),
    },

    // ---------------- Sound Check ----------------
    {
      id: 'name-that-sound', free: true, ear: true, cab: 'sound', kind: 'quiz', qtype: 'sound', title: 'Name That Sound', quiz: SOUND_QUIZ,
      teach: 'Every sound has its own color, called timbre. Listen, or open the picture of each sound: how long it rings and how bright it is.',
      options: SOUND_OPTIONS,
      answerOf: (q) => q.answer,
    },
    {
      id: 'mix-ears', ear: true, cab: 'sound', kind: 'quiz', qtype: 'mix', title: 'Mix Ears', quiz: MIX_QUIZ,
      teach: 'Two versions of the same music. Compare how loud they are (dynamics) and how many layers play at once (texture).',
      options: [['a', 'A'], ['b', 'B']],
      answerOf: (q) => q.answer,
    },

    // ---------------- Encore ----------------
    {
      id: 'remix', cab: 'encore', kind: 'arrange', title: 'Remix',
      teach: 'Arrange eight bars of your patterns A and B. Start and end with A, use B at least three times, and never play the same pattern more than twice in a row.',
      start: () => ['A', 'A', 'A', 'A', 'A', 'A', 'A', 'A'],
      check: (slots) => {
        let run = 1;
        let longest = 1;
        for (let i = 1; i < slots.length; i++) { run = slots[i] === slots[i - 1] ? run + 1 : 1; longest = Math.max(longest, run); }
        const bs = slots.filter((x) => x === 'B').length;
        return [
          item('eight', 'Eight bars', slots.length === 8, 'Use exactly eight bars.'),
          item('ends', 'Starts and ends with A', slots[0] === 'A' && slots[slots.length - 1] === 'A', 'Make the first and last bars A.'),
          item('b3', 'B at least three times', bs >= 3, 'Switch ' + (3 - bs) + ' more bar' + (3 - bs === 1 ? '' : 's') + ' to B.'),
          item('runs', 'Never the same pattern more than twice in a row', longest <= 2, 'Break up the run of ' + longest + ' in a row.'),
        ];
      },
    },
    {
      id: 'full-groove', cab: 'encore', kind: 'grid', title: 'Full Groove',
      teach: 'Put it all together: kick on 1 with a push on "2 and", a backbeat on 2 and 4, hi-hats on every eighth, and an open hi-hat on "4 and" to lead back to the top.',
      rows: ['kick', 'snare', 'clap', 'hat', 'open'], start: () => pattern({}),
      check: (p) => {
        const eighths = [0, 2, 4, 6, 8, 10, 12, 14].filter((i) => !on(p.hat, i) && !(i === 14 && on(p.open, 14)));
        return [
          item('kick', 'Kick on beat 1 and on "2 and"', on(p.kick, 0) && on(p.kick, 6), 'The kick needs beat 1 and "2 and".'),
        ].concat(req.backbeat(p), [
          item('hats', 'Hi-hat on every eighth note', !eighths.length, 'Add hi-hats on ' + list(eighths.map((i) => beatName(i, 4))) + '.'),
          item('open', 'Open hi-hat on "4 and"', on(p.open, 14), 'Put the open hi-hat on "4 and" (the last eighth).'),
        ]);
      },
    },

    // ================= Added in 1.3 =================
    // ---------------- Beat Machine ----------------
    {
      id: 'rest-stop', cab: 'beat', kind: 'grid', title: 'Rest Stop',
      teach: 'A rest is a planned silence, and a silence can hit as hard as a drum. Leave beat 3 completely empty while the kick keeps beat 1 and the snare or clap keeps 2 and 4.',
      rows: ['kick', 'snare', 'clap', 'hat'], start: () => pattern({ kick: [0, 8], snare: [4, 12], hat: EIGHTHS }),
      check: (p) => {
        const onThree = ['kick', 'snare', 'clap', 'hat'].filter((k) => on(p[k], 8));
        const hats = steps16((i) => on(p.hat, i)).length;
        return [
          item('one', 'Kick on beat 1', on(p.kick, 0), 'Keep the kick on beat 1.'),
          item('b24', 'Snare or clap on beats 2 and 4', back(p, 4) && back(p, 12), 'Keep a snare or clap on beats 2 and 4.'),
          item('rest', 'Beat 3 is completely silent', !onThree.length, 'Take the ' + list(onThree.map((k) => ROW_NAME[k])) + ' off beat 3.'),
          item('busy', 'At least 4 hi-hats elsewhere, so the silence stands out', hats >= 4, 'Add hi-hats around the rest (you have ' + hats + ').'),
        ];
      },
    },
    {
      id: 'drum-fill', cab: 'beat', kind: 'grid', title: 'Drum Fill',
      teach: 'A fill is a quick burst at the end of a bar that leads back to the top. Keep the groove going, then put the snare on all four sixteenths of beat 4: "4 e and a."',
      rows: ['kick', 'snare', 'clap', 'hat'], start: () => pattern({ kick: [0, 8], snare: [4, 12], hat: EIGHTHS }),
      check: (p) => {
        const fill = [12, 13, 14, 15].filter((i) => !on(p.snare, i));
        return [
          item('one', 'Kick on beat 1', on(p.kick, 0), 'Keep the kick on beat 1.'),
          item('two', 'Snare or clap on beat 2', back(p, 4), 'Keep a snare or clap on beat 2.'),
          item('fill', 'Snare on all four sixteenths of beat 4', !fill.length, 'Add the snare on ' + list(fill.map((i) => beatName(i, 4))) + '.'),
        ];
      },
    },

    // ---------------- Melody Maze ----------------
    {
      id: 'scale-climb', cab: 'melody', kind: 'melody', title: 'Climb the Scale',
      teach: 'A scale is a ladder of notes. Climb the C major scale one step at a time, from low C to high C: C D E F G A B C. That is eight notes, one in every slot.',
      start: () => filled(8, null),
      check: (slots) => {
        const n = notesOf(slots);
        const bad = moves(n).findIndex((x) => x.d !== 1);
        return [
          item('eight', 'Eight notes', n.length === 8, n.length < 8 ? 'Add ' + (8 - n.length) + ' more note' + (8 - n.length === 1 ? '' : 's') + '.' : 'Use exactly eight notes.'),
          item('low', 'Starts on low C', n[0] === 60, 'Start on the lowest C (C4).'),
          item('steps', 'Every move is one step up', n.length > 1 && bad < 0,
            bad >= 0 ? 'After ' + T.letter(n[bad]) + ' comes ' + T.letter(nextWhite(n[bad])) + '.' : 'Add notes first.'),
          item('high', 'Ends on high C', n[n.length - 1] === 72, 'Finish on the high C (C5).'),
        ];
      },
    },
    {
      id: 'sequence', cab: 'melody', kind: 'melody', title: 'Same Shape, Higher', call: SEQ_CALL,
      teach: 'The call plays a three-note shape, then the same shape one step higher. Repeating a shape at a new height is called a sequence. Keep it going: two more groups of three rising notes, each starting one step higher than the group before.',
      start: () => filled(8, null),
      check: (slots) => {
        const n = notesOf(slots);
        const g1 = n.slice(0, 3);
        const g2 = n.slice(3, 6);
        const climbs = (g) => g.length === 3 && moves(g).every((x) => x.d === 1);
        const li = (m) => T.letterIndex(m);
        return [
          item('six', 'Six notes: two groups of three', n.length === 6, n.length < 6 ? 'Add ' + (6 - n.length) + ' more note' + (6 - n.length === 1 ? '' : 's') + '.' : 'Use exactly six notes.'),
          item('shape', 'Each group climbs one step at a time, like the call', climbs(g1) && climbs(g2), 'Inside each group, go up one letter at a time (like C D E).'),
          item('g1', 'Group 1 starts on E, one step above where the call\'s second group started', g1.length > 0 && g1[0] === 64, 'The call\'s groups start on C, then D. Start your first group on E.'),
          item('g2', 'Group 2 starts one step higher than group 1', g1.length > 0 && g2.length > 0 && li(g2[0]) - li(g1[0]) === 1, 'Start your second group one letter higher than your first.'),
        ];
      },
    },
    {
      id: 'up-or-down', free: true, ear: true, cab: 'melody', kind: 'quiz', qtype: 'contour', title: 'Which Way?', quiz: CONTOUR_QUIZ,
      teach: 'Melodies have a shape. Listen and decide where each one goes. "Show me" puts the notes on the staff, where higher notes sit higher.',
      options: [['up', 'Goes up'], ['down', 'Goes down'], ['updown', 'Up, then down'], ['downup', 'Down, then up']],
      answerOf: (q) => q.answer,
    },

    // ---------------- Note Reader ----------------
    {
      id: 'name-note', cab: 'reader', kind: 'quiz', qtype: 'notename', title: 'Name That Note', quiz: NOTE_QUIZ,
      teach: 'Each line and each space on the staff has a letter name. Read the note on the staff and choose its name. "Show me" labels every line and space.',
      options: ['C', 'D', 'E', 'F', 'G', 'A', 'B'].map((x) => [x, x]),
      answerOf: (q) => q.answer,
    },
    {
      id: 'high-low', free: true, ear: true, cab: 'reader', kind: 'quiz', qtype: 'highlow', title: 'Higher or Lower?', quiz: HIGHLOW_QUIZ,
      teach: 'Listen to two notes. Is the second one higher, lower, or the same? "Show me" draws both on the staff.',
      options: [['higher', 'Higher'], ['lower', 'Lower'], ['same', 'The same']],
      answerOf: (q) => q.answer,
    },
    {
      id: 'step-leap', cab: 'reader', kind: 'quiz', qtype: 'stepleap', title: 'Step or Leap?', quiz: STEPLEAP_QUIZ,
      teach: 'A step moves to the next letter name, from a line to the next space or a space to the next line. A leap skips at least one letter. Read the two notes on the staff.',
      options: [['step', 'Step'], ['leap', 'Leap']],
      answerOf: (q) => q.answer,
    },

    // ---------------- Chord Lab ----------------
    {
      id: 'build-f', cab: 'harmony', kind: 'chord', title: 'Build F Major', target: 'F',
      teach: 'A triad stacks three notes, skipping one letter each time. F major is F, A and C. Tap the keys to build it. Any octave works.',
      start: () => [],
      check: (notes) => req.triad(notes, 'F'),
    },
    {
      id: 'build-dm', cab: 'harmony', kind: 'chord', title: 'Build D Minor', target: 'Dm',
      teach: 'Same recipe, new chord: start on D and skip a letter each time. D minor is D, F and A. Listen to how it sounds compared with F major.',
      start: () => [],
      check: (notes) => req.triad(notes, 'Dm'),
    },
    {
      id: 'major-minor', ear: true, cab: 'harmony', kind: 'quiz', qtype: 'chordq', title: 'Major or Minor?', quiz: CHORD_QUIZ,
      teach: 'Major and minor triads use the same recipe, but the middle note sits in a different place. Listen, or count the half steps in the picture: 4 then 3 is major, 3 then 4 is minor.',
      options: [['major', 'Major'], ['minor', 'Minor']],
      answerOf: (q) => T.CHORDS[q.chord].quality,
    },

    // ---------------- Meter Mixer ----------------
    {
      id: 'offbeat', cab: 'meter', kind: 'grid', steps: 8, perBeat: 2, title: 'Off-Beat Claps',
      teach: 'Count "1 and 2 and 3 and 4 and." The numbers are on-beats and the "ands" are off-beats. Put the kick on every number and the claps only on the "ands."',
      rows: ['kick', 'clap'], start: () => pattern({ kick: [0, 4] }, 8),
      check: (p) => {
        const kicks = [0, 2, 4, 6].filter((i) => !on(p.kick, i));
        const claps = [1, 3, 5, 7].filter((i) => !on(p.clap, i));
        const wrong = [0, 2, 4, 6].filter((i) => on(p.clap, i));
        return [
          item('kick', 'Kick on every beat', !kicks.length, 'Add a kick on ' + list(kicks.map((i) => beatName(i, 2))) + '.'),
          item('claps', 'Clap on every "and"', !claps.length, 'Add a clap on ' + list(claps.map((i) => beatName(i, 2))) + '.'),
          item('off', 'No claps on the numbers', !wrong.length, 'Take the clap off ' + list(wrong.map((i) => beatName(i, 2))) + '.'),
        ];
      },
    },
    {
      id: 'tempo-check', free: true, ear: true, cab: 'meter', kind: 'quiz', qtype: 'tempo', title: 'Tempo Check', quiz: TEMPO_QUIZ,
      teach: 'Tempo is the speed of the beat, counted in beats per minute (BPM). Play both versions of the same beat. Which one is faster?',
      options: [['a', 'A is faster'], ['b', 'B is faster']],
      answerOf: (q) => q.answer,
    },

    // ---------------- Sound Check ----------------
    {
      id: 'whos-playing', ear: true, cab: 'sound', kind: 'quiz', qtype: 'sound', title: 'Who\'s Playing?', quiz: VOICE_QUIZ,
      teach: 'Same idea, new sounds: each of these plays a note, but the way the sound starts, lasts and fades gives it away.',
      options: [['pluck', 'Pluck'], ['horn', 'Horn'], ['bell', 'Bell']],
      answerOf: (q) => q.answer,
    },

    // ---------------- Encore ----------------
    {
      id: 'copy-cat-pro', ear: true, cab: 'encore', kind: 'grid', title: 'Copy Cat Pro', copy: COPY_PRO,
      teach: 'A trickier mystery beat, now with an open hi-hat. Listen and rebuild it. "Show me" draws it as dots if you would rather read it.',
      rows: ['kick', 'snare', 'hat', 'open'], start: () => pattern({}),
      check: (p) => ['kick', 'snare', 'hat', 'open'].map((k) => {
        const want = COPY_PRO[k];
        const missing = want.filter((i) => !on(p[k], i)).length;
        const extra = steps16((i) => on(p[k], i) && !want.includes(i)).length;
        const name = { kick: 'Kick', snare: 'Snare', hat: 'Hi-hat', open: 'Open hi-hat' }[k];
        const bits = [];
        if (missing) bits.push(missing + ' missing');
        if (extra) bits.push(extra + ' extra');
        return item(k, name + ' matches the mystery beat', !missing && !extra, name + ': ' + bits.join(', ') + '.');
      }),
    },
    {
      id: 'build-energy', cab: 'encore', kind: 'arrange', title: 'Build the Energy',
      teach: 'Songs often save their busiest part for later. Use B at most once in bars 1 to 4, at least three times in bars 5 to 8, and end on B.',
      start: () => ['A', 'A', 'A', 'A', 'A', 'A', 'A', 'A'],
      check: (slots) => {
        const first = slots.slice(0, 4).filter((x) => x === 'B').length;
        const second = slots.slice(4, 8).filter((x) => x === 'B').length;
        return [
          item('eight', 'Eight bars', slots.length === 8, 'Use exactly eight bars.'),
          item('calm', 'B at most once in bars 1 to 4', first <= 1, 'Switch ' + (first - 1) + ' of bars 1 to 4 back to A.'),
          item('busy', 'B at least three times in bars 5 to 8', second >= 3, 'Switch ' + Math.max(1, 3 - second) + ' more of bars 5 to 8 to B.'),
          item('end', 'Ends on B', slots[slots.length - 1] === 'B', 'Make the last bar B.'),
        ];
      },
    },

    // ---------------- Rhythm Reader (1.4) ----------------
    {
      id: 'read-quarters', cab: 'rhythm', kind: 'grid', title: 'Quarter Notes', notation: R_QUARTERS,
      teach: 'A quarter note lasts one beat. A quarter rest is one beat of silence. Read the bar above the grid and put a kick wherever there is a note.',
      rows: ['kick'], start: () => pattern({}),
      check: (p) => readCheck(p, R_QUARTERS),
    },
    {
      id: 'read-eighths', cab: 'rhythm', kind: 'grid', title: 'Eighth Notes', notation: R_EIGHTHS,
      teach: 'Two eighth notes share one beat: "1 and." When they sit together, a beam joins their stems. Read the bar and put a kick on every note.',
      rows: ['kick'], start: () => pattern({}),
      check: (p) => readCheck(p, R_EIGHTHS),
    },
    {
      id: 'read-half', cab: 'rhythm', kind: 'grid', title: 'Half Notes', notation: R_HALF,
      teach: 'A half note is hollow and lasts two beats, so the next note waits until beat 3. Read the bar and put a kick on every note.',
      rows: ['kick'], start: () => pattern({}),
      check: (p) => readCheck(p, R_HALF),
    },
    {
      id: 'read-rests', cab: 'rhythm', kind: 'grid', title: 'Eighth Rests', notation: R_RESTS,
      teach: 'An eighth rest is half a beat of silence. When it sits on the beat, the note right after it lands on the "and." Read the bar and put a kick on every note.',
      rows: ['kick'], start: () => pattern({}),
      check: (p) => readCheck(p, R_RESTS),
    },
    {
      id: 'which-rhythm', ear: true, cab: 'rhythm', kind: 'quiz', qtype: 'whichrhythm', title: 'Which Rhythm?', quiz: WHICH_QUIZ,
      teach: 'Listen to the kick, then find the bar of notation that matches. "Show me" draws what you heard as dots on the grid.',
      options: [['a', 'A'], ['b', 'B'], ['c', 'C']],
      answerOf: (q) => q.answer,
    },
    {
      id: 'count-beats', cab: 'rhythm', kind: 'quiz', qtype: 'countbeats', title: 'How Many Beats?', quiz: COUNT_QUIZ,
      teach: 'Add up the beats: a quarter note or quarter rest is 1, a half note is 2, and an eighth note or eighth rest is half a beat. Each group is just a few notes, not a full bar, so it has no time signature. How many beats long is it?',
      options: [['2', '2'], ['3', '3'], ['4', '4'], ['5', '5']],
      answerOf: (q) => q.answer,
    },

    // ---------------- Meter Mixer (1.8): 6/8 and 7/8 ----------------
    Object.assign({
      id: 'two-big-beats', cab: 'meter', kind: 'grid', title: 'Two Big Beats',
      teach: 'A bar of 6/8 has six quick pulses in two groups of three: ONE two three, FOUR five six. Each group feels like one big beat, so 6/8 swings along in two. Play the example, then put a kick on the first pulse of each group (pulses 1 and 4) and a hi-hat on all six.',
      example: { kick: [0, 3], hat: [0, 1, 2, 3, 4, 5] },
      rows: ['kick', 'snare', 'clap', 'hat'], start: () => pattern({}, 6),
      check: (p) => groupCheck(p, [0, 3], 6),
    }, SIX),
    {
      id: 'twos-or-threes', ear: true, cab: 'meter', kind: 'quiz', qtype: 'sixes', title: 'Twos or Threes?', quiz: SIXES_QUIZ,
      teach: '3/4 and 6/8 both fill a bar with six eighth notes. 3/4 groups them in twos (three beats: 1-2, 3-4, 5-6). 6/8 groups them in threes (two big beats: 1-2-3, 4-5-6). Listen for where the strong sounds fall.',
      options: [['3/4', '3/4 (three groups of two)'], ['6/8', '6/8 (two groups of three)']],
      answerOf: (q) => q.meter,
    },
    Object.assign({
      id: 'six-eight-groove', cab: 'meter', kind: 'grid', title: 'Your 6/8 Groove',
      teach: 'Now make 6/8 your own. Keep a kick on pulse 1 and put a snare or clap on pulse 4, the second big beat. Then add at least two more sounds anywhere you like and listen to how it rolls.',
      rows: ['kick', 'snare', 'clap', 'hat'], start: () => pattern({}, 6),
      check: (p) => [
        item('one', 'Kick on pulse 1', on(p.kick, 0), 'Put a kick on pulse 1.'),
        item('four', 'Snare or clap on pulse 4', back(p, 3), 'Add a snare or clap on pulse 4.'),
        item('more', 'At least two more sounds', hitCount(p, 6) - (on(p.kick, 0) ? 1 : 0) - (back(p, 3) ? 1 : 0) >= 2, 'Add two more sounds anywhere in the bar.'),
      ],
    }, SIX),
    Object.assign({
      id: 'two-two-three', cab: 'meter', kind: 'grid', title: 'Two, Two, Three',
      teach: 'This 7/8 example groups seven quick pulses as 2 + 2 + 3: ONE two, THREE four, FIVE six seven. (Other music in 7/8 groups them differently, such as 3 + 2 + 2.) Play the example, then put a kick on the first pulse of each group (pulses 1, 3 and 5) and a hi-hat on all seven.',
      example: { kick: [0, 2, 4], hat: [0, 1, 2, 3, 4, 5, 6] },
      rows: ['kick', 'snare', 'clap', 'hat'], start: () => pattern({}, 7),
      check: (p) => groupCheck(p, [0, 2, 4], 7),
    }, SEVEN),
    Object.assign({
      id: 'seven-eight-groove', cab: 'meter', kind: 'grid', title: 'Your 7/8 Groove',
      teach: 'Make a 7/8 groove of your own on the 2 + 2 + 3 groups. Keep a kick on pulse 1, mark the start of the long group (pulse 5) with a snare or clap, and add at least two more sounds anywhere you like.',
      rows: ['kick', 'snare', 'clap', 'hat'], start: () => pattern({}, 7),
      check: (p) => [
        item('one', 'Kick on pulse 1', on(p.kick, 0), 'Put a kick on pulse 1.'),
        item('five', 'Snare or clap on pulse 5', back(p, 4), 'Add a snare or clap on pulse 5, where the group of three starts.'),
        item('more', 'At least two more sounds', hitCount(p, 7) - (on(p.kick, 0) ? 1 : 0) - (back(p, 4) ? 1 : 0) >= 2, 'Add two more sounds anywhere in the bar.'),
      ],
    }, SEVEN),

    // ---------------- Chord Lab (1.8): other keys ----------------
    {
      id: 'build-g', cab: 'harmony', kind: 'chord', title: 'Home in G', target: 'G',
      teach: 'Every key has a home note and a home chord named after it. In the key of G major, G is home. Build the home chord, G major: G, B and D. Any octave works.',
      start: () => [],
      check: (notes) => req.triad(notes, 'G'),
    },
    {
      id: 'build-d', cab: 'harmony', kind: 'chord', title: 'Sharp Thinking', target: 'D',
      teach: 'D major needs a black key: D, F♯ and A. The sharp sign ♯ means one key higher, so F♯ (F sharp) is the black key just to the right of F. In the key of G, D major is the chord that pulls back home to G.',
      start: () => [],
      check: (notes) => req.triad(notes, 'D'),
    },
    {
      id: 'build-am', cab: 'harmony', kind: 'chord', title: 'Home in A Minor', target: 'Am',
      teach: 'The key of A minor uses the same white keys as C major, but A is home. Build its home chord, A minor: A, C and E. Then compare it with C major: two of the three notes are the same.',
      start: () => [],
      check: (notes) => req.triad(notes, 'Am'),
    },
    {
      id: 'find-home', ear: true, cab: 'harmony', kind: 'quiz', qtype: 'homeq', title: 'Which One Ends at Home?', quiz: HOME_QUIZ,
      teach: 'A progression that ends on the home chord sounds finished; one that stops somewhere else sounds like it wants to keep going. Each question names the key. Play both versions: which one ends at home?',
      options: [['a', 'A ends at home'], ['b', 'B ends at home']],
      answerOf: (q) => q.answer,
    },
  ];

  const byId = {};
  LEVELS.forEach((l) => { byId[l.id] = l; });

  const arcade = { CABINETS, LEVELS, byId, DUR, rhythmSteps, rhythmBeats, SIXES_QUIZ, HOME_QUIZ, METER_QUIZ, SOUND_QUIZ, MIX_QUIZ, COPY_TARGET, COPY_PRO, MIRROR_CALL, SEQ_CALL, BASS_PROG, pattern, moves, notesOf };
  arcade.newArcade = () => ({ done: {}, ear: {} });
  arcade.cabinet = (id) => CABINETS.find((c) => c.id === id);
  // A level is open when its cabinet's mission is done, or when it is free play from the start.
  arcade.isOpen = (state, lv) => Boolean(lv.free || state.progress.done[arcade.cabinet(lv.cab).unlock]);
  arcade.cabinetOpen = (state, cab) => Boolean(state.progress.done[cab.unlock]);
  arcade.anyOpen = (state, cab) => arcade.cabinetOpen(state, cab) || LEVELS.some((l) => l.cab === cab.id && l.free);
  arcade.FREE = LEVELS.filter((l) => l.free).map((l) => l.id);
  // Counts only levels this version knows: a save can also hold levels from a newer version.
  arcade.doneCount = (a) => Object.keys(a.done).filter((id) => byId[id]).length;
  arcade.earCount = (a) => Object.keys(a.ear || {}).filter((id) => byId[id]).length;
  // Record a finished level once; returns true the first time.
  arcade.complete = (a, id, now) => {
    if (!byId[id] || a.done[id]) return false;
    a.done[id] = now || Date.now();
    return true;
  };
  // Listening levels can also be cleared "by ear": sound on and no picture hints opened.
  // That is recorded separately, once, so the game never calls a picture-reading clear listening.
  arcade.completeEar = (a, id, now) => {
    if (!byId[id] || !byId[id].ear || !a.done[id]) return false;
    if (!a.ear) a.ear = {};
    if (a.ear[id]) return false;
    a.ear[id] = now || Date.now();
    return true;
  };
  // The quiz answer for question q of a level.
  arcade.answer = (lv, q) => lv.answerOf(q);
  // Each play asks ASK questions drawn from the level's pool in a new order, so replays differ.
  arcade.ASK = 4;
  arcade.pickQuiz = (lv, rand) => {
    rand = rand || Math.random;
    const pool = lv.quiz.slice();
    for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); const t = pool[i]; pool[i] = pool[j]; pool[j] = t; }
    return pool.slice(0, Math.min(arcade.ASK, pool.length));
  };
  // Rewards for levels cleared.
  arcade.REWARDS = [{ at: 6, accessory: 'visor', label: 'Arcade visor' }, { at: 20, accessory: 'gold-phones', label: 'Gold headphones' },
    // Fixed at 39 (every level before 1.8) so adding levels never re-locks shades a player already earned.
    { at: 39, accessory: 'neon-shades', label: 'Neon shades' }];
  // Validate saved arcade progress. Times must be finite. A "by ear" record needs a listening level
  // that is also recorded as cleared. Since 1.4.2, ids this version does not know (levels added by a
  // newer version) are KEPT as they are, so opening a save in an older version never removes newer
  // progress; they are just not shown or counted here.
  const okTime = (v) => Number.isFinite(v) && v > 0;
  const FUTURE_ID = /^[a-z0-9][a-z0-9-]{0,47}$/;
  const keepId = (k) => Boolean(byId[k]) || FUTURE_ID.test(k);
  arcade.repair = (raw) => {
    const out = arcade.newArcade();
    let fixed = 0;
    if (raw === undefined) return { arcade: out, fixed: 0 };
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { arcade: out, fixed: 1 };
    const d = raw.done;
    if (d && typeof d === 'object' && !Array.isArray(d)) {
      Object.keys(d).forEach((k) => { if (keepId(k) && okTime(d[k])) out.done[k] = d[k]; else fixed++; });
    } else if (d !== undefined) fixed++;
    const e = raw.ear;
    if (e && typeof e === 'object' && !Array.isArray(e)) {
      Object.keys(e).forEach((k) => { if ((byId[k] ? byId[k].ear : FUTURE_ID.test(k)) && out.done[k] && okTime(e[k])) out.ear[k] = e[k]; else fixed++; });
    } else if (e !== undefined) fixed++;
    Object.keys(raw).forEach((k) => { if (k !== 'done' && k !== 'ear') fixed++; });
    return { arcade: out, fixed };
  };

  RC.arcade = arcade;
})(globalThis.RC || (globalThis.RC = {}));
