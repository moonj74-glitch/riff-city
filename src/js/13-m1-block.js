/* Mission 1 — Block Party: pulse, beats and bars, subdivision, backbeat, loops,
   variation, arrangement, and an early Bronx DJ workshop. */
(function (RC) {
  'use strict';
  const { h, clear } = RC.ui;
  const S = RC.sources;
  const M = RC.model;
  const tr = RC.transport;
  const ed = RC.ed;
  const { clone } = RC.util;

  ed.DRUM_ROWS = [
    { key: 'kick', label: 'Kick', color: 'var(--kick)' },
    { key: 'snare', label: 'Snare', color: 'var(--snare)' },
    { key: 'clap', label: 'Clap', color: 'var(--clap)' },
    { key: 'hat', label: 'Hi-hat', color: 'var(--hat)' },
  ];
  const previewDrum = (key) => RC.audio.preview({ kind: 'drum', voice: key, vel: 0.9 });

  // The Rig's drum panel: play, tempo, undo/redo, optional A/B listening, grid.
  ed.drumPanel = (ctx, o) => {
    const comp = () => ctx.comp;
    let hearing = o.hear ? o.hear.options[o.hear.options.length - 1].id : null;
    const getPlaying = () => (o.hear ? o.hear.get(hearing) : o.get());
    const src = S.drumLoop(getPlaying, { bpm: () => ctx.comp.bpm, kit: 'main', percFn: o.perc });
    const hist = ed.History(() => o.get(), (v) => { o.set(v); grid.sync(); }, () => undo.sync && undo.sync());
    const grid = ed.StepGrid({
      label: o.label || 'Drum grid', steps: 16, perBeat: 4, rows: o.rows || ed.DRUM_ROWS,
      get: o.get, history: hist, preview: previewDrum, isMine: (it) => it.src === src,
      onChange: () => { ctx.refresh(); if (o.onChange) o.onChange(); },
    });
    const undo = ed.undoBar(hist, () => { grid.sync(); ctx.refresh(); });
    const play = ed.playButton(() => src, { label: o.playLabel || 'Play loop' });
    const tools = h('div.rig-tools', play, ed.tempo(comp), undo);
    let hearBox = null;
    if (o.hear) {
      hearBox = h('div.seg', { role: 'radiogroup', 'aria-label': 'Hear' }, h('span.seg-label', 'Hear:'),
        o.hear.options.map((op) => h('button.seg-btn', {
          type: 'button', role: 'radio', 'aria-checked': op.id === hearing ? 'true' : 'false', dataset: { id: op.id },
          onclick: (e) => {
            hearing = op.id;
            hearBox.querySelectorAll('.seg-btn').forEach((b) => b.setAttribute('aria-checked', b === e.currentTarget ? 'true' : 'false'));
            note.textContent = op.note || '';
          },
        }, op.label)));
      tools.appendChild(hearBox);
    }
    const note = h('p.hear-note', { 'aria-live': 'polite' });
    const panel = h('div.rig', h('div.rig-head', h('span.rig-name', 'THE RIG'), h('span.rig-sub', o.title || 'Drum grid · one bar of 4/4')), tools, note, grid.el);
    return { el: panel, src, grid, dispose() { grid.dispose(); play._dispose(); } };
  };

  // Simple dot timeline used as a visual hint for rhythm questions.
  const dotLine = (hits, steps, label) => h('div.dotline', { role: 'img', 'aria-label': label },
    RC.util.range(steps).map((i) => h('span' + (hits.includes(i) ? '.on' : '') + (i % 4 === 0 ? '.beat' : ''))));

  const playOnce = (getPattern, bars, bpm) => {
    if (!RC.audio.ctx) return;
    const base = S.drumLoop(getPattern, { bpm: () => bpm || 96 });
    const src = Object.assign({}, base, { length: () => bars || 2, bar: () => ({ steps: 16, perBeat: 4, beats: 4, meter: '4/4', meta: {} }) });
    RC.audio.resume().then(() => tr.play(src, { loop: false }));
  };
  ed.playOnce = playOnce;

  // ---------------- DJ workshop: two copies of one original record ----------------
  const REC_BARS = 8;
  const REC_LEN = REC_BARS * 16;
  const BREAK_START = 32;
  const BREAK_END = 64;
  const RECORD = (() => {
    const out = [];
    for (let b = 0; b < REC_BARS; b++) {
      const isBreak = b === 2 || b === 3;
      const steps = RC.util.filled(16, () => []);
      const kick = b === 3 ? [0, 7, 10, 11] : [0, 6, 10];
      kick.forEach((s) => steps[s].push({ kind: 'drum', voice: 'kick', vel: 1 }));
      [4, 12].forEach((s) => steps[s].push({ kind: 'drum', voice: 'snare', vel: 0.9 }));
      [7, 15].forEach((s) => steps[s].push({ kind: 'drum', voice: 'snare', vel: 0.26 }));
      for (let s = 0; s < 16; s += 2) if (s !== 14) steps[s].push({ kind: 'drum', voice: 'hat', vel: s % 4 === 0 ? 0.45 : 0.32, pan: -0.2 });
      steps[14].push({ kind: 'drum', voice: 'open', vel: 0.36, pan: -0.2 });
      const bass = isBreak ? [[0, 45, 4], [6, 48, 2], [8, 50, 4], [14, 43, 2]]
        : [[0, 45, 3], [3, 45, 1], [6, 48, 2], [8, 50, 2], [10, 52, 1], [11, 55, 1], [12, 52, 2], [14, 50, 2]];
      bass.forEach(([s, m, l]) => steps[s].push({ kind: 'note', inst: 'bass', midi: m, len: l, vel: 0.85 }));
      if (!isBreak) {
        const chord = b % 2 === 0 ? [57, 60, 64, 67] : [57, 62, 66, 69];
        [[4, 1], [10, 2]].forEach(([s, l]) => steps[s].push({ kind: 'chord', inst: 'stab', midis: chord, len: l, vel: 0.85 }));
        const horn = b % 2 === 0 ? [[0, 76, 2], [3, 79, 1], [4, 81, 3], [8, 79, 2], [10, 76, 2], [12, 74, 4]] : [[0, 72, 2], [2, 74, 2], [4, 76, 4], [12, 69, 4]];
        horn.forEach(([s, m, l]) => steps[s].push({ kind: 'note', inst: 'horn', midi: m, len: l, vel: 0.7 }));
      }
      steps.forEach((s) => out.push(s));
    }
    return out;
  })();
  RC.DJ = { RECORD, BREAK_START, BREAK_END, REC_LEN };

  function newDecks() {
    return { live: 'A', armed: null, streak: 0, best: 0, handsOn: false, cuedOnce: false,
      decks: { A: { pos: 0, running: true, cued: false }, B: { pos: 0, running: false, cued: false } } };
  }
  // One step of the two-deck timeline. Called by the transport in order.
  function deckStep(ws, info) {
    const otherId = ws.live === 'A' ? 'B' : 'A';
    const live = ws.decks[ws.live];
    const other = ws.decks[otherId];
    let note = null;
    if (ws.armed === otherId && other.cued) {
      const atEnd = live.pos === BREAK_END;
      // With timing help, wait for the live copy's break to end. If its break is already
      // over, drop at the next bar line instead of waiting for the record to come round.
      const go = ws.handsOn ? live.pos % 4 === 0 : (atEnd || (live.pos > BREAK_END && live.pos % 16 === 0));
      if (go) {
        ws.live = otherId;
        other.running = true;
        other.cued = false;
        ws.armed = null;
        if (atEnd) { ws.streak++; ws.best = Math.max(ws.best, ws.streak); note = 'clean'; } else { ws.streak = 0; note = 'rough'; }
      }
    }
    const L = ws.decks[ws.live];
    if (L.pos === BREAK_END && note === null) { if (ws.streak > 0) note = 'ranout'; ws.streak = 0; }
    const evs = RECORD[L.pos] || [];
    ['A', 'B'].forEach((id) => { const d = ws.decks[id]; if (d.running) d.pos = (d.pos + 1) % REC_LEN; });
    info.meta.snap = { live: ws.live, A: ws.decks.A.pos, B: ws.decks.B.pos, streak: ws.streak, note };
    return evs;
  }
  RC.DJ.newDecks = newDecks;
  RC.DJ.deckStep = deckStep;

  function workshop(ctx, body) {
    const ws = newDecks();
    ws.best = 0;
    const src = { name: 'decks', bpm: () => 100, length: () => 1e9,
      bar: () => ({ steps: 16, perBeat: 4, beats: 4, meter: '4/4', meta: {} }),
      events: (b, s, info) => deckStep(ws, info) };
    const msg = h('p.deck-msg', { 'aria-live': 'polite' }, 'Drop the needle on copy 1 to start.');
    const streakEl = h('p.streak', 'Break extended: 0 of 3 in a row');
    const deckEls = {};
    const record = (id) => RC.ui.svg(`<svg class="vinyl" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="56" class="v-disc"/>
      <circle cx="60" cy="60" r="44" class="v-groove"/><circle cx="60" cy="60" r="34" class="v-groove"/><circle cx="60" cy="60" r="20" class="v-label ${id}"/>
      <text x="60" y="58" text-anchor="middle" class="v-text">RIFF CITY</text><text x="60" y="68" text-anchor="middle" class="v-text">copy ${id === 'A' ? 1 : 2}</text><circle cx="60" cy="60" r="2.5" class="v-hole"/></svg>`);
    const mapBar = () => h('div.recmap', { 'aria-hidden': 'true' },
      h('span.seg-intro', 'Intro'), h('span.seg-break', 'BREAK'), h('span.seg-full', 'Full band'), h('i.needle'));
    ['A', 'B'].forEach((id) => {
      const cue = h('button.btn', { type: 'button', onclick: () => {
        const d = ws.decks[id];
        if (ws.live === id && tr.isPlaying(src)) return;
        d.pos = BREAK_START; d.running = false; d.cued = true; ws.cuedOnce = true;
        ctx.data.cued = true;
        say('Copy ' + (id === 'A' ? 1 : 2) + ' is cued at the start of the break. Now drop it.');
        sync(); ctx.refresh();
      } }, 'Cue to break');
      const drop = h('button.btn.primary', { type: 'button', onclick: () => {
        if (!tr.isPlaying(src)) return;
        ws.armed = id;
        say(ws.handsOn ? 'Dropping on the next beat…' : 'Ready. It drops in as soon as the live copy\'s break ends.');
        sync();
      } }, 'Drop it');
      const el = h('div.deck', { dataset: { deck: id } }, h('div.deck-top', h('h4', 'Copy ' + (id === 'A' ? 1 : 2)), h('span.live-badge', 'LIVE')),
        record(id), mapBar(), h('div.row-gap', cue, drop));
      deckEls[id] = { el, cue, drop };
    });
    const startBtn = h('button.btn.primary.big', { type: 'button', onclick: () => {
      if (!RC.audio.ctx) return;
      if (tr.isPlaying(src)) { tr.stop(); sync(); return; }
      const keepBest = ws.best;
      Object.assign(ws, newDecks(), { best: keepBest, handsOn: hands.checked });
      RC.audio.resume().then(() => { tr.play(src, { loop: true }); say('Copy 1 is live. Cue copy 2 to the break before copy 1\'s break runs out.'); sync(); });
    } }, '▶ Drop the needle on copy 1');
    const hands = h('input', { type: 'checkbox', id: 'handson', onchange: () => { ws.handsOn = hands.checked; say(hands.checked ? 'Hands-on timing: your drop lands on the next beat. Time it for the end of the break.' : 'Timing help is on: the game waits for the end of the break for you.'); } });
    function say(t) { msg.textContent = t; }
    function sync() {
      const playing = tr.isPlaying(src);
      startBtn.textContent = playing ? '■ Stop the decks' : '▶ Drop the needle on copy 1';
      ['A', 'B'].forEach((id) => {
        const d = deckEls[id];
        const isLive = ws.live === id && playing;
        d.el.classList.toggle('is-live', isLive);
        d.el.classList.toggle('spinning', playing && ws.decks[id].running);
        d.el.classList.toggle('cued', ws.decks[id].cued);
        d.el.classList.toggle('armed', ws.armed === id);
        d.cue.disabled = !playing || isLive;
        d.drop.disabled = !playing || isLive || !ws.decks[id].cued;
      });
    }
    const off = RC.bus.on('step', (it) => {
      if (it.src !== src) return;
      const snap = it.info.meta.snap;
      if (!snap) return;
      ['A', 'B'].forEach((id) => {
        const needle = deckEls[id].el.querySelector('.needle');
        needle.style.left = ((snap[id] / REC_LEN) * 100).toFixed(1) + '%';
      });
      streakEl.textContent = 'Break extended: ' + Math.min(3, snap.streak) + ' of 3 in a row' + (ctx.data.best >= 3 ? ' · done' : '');
      if (snap.note === 'clean') { say('Smooth. The break keeps going on the other copy. Now cue the first copy back to the break.'); ctx.data.best = Math.max(ctx.data.best || 0, snap.streak); ctx.refresh(); }
      if (snap.note === 'rough') say('That switch jumped in the middle of the music. Wait for the end of the break, or turn timing help back on.');
      if (snap.note === 'ranout') say('The break ran out and the full band came back. Cue the other copy and drop it before the break ends.');
      sync();
    });
    const offT = RC.bus.on('transport', sync);
    body.append(
      h('div.row-gap.center', startBtn),
      streakEl, msg,
      h('div.decks', deckEls.A.el, h('div.xfader', { 'aria-hidden': 'true' }, h('span', '1'), h('i'), h('span', '2')), deckEls.B.el),
      h('label.check', hands, ' Hands-on timing (no help, optional)'));
    sync();
    return { dispose() { off(); offT(); tr.stop(); } };
  }

  // ---------------- Mission definition ----------------
  RC.missions.register({
    id: 'block',
    title: 'Block Party',
    place: 'The Block',
    mentor: 'dee',
    scene: 'block',
    crowd: 5,
    owns: ['patterns', 'arrangement', 'bpm'],
    summary: 'Pulse, beats, bars, backbeat, loops and variation, plus the early Bronx DJs who stretched the break.',
    outro: 'The block is dancing to a groove you built, and you know where looping a break came from.',
    learned: ['Told a steady pulse from a rhythm and counted four beats in a bar', 'Split beats in two with the hi-hat (subdivision)',
      'Put a backbeat on 2 and 4 in a 4/4 groove', 'Made Pattern B, a variation that keeps the backbeat',
      'Arranged your patterns into a short track', 'Extended a break with two copies of one record, the way early Bronx DJs did'],
    visitText: 'The Block plays your arrangement now. Dancers move to what you made: bounces on your kicks, claps on your snares and claps.',
    soundtrack: (comp) => S.arrangement(comp, () => comp().arrangement),
    card: (comp) => h('div.card-grid',
      h('div', h('h4', 'Pattern A'), ed.miniGrid(comp.patterns.A, ed.DRUM_ROWS, 16, 4, 'Pattern A drum grid')),
      comp.patterns.B ? h('div', h('h4', 'Pattern B'), ed.miniGrid(comp.patterns.B, ed.DRUM_ROWS, 16, 4, 'Pattern B drum grid')) : null,
      h('div', h('h4', 'Arrangement'), h('p.arr-line', comp.arrangement.join(' · ')))),
    steps: [
      {
        id: 'start', title: 'Start the Music',
        say: ['Hey, I\'m **Dee**. The speakers are hooked up, but the whole block is just standing around.', 'Hit the switch and let\'s hear what we\'ve got.'],
        build(ctx, body) {
          const src = S.drumLoop(() => ctx.comp.patterns.A, { bpm: () => ctx.comp.bpm });
          const btn = h('button.btn.primary.huge', { type: 'button', onclick: () => {
            RC.audio.resume().then(() => { tr.play(src, { loop: true }); ctx.data.started = true; ctx.refresh(); btn.textContent = '♪ The speakers are on'; });
          } }, '⏻ Start the Music');
          body.append(h('div.center-stack', btn, h('p.muted', 'Dee\'s starter groove: a kick drum and a steady hi-hat. Headphones help, and the volume control is at the top of the page.')));
          if (ctx.data.started) btn.textContent = '♪ Play the starter groove again';
          return { dispose() {} };
        },
        done: (ctx) => ctx.data.started,
        gateText: 'Press Start the Music.',
      },
      {
        id: 'pulse', title: 'Pulse and rhythm',
        say: ['Two things are going on in any groove. Listen to these two examples.', 'Then count along with my groove and tell me how many beats come before it starts over.'],
        build(ctx, body) {
          const pulse = M.row([0, 4, 8, 12]);
          const rhythm = M.row([0, 3, 6, 8, 10, 11]);
          const pA = Object.assign(M.emptyPattern(), { kick: pulse });
          const pB = Object.assign(M.emptyPattern(), { clap: rhythm });
          const q1 = ed.Question({
            prompt: 'Which example is a steady pulse: evenly spaced beats you could march to?',
            play: [{ label: 'Example A', fn: () => playOnce(() => pA, 2) }, { label: 'Example B', fn: () => playOnce(() => pB, 2) }],
            assist: () => h('div', h('p.small', 'Each dot is a sound. Look at the spacing.'), h('p.small', 'Example A'), dotLine([0, 4, 8, 12], 16, 'Example A: four evenly spaced dots'),
              h('p.small', 'Example B'), dotLine([0, 3, 6, 8, 10, 11], 16, 'Example B: six unevenly spaced dots')),
            options: [{ id: 'A', label: 'Example A' }, { id: 'B', label: 'Example B' }],
            answer: 'A',
            explain: (id, ok) => (ok ? 'Yes. A is the pulse: every sound is the same distance apart. B is a rhythm: long and short gaps. Grooves lay rhythms over a pulse.'
              : 'Not that one. Listen for which one has equal gaps every time, or use the visual hint.'),
          }, () => { ctx.data.q1 = true; ctx.refresh(); });
          const src = S.drumLoop(() => ctx.comp.patterns.A, { bpm: () => ctx.comp.bpm });
          const q2 = ed.Question({
            prompt: 'Count along with Dee\'s groove. How many beats are in one bar before it starts over?',
            play: [{ label: 'Play Dee\'s groove', fn: () => RC.audio.resume().then(() => tr.play(src, { loop: true })) }],
            assist: () => h('p.small', 'Watch the beat lights in the picture above while the groove plays. They count up and go back to 1.'),
            options: [{ id: '2', label: '2' }, { id: '3', label: '3' }, { id: '4', label: '4' }, { id: '6', label: '6' }],
            answer: '4',
            explain: (id, ok) => (ok ? 'Four. One bar of this groove has four beats, then it loops back to beat 1. That is why it is called 4/4 time.' : 'Count again with the beat lights: 1, 2, 3, 4, back to 1.'),
          }, () => { ctx.data.q2 = true; ctx.refresh(); });
          body.append(q1.el, q2.el);
          if (ctx.data.q1) body.querySelector('.question').appendChild(h('p.done-note', 'Answered.'));
          if (ctx.data.q2) body.querySelectorAll('.question')[1].appendChild(h('p.done-note', 'Answered.'));
          const practice = h('details.practice', h('summary', 'Optional: tap along with the pulse'));
          let tapper = null;
          practice.addEventListener('toggle', () => {
            if (practice.open && !tapper) { tapper = ed.TapAlong(ctx); practice.appendChild(tapper.el); }
          });
          body.append(practice);
          return { dispose() { if (tapper) tapper.dispose(); } };
        },
        done: (ctx) => ctx.data.q1 && ctx.data.q2,
        gateText: 'Answer both questions to continue. You can listen as many times as you like.',
        terms: ['pulse', 'rhythm', 'bar'],
      },
      {
        id: 'subdivide', title: 'Split the beat',
        say: ['This is **the Rig**: one bar of drums. Each column is a step, and the numbers are the four beats.', 'Right now the hi-hat only hits on the beats. Make it count **"1 and 2 and 3 and 4 and"**: add a hi-hat on every **&**.'],
        build(ctx, body) {
          const p = ed.drumPanel(ctx, { get: () => ctx.comp.patterns.A, set: (v) => { ctx.comp.patterns.A = v; } });
          body.append(p.el);
          return p;
        },
        check: (ctx) => RC.req.subdivision(ctx.comp.patterns.A),
        term: 'subdivision',
      },
      {
        id: 'backbeat', title: 'Put it on 2 and 4',
        say: ['This groove is in **4/4**. Listen to the crowd: they want to clap on beats **2 and 4**.', 'Put a **snare or a clap** on beats 2 and 4. Keep beats 1 and 3 free of snare and clap so 2 and 4 stand out. Extra quiet snares on other steps are fine.'],
        build(ctx, body) {
          if (!ctx.data.before) ctx.data.before = clone(ctx.comp.patterns.A);
          const demo = () => { const d = clone(ctx.comp.patterns.A); d.clap = M.row([4, 12]); d.snare = RC.util.filled(16, 0); return d; };
          body.append(h('div.row-gap', h('button.btn.listen', { type: 'button', onclick: () => playOnce(demo, 2, ctx.comp.bpm) }, '♪ Hear the crowd clap on 2 and 4')));
          const p = ed.drumPanel(ctx, {
            get: () => ctx.comp.patterns.A, set: (v) => { ctx.comp.patterns.A = v; },
            hear: { get: (id) => (id === 'before' ? ctx.data.before : ctx.comp.patterns.A),
              options: [{ id: 'before', label: 'Before', note: 'Playing the groove as it was before this step.' }, { id: 'now', label: 'Now', note: '' }] },
          });
          body.append(p.el);
          return p;
        },
        check: (ctx) => RC.req.backbeat(ctx.comp.patterns.A),
        term: 'backbeat',
      },
      {
        id: 'variation', title: 'Make Pattern B',
        say: ['A good loop needs a twist now and then. I copied your groove into **Pattern B**.', 'Keep the backbeat on 2 and 4, and change **at least 2 kick or hi-hat steps** so B sounds different.'],
        build(ctx, body) {
          if (!ctx.comp.patterns.B) ctx.comp.patterns.B = clone(ctx.comp.patterns.A);
          const p = ed.drumPanel(ctx, {
            title: 'Editing Pattern B', label: 'Pattern B drum grid',
            get: () => ctx.comp.patterns.B, set: (v) => { ctx.comp.patterns.B = v; },
            hear: { get: (id) => ctx.comp.patterns[id], options: [{ id: 'A', label: 'Pattern A', note: 'Playing Pattern A for comparison. Your edits go to B.' }, { id: 'B', label: 'Pattern B', note: '' }] },
          });
          const reset = h('button.btn.small.ghost', { type: 'button', onclick: () => {
            RC.ui.confirm({ title: 'Start Pattern B over?', body: 'Pattern B will become a fresh copy of Pattern A.', yes: 'Copy A into B' }).then((ok) => {
              if (!ok) return;
              ctx.comp.patterns.B = clone(ctx.comp.patterns.A); p.grid.sync(); ctx.refresh();
            });
          } }, 'Start B over from A');
          body.append(p.el, h('div.row-gap', reset));
          return p;
        },
        check: (ctx) => RC.req.variation(ctx.comp.patterns.A, ctx.comp.patterns.B || ctx.comp.patterns.A),
        terms: ['loop', 'variation'],
      },
      {
        id: 'arrange', title: 'Arrange the block',
        say: ['Now build the track. Each chip is one bar: tap it to switch between **A** and **B**.', 'Make it **at least 4 bars** and use both patterns. A A A B is a classic. Your call.'],
        build(ctx, body) {
          const src = S.arrangement(() => ctx.comp, () => ctx.comp.arrangement);
          const hist = ed.History(() => ctx.comp.arrangement, (v) => { ctx.comp.arrangement = v; arr.render(); });
          const arr = ed.Arranger({ get: () => ctx.comp.arrangement, history: hist, isMine: (it) => it.src === src, onChange: () => ctx.refresh() });
          const play = ed.playButton(() => src, { label: 'Play arrangement' });
          const undo = ed.undoBar(hist, () => { arr.render(); ctx.refresh(); });
          body.append(h('div.rig', h('div.rig-head', h('span.rig-name', 'THE RIG'), h('span.rig-sub', 'Arrangement')), h('div.rig-tools', play, undo), arr.el));
          return { dispose() { arr.dispose(); play._dispose(); } };
        },
        check: (ctx) => RC.req.arrangement(ctx.comp.arrangement),
        term: 'arrangement',
      },
      {
        id: 'history1', title: 'Workshop: where the break came from',
        say: ['Before we open the block, come to my DJ workshop. I\'m an invented Riff City character, but the history here is real.', 'Read these two cards. Then you\'ll try the move yourself.'],
        build(ctx, body) {
          body.append(h('div.cards',
            RC.historyCard({ kind: 'real', title: 'A party in a rec room', refs: ['smithsonian_party', 'wapo_party', 'britannica_herc'],
              body: ['In August 1973, Cindy Campbell organized a back-to-school party in the recreation room of 1520 Sedgwick Avenue, the Campbell family\'s apartment building in the Bronx, New York. The goal was to raise money for new school clothes.',
                'Clive Campbell, known as DJ Kool Herc, played the records. The two are siblings. Many people now celebrate August 11, 1973 as the birthday of hip hop.'] }),
            RC.historyCard({ kind: 'real', title: 'Waiting for the break', refs: ['rbma_herc', 'chang_longreads', 'britannica_herc', 'wiki_break', 'grammy_herc'],
              body: ['Herc was born in Kingston, Jamaica, moved to the Bronx in 1967, and built a big, bass-heavy sound system shaped by Jamaican sound-system culture.',
                'Herc noticed that dancers waited for the break: the part of a record where most of the band drops out and the rhythm carries on. Breaks are usually drums and percussion, sometimes with bass or guitar still playing.',
                'Herc began playing breaks back to back on two turntables with two copies of the same record, and called the approach the Merry-Go-Round.'] })));
          return {};
        },
        terms: ['break'],
      },
      {
        id: 'decks', title: 'Workshop: stretch the break',
        say: ['Here are two copies of the same record. It\'s original Riff City music, not a record Herc played. Bars 3 and 4 are the break: drums and bass.',
          'Start copy 1. While it plays, **cue copy 2** to the start of the break and **drop it**. When copy 2 takes over, cue copy 1 back to the break. Keep the break going **3 times in a row**.'],
        build: (ctx, body) => workshop(ctx, body),
        check: (ctx) => [
          { id: 'cue', label: 'Cue a copy to the start of the break', met: Boolean(ctx.data.cued), hint: 'Press "Cue to break" on the copy that is not live.' },
          { id: 'three', label: 'Extend the break 3 times in a row', met: (ctx.data.best || 0) >= 3, hint: 'Best so far: ' + (ctx.data.best || 0) + ' in a row.' },
        ],
        sideNote: 'Timing help is on unless you choose hands-on timing, so you only need to get the order right.',
      },
      {
        id: 'history2', title: 'Workshop: what came next',
        say: ['Nice work. History is messier than a neat story, so here\'s what the sources say, and what this workshop simplified.'],
        build(ctx, body) {
          body.append(h('div.cards',
            RC.historyCard({ kind: 'debate', title: 'The dates are fuzzy', refs: ['psf_dates', 'psf_flyer', 'chang_longreads'],
              body: ['Accounts differ on exactly when the Merry-Go-Round began. August 1973 is the famous date, but in at least one account Herc placed the start of break-beat playing in 1974, after that party.',
                'A widely shared flyer for the 1973 party is probably not an original from that time, according to one researcher who compared it with later flyers. Herc\'s own descriptions are also looser than the tidy version often told today.'] }),
            RC.historyCard({ kind: 'real', title: 'Other DJs built on it', refs: ['wiki_flash', 'npr_flash', 'npr_theodore'],
              body: ['Grandmaster Flash worked on cutting between two copies exactly on the beat, an approach Flash called the Quick Mix Theory, and marked records with crayon or tape to find the break by sight.',
                'Grand Wizzard Theodore is generally credited with discovering the scratch in the mid-1970s, as a young teenager.'] }),
            RC.historyCard({ kind: 'game', title: 'What this workshop simplifies',
              body: ['Dee is invented, and the record is original game music. Real DJs found breaks by ear and by watching the record, cued them by hand, and kept time themselves. With timing help on, the game waits for the end of the break for you.',
                'Stretching a break with two records and looping a pattern digitally are related ideas, not the same process. Your Rig repeats stored steps exactly. A DJ rebuilt the loop live from two spinning records.'] })));
          const q = ed.Question({
            prompt: 'Why did the Merry-Go-Round need two copies of the same record?',
            options: [
              { id: 'cue', label: 'So one copy could play the break while the other was cued back to the start of the same break' },
              { id: 'loud', label: 'So the music would be twice as loud' },
              { id: 'short', label: 'Because records could only play for a few seconds' },
            ],
            answer: 'cue',
            explain: (id, ok) => (ok ? 'Right. While one copy played the break, the DJ cued the other copy to the same spot, then switched.' : 'Not quite. Think about what you did with the two decks.'),
          }, () => { ctx.data.q = true; ctx.refresh(); });
          body.append(q.el);
          if (ctx.data.q) body.appendChild(h('p.done-note', 'Answered.'));
          return {};
        },
        done: (ctx) => ctx.data.q,
        gateText: 'Answer the question to continue.',
      },
      {
        id: 'soundtrack', title: 'Your block, your track',
        say: ['This is it. From now on, **the Block plays your arrangement**. Every time you come back, this is the music.', 'The Rooftop is open next. Rosa has been waiting for someone to answer back.'],
        build(ctx, body) {
          const src = S.arrangement(() => ctx.comp, () => ctx.comp.arrangement);
          const play = ed.playButton(() => src, { label: 'Play the Block' });
          body.append(h('div.center-stack', play, h('p.muted', 'Your arrangement: ' + ctx.comp.arrangement.join(' · '))));
          if (RC.audio.running()) tr.play(src, { loop: true });
          return { dispose: play._dispose };
        },
      },
    ],
  });
})(globalThis.RC || (globalThis.RC = {}));
