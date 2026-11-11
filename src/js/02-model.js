/* Data model: the player's composition, starter material and the save schema. Pure. */
(function (RC) {
  'use strict';
  const { filled, clone } = RC.util;
  const T = RC.theory;

  const model = {};
  model.SCHEMA = 5;                       // save format; separate from the release version (3 adds the arcade, 4 adds "by ear" records, 5 adds the second Crate Lane case)
  model.STEPS = 16;                       // 4/4 drum bar: 4 beats x 4 sixteenth steps
  model.DRUM_ROWS = ['kick', 'snare', 'clap', 'hat'];
  model.EXTRA_ROWS = ['open', 'perc'];    // open hat and a found percussion sound
  model.ALL_ROWS = model.DRUM_ROWS.concat(model.EXTRA_ROWS);

  model.row = (on) => { const r = filled(model.STEPS, 0); on.forEach((i) => { r[i] = 1; }); return r; };
  model.emptyPattern = () => {
    const p = {};
    model.ALL_ROWS.forEach((k) => { p[k] = filled(model.STEPS, 0); });
    return p;
  };
  // Starter groove for the block party: kick and a steady hi-hat, no backbeat yet.
  model.starterPattern = () => {
    const p = model.emptyPattern();
    p.kick = model.row([0, 7, 10]);
    p.hat = model.row([0, 4, 8, 12]);
    return p;
  };

  // Rosa's call phrase (one bar of eighth notes, C major). Original material.
  model.CALL = [64, 67, 69, 67, 64, 62, null, 'r'];
  model.emptyBar8 = () => filled(8, null);

  model.DEFAULT_PROGRESSION = ['C', 'C', 'C', 'C'];
  model.BASS_STYLES = {
    roots: { label: 'Roots', bar: ['R', null, null, null, 'R', null, null, null] },
    rootFifth: { label: 'Root and fifth', bar: ['R', null, null, null, '5', null, null, null] },
    octaves: { label: 'Octave bounce', bar: ['R', null, '8', null, 'R', null, '8', null] },
    pushes: { label: 'Pushes', bar: ['R', null, null, 'R', null, null, '5', null] },
  };
  model.bassFromStyle = (style) => [0, 1, 2, 3].map(() => model.BASS_STYLES[style].bar.slice());

  // 3/4 waltz bar in eighth notes: 1 & 2 & 3 &
  model.WALTZ_STEPS = 6;
  model.emptyWaltz = () => ({ bass: filled(6, 0), chord: filled(6, 0) });
  // Original waltz melody over the player's chords (3/4, eighths, 4 bars).
  model.WALTZ_MELODY = [
    [67, null, 64, null, 64, null],
    [67, null, 69, null, 67, null],
    [71, null, 74, null, 71, null],
    [72, null, null, null, null, 'r'],
  ];
  // Syncopation bar: 1 & 2 & 3 & 4 &
  model.emptySync = () => ({ kick: [1, 0, 1, 0, 1, 0, 1, 0], accent: filled(8, 0) });

  model.KICK_DEFAULT = { tune: 50, punch: 1, decay: 0.45 };
  model.SECTION_TYPES = ['intro', 'verse', 'chorus', 'break', 'interlude', 'outro'];
  model.SECTION_LABEL = {
    intro: 'Intro', verse: 'Verse', chorus: 'Chorus', break: 'Break', interlude: 'Waltz interlude (3/4)', outro: 'Outro',
  };
  model.LAYERS = ['drums', 'bass', 'chords', 'melody'];
  model.DYNAMICS = ['p', 'mf', 'f'];
  model.DYN_LABEL = { p: 'p — soft', mf: 'mf — medium', f: 'f — loud' };
  model.section = (type, bars, layers, dyn, extra) => Object.assign({
    type, bars, dyn, pattern: 'A', kick: 'main',
    layers: { drums: layers.includes('drums'), bass: layers.includes('bass'), chords: layers.includes('chords'), melody: layers.includes('melody') },
  }, extra || {});
  // Sam's rough draft for Studio Time. It deliberately does not meet the brief yet.
  model.draftSong = () => [
    model.section('intro', 2, ['drums', 'bass', 'chords'], 'mf'),
    model.section('verse', 4, ['drums', 'bass', 'chords', 'melody'], 'mf'),
    model.section('verse', 4, ['drums', 'bass', 'chords', 'melody'], 'mf'),
    model.section('chorus', 4, ['drums', 'bass', 'chords', 'melody'], 'mf', { pattern: 'B' }),
  ];

  model.newComp = () => ({
    bpm: 96,
    patterns: { A: model.starterPattern(), B: null },
    arrangement: ['A', 'A'],
    melody: { call: model.CALL.slice(), response: model.emptyBar8() },
    melodyInstrument: 'keys',
    percVoice: 'shaker',
    bassLock: filled(model.STEPS, 0),
    progression: model.DEFAULT_PROGRESSION.slice(),
    bass: [0, 1, 2, 3].map(() => model.emptyBar8()),
    waltz: model.emptyWaltz(),
    sync: model.emptySync(),
    kicks: { main: clone(model.KICK_DEFAULT), boom: { tune: 48, punch: 1, decay: 0.45 }, tight: { tune: 55, punch: 1, decay: 0.45 } },
    song: null,
  });

  model.MISSIONS = ['block', 'rooftop', 'laundromat', 'junction', 'studio', 'festival'];

  // Crate Lane: ids used by the investigation "The Song That Came Back". The texts live in
  // 03a-case.js; the save stores only these ids, so every stored value can be validated.
  model.CASE = {
    RECORDINGS: ['columbia', 'sun', 'decca'],
    CARDS: ['columbia', 'sun', 'decca', 'smith'],
    ORDER: ['columbia', 'sun', 'decca'],
    EXPLANATIONS: ['came-back-in-four', 'monroe-again', 'essay-response', 'presley-wrote', 'monroe-first-1954', 'dates-prove-why'],
    HEADLINES: ['three-arrangements', 'came-back', 'earliest-of-three', 'elvis-wrote', 'same-every-time'],
    PEOPLE: ['sam', 'mo', 'volunteer'],
    POSTER_DETAILS: ['moon-record', 'grid-bricks', 'waltz-shoes'],
  };
  model.newTown = () => ({
    arrived: false,          // the first-visit caption has been shown
    noticed: false,          // the shop-window question has been seen
    talked: [],              // people spoken to
    evidence: [],            // inspected cards, in the order found (kept automatically)
    timeline: [null, null, null],
    explanation: null,       // chosen explanation id
    attached: [],            // evidence attached to the explanation
    headline: null,
    featured: null,
    installed: null,         // { headline, featured, explanation } once a display is in the window
    completedAt: null,       // set once, the first time a display is installed
    demoHeard: false,
    observed: [],            // poster details spotted after the case
  });

  // Crate Lane, second case: "Counting in Five". Texts live in 03c-case2.js; the save stores ids only.
  model.CASE2 = {
    TIMELINE: ['istanbul', 'take5', 'chart'],
    CARDS: ['istanbul', 'take5', 'chart', 'quartet'],
    ORDER: ['istanbul', 'take5', 'chart'],
    EXPLANATIONS: ['desmond-wrote', 'nine-first', 'hit-later', 'stood-by-wright', 'brubeck-wrote', 'instant-hit', 'street-take-five', 'dates-prove-why'],
    HEADLINES: ['counting-five', 'five-and-a-hit', 'one-quartet', 'brubeck-topped', 'always-four'],
    PEOPLE: ['sam', 'mo', 'volunteer'],
  };
  model.newCase2 = () => ({
    opened: false,           // Sam has asked for help with the second window (after the first case)
    talked: [],              // people spoken to about this case
    evidence: [],
    timeline: [null, null, null],
    explanation: null,
    attached: [],
    headline: null,
    featured: null,
    installed: null,
    completedAt: null,
    shown: false,            // true while this case's display (not the first one) is in the shop window
    demoHeard: false,
  });

  model.newState = () => ({
    schema: model.SCHEMA,
    version: RC.VERSION,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    avatar: { skin: 2, hair: 0, hairColor: 0, top: 0, accessory: 'none' },
    avatarChosen: false,
    settings: { volume: 0.8, muted: false, labels: true, captions: true, reducedMotion: false },
    progress: {
      done: {},              // missionId -> timestamp of first completion
      plays: {},             // missionId -> completed play count
      found: [],             // discovered found-sound ids
      glossary: [],          // term ids the player has unlocked
    },
    comp: model.newComp(),
    runs: {},                // missionId -> { step, replay, comp, data } while a mission is in progress
    town: model.newTown(),   // Crate Lane and its first investigation
    case2: model.newCase2(), // Crate Lane's second investigation (schema 5)
    arcade: { done: {}, ear: {} }, // Riff Arcade: levelId -> first clear; ear: levelId -> first clear by ear
  });

  model.isUnlocked = (state, id) => {
    const i = model.MISSIONS.indexOf(id);
    if (i <= 0) return true;
    return Boolean(state.progress.done[model.MISSIONS[i - 1]]);
  };
  model.allDone = (state) => model.MISSIONS.every((id) => state.progress.done[id]);

  RC.model = model;
  RC.T = T;
})(globalThis.RC || (globalThis.RC = {}));
