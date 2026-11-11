/* Musical sources: functions that turn the player's composition into timelines the
   transport can play. Sources read the composition lazily, so edits made during
   playback are heard on the next step. */
(function (RC) {
  'use strict';
  const T = RC.theory;
  const M = RC.model;
  const S = {};

  const DYN_VEL = { p: 0.45, mf: 0.72, f: 1 };
  S.DYN_VEL = DYN_VEL;
  M.WALTZ_CHORDS = ['C', 'C', 'G', 'C'];

  // Close chord voicing between A3 and G#4 so changes move smoothly.
  S.voiceChord = (name) => T.chordPcs(name).map((pc) => 57 + ((pc - 9 + 12) % 12)).sort((a, b) => a - b);

  S.drumEvents = (p, step, o) => {
    o = o || {};
    const v = o.vel === undefined ? 1 : o.vel;
    const out = [];
    if (!p) return out;
    if (p.kick[step]) out.push({ kind: 'drum', voice: 'kick', kit: o.kit || 'main', vel: v });
    if (p.snare[step]) out.push({ kind: 'drum', voice: 'snare', vel: 0.85 * v, pan: 0.05 });
    if (p.clap[step]) out.push({ kind: 'drum', voice: 'clap', vel: 0.8 * v, pan: 0.12 });
    if (p.hat[step]) out.push({ kind: 'drum', voice: 'hat', vel: (step % 4 === 0 ? 0.5 : 0.38) * v, pan: -0.22 });
    if (p.open && p.open[step]) out.push({ kind: 'drum', voice: 'open', vel: 0.4 * v, pan: -0.22 });
    if (p.perc && p.perc[step]) out.push({ kind: 'drum', voice: o.perc || 'shaker', vel: 0.55 * v, pan: 0.3 });
    return out;
  };
  const BAR16 = { steps: 16, perBeat: 4, beats: 4, meter: '4/4' };
  const bar16 = (meta) => Object.assign({}, BAR16, { meta: meta || {} });

  const melodySlotEvents = (slots, step16, inst, vel) => {
    if (step16 % 2) return [];
    const k = step16 / 2;
    return T.melodyEvents(slots).filter((n) => n.step === k).map((n) => ({ kind: 'note', inst, midi: n.midi, len: n.len * 2, vel }));
  };
  const bassBarEvents = (bar, chord, step16, vel, inst) => {
    if (step16 % 2) return [];
    const k = step16 / 2;
    const deg = bar[k];
    if (!deg || deg === 'r') return [];
    let len = 1;
    while (k + len < 8 && bar[k + len] === null) len++;
    return [{ kind: 'note', inst: inst || 'bass', midi: T.bassMidi(chord, deg, 2), len: len * 2, vel }];
  };
  S.bassBarEvents = bassBarEvents;

  // A single drum bar on loop. getPattern() is read every step.
  S.drumLoop = (getPattern, o) => {
    o = o || {};
    return {
      name: o.name || 'drums',
      bpm: o.bpm || (() => 96),
      length: () => 1,
      bar: () => bar16(o.meta),
      events: (b, s) => S.drumEvents(getPattern(), s, o.percFn ? Object.assign({}, o, { perc: o.percFn() }) : o),
    };
  };

  // Mission 1 arrangement: bars of Pattern A / Pattern B.
  S.arrangement = (comp, getSlots) => ({
    name: 'arrangement',
    bpm: () => comp().bpm,
    length: () => getSlots().length,
    bar: (i) => bar16({ slot: i, pattern: getSlots()[i], section: getSlots()[i] }),
    events: (b, s) => {
      const c = comp();
      const id = getSlots()[b];
      return S.drumEvents(c.patterns[id] || c.patterns.A, s);
    },
  });

  // Two-bar melody (call + response) with optional drum pattern A.
  S.melodyLoop = (comp, o) => {
    o = o || {};
    return {
      name: 'melody',
      bpm: () => comp().bpm,
      length: () => (o.only ? 1 : 2),
      bar: (i) => bar16({ part: o.only || (i === 0 ? 'call' : 'response') }),
      events: (b, s) => {
        const c = comp();
        const part = o.only || (b === 0 ? 'call' : 'response');
        const out = o.drums === false ? [] : S.drumEvents(c.patterns.A, s, { vel: 0.7 });
        return out.concat(melodySlotEvents(c.melody[part], s, o.inst || 'keys', 0.9));
      },
    };
  };

  // Four-bar harmony loop: chords, bass, optional melody and drums.
  S.harmonyLoop = (comp, o) => {
    o = Object.assign({ drums: true, chords: true, bass: 'line', melody: false }, o || {});
    return {
      name: 'harmony',
      bpm: () => comp().bpm,
      length: () => 4,
      bar: (i) => bar16({ chord: comp().progression[i], barIndex: i }),
      events: (b, s) => {
        const c = comp();
        const chord = c.progression[b];
        let out = o.drums ? S.drumEvents(c.patterns.A, s, { vel: 0.7 }) : [];
        if (o.chords && s === 0) out.push({ kind: 'chord', inst: 'pad', midis: S.voiceChord(chord), len: 16, vel: 0.9 });
        if (o.bass === 'line') out = out.concat(bassBarEvents(c.bass[b], chord, s, 0.9));
        if (o.bass === 'lock' && c.bassLock[s]) out.push({ kind: 'note', inst: 'bass', midi: 36, len: 2, vel: 0.9 });
        if (o.melody) out = out.concat(melodySlotEvents(b % 2 === 0 ? c.melody.call : c.melody.response, s, c.melodyInstrument || 'keys', 0.8));
        return out;
      },
    };
  };

  // 3/4 waltz: four bars of six eighth-note steps.
  const BAR34 = { steps: 6, perBeat: 2, beats: 3, meter: '3/4' };
  S.waltzEvents = (c, b, s, vel, layers) => {
    layers = layers || { drums: true, bass: true, chords: true, melody: true };
    const chord = M.WALTZ_CHORDS[b % 4];
    const out = [];
    if (layers.bass && c.waltz.bass[s]) out.push({ kind: 'note', inst: 'pluck', midi: T.chordRoot(chord, 2), len: 2, vel: vel });
    if (layers.chords && c.waltz.chord[s]) out.push({ kind: 'chord', inst: 'stab', midis: S.voiceChord(chord), len: 1, vel: 0.85 * vel });
    if (layers.drums && s === 0) out.push({ kind: 'drum', voice: 'shaker', vel: 0.5 * vel });
    if (layers.drums && (s === 2 || s === 4)) out.push({ kind: 'drum', voice: 'shaker', vel: 0.3 * vel });
    if (layers.melody) {
      const ev = T.melodyEvents(M.WALTZ_MELODY[b % 4]).find((n) => n.step === s);
      if (ev) out.push({ kind: 'note', inst: c.melodyInstrument || 'keys', midi: ev.midi, len: ev.len, vel: 0.75 * vel });
    }
    return out;
  };
  S.waltzLoop = (comp, o) => {
    o = o || {};
    return {
      name: 'waltz',
      bpm: () => o.bpm || 132,
      length: () => 4,
      bar: (i) => Object.assign({}, BAR34, { meta: { chord: M.WALTZ_CHORDS[i], barIndex: i } }),
      events: (b, s) => S.waltzEvents(comp(), b, s, 1, o.layers),
    };
  };

  // Syncopation bar in 4/4, eighth notes: kick + clap accents + steady shaker.
  const BAR8 = { steps: 8, perBeat: 2, beats: 4, meter: '4/4' };
  S.syncLoop = (comp, o) => {
    o = o || {};
    return {
      name: 'sync',
      bpm: () => o.bpm || 100,
      length: () => 1,
      bar: () => Object.assign({}, BAR8, { meta: {} }),
      events: (b, s) => {
        const c = comp();
        const out = [{ kind: 'drum', voice: 'hat', vel: 0.32, pan: -0.2 }];
        if (c.sync.kick[s]) out.push({ kind: 'drum', voice: 'kick', vel: 0.9 });
        if (c.sync.accent[s]) out.push({ kind: 'drum', voice: 'clap', vel: 0.9, pan: 0.1 });
        return out;
      },
    };
  };

  // The full song. Each section maps to bars; a final hit gives a clear ending.
  S.songBars = (song) => {
    const bars = [];
    song.forEach((sec, si) => {
      for (let k = 0; k < sec.bars; k++) bars.push({ si, k, sec });
    });
    return bars;
  };
  S.songEvents = (c, sec, k, s, extra) => {
    const vel = DYN_VEL[sec.dyn] || 0.72;
    const L = sec.layers;
    if (sec.type === 'interlude') return S.waltzEvents(c, k, s, vel, L);
    let out = [];
    const chord = c.progression[k % 4];
    if (L.drums) {
      out = out.concat(S.drumEvents(c.patterns[sec.pattern] || c.patterns.A, s, { vel, kit: sec.kick, perc: c.percVoice }));
      if (extra && extra.fill && k === sec.bars - 1 && s >= 12) out.push({ kind: 'drum', voice: 'snare', vel: 0.5 + (s - 12) * 0.12 });
    }
    if (L.chords && s === 0) out.push({ kind: 'chord', inst: 'pad', midis: S.voiceChord(chord), len: 16, vel: vel });
    if (L.bass) out = out.concat(bassBarEvents(c.bass[k % 4], chord, s, vel));
    if (L.melody) out = out.concat(melodySlotEvents(k % 2 === 0 ? c.melody.call : c.melody.response, s, c.melodyInstrument || 'keys', vel));
    return out;
  };
  S.song = (comp, o) => {
    o = o || {};
    const bars = () => S.songBars(comp().song || []);
    return {
      name: 'song',
      fillAll: false,
      fillSection: -1,
      onStart: () => { if (RC.audio && RC.audio.syncKicks) RC.audio.syncKicks(comp().kicks); },
      bpm: () => comp().bpm,
      length: () => bars().length + (o.ending ? 1 : 0),
      bar: (i) => {
        const list = bars();
        if (i >= list.length) return Object.assign({}, BAR16, { meta: { ending: true, section: 'End' } });
        const b = list[i];
        const base = b.sec.type === 'interlude' ? Object.assign({}, BAR34, { perBeat: 2 }) : BAR16;
        return Object.assign({}, base, { meta: { si: b.si, k: b.k, type: b.sec.type, section: M.SECTION_LABEL[b.sec.type], dyn: b.sec.dyn, first: b.k === 0 } });
      },
      events(i, s) {
        const c = comp();
        const list = bars();
        if (i >= list.length) {
          if (s !== 0) return [];
          return [{ kind: 'drum', voice: 'kick', kit: 'boom', vel: 1 }, { kind: 'drum', voice: 'crash', vel: 0.9 },
            { kind: 'chord', inst: 'pad', midis: S.voiceChord('C'), len: 16, vel: 1 },
            { kind: 'note', inst: 'bass', midi: 36, len: 12, vel: 1 },
            { kind: 'note', inst: c.melodyInstrument || 'keys', midi: 72, len: 12, vel: 0.8 }];
        }
        const b = list[i];
        return S.songEvents(c, b.sec, b.k, s, { fill: this.fillAll || this.fillSection === b.si });
      },
    };
  };
  RC.sources = S;
})(globalThis.RC || (globalThis.RC = {}));
