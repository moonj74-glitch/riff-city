/* Mission 4 — Rhythm Junction: meter (3/4 and 4/4), the waltz, subdivision in
   three, syncopation, and a look beyond 3 and 4. */
(function (RC) {
  'use strict';
  const { h } = RC.ui;
  const S = RC.sources;
  const tr = RC.transport;
  const ed = RC.ed;

  const BAR = (steps, perBeat, beats, meter) => ({ steps, perBeat, beats, meter, meta: {} });
  const clip = (bpm, bars, barInfo, fn) => ({ name: 'clip', bpm: () => bpm, length: () => bars, bar: () => barInfo, events: (b, s) => fn(b, s) });
  const playClip = (src) => RC.audio.ctx && RC.audio.resume().then(() => tr.play(src, { loop: false }));

  // Listening examples for "3 or 4?". All original.
  const EX_FOUR = clip(100, 3, BAR(16, 4, 4, '4/4'), (b, s) => {
    const out = [];
    if (s === 0) out.push({ kind: 'drum', voice: 'kick', vel: 1 });
    if (s === 4 || s === 8 || s === 12) out.push({ kind: 'drum', voice: 'clap', vel: 0.45 });
    if (s % 4 === 0) out.push({ kind: 'note', inst: 'bass', midi: [36, 43, 41, 43][s / 4], len: 3, vel: s === 0 ? 0.9 : 0.55 });
    return out;
  });
  const EX_THREE = () => Object.assign({}, S.waltzLoop(() => null, { bpm: 132 }), {
    events: (b, s) => S.waltzEvents({ waltz: { bass: [1, 0, 0, 0, 0, 0], chord: [0, 0, 1, 0, 1, 0] }, melodyInstrument: 'keys' }, b, s, 1, { drums: true, bass: true, chords: true, melody: false }),
  });
  const BELL3 = [[67, 64, 64], [65, 62, 62], [60, 62, 64], [60, null, null]];
  const EX_THREE_NEW = clip(108, 4, BAR(3, 1, 3, '3/4'), (b, s) => {
    const out = [];
    const m = BELL3[b][s];
    if (m) out.push({ kind: 'note', inst: 'bell', midi: m + 12, len: 1, vel: s === 0 ? 0.9 : 0.55 });
    out.push({ kind: 'drum', voice: s === 0 ? 'can' : 'shaker', vel: s === 0 ? 0.8 : 0.4 });
    return out;
  });
  const accentDots = (beats) => h('div.dotline.groups', { role: 'img', 'aria-label': 'Accent pattern: one strong beat, then ' + (beats - 1) + ' lighter beats, repeating' },
    RC.util.range(beats * 3).map((i) => h('span.on' + (i % beats === 0 ? '.big' : ''))));

  ed.waltzGrid = (ctx, o) => {
    o = o || {};
    const src = S.waltzLoop(() => ctx.comp, { bpm: 132 });
    const hist = ed.History(() => ctx.comp.waltz, (v) => { ctx.comp.waltz = v; grid.sync(); });
    const grid = ed.StepGrid({ label: 'Waltz grid, 3/4', steps: 6, perBeat: 2, get: () => ctx.comp.waltz, history: hist,
      rows: [{ key: 'bass', label: 'Bass (oom)', color: 'var(--bass)' }, { key: 'chord', label: 'Chord (pah)', color: 'var(--chord)' }],
      preview: (key) => (key === 'bass' ? RC.audio.preview({ kind: 'note', inst: 'pluck', midi: 36, len: 2 }, 0.2) : RC.audio.preview({ kind: 'chord', inst: 'stab', midis: S.voiceChord('C'), len: 1 }, 0.2)),
      isMine: (it) => it.src === src, onChange: () => { ctx.refresh(); undo.sync(); } });
    const undo = ed.undoBar(hist, () => { grid.sync(); ctx.refresh(); });
    const play = ed.playButton(() => src, { label: 'Play the waltz' });
    const el = h('div.rig', h('div.rig-head', h('span.rig-name', 'THE RIG'), h('span.rig-sub', '3/4 · three beats per bar, each split in two')), h('div.rig-tools', play, undo), grid.el,
      h('p.small.muted', 'The grid changed shape: three beats per bar instead of four, because this music is in 3/4.'));
    return { el, dispose() { grid.dispose(); play._dispose(); } };
  };
  ed.syncGrid = (ctx) => {
    const src = S.syncLoop(() => ctx.comp, { bpm: 100 });
    const hist = ed.History(() => ctx.comp.sync, (v) => { ctx.comp.sync = v; grid.sync(); });
    const grid = ed.StepGrid({ label: 'Syncopation grid, 4/4 in eighth notes', steps: 8, perBeat: 2, get: () => ctx.comp.sync, history: hist,
      rows: [{ key: 'kick', label: 'Kick', color: 'var(--kick)' }, { key: 'accent', label: 'Clap', color: 'var(--clap)' }],
      preview: (key) => RC.audio.preview({ kind: 'drum', voice: key === 'kick' ? 'kick' : 'clap', vel: 0.9 }),
      isMine: (it) => it.src === src, onChange: () => { ctx.refresh(); undo.sync(); } });
    const undo = ed.undoBar(hist, () => { grid.sync(); ctx.refresh(); });
    const play = ed.playButton(() => src, { label: 'Play the groove' });
    const el = h('div.rig', h('div.rig-head', h('span.rig-name', 'THE RIG'), h('span.rig-sub', '4/4 in eighth notes · 1 & 2 & 3 & 4 &')), h('div.rig-tools', play, undo), grid.el);
    return { el, dispose() { grid.dispose(); play._dispose(); } };
  };

  // Junction soundtrack: four bars of the waltz (3/4), then four bars of the syncopated groove (4/4).
  const junctionSource = (comp) => ({
    name: 'junction', bpm: () => 116, length: () => 8,
    bar: (i) => (i < 4 ? Object.assign(BAR(6, 2, 3, '3/4'), { meta: { section: '3/4 waltz' } }) : Object.assign(BAR(8, 2, 4, '4/4'), { meta: { section: '4/4 groove' } })),
    events: (b, s) => {
      const c = comp();
      if (b < 4) return S.waltzEvents(c, b, s, 1);
      const out = [{ kind: 'drum', voice: 'hat', vel: 0.3, pan: -0.2 }];
      if (c.sync.kick[s]) out.push({ kind: 'drum', voice: 'kick', vel: 0.9 });
      if (c.sync.accent[s]) out.push({ kind: 'drum', voice: 'clap', vel: 0.85 });
      const deg = { 0: 'R', 2: 'R', 4: '5', 6: '8' }[s];
      if (deg) out.push({ kind: 'note', inst: 'bass', midi: RC.theory.bassMidi('C', deg, 2), len: 2, vel: 0.8 });
      return out;
    },
  });

  RC.missions.register({
    id: 'junction',
    title: 'Rhythm Junction',
    place: 'Junction Hall',
    mentor: 'ines',
    scene: 'junction',
    crowd: 4,
    owns: ['waltz', 'sync'],
    summary: 'Meter in 3 and 4, the waltz, subdivision in three, syncopation, and other ways of grouping beats.',
    outro: 'You switched between three and four, and you pushed claps off the beat on purpose.',
    learned: ['Heard whether music groups its beats in 3 or in 4, including a new example', 'Learned where the waltz came from and built an oom-pah-pah accompaniment in 3/4',
      'Built a syncopated clap pattern over a steady kick', 'Heard that many traditions group beats in other ways'],
    visitText: 'Junction Hall plays your waltz in 3/4, then switches to your syncopated groove in 4/4, back and forth.',
    soundtrack: (comp) => junctionSource(comp),
    card: (comp) => h('div.card-grid',
      h('div', h('h4', 'Waltz in 3/4'), ed.miniGrid(comp.waltz, [{ key: 'bass', label: 'Oom', color: 'var(--bass)' }, { key: 'chord', label: 'Pah', color: 'var(--chord)' }], 6, 2, 'Waltz grid')),
      h('div', h('h4', 'Syncopated groove in 4/4'), ed.miniGrid(comp.sync, [{ key: 'kick', label: 'Kick', color: 'var(--kick)' }, { key: 'accent', label: 'Clap', color: 'var(--clap)' }], 8, 2, 'Syncopation grid'))),
    steps: [
      {
        id: 'meter', title: 'Three or four?',
        hideLights: true,
        say: ['I\'m **Ines**. I teach dance at Junction Hall, and dancers have to know one thing first: do the beats come in **threes** or **fours**?', 'Listen for the strong beat. Count from it until it comes back. The beat lights are off for this one.'],
        build(ctx, body) {
          const qs = [
            { src: () => EX_FOUR, ans: '4', why: 'Four: one strong beat, then three lighter ones. ONE two three four.' },
            { src: EX_THREE, ans: '3', why: 'Three: oom-pah-pah. ONE two three, ONE two three.' },
            { src: () => EX_THREE_NEW, ans: '3', why: 'Three again, with different instruments. The strong beat comes back every three beats.' },
          ];
          qs.forEach((x, i) => {
            const q = ed.Question({
              prompt: 'Example ' + (i + 1) + (i === 2 ? ' (new sounds)' : '') + ': does it count in 3 or in 4?',
              play: [{ label: 'Play example ' + (i + 1), fn: () => playClip(x.src()) }],
              assist: () => h('div', h('p.small', 'Big dot = strong beat. Count the dots from one big dot to the next.'), accentDots(Number(x.ans))),
              options: [{ id: '3', label: 'In 3' }, { id: '4', label: 'In 4' }],
              answer: x.ans,
              explain: (id, ok) => (ok ? x.why : 'Count again from the strongest beat: 1, 2, 3… does the strong beat return after 3 or after 4?'),
            }, () => { ctx.data['q' + i] = true; ctx.refresh(); });
            body.appendChild(q.el);
            if (ctx.data['q' + i]) q.el.appendChild(h('p.done-note', 'Answered.'));
          });
          body.appendChild(h('p.small.muted', 'The top number of a time signature tells you the beats per bar: 4/4 has four, 3/4 has three. The bottom 4 means each beat is a quarter note.'));
          return {};
        },
        done: (ctx) => ctx.data.q0 && ctx.data.q1 && ctx.data.q2,
        gateText: 'Answer all three examples to continue.',
        term: 'meter',
      },
      {
        id: 'waltzhistory', title: 'A dance that turns in three',
        say: ['My Thursday class is the waltz. Before you build one, here\'s where it comes from.'],
        build(ctx, body) {
          body.append(h('div.cards',
            RC.historyCard({ kind: 'real', title: 'The waltz in Vienna', refs: ['bphil_waltz'],
              body: ['The waltz is a couple dance in 3/4 time that turns as it travels. The Viennese waltz took shape in Vienna in the late 1700s, and the many balls held during the Congress of Vienna (1814 to 1815) helped spread it.'] }),
            RC.historyCard({ kind: 'debate', title: 'Waltz and Ländler', refs: ['bphil_waltz'],
              body: ['The Ländler, a German-Austrian folk dance in 3/4, was long described as the waltz\'s direct ancestor. More recent research treats the two as sibling dances that developed side by side.'] }),
            RC.historyCard({ kind: 'real', title: 'The Blue Danube', refs: ['britannica_danube'],
              body: ['Johann Strauss II wrote "On the Beautiful Blue Danube", Op. 314, in 1867. It began as a piece for the Vienna Men\'s Choral Association, and Strauss soon arranged it for orchestra alone. It became one of the most famous waltzes ever written.'] }),
            RC.historyCard({ kind: 'game', title: 'In the game',
              body: ['Ines is invented. The waltz you are about to build is original Riff City music. It uses the common oom-pah-pah accompaniment pattern, not Strauss\'s melody.'] })));
          return {};
        },
        term: 'waltz',
      },
      {
        id: 'waltz', title: 'Oom-pah-pah',
        say: ['Waltz dancers step big on **beat 1** and lighter on 2 and 3. The band helps: bass on 1 (**oom**), chords on 2 and 3 (**pah, pah**).', 'Build it. Extra chord hits on the **&** are fine, but keep the bass off beats 2 and 3 so beat 1 stands out.'],
        build: (ctx, body) => { const w = ed.waltzGrid(ctx); body.append(w.el); return w; },
        check: (ctx) => RC.req.waltz(ctx.comp.waltz),
      },
      {
        id: 'sync', title: 'Push it off the beat',
        say: ['Back to four, by the train tracks. The kick holds the pulse: 1, 2, 3, 4.', 'Now **syncopate** the claps: put a clap on an **&** and leave the beat right after it empty. That push against the beat is what makes people move. Use at least 3 claps.'],
        build(ctx, body) {
          const on = { kick: [1, 0, 1, 0, 1, 0, 1, 0], accent: [1, 0, 1, 0, 1, 0, 1, 0] };
          const off = { kick: [1, 0, 1, 0, 1, 0, 1, 0], accent: [1, 0, 0, 1, 0, 0, 1, 0] };
          const demo = (pat) => playClip(Object.assign({}, S.syncLoop(() => ({ sync: pat }), { bpm: 100 }), { length: () => 2 }));
          body.append(h('div.row-gap', h('button.btn.listen', { type: 'button', onclick: () => demo(on) }, '♪ Claps on the beat'),
            h('button.btn.listen', { type: 'button', onclick: () => demo(off) }, '♪ Claps pushed off the beat')));
          const g = ed.syncGrid(ctx);
          body.append(g.el);
          return g;
        },
        check: (ctx) => RC.req.syncopation(ctx.comp.sync),
        term: 'syncopation',
      },
      {
        id: 'beyond', title: 'Beyond three and four',
        say: ['One more listen, then a bigger map of rhythm.', 'This groove is new. Where does the cowbell land?'],
        build(ctx, body) {
          const ex = clip(96, 3, BAR(8, 2, 4, '4/4'), (b, s) => {
            const out = [];
            if (s % 2 === 0) out.push({ kind: 'drum', voice: 'kick', vel: 0.85 });
            if (s % 2 === 1) out.push({ kind: 'drum', voice: 'cowbell', vel: 0.75 });
            out.push({ kind: 'drum', voice: 'shaker', vel: 0.25 });
            return out;
          });
          const q = ed.Question({
            prompt: 'In this new groove, where does the cowbell land?',
            play: [{ label: 'Play the groove', fn: () => playClip(ex) }],
            assist: () => h('div', h('p.small', 'Top row: the kick on the beats. Bottom row: the cowbell.'),
              h('div.dotline', { role: 'img', 'aria-label': 'Kick on beats 1, 2, 3 and 4' }, RC.util.range(8).map((i) => h('span' + (i % 2 === 0 ? '.on.beat' : '')))),
              h('div.dotline', { role: 'img', 'aria-label': 'Cowbell on every and' }, RC.util.range(8).map((i) => h('span' + (i % 2 === 1 ? '.on' : ''))))),
            options: [{ id: 'on', label: 'On the beats, with the kick' }, { id: 'off', label: 'Off the beats, on every "and"' }],
            answer: 'off',
            explain: (id, ok) => (ok ? 'Off the beats. Every cowbell hit lands on an "and", between the kicks.' : 'Listen again: does the cowbell hit together with the kick, or in between?'),
          }, () => { ctx.data.q = true; ctx.refresh(); });
          body.append(q.el);
          if (ctx.data.q) q.el.appendChild(h('p.done-note', 'Answered.'));
          body.append(h('div.cards', RC.historyCard({ kind: 'real', title: 'Other ways to group beats', refs: ['wiki_aksak', 'folkways_ewe'],
            body: ['Riff City covers 3/4 and 4/4 for now, but music around the world groups beats in many other ways.',
              'In Turkish and Balkan music, some dance rhythms combine groups of 2 and 3, such as 2+2+3, seven pulses in all. They are often called aksak, a Turkish word meaning "limping".',
              'Ewe drumming from southeastern Ghana is guided by a repeating bell pattern played on the gankogui, a double bell. Teaching materials often write it in 6/8 or 12/8. These traditions have their own names and ways of counting that this game does not teach yet.'] })));
          return {};
        },
        done: (ctx) => ctx.data.q,
        gateText: 'Answer the question to continue.',
      },
      {
        id: 'soundtrack', title: 'Junction Hall',
        say: ['Listen to the Hall now: four bars of **your waltz in 3**, then four bars of **your groove in 4**, back and forth. Watch the beat lights switch.'],
        build(ctx, body) {
          const src = junctionSource(() => ctx.comp);
          const play = ed.playButton(() => src, { label: 'Play Junction Hall' });
          body.append(h('div.center-stack', play));
          if (RC.audio.running()) tr.play(src, { loop: true });
          return { dispose: play._dispose };
        },
      },
    ],
  });
  RC.junctionSource = junctionSource;
})(globalThis.RC || (globalThis.RC = {}));
