/* Mission 3 — Bass and Harmony: the bass's role, triads, hearing chord changes,
   tonic in context, writing a progression and a bass line that grounds it. */
(function (RC) {
  'use strict';
  const { h, clear } = RC.ui;
  const S = RC.sources;
  const T = RC.theory;
  const M = RC.model;
  const tr = RC.transport;
  const ed = RC.ed;
  const { clone } = RC.util;

  const playChord = (midis, len) => {
    if (!RC.audio.ctx || !midis.length) return;
    RC.audio.resume().then(() => RC.audio.preview({ kind: 'chord', inst: 'pad', midis, len: len || 6 }, 0.2));
  };

  // A short timeline from a function of (bar, step) -> events, for listening examples.
  const clip = (comp, bars, fn) => ({ name: 'clip', bpm: () => comp().bpm, length: () => bars,
    bar: (i) => ({ steps: 16, perBeat: 4, beats: 4, meter: '4/4', meta: { barIndex: i } }), events: (b, s) => fn(b, s) });
  const playClip = (src) => RC.audio.resume().then(() => tr.play(src, { loop: false }));

  // ---------- Chord builder: toggle keys to stack notes ----------
  ed.ChordBuilder = (o) => {
    const sel = new Set(o.initial || []);
    const kb = ed.Keyboard({ lo: 48, hi: 71, label: 'Keyboard: tap keys to add or remove chord notes', selected: sel, labels: () => RC.app.settings().labels,
      onPress: (m) => {
        if (sel.has(m)) sel.delete(m); else { sel.add(m); RC.audio.preview({ kind: 'note', inst: 'keys', midi: m, len: 3 }, 0.2); }
        kb.sync(); if (o.onChange) o.onChange(Array.from(sel));
      } });
    const play = h('button.btn.listen', { type: 'button', onclick: () => playChord(Array.from(sel).sort((a, b) => a - b)) }, '♪ Play these notes together');
    const clr = h('button.btn.small.ghost', { type: 'button', onclick: () => { sel.clear(); kb.sync(); if (o.onChange) o.onChange([]); } }, 'Clear');
    const el = h('div.chordbuilder', kb.el, h('div.row-gap', play, clr));
    return { el, notes: () => Array.from(sel).sort((a, b) => a - b), clear() { sel.clear(); kb.sync(); }, dispose: kb.dispose };
  };

  // ---------- Progression editor: four bar slots and a chord palette ----------
  ed.ProgressionEditor = (o) => {
    let selected = 0;
    const root = h('div.progression');
    const slots = h('div.prog-slots', { role: 'radiogroup', 'aria-label': 'Choose a bar' });
    const palette = h('div.prog-palette', { role: 'group', 'aria-label': 'Chords' });
    root.append(slots, h('p.small.muted', 'Pick a bar, then pick its chord.'), palette);
    function render() {
      clear(slots); clear(palette);
      const prog = o.get();
      prog.forEach((c, i) => slots.appendChild(h('button.prog-slot', { type: 'button', role: 'radio', 'aria-checked': i === selected ? 'true' : 'false', dataset: { bar: String(i) },
        'aria-label': 'Bar ' + (i + 1) + ': ' + T.CHORDS[c].label, onclick: () => { selected = i; render(); } },
        h('small', 'Bar ' + (i + 1)), h('b', c), h('span.notes', T.chordLetters(c).join(' ')))));
      T.CHORD_ORDER.forEach((c) => palette.appendChild(h('button.btn.chordchip' + (prog[selected] === c ? '.on' : ''), { type: 'button', 'aria-pressed': prog[selected] === c ? 'true' : 'false',
        onclick: () => {
          if (o.history) o.history.push();
          prog[selected] = c;
          playChord(S.voiceChord(c), 4);
          selected = Math.min(prog.length - 1, selected + 1);
          render(); if (o.onChange) o.onChange();
        } }, h('b', c), h('small', T.CHORDS[c].quality))));
    }
    let last = null;
    const off = RC.bus.on('step', (it) => {
      if (!o.isMine || !o.isMine(it) || it.step !== 0) return;
      if (last) last.classList.remove('now');
      last = slots.querySelector('[data-bar="' + (it.bar % 4) + '"]');
      if (last) last.classList.add('now');
    });
    render();
    return { el: root, render, dispose: off };
  };

  // ---------- Bass editor: per-bar grid of chord tones ----------
  const DEGREES = [['8', 'Root, up high'], ['5', 'Fifth'], ['3', 'Third'], ['R', 'Root'], ['r', 'Rest']];
  ed.BassEditor = (o) => {
    const root = h('div.basseditor');
    function render() {
      clear(root);
      const prog = o.prog();
      const bass = o.get();
      const presets = h('div.row-gap', h('span.small', 'Quick styles:'), Object.entries(M.BASS_STYLES).map(([id, st]) => h('button.btn.small', { type: 'button',
        onclick: () => { if (o.history) o.history.push(); o.set(M.bassFromStyle(id)); render(); if (o.onChange) o.onChange(); } }, st.label)));
      root.appendChild(presets);
      const blocks = h('div.bass-bars');
      bass.forEach((bar, bi) => {
        const chord = prog[bi];
        const grid = h('div.bass-grid', { role: 'group', 'aria-label': 'Bar ' + (bi + 1) + ', chord ' + T.CHORDS[chord].label });
        grid.appendChild(h('div.bg-label.head', 'Bar ' + (bi + 1) + ' · ' + chord));
        for (let k = 0; k < 8; k++) grid.appendChild(h('div.bg-count' + (k % 2 === 0 ? '.beat' : ''), { dataset: { bar: String(bi), col: String(k) } }, k % 2 === 0 ? String(k / 2 + 1) : '&'));
        DEGREES.forEach(([deg, name]) => {
          const label = deg === 'r' ? 'Rest' : name + ' (' + T.letter(T.bassMidi(chord, deg, 2)) + ')';
          grid.appendChild(h('div.bg-label', label));
          for (let k = 0; k < 8; k++) {
            const v = bar[k];
            let held = false;
            if (v === null && deg !== 'r') { let j = k - 1; while (j >= 0 && bar[j] === null) j--; held = j >= 0 && bar[j] === deg; }
            grid.appendChild(h('button.bgc' + (v === deg ? '.on' : '') + (held ? '.hold' : '') + (k % 2 === 0 ? '.beat' : ''), {
              type: 'button', 'aria-pressed': v === deg ? 'true' : 'false', 'aria-label': label + ', bar ' + (bi + 1) + ', beat ' + (Math.floor(k / 2) + 1) + (k % 2 ? ' and' : ''),
              dataset: { bar: String(bi), col: String(k) },
              onclick: () => {
                if (o.history) o.history.push();
                bar[k] = bar[k] === deg ? null : deg;
                if (bar[k] && deg !== 'r') RC.audio.preview({ kind: 'note', inst: 'bass', midi: T.bassMidi(chord, deg, 2), len: 2 }, 0.2);
                render(); if (o.onChange) o.onChange();
              } }));
          }
        });
        blocks.appendChild(grid);
      });
      root.appendChild(blocks);
      root.appendChild(h('p.small.muted', 'Each bass note rings until the next note or a rest.'));
    }
    let lit = [];
    const off = RC.bus.on('step', (it) => {
      lit.forEach((c) => c.classList.remove('now'));
      lit = [];
      if (!o.isMine || !o.isMine(it) || it.step % 2) return;
      root.querySelectorAll('[data-bar="' + (it.bar % 4) + '"][data-col="' + it.step / 2 + '"]').forEach((c) => { c.classList.add('now'); lit.push(c); });
    });
    render();
    return { el: root, render, dispose: off };
  };

  const QUALITY_Q = (root, quality) => ({
    prompt: 'You built a triad on ' + root + '. Count the half steps (every key, black and white) from ' + root + ' up to the middle note. Is this chord major or minor?',
    options: [{ id: 'major', label: 'Major (4 half steps)' }, { id: 'minor', label: 'Minor (3 half steps)' }],
    answer: quality,
    explain: (id, ok) => (ok ? 'Right: ' + (quality === 'major' ? '4 half steps up to the middle note makes it major.' : '3 half steps up to the middle note makes it minor.') +
      ' Many listeners raised on Western pop hear minor as darker, but that is a habit of the style, not a rule of sound.' : 'Count again: start on the root key and count every key up to the middle note, black keys included.'),
  });

  RC.missions.register({
    id: 'laundromat',
    title: 'Bass and Harmony',
    place: 'Spin Cycle Laundromat',
    mentor: 'mo',
    scene: 'laundromat',
    crowd: 3,
    owns: ['bassLock', 'progression', 'bass', 'bpm'],   // bpm: the steps' tempo sliders are kept (1.8.1)
    summary: 'The bass line\'s job, triads, chord changes, the tonic, a chord progression and a bass line that grounds it.',
    outro: 'Your chords hold the melody up and your bass ties them to the drums. The laundromat hums along.',
    learned: ['Heard what a bass line adds and locked one with your kick', 'Built C, F, G and A minor triads and named major or minor',
      'Heard where a chord change happens under a melody', 'Heard the tonic as home in this song', 'Wrote a four-bar progression and a bass line on the chord roots'],
    visitText: 'The laundromat plays your chords, bass, melody and drums together.',
    soundtrack: (comp) => S.harmonyLoop(comp, { drums: true, chords: true, bass: 'line', melody: true }),
    card: (comp) => h('div', h('h4', 'Your progression'), ed.chordChips(comp.progression)),
    steps: [
      {
        id: 'role', title: 'What the bass does',
        say: ['I\'m **Mo**. Bass is the floor everybody stands on.', 'Two versions of your groove. One has a bass line. Which one?'],
        build(ctx, body) {
          const comp = () => ctx.comp;
          const a = clip(comp, 2, (b, s) => S.drumEvents(comp().patterns.A, s, { vel: 0.8 }));
          const bsrc = clip(comp, 2, (b, s) => S.drumEvents(comp().patterns.A, s, { vel: 0.8 }).concat(S.bassBarEvents(M.BASS_STYLES.pushes.bar, 'C', s, 0.95)));
          const q = ed.Question({
            prompt: 'Which version has a bass line?',
            play: [{ label: 'Version 1', fn: () => playClip(a) }, { label: 'Version 2', fn: () => playClip(bsrc) }],
            assist: () => h('p.small', 'Turn on sound captions (Settings) and watch the labels in the picture while each version plays. One of them shows "Bass".'),
            options: [{ id: '1', label: 'Version 1' }, { id: '2', label: 'Version 2' }],
            answer: '2',
            explain: (id, ok) => (ok ? 'Version 2. The bass is the low part. It plays with the kick and tells your ears which chord is underneath.' : 'Listen for a low, round note under the drums.'),
          }, () => { ctx.data.q = true; ctx.refresh(); });
          body.append(q.el);
          if (ctx.data.q) q.el.appendChild(h('p.done-note', 'Answered.'));
          return {};
        },
        done: (ctx) => ctx.data.q,
        gateText: 'Answer the question to continue.',
        term: 'bassline',
      },
      {
        id: 'lock', title: 'Lock with the kick',
        say: ['Let\'s start simple: one note, **C**. Your kick is on the top row so you can see it.', 'Play C on **beat 1**, use **at least 3 notes**, and land **at least one** of them with a kick.'],
        build(ctx, body) {
          const src = S.harmonyLoop(() => ctx.comp, { drums: true, chords: false, bass: 'lock' });
          const view = () => ({ kick: ctx.comp.patterns.A.kick, bass: ctx.comp.bassLock });
          const hist = ed.History(() => ctx.comp.bassLock, (v) => { ctx.comp.bassLock = v; grid.sync(); });
          const grid = ed.StepGrid({ label: 'Bass grid', steps: 16, perBeat: 4, get: view, history: hist,
            rows: [{ key: 'kick', label: 'Kick (yours)', color: 'var(--kick)', locked: true }, { key: 'bass', label: 'Bass: C', color: 'var(--bass)' }],
            preview: () => RC.audio.preview({ kind: 'note', inst: 'bass', midi: 36, len: 2 }, 0.2),
            isMine: (it) => it.src === src, onChange: () => { ctx.refresh(); undo.sync(); } });
          const undo = ed.undoBar(hist, () => { grid.sync(); ctx.refresh(); });
          const play = ed.playButton(() => src, { label: 'Play drums and bass' });
          body.append(h('div.rig', h('div.rig-head', h('span.rig-name', 'THE RIG'), h('span.rig-sub', 'Bass on one note')), h('div.rig-tools', play, ed.tempo(() => ctx.comp), undo), grid.el));
          return { dispose() { grid.dispose(); play._dispose(); } };
        },
        check: (ctx) => RC.req.bassLock(ctx.comp.bassLock, ctx.comp.patterns.A.kick),
      },
      {
        id: 'triads', title: 'Stack a triad',
        say: ['A **triad** is three notes: a **root**, then skip a letter for the **third**, then skip a letter for the **fifth**. C, skip D, E, skip F, G.', 'Build each one I ask for, in any octave, then tell me if it\'s major or minor.'],
        build(ctx, body) {
          const targets = ['C', 'F', 'G', 'Am'];
          ctx.data.idx = ctx.data.idx || 0;
          const task = h('p.task', { 'aria-live': 'polite' });
          const listBox = h('div.side-mini');
          const qBox = h('div');
          let cb = null;
          const draw = () => {
            clear(qBox); clear(listBox);
            listBox.appendChild(h('p.small', 'Done: ' + (targets.slice(0, ctx.data.idx).map((t) => T.CHORDS[t].label).join(', ') || 'none yet')));
            if (ctx.data.idx >= targets.length) { task.textContent = 'All four triads built and named.'; cb.el.hidden = true; return; }
            const t = targets[ctx.data.idx];
            const root = T.NAMES[T.CHORDS[t].root];
            task.textContent = 'Build a triad on ' + root + (ctx.data.idx === 0 ? ': C, E and G.' : ' (root, skip a letter, third, skip a letter, fifth).');
            const items = RC.req.triad(cb.notes(), t);
            qBox.appendChild(ed.checklist(items));
            if (RC.req.allMet(items)) {
              const q = ed.Question(QUALITY_Q(root, T.CHORDS[t].quality), () => {
                ctx.data.idx++; cb.clear(); ctx.refresh(); setTimeout(draw, 900);
              });
              qBox.appendChild(q.el);
            }
          };
          cb = ed.ChordBuilder({ onChange: () => draw() });
          body.append(h('div.rig', h('div.rig-head', h('span.rig-name', 'THE RIG'), h('span.rig-sub', 'Chord builder')), task, cb.el, qBox, listBox));
          draw();
          return cb;
        },
        done: (ctx) => (ctx.data.idx || 0) >= 4,
        gateText: 'Build and name all four triads to continue.',
        terms: ['triad', 'root'],
      },
      {
        id: 'changes', title: 'Hear the change',
        say: ['Chords sit under the melody and change while it plays. Here are four bars with your Rooftop melody on top.', 'In which bar does the chord change for the first time?'],
        build(ctx, body) {
          const prog = ['C', 'C', 'F', 'G'];
          const fixed = Object.assign(clone(ctx.comp), { progression: prog, bass: M.bassFromStyle('roots') });
          const src = S.harmonyLoop(() => fixed, { drums: false, chords: true, bass: 'line', melody: true });
          const q = ed.Question({
            prompt: 'In which bar does the chord change for the first time?',
            play: [{ label: 'Play the four bars', fn: () => playClip(Object.assign({}, src, { length: () => 4 })) }],
            assist: () => h('div.chordstrip', prog.map((c, i) => h('span', h('small', 'Bar ' + (i + 1)), h('b', c)))),
            options: ['1', '2', '3', '4'].map((x) => ({ id: x, label: 'Bar ' + x })),
            answer: '3',
            explain: (id, ok) => (ok ? 'Bar 3. Bars 1 and 2 are both C; bar 3 moves to F, then G. The melody stays the same while the ground under it shifts.'
              : 'Not that one. Listen to the low notes and the pad: when do they move?'),
          }, () => { ctx.data.q = true; ctx.refresh(); });
          body.append(q.el);
          if (ctx.data.q) q.el.appendChild(h('p.done-note', 'Answered.'));
          return {};
        },
        done: (ctx) => ctx.data.q,
        gateText: 'Answer the question to continue.',
      },
      {
        id: 'home', title: 'Coming home',
        say: ['Two endings for the same four bars. Same song, different last chord.', 'There\'s no wrong answer here. Tell me what **you** hear.'],
        build(ctx, body) {
          const make = (prog) => {
            const fixed = Object.assign(clone(ctx.comp), { progression: prog, bass: M.bassFromStyle('roots') });
            return Object.assign({}, S.harmonyLoop(() => fixed, { drums: false, chords: true, bass: 'line', melody: false }), { length: () => 4 });
          };
          const q = ed.Question({
            prompt: 'Which ending sounds more finished to you?',
            play: [{ label: 'Ending 1: C, F, G, G', fn: () => playClip(make(['C', 'F', 'G', 'G'])) }, { label: 'Ending 2: C, F, G, C', fn: () => playClip(make(['C', 'F', 'G', 'C'])) }],
            options: [{ id: '1', label: 'Ending 1 sounds more finished' }, { id: '2', label: 'Ending 2 sounds more finished' }, { id: 'same', label: 'They sound about the same to me' }],
            answer: null,
            explain: () => 'Thanks. This song uses the notes of C major, so C is its home: the tonic. Ending 2 goes back to C, and many listeners who grew up with this kind of music hear it as finished. Ending 1 stops on G and leaves things hanging. Other styles and traditions treat endings differently, so your ears are not wrong.',
          }, (id) => { ctx.data.answer = id; ctx.refresh(); });
          body.append(q.el);
          if (ctx.data.answer) q.el.appendChild(h('p.done-note', 'You answered: ' + ({ 1: 'Ending 1', 2: 'Ending 2', same: 'about the same' }[ctx.data.answer]) + '.'));
          return {};
        },
        done: (ctx) => Boolean(ctx.data.answer),
        gateText: 'Pick the answer that matches what you hear.',
        term: 'tonic',
      },
      {
        id: 'progression', title: 'Closing-time progression',
        say: ['I need a four-bar loop for closing time. It should **start at home on C**, go somewhere, and **come back to C** at the end.', 'Use **at least two other chords** in between. Lots of answers work: C F G C, C Am F C, C G Am C, and more.'],
        build(ctx, body) {
          const src = S.harmonyLoop(() => ctx.comp, { drums: true, chords: true, bass: 'line', melody: true });
          const hist = ed.History(() => ctx.comp.progression, (v) => { ctx.comp.progression = v; pe.render(); });
          const pe = ed.ProgressionEditor({ get: () => ctx.comp.progression, history: hist, isMine: (it) => it.src === src, onChange: () => { ctx.refresh(); undo.sync(); } });
          const undo = ed.undoBar(hist, () => { pe.render(); ctx.refresh(); });
          const play = ed.playButton(() => src, { label: 'Play the loop' });
          body.append(h('div.rig', h('div.rig-head', h('span.rig-name', 'THE RIG'), h('span.rig-sub', 'Chord progression · key of C')), h('div.rig-tools', play, undo), pe.el));
          return { dispose() { pe.dispose(); play._dispose(); } };
        },
        check: (ctx) => RC.req.progression(ctx.comp.progression),
        term: 'progression',
      },
      {
        id: 'bass', title: 'Ground the chords',
        say: ['Now the bass line for your progression. The rows change with each bar\'s chord, so the **root** row always matches.', 'Start **every bar on its root** and play **at least 2 notes per bar**. Try a quick style, then make it yours.'],
        build(ctx, body) {
          const src = S.harmonyLoop(() => ctx.comp, { drums: true, chords: true, bass: 'line', melody: true });
          const hist = ed.History(() => ctx.comp.bass, (v) => { ctx.comp.bass = v; be.render(); });
          const be = ed.BassEditor({ get: () => ctx.comp.bass, set: (v) => { ctx.comp.bass = v; }, prog: () => ctx.comp.progression, history: hist,
            isMine: (it) => it.src === src, onChange: () => { ctx.refresh(); undo.sync(); } });
          const undo = ed.undoBar(hist, () => { be.render(); ctx.refresh(); });
          const play = ed.playButton(() => src, { label: 'Play everything' });
          body.append(h('div.rig', h('div.rig-head', h('span.rig-name', 'THE RIG'), h('span.rig-sub', 'Bass line · ' + ctx.comp.progression.join(' · '))), h('div.rig-tools', play, ed.tempo(() => ctx.comp), undo), be.el));
          return { dispose() { be.dispose(); play._dispose(); } };
        },
        check: (ctx) => RC.req.bassRoots(ctx.comp.bass, ctx.comp.progression),
      },
      {
        id: 'soundtrack', title: 'The laundromat hums',
        say: ['Drums, bass, chords and Rosa\'s melody with your answer. Every washer in here is spinning to **your progression** now.'],
        build(ctx, body) {
          const src = S.harmonyLoop(() => ctx.comp, { drums: true, chords: true, bass: 'line', melody: true });
          const play = ed.playButton(() => src, { label: 'Play the laundromat' });
          body.append(h('div.center-stack', play, h('p.muted', 'Your progression: ' + ctx.comp.progression.join(' · '))));
          if (RC.audio.running()) tr.play(src, { loop: true });
          return { dispose: play._dispose };
        },
      },
    ],
  });
})(globalThis.RC || (globalThis.RC = {}));
