/* Mission 2 — Rooftop Reply: pitch direction, steps and leaps, note names on a
   keyboard and staff, echoing phrases, and call and response. */
(function (RC) {
  'use strict';
  const { h, clear } = RC.ui;
  const S = RC.sources;
  const T = RC.theory;
  const tr = RC.transport;
  const ed = RC.ed;

  const playNotes = (midis, inst, gap) => {
    if (!RC.audio.ctx) return;
    RC.audio.resume().then(() => {
      tr.stop();
      const t0 = RC.audio.now() + 0.05;
      const g = gap || 0.42;
      midis.forEach((m, i) => RC.audio.play({ kind: 'note', inst: inst || 'keys', midi: m, len: 1 }, t0 + i * g, RC.audio.graph.musicIn, g * 0.95));
    });
  };
  ed.playNotes = playNotes;
  const staffOf = (midis, o) => ed.staff(midis.map((m, i) => ({ x: midis.length === 1 ? 0.5 : i / (midis.length - 1), midi: m })), Object.assign({ names: true, width: 360 }, o || {}));

  // Melody rows for the piano roll: C major, C4 to E5, high to low.
  ed.MELODY_PITCHES = [76, 74, 72, 71, 69, 67, 65, 64, 62, 60];

  // Call (locked) + response piano roll, keyboard input and a staff view.
  ed.melodyEditor = (ctx, o) => {
    o = o || {};
    const comp = () => ctx.comp;
    const src = S.melodyLoop(comp, { inst: comp().melodyInstrument || 'keys' });
    const hist = ed.History(() => comp().melody.response, (v) => { comp().melody.response = v; roll.render(); drawStaff(); });
    const roll = ed.PianoRoll({
      bars: [{ label: 'Rosa\'s call', locked: true, get: () => comp().melody.call }, { label: 'your answer', get: () => comp().melody.response }],
      pitches: ed.MELODY_PITCHES, history: hist, inst: comp().melodyInstrument || 'keys',
      isMine: (it) => it.src === src,
      onChange: () => { drawStaff(); ctx.refresh(); undo.sync(); },
    });
    const staffBox = h('div.staff-box');
    function drawStaff() {
      clear(staffBox);
      const notes = [];
      T.melodyEvents(comp().melody.call).forEach((n) => notes.push({ x: n.step / 16, midi: n.midi, cls: 'call' }));
      T.melodyEvents(comp().melody.response).forEach((n) => notes.push({ x: (8 + n.step) / 16, midi: n.midi, cls: 'mine' }));
      staffBox.appendChild(ed.staff(notes, { width: 640, split: true, names: RC.app.settings().labels, aria: 'Staff showing the call and your answer' }));
      staffBox.appendChild(h('p.small.muted', 'This simple staff shows pitch: higher notes sit higher. Full notation also shows rhythm with stems and flags.'));
    }
    const kb = ed.Keyboard({ lo: 60, hi: 76, whiteOnly: true, label: 'Keyboard: writes notes into your answer', labels: () => RC.app.settings().labels,
      onPress: (m) => { RC.audio.preview({ kind: 'note', inst: comp().melodyInstrument || 'keys', midi: m, len: 2 }, 0.2); roll.write(m); } });
    const undo = ed.undoBar(hist, () => { roll.render(); drawStaff(); ctx.refresh(); });
    const clearBtn = h('button.btn.small.ghost', { type: 'button', onclick: () => {
      RC.ui.confirm({ title: 'Clear your answer?', body: 'This empties the answer bar. You can undo it afterwards.', yes: 'Clear answer' }).then((ok) => {
        if (!ok) return; hist.push(); comp().melody.response = RC.model.emptyBar8(); roll.render(); drawStaff(); ctx.refresh(); undo.sync();
      });
    } }, 'Clear answer');
    const play = ed.playButton(() => src, { label: 'Play call and answer' });
    drawStaff();
    const el = h('div.rig', h('div.rig-head', h('span.rig-name', 'THE RIG'), h('span.rig-sub', 'Piano roll · notes ring until the next note or a rest')),
      h('div.rig-tools', play, ed.tempo(comp), undo, clearBtn), roll.el,
      h('p.small.muted', 'Tap a square to place a note, or tap it again to remove it. The keyboard writes at the highlighted beat number; tap a number to move it. Computer keys A S D F G H J K L play the keyboard too.'),
      kb.el, staffBox);
    return { el, dispose() { roll.dispose(); kb.dispose(); play._dispose(); } };
  };

  RC.missions.register({
    id: 'rooftop',
    title: 'Rooftop Reply',
    place: 'The Rooftop',
    mentor: 'rosa',
    scene: 'rooftop',
    crowd: 3,
    owns: ['melody', 'bpm'],   // bpm: the step's tempo slider is kept (1.8.1)
    summary: 'Pitch, steps and leaps, note names, the staff, phrases and call and response.',
    outro: 'Rosa called and you answered. Your melody now floats over the rooftop.',
    learned: ['Heard whether a melody moves up or down', 'Found notes by name on a keyboard and saw them on a staff',
      'Told steps from leaps', 'Echoed phrases by ear', 'Answered Rosa\'s call with your own phrase: repeat an idea, change the ending'],
    visitText: 'The Rooftop plays Rosa\'s call and your answer over your drums.',
    soundtrack: (comp) => S.melodyLoop(comp, { inst: comp().melodyInstrument || 'keys' }),
    card: (comp) => h('div', h('h4', 'Call and answer'), ed.melodyStaff(comp)),
    steps: [
      {
        id: 'updown', title: 'Up or down?',
        say: ['I\'m **Rosa**. Up here, everything is about melody.', 'First, ears only. I\'ll play two notes. Does the second one go **up** or **down**?'],
        build(ctx, body) {
          const rounds = [[60, 67], [69, 64], [62, 65]];
          rounds.forEach((pair, i) => {
            const up = pair[1] > pair[0];
            const q = ed.Question({
              prompt: 'Pair ' + (i + 1) + ': does the second note go up or down?',
              play: [{ label: 'Play pair ' + (i + 1), fn: () => playNotes(pair) }],
              assist: () => staffOf(pair, { aria: 'The two notes on a staff' }),
              options: [{ id: 'up', label: '↑ Up' }, { id: 'down', label: '↓ Down' }],
              answer: up ? 'up' : 'down',
              explain: (id, ok) => (ok ? (up ? 'Up: the second note is higher in pitch.' : 'Down: the second note is lower in pitch.') : 'Listen again. Higher notes sound brighter and thinner; lower notes sound darker.'),
            }, () => { ctx.data['r' + i] = true; ctx.refresh(); });
            body.appendChild(q.el);
            if (ctx.data['r' + i]) q.el.appendChild(h('p.done-note', 'Answered.'));
          });
          return {};
        },
        done: (ctx) => ctx.data.r0 && ctx.data.r1 && ctx.data.r2,
        gateText: 'Answer all three pairs to continue.',
        term: 'pitch',
      },
      {
        id: 'names', title: 'Names on the keys',
        say: ['Every white key has a letter name: **C D E F G A B**, then the letters start again.', 'Find the notes I ask for. Watch where each one lands on the staff.'],
        build(ctx, body) {
          const targets = [60, 64, 67, 69];
          ctx.data.found = ctx.data.found || 0;
          const prompt = h('p.task', { 'aria-live': 'polite' });
          const fb = h('p.small', { 'aria-live': 'polite' });
          const played = [];
          const staffBox = h('div.staff-box');
          const drawStaff = () => { clear(staffBox); staffBox.appendChild(staffOf(played.length ? played.slice(-6) : [60], { width: 420, aria: 'The notes you played' })); };
          const showTask = () => {
            if (ctx.data.found >= targets.length) { prompt.textContent = 'All found. C, E, G and A.'; return; }
            prompt.textContent = 'Find ' + T.letter(targets[ctx.data.found]) + (ctx.data.found === 0 ? ' (middle C: the first key on the left of this keyboard)' : ' (any ' + T.letter(targets[ctx.data.found]) + ' on the keyboard)');
          };
          const kb = ed.Keyboard({ lo: 60, hi: 76, label: 'Keyboard', labels: () => RC.app.settings().labels, onPress: (m) => {
            RC.audio.preview({ kind: 'note', inst: 'keys', midi: m, len: 3 }, 0.2);
            played.push(m); drawStaff();
            if (ctx.data.found >= targets.length) return;
            const want = targets[ctx.data.found];
            // Middle C must be that exact key; after it, any octave of the letter counts (1.8.1).
            const sameLetter = T.pc(m) === T.pc(want);
            if (ctx.data.found === 0 ? m === want : sameLetter) { ctx.data.found++; fb.textContent = 'Yes, that\'s ' + T.letter(m) + '.'; ctx.refresh(); }
            else if (sameLetter) fb.textContent = 'That\'s a C, but a higher one. Middle C is the first key on the left.';   // true while the keyboard starts at middle C (lo: 60)
            else fb.textContent = 'That\'s ' + T.letter(m) + '. Keep looking for ' + T.letter(want) + '.';
            showTask();
          } });
          const labelToggle = h('label.check', h('input', { type: 'checkbox', checked: RC.app.settings().labels, onchange: (e) => { RC.app.setSetting('labels', e.target.checked); kb.sync(); } }), ' Show note names on the keys');
          showTask(); drawStaff();
          body.append(h('div.rig', h('div.rig-head', h('span.rig-name', 'THE RIG'), h('span.rig-sub', 'Keyboard and staff')), prompt, kb.el, labelToggle, fb, staffBox),
            h('div.cards', RC.historyCard({ kind: 'real', title: 'Where the staff came from', refs: ['basel_staff', 'ebsco_guido'],
              body: ['Staff notation grew up in European church music. In some 11th-century Italian manuscripts, a red line marked the note F and a yellow line marked C, and more lines were added between and above them.',
                'Guido of Arezzo, a monk and teacher writing around 1025, is closely tied to a staff with lines a third apart and to teaching singers with the syllables ut, re, mi, fa, sol, la, taken from a hymn. Scholars still debate how much Guido invented and how much he refined. Today\'s do-re-mi grew from those syllables.'] })));
          return kb;
        },
        done: (ctx) => (ctx.data.found || 0) >= 4,
        gateText: 'Find all four notes to continue.',
        term: 'staff',
      },
      {
        id: 'steps', title: 'Steps and leaps',
        say: ['Melodies move in two ways. A **step** goes to the very next letter, like E to F. A **leap** skips letters, like E to G.', 'Listen and tell me which is which.'],
        build(ctx, body) {
          const rounds = [[64, 65, 'step'], [64, 69, 'leap'], [71, 72, 'step']];
          rounds.forEach(([a, b, kind], i) => {
            const q = ed.Question({
              prompt: 'Move ' + (i + 1) + ': step or leap?',
              play: [{ label: 'Play move ' + (i + 1), fn: () => playNotes([a, b]) }],
              assist: () => staffOf([a, b], { aria: 'The two notes on a staff' }),
              options: [{ id: 'step', label: 'Step' }, { id: 'leap', label: 'Leap' }],
              answer: kind,
              explain: (id, ok) => (ok ? T.letter(a) + ' to ' + T.letter(b) + (kind === 'step' ? ' is a step: next letter.' : ' is a leap: it skips ' + (T.letterDistance(a, b) - 1) + ' letters.')
                : 'Listen again. A step sounds close and smooth; a leap jumps.'),
            }, () => { ctx.data['s' + i] = true; ctx.refresh(); });
            body.appendChild(q.el);
            if (ctx.data['s' + i]) q.el.appendChild(h('p.done-note', 'Answered.'));
          });
          return {};
        },
        done: (ctx) => ctx.data.s0 && ctx.data.s1 && ctx.data.s2,
        gateText: 'Answer all three to continue.',
        terms: ['step', 'leap'],
      },
      {
        id: 'echo', title: 'Echo me',
        say: ['Now echo me. I play a short phrase, you play the same notes back in the same order. Take your time; rhythm doesn\'t count here.', 'The second one is new, so really listen.'],
        build(ctx, body) {
          const phrases = [[64, 62, 60], [67, 69, 67, 64]];
          ctx.data.echoed = ctx.data.echoed || 0;
          const prompt = h('p.task', { 'aria-live': 'polite' });
          const fb = h('p.small', { 'aria-live': 'polite' });
          const assist = h('div.q-assist');
          let input = [];
          const cur = () => phrases[Math.min(ctx.data.echoed, phrases.length - 1)];
          const show = () => {
            prompt.textContent = ctx.data.echoed >= phrases.length ? 'Both phrases echoed.' : 'Phrase ' + (ctx.data.echoed + 1) + ' of 2: ' + cur().length + ' notes.';
          };
          const listen = h('button.btn.listen', { type: 'button', onclick: () => { input = []; playNotes(cur(), 'keys', 0.5); } }, '♪ Play Rosa\'s phrase');
          const hint = h('button.btn.small.ghost', { type: 'button', 'aria-expanded': 'false', onclick: () => {
            const open = hint.getAttribute('aria-expanded') !== 'true';
            hint.setAttribute('aria-expanded', String(open));
            clear(assist);
            if (open) assist.appendChild(staffOf(cur(), { aria: 'Rosa\'s phrase on a staff' }));
          } }, 'Show me (visual hint)');
          const kb = ed.Keyboard({ lo: 60, hi: 76, whiteOnly: true, label: 'Keyboard', labels: () => RC.app.settings().labels, onPress: (m) => {
            RC.audio.preview({ kind: 'note', inst: 'keys', midi: m, len: 3 }, 0.2);
            if (ctx.data.echoed >= phrases.length) return;
            input.push(m);
            const want = cur();
            const ok = input.every((x, i) => T.pc(x) === T.pc(want[i]));   // same letters in any octave
            if (!ok) { fb.textContent = 'Not quite: you played ' + input.map(T.letter).join(' ') + '. Listen again and start over.'; input = []; return; }
            if (input.length === want.length) {
              ctx.data.echoed++; input = []; fb.textContent = 'You echoed it: ' + want.map(T.letter).join(' ') + '.';
              clear(assist); hint.setAttribute('aria-expanded', 'false'); show(); ctx.refresh();
            } else fb.textContent = input.map(T.letter).join(' ') + ' …';
          } });
          show();
          body.append(h('div.rig', h('div.rig-head', h('span.rig-name', 'THE RIG'), h('span.rig-sub', 'Echo')), prompt, h('div.row-gap', listen, hint), assist, kb.el, fb));
          return kb;
        },
        done: (ctx) => (ctx.data.echoed || 0) >= 2,
        gateText: 'Echo both phrases to continue. The visual hint is there if you want it.',
        term: 'phrase',
      },
      {
        id: 'answer', title: 'Answer the call',
        say: ['Here\'s my **call**, one bar long. Your bar comes right after it: the **answer**.', 'Rules for this answer: start with the same two notes I did, use at least one leap, and end somewhere different from where I ended. Everything else is yours.'],
        build: (ctx, body) => { const m = ed.melodyEditor(ctx); body.append(m.el); return m; },
        check: (ctx) => RC.req.response(ctx.comp.melody.call, ctx.comp.melody.response),
        terms: ['callresponse'],
      },
      {
        id: 'soundtrack', title: 'The rooftop sings',
        say: ['Listen: my call, your answer, your drums underneath. That\'s the **Rooftop\'s soundtrack** now.', 'Call and response shows up in music from many parts of the world, from work songs to church music to jazz solos trading back and forth.'],
        build(ctx, body) {
          const src = S.melodyLoop(() => ctx.comp, { inst: ctx.comp.melodyInstrument || 'keys' });
          const play = ed.playButton(() => src, { label: 'Play the Rooftop' });
          body.append(h('div.center-stack', play));
          if (RC.audio.running()) tr.play(src, { loop: true });
          return { dispose: play._dispose };
        },
      },
    ],
  });
})(globalThis.RC || (globalThis.RC = {}));
