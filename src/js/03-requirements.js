/* Mission requirement checks. Each returns a checklist of {id, label, met, hint}.
   They test the specific musical feature a mission asks for, never "quality". Pure. */
(function (RC) {
  'use strict';
  const T = RC.theory;
  const M = RC.model;
  const req = {};

  const item = (id, label, met, hint) => ({ id, label, met: Boolean(met), hint: met ? '' : hint });
  const on = (row, i) => Boolean(row && row[i]);
  const backHit = (p, i) => on(p.snare, i) || on(p.clap, i);
  req.allMet = (items) => items.length > 0 && items.every((x) => x.met);

  // Mission 1 — subdivision: split each beat in two with the hi-hat.
  req.subdivision = (p) => {
    const beats = [0, 4, 8, 12].every((i) => on(p.hat, i));
    const missing = [2, 6, 10, 14].filter((i) => !on(p.hat, i)).map((i) => '"' + (Math.floor(i / 4) + 1) + ' and"');
    return [
      item('beats', 'Hi-hat on every beat: 1, 2, 3 and 4', beats, 'Keep the hi-hat on the four numbered beats.'),
      item('ands', 'Hi-hat on every "and" (halfway between beats)', missing.length === 0,
        'Still empty: ' + missing.join(', ') + '.'),
    ];
  };

  // Mission 1 — backbeat in this 4/4 block-party groove.
  req.backbeat = (p) => [
    item('b2', 'Snare or clap on beat 2', backHit(p, 4), 'Beat 2 needs a snare or a clap.'),
    item('b4', 'Snare or clap on beat 4', backHit(p, 12), 'Beat 4 needs a snare or a clap.'),
    item('free13', 'Beats 1 and 3 stay free of snare and clap, so 2 and 4 stand out',
      !backHit(p, 0) && !backHit(p, 8),
      'Move the snare or clap off ' + [0, 8].filter((i) => backHit(p, i)).map((i) => 'beat ' + (i / 4 + 1)).join(' and ') + '.'),
  ];

  // Mission 1 — variation: Pattern B keeps the backbeat and changes another layer.
  req.variation = (a, b) => {
    const bb = req.backbeat(b);
    let changed = 0;
    ['kick', 'hat'].forEach((k) => { for (let i = 0; i < M.STEPS; i++) if (Boolean(a[k][i]) !== Boolean(b[k][i])) changed++; });
    return [
      item('keep', 'Backbeat kept: snare or clap on 2 and 4, not on 1 or 3', req.allMet(bb),
        bb.filter((x) => !x.met).map((x) => x.hint).join(' ')),
      item('change', 'At least 2 kick or hi-hat steps changed from Pattern A', changed >= 2,
        changed === 1 ? 'One step changed so far. Change one more kick or hi-hat step.' : 'Change the kick or hi-hat so B sounds different.'),
    ];
  };

  // Mission 1 — a short arrangement from both patterns.
  req.arrangement = (slots) => [
    item('len', 'At least 4 bars long', slots.length >= 4, 'Add bars until the arrangement is 4 or more bars.'),
    item('a', 'Uses Pattern A', slots.includes('A'), 'Switch at least one bar to A.'),
    item('b', 'Uses Pattern B', slots.includes('B'), 'Switch at least one bar to B.'),
  ];

  // Mission 2 — call and response.
  req.response = (call, resp) => {
    const c = T.melodyNotes(call);
    const r = T.melodyNotes(resp);
    let leap = false;
    for (let i = 1; i < r.length; i++) if (T.moveKind(r[i - 1], r[i]) === 'leap') leap = true;
    // Same letters in any octave, as the hint names them (1.8.1).
    const startSame = r.length >= 2 && T.pc(r[0]) === T.pc(c[0]) && T.pc(r[1]) === T.pc(c[1]);
    const endDiff = r.length > 0 && r[r.length - 1] !== c[c.length - 1];
    return [
      item('count', 'At least 4 notes in your answer', r.length >= 4, 'Your answer has ' + r.length + ' note' + (r.length === 1 ? '' : 's') + '.'),
      item('repeat', 'Starts with the same first two notes as Rosa\'s call (' + T.letter(c[0]) + ', ' + T.letter(c[1]) + ')', startSame,
        'Begin with ' + T.letter(c[0]) + ' then ' + T.letter(c[1]) + ', like the call does.'),
      item('leap', 'Uses at least one leap (skips over a letter)', leap, 'Jump from one note to another that is 2 or more letters away, like E to G.'),
      item('end', 'Ends on a different note than the call (' + T.letter(c[c.length - 1]) + ')', endDiff,
        r.length ? 'Your last note is ' + T.letter(r[r.length - 1]) + ', the same as the call. Pick another last note.' : 'Add some notes first.'),
    ];
  };

  // Mission 3 — bass locks with the kick.
  req.bassLock = (bass, kick) => {
    const together = bass.some((v, i) => v && kick[i]);
    return [
      item('one', 'Bass plays on beat 1', on(bass, 0), 'Put a bass note on beat 1.'),
      item('three', 'At least 3 bass notes', RC.util.hits(bass) >= 3, 'Add more bass notes.'),
      item('kick', 'At least one bass note lands with a kick', together, 'Line one bass note up under a kick (the kick row is shown above).'),
    ];
  };

  // Mission 3 — build a named triad.
  req.triad = (midis, target) => {
    const pcs = Array.from(new Set(midis.map(T.pc)));
    const want = T.chordPcs(target);
    const extra = pcs.filter((pc) => !want.includes(pc)).map((pc) => T.NAMES[pc]);
    const missing = want.filter((pc) => !pcs.includes(pc)).map((pc) => T.NAMES[pc]);
    return [
      item('three', 'Three different notes', pcs.length === 3, 'You have ' + pcs.length + ' different note' + (pcs.length === 1 ? '' : 's') + ' selected.'),
      item('spell', 'They spell ' + T.CHORDS[target].label, missing.length === 0 && extra.length === 0,
        (missing.length ? 'Missing: ' + missing.join(', ') + '. ' : '') + (extra.length ? 'Not in this chord: ' + extra.join(', ') + '.' : '')),
    ];
  };

  // Mission 3 — a closing-time progression that leaves home and returns.
  req.progression = (prog) => {
    const others = new Set(prog.filter((c) => c !== 'C'));
    return [
      item('start', 'Starts on C (home in this song)', prog[0] === 'C', 'Set bar 1 to C.'),
      item('end', 'Ends on C', prog[prog.length - 1] === 'C', 'Set bar 4 to C.'),
      item('two', 'Uses at least two other chords on the way', others.size >= 2,
        'Bars 2 and 3 need two different chords that are not C (try F, G, Am, Dm or Em).'),
    ];
  };

  // Mission 3 — the bass grounds each chord.
  req.bassRoots = (bass, prog) => {
    const bad = [];
    const thin = [];
    bass.forEach((bar, i) => {
      if (!(bar[0] === 'R' || bar[0] === '8')) bad.push(i + 1);
      if (bar.filter((x) => x && x !== 'r').length < 2) thin.push(i + 1);
    });
    return [
      item('roots', 'Every bar starts on the root of its chord', bad.length === 0,
        'Start ' + bad.map((n) => 'bar ' + n + ' on ' + T.NAMES[T.CHORDS[prog[n - 1]].root]).join(', ') + ' (its root).'),
      item('two', 'At least 2 bass notes in every bar', thin.length === 0, 'Add a note to bar ' + thin.join(', ') + '.'),
    ];
  };

  // Mission 4 — waltz accompaniment, "oom-pah-pah", 3/4 in eighth notes (steps 0..5).
  req.waltz = (w) => [
    item('oom', 'Bass on beat 1', on(w.bass, 0), 'Put the bass (oom) on beat 1.'),
    item('pah', 'Chord on beats 2 and 3', on(w.chord, 2) && on(w.chord, 4),
      'Chord hits are still needed on ' + [2, 4].filter((i) => !on(w.chord, i)).map((i) => 'beat ' + (i / 2 + 1)).join(' and ') + '.'),
    item('accent', 'No bass on beats 2 or 3, so beat 1 stands out', !on(w.bass, 2) && !on(w.bass, 4),
      'Take the bass off ' + [2, 4].filter((i) => on(w.bass, i)).map((i) => 'beat ' + (i / 2 + 1)).join(' and ') + '.'),
  ];

  // Mission 4 — syncopation in 4/4, eighth notes (steps 0..7, beats on even steps).
  req.syncopation = (s) => {
    let push = false;
    for (let i = 1; i < 8; i += 2) if (on(s.accent, i) && !on(s.accent, (i + 1) % 8)) push = true;
    return [
      item('pulse', 'Kick keeps the pulse: 1, 2, 3 and 4', [0, 2, 4, 6].every((i) => on(s.kick, i)), 'Keep a kick on every beat.'),
      item('count', 'At least 3 claps', RC.util.hits(s.accent) >= 3, 'Add more claps.'),
      item('push', 'A clap on an "and" with no clap on the beat right after it', push,
        'Put a clap on an "and" and leave the next beat empty. That pushes the accent off the beat.'),
    ];
  };

  // Mission 5 — two kick sounds with different lengths.
  req.kicks = (boom, tight) => [
    item('boom', 'Boom kick rings for at least 0.6 seconds', boom.decay >= 0.6, 'Boom kick decay is ' + boom.decay.toFixed(2) + ' s. Raise it.'),
    item('tight', 'Tight kick lasts 0.25 seconds or less', tight.decay <= 0.25, 'Tight kick decay is ' + tight.decay.toFixed(2) + ' s. Lower it.'),
  ];

  const layerCount = (s) => M.LAYERS.filter((l) => s.layers[l]).length;
  const dynRank = (s) => M.DYNAMICS.indexOf(s.dyn);
  req.layerCount = layerCount;

  // Mission 5 — a full arrangement with contrast between sections.
  req.song = (song) => {
    const verses = song.filter((s) => s.type === 'verse');
    const choruses = song.filter((s) => s.type === 'chorus');
    const intro = song[0];
    const bars = song.reduce((n, s) => n + s.bars, 0);
    const standOut = verses.length > 0 && choruses.length > 0 && choruses.every((c) =>
      verses.every((v) => layerCount(c) > layerCount(v) || dynRank(c) > dynRank(v)));
    return [
      item('intro', 'Starts with an Intro', intro && intro.type === 'intro', 'Make the first section an Intro.'),
      item('outro', 'Ends with an Outro', song.length > 0 && song[song.length - 1].type === 'outro', 'Add an Outro as the last section.'),
      item('vc', 'Has at least one Verse and one Chorus', verses.length > 0 && choruses.length > 0, 'You need both a Verse and a Chorus.'),
      item('thin', 'The Intro is thin: 2 layers or fewer', intro && intro.type === 'intro' && layerCount(intro) <= 2,
        intro && intro.type === 'intro' ? 'The Intro has ' + layerCount(intro) + ' layers. Switch some off.' : 'Start with an Intro first.'),
      item('contrast', 'Every Chorus is louder or has more layers than every Verse', standOut,
        'Make each Chorus stand out: raise its dynamics or add layers, or make the Verses softer and thinner.'),
      item('length', 'Between 8 and 32 bars in total', bars >= 8 && bars <= 32, 'Your song is ' + bars + ' bars long.'),
    ];
  };

  RC.req = req;
})(globalThis.RC || (globalThis.RC = {}));
