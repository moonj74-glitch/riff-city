/* Mission 5 — Studio Time: timbre, the TR-808 and synthesis, shaping a kick's
   decay, dynamics, texture, sections and arranging the whole song. */
(function (RC) {
  'use strict';
  const { h, clear } = RC.ui;
  const S = RC.sources;
  const M = RC.model;
  const R = RC.req;
  const tr = RC.transport;
  const ed = RC.ed;

  const playClip = (src) => RC.audio.ctx && RC.audio.resume().then(() => tr.play(src, { loop: false }));

  // Draw a rendered buffer's loudness over time.
  ed.drawWave = (canvas, buf, seconds) => {
    const g = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;
    g.clearRect(0, 0, W, H);
    const css = getComputedStyle(canvas);
    g.fillStyle = css.getPropertyValue('--wave').trim() || '#2E56E8';
    if (!buf) return;
    const d = buf.getChannelData(0);
    const total = Math.min(d.length, Math.floor(buf.sampleRate * (seconds || buf.duration)));
    const per = Math.max(1, Math.floor(total / W));
    let peak = 0.0001;
    for (let i = 0; i < d.length; i++) peak = Math.max(peak, Math.abs(d[i]));
    for (let x = 0; x < W; x++) {
      let m = 0;
      for (let j = x * per; j < Math.min(total, (x + 1) * per); j++) m = Math.max(m, Math.abs(d[j]));
      const hh = (m / peak) * (H / 2 - 2);
      g.fillRect(x, H / 2 - hh, 1, Math.max(1, hh * 2));
    }
  };

  // ---------- 808 Lab: shape two kicks ----------
  ed.KickLab = (ctx, o) => {
    const kits = o.kits || ['boom', 'tight'];
    const root = h('div.kicklab');
    kits.forEach((kit) => {
      const p = ctx.comp.kicks[kit];
      const canvas = h('canvas.wave', { width: 320, height: 80, 'aria-label': 'Picture of the ' + kit + ' kick sound fading out' });
      const out = h('output.decay-out');
      let token = 0;
      const redraw = () => {
        const mine = ++token;
        out.textContent = 'Decay ' + p.decay.toFixed(2) + ' s';
        RC.audio.setKick(kit, p).then(() => {
          if (mine !== token) return;
          ed.drawWave(canvas, RC.audio.buffers['kick:' + kit], 1.3);
        });
      };
      const slider = (key, label, min, max, stepv, fmt) => {
        const id = 'kl-' + kit + '-' + key;
        const val = h('output', { for: id }, fmt(p[key]));
        const inp = h('input', { type: 'range', id, min: String(min), max: String(max), step: String(stepv), value: String(p[key]),
          oninput: () => { p[key] = Number(inp.value); val.textContent = fmt(p[key]); redraw(); ctx.refresh(); } });
        return h('div.slider', h('label', { for: id }, label), inp, val);
      };
      const hear = h('button.btn.listen', { type: 'button', onclick: () => { RC.audio.resume().then(() => RC.audio.setKick(kit, p).then(() => RC.audio.preview({ kind: 'drum', voice: 'kick', kit, vel: 1 }))); } }, '♪ Hit it');
      const groove = S.drumLoop(() => ctx.comp.patterns.A, { bpm: () => ctx.comp.bpm, kit });
      const play = ed.playButton(() => groove, { label: 'In the groove' });
      ctx.own(play._dispose);
      root.appendChild(h('div.kick-card', h('h4', kit === 'boom' ? 'Boom kick' : kit === 'tight' ? 'Tight kick' : 'Main kick'),
        canvas, out,
        slider('tune', 'Tune', 40, 70, 1, (v) => v + ' Hz'),
        slider('decay', 'Decay', 0.1, 1.2, 0.01, (v) => v.toFixed(2) + ' s'),
        slider('punch', 'Punch', 0, 1.5, 0.05, (v) => v.toFixed(2)),
        h('div.row-gap', hear, play)));
      if (RC.audio.ctx) redraw(); else out.textContent = 'Decay ' + p.decay.toFixed(2) + ' s';
    });
    return { el: root };
  };

  // ---------- Song builder ----------
  const LAYER_LABEL = { drums: 'Drums', bass: 'Bass', chords: 'Chords', melody: 'Melody' };
  ed.SongBuilder = (ctx, o) => {
    o = o || {};
    const comp = () => (o.comp ? o.comp() : ctx.comp);
    const root = h('div.songbuilder');
    const list = h('ol.sections');
    const hist = ed.History(() => comp().song, (v) => { comp().song = v; render(); });
    const undo = ed.undoBar(hist, () => { render(); changed(); });
    const src = S.song(comp, { ending: true });
    const play = ed.playButton(() => src, { label: 'Play the whole song', loop: false });
    const addType = h('select', { id: 'add-type', 'aria-label': 'Section type to add' }, M.SECTION_TYPES.map((t) => h('option', { value: t }, M.SECTION_LABEL[t])));
    const addBtn = h('button.btn.small', { type: 'button', onclick: () => {
      const song = comp().song;
      if (song.length >= 12) return;
      hist.push();
      const t = addType.value;
      const layers = { intro: ['chords'], verse: ['drums', 'bass', 'chords'], chorus: ['drums', 'bass', 'chords', 'melody'], break: ['drums', 'bass'],
        interlude: ['bass', 'chords', 'melody'], outro: ['chords', 'melody'] }[t];
      song.push(M.section(t, t === 'intro' || t === 'outro' || t === 'break' ? 2 : 4, layers, t === 'chorus' ? 'f' : 'mf'));
      render(); changed();
    } }, '+ Add section');
    const total = h('p.small.muted');
    root.append(h('div.rig-tools', play, ed.tempo(comp), undo), list, h('div.row-gap', h('label.small', { for: 'add-type' }, 'New section:'), addType, addBtn), total);
    function changed() { undo.sync(); if (o.onChange) o.onChange(); else ctx.refresh(); }
    function edit(fn) { hist.push(); fn(); render(); changed(); }
    function render() {
      clear(list);
      const song = comp().song;
      song.forEach((sec, i) => {
        const id = 'sec-' + i;
        const typeSel = h('select', { id: id + '-type', 'aria-label': 'Section ' + (i + 1) + ' type', onchange: (e) => edit(() => { sec.type = e.target.value; }) },
          M.SECTION_TYPES.map((t) => h('option', { value: t, selected: t === sec.type }, M.SECTION_LABEL[t])));
        const seg = (label, opts, cur, set) => h('div.seg.small', { role: 'radiogroup', 'aria-label': label + ', section ' + (i + 1) }, h('span.seg-label', label),
          opts.map(([v, txt]) => h('button.seg-btn', { type: 'button', role: 'radio', 'aria-checked': v === cur ? 'true' : 'false', onclick: () => edit(() => set(v)) }, txt)));
        const layers = h('div.layers', { role: 'group', 'aria-label': 'Layers, section ' + (i + 1) }, M.LAYERS.map((l) => h('button.layer.l-' + l, {
          type: 'button', 'aria-pressed': sec.layers[l] ? 'true' : 'false', onclick: () => edit(() => { sec.layers[l] = !sec.layers[l]; }) }, LAYER_LABEL[l])));
        const isWaltz = sec.type === 'interlude';
        list.appendChild(h('li.section-card.t-' + sec.type, { dataset: { si: String(i) } },
          h('div.sec-top', h('span.sec-num', String(i + 1)), typeSel,
            h('span.sec-meta', sec.bars + ' bars · ' + (isWaltz ? '3/4' : '4/4') + ' · ' + R.layerCount(sec) + ' layer' + (R.layerCount(sec) === 1 ? '' : 's')),
            h('span.flex'),
            h('button.icon-btn', { type: 'button', 'aria-label': 'Move section ' + (i + 1) + ' up', disabled: i === 0 ? true : undefined, onclick: () => edit(() => { song.splice(i - 1, 0, song.splice(i, 1)[0]); }) }, '↑'),
            h('button.icon-btn', { type: 'button', 'aria-label': 'Move section ' + (i + 1) + ' down', disabled: i === song.length - 1 ? true : undefined, onclick: () => edit(() => { song.splice(i + 1, 0, song.splice(i, 1)[0]); }) }, '↓'),
            h('button.icon-btn', { type: 'button', 'aria-label': 'Remove section ' + (i + 1), disabled: song.length <= 1 ? true : undefined, onclick: () => edit(() => { song.splice(i, 1); }) }, '✕')),
          layers,
          h('div.sec-opts',
            seg('Dynamics', [['p', 'p'], ['mf', 'mf'], ['f', 'f']], sec.dyn, (v) => { sec.dyn = v; }),
            seg('Bars', [[2, '2'], [4, '4']], sec.bars, (v) => { sec.bars = v; }),
            isWaltz ? null : seg('Drums', [['A', 'A'], ['B', 'B']], sec.pattern, (v) => { sec.pattern = v; }),
            isWaltz ? null : seg('Kick', [['main', 'main'], ['boom', 'boom'], ['tight', 'tight']], sec.kick, (v) => { sec.kick = v; }))));
      });
      addBtn.disabled = song.length >= 12;
      total.textContent = 'Total: ' + song.reduce((n, s) => n + s.bars, 0) + ' bars, plus a final hit.';
    }
    let lit = null;
    const off = RC.bus.on('step', (it) => {
      if (it.src !== src || it.step !== 0) return;
      const si = it.info.meta.si;
      if (lit) lit.classList.remove('now');
      lit = si === undefined ? null : list.querySelector('[data-si="' + si + '"]');
      if (lit) lit.classList.add('now');
    });
    render();
    return { el: root, render, src, dispose() { off(); play._dispose(); } };
  };

  RC.missions.register({
    id: 'studio',
    title: 'Studio Time',
    place: 'Echo Studio',
    mentor: 'sam',
    scene: 'studio',
    crowd: 2,
    owns: ['kicks', 'song', 'melodyInstrument', 'bpm'],   // bpm: the step's tempo slider is kept (1.8.1)
    prepare(comp) { if (!comp.song) comp.song = M.draftSong(); },
    summary: 'Timbre, synthesis and the TR-808, a kick\'s decay, dynamics, texture, sections and the full arrangement.',
    outro: 'Your whole song is arranged: intro to outro, soft to loud, thin to thick. The festival is next.',
    learned: ['Heard timbre: the same note on different instruments', 'Learned how the TR-808 made drums with synthesis, and shaped two kicks of your own',
      'Heard dynamics from p to f', 'Arranged a full song with an intro, verse, chorus and outro, using texture and dynamics for contrast'],
    visitText: 'Echo Studio plays your full song from intro to the final hit.',
    soundtrack: (comp) => S.song(comp, { ending: true }),
    card: (comp) => h('div', h('h4', 'Your song'), ed.songStrip(comp.song || []),
      h('p.small.muted', 'Boom kick ' + comp.kicks.boom.decay.toFixed(2) + ' s · Tight kick ' + comp.kicks.tight.decay.toFixed(2) + ' s · Melody on ' + ({ keys: 'keys', lead: 'lead synth', bell: 'bell' }[comp.melodyInstrument] || 'keys'))),
    steps: [
      {
        id: 'timbre', title: 'Same note, different color',
        say: ['I\'m **Sam**, I run Echo Studio. Three sounds, all playing the **same note**. What makes them different is **timbre**.', 'Which one keeps ringing the longest? Then pick the sound you want for your melody.'],
        build(ctx, body) {
          const order = ['lead', 'bell', 'keys'];
          const hit = (inst) => RC.audio.ctx && RC.audio.resume().then(() => { tr.stop(); RC.audio.preview({ kind: 'note', inst, midi: 72, len: 2 }, 0.25); });
          const q = ed.Question({
            prompt: 'All three play C. Which sound keeps ringing the longest after it starts?',
            play: order.map((inst, i) => ({ label: 'Sound ' + (i + 1), fn: () => hit(inst) })),
            assist: () => {
              const box = h('div.waves');
              order.forEach((inst, i) => {
                const c = h('canvas.wave', { width: 240, height: 56, 'aria-label': 'Picture of sound ' + (i + 1) + ' fading out' });
                box.appendChild(h('div', h('p.small', 'Sound ' + (i + 1)), c));
                RC.audio.renderEvents([{ time: 0, ev: { kind: 'note', inst, midi: 72, len: 2 } }], 2, 0.25).then((b) => ed.drawWave(c, b, 2));
              });
              return box;
            },
            options: order.map((inst, i) => ({ id: inst, label: 'Sound ' + (i + 1) })),
            answer: 'bell',
            explain: (id, ok) => (ok ? 'Sound 2, the bell. It rings on long after it is struck. Sound 1 (a lead synth) holds steady while the note is held; sound 3 (keys) fades faster.' : 'Listen to how each sound fades after it starts, or use the visual hint.'),
          }, () => { ctx.data.q = true; ctx.refresh(); });
          body.append(q.el);
          if (ctx.data.q) q.el.appendChild(h('p.done-note', 'Answered.'));
          const pick = h('div.seg', { role: 'radiogroup', 'aria-label': 'Melody sound' }, h('span.seg-label', 'Your melody plays on:'),
            [['keys', 'Keys'], ['lead', 'Lead synth'], ['bell', 'Bell']].map(([id, label]) => h('button.seg-btn', { type: 'button', role: 'radio',
              'aria-checked': ctx.data.picked && ctx.comp.melodyInstrument === id ? 'true' : 'false',
              onclick: (e) => { ctx.comp.melodyInstrument = id; ctx.data.picked = true; pick.querySelectorAll('.seg-btn').forEach((b) => b.setAttribute('aria-checked', b === e.currentTarget ? 'true' : 'false'));
                const src = S.melodyLoop(() => ctx.comp, { inst: id, drums: false });
                RC.audio.resume().then(() => tr.play(src, { loop: false })); ctx.refresh(); } }, label)));
          body.append(h('div.rig', h('p', 'There is no right answer here. Pick the color you like for the call and your answer.'), pick));
          return {};
        },
        done: (ctx) => ctx.data.q && ctx.data.picked,
        gateText: 'Answer the question and pick a melody sound to continue.',
        term: 'timbre',
      },
      {
        id: 'tr808', title: 'The machine with the buttons',
        say: ['See this row of 16 step buttons on your Rig? There\'s history behind it.'],
        build(ctx, body) {
          body.append(h('div.cards',
            RC.historyCard({ kind: 'real', title: 'The TR-808 (1980)', refs: ['wiki_808', 'cdm_kikumoto'],
              body: ['Roland made the TR-808 Rhythm Composer from 1980 to 1983. Instead of playing recordings of drums, it made every sound with analog circuits. That is called synthesis.',
                'You programmed it with a row of 16 step buttons, much like the Rig, and you could tune sounds and change how long they rang.'] }),
            RC.historyCard({ kind: 'real', title: 'Why synthesis?', refs: ['wiki_808', 'cdm_kikumoto'],
              body: ['A team led by Tadao Kikumoto designed it. Memory chips for recorded drum sounds were expensive then, so they built a "drum synthesizer" that generated its sounds instead.'] }),
            RC.historyCard({ kind: 'real', title: 'Cheap, then everywhere', refs: ['wiki_808', 'smithsonian_808'],
              body: ['The 808 sold poorly at first. After production stopped in 1983, used ones became cheap, and producers in hip hop and electronic music made its sound famous.'] }),
            RC.historyCard({ kind: 'game', title: 'In the game',
              body: ['Sam is invented. Riff City also synthesizes every sound in your browser, from oscillators and noise. Its sound recipes are code written for this game, not copies of the 808\'s circuits or recordings of the real machine.'] })));
          return {};
        },
        term: 'synthesis',
      },
      {
        id: 'kicklab', title: 'The 808 Lab',
        say: ['Let\'s synthesize two kicks for your song. A **boom kick** for big moments rings out for a long time. A **tight kick** is short and punchy.', '**Decay** is how long a sound takes to fade. Make the boom kick ring for **0.6 seconds or more** and the tight kick **0.25 seconds or less**. Tune and punch are up to you.'],
        build(ctx, body) {
          const lab = ed.KickLab(ctx, { kits: ['boom', 'tight'] });
          body.append(h('div.rig', h('div.rig-head', h('span.rig-name', 'THE RIG'), h('span.rig-sub', '808 Lab · synthesized kicks')), lab.el,
            h('p.small.muted', 'The picture shows the sound getting quieter over time. A longer shape means a longer decay.')));
          return lab;
        },
        check: (ctx) => R.kicks(ctx.comp.kicks.boom, ctx.comp.kicks.tight),
        term: 'envelope',
      },
      {
        id: 'dynamics', title: 'Soft and loud',
        say: ['Musicians mark loudness with Italian words: **p** (piano) is soft, **mf** (mezzo forte) is medium, **f** (forte) is loud. That\'s **dynamics**.', 'Which version is **forte**?'],
        build(ctx, body) {
          const make = (vel) => ({ name: 'clip', bpm: () => ctx.comp.bpm, length: () => 2, bar: () => ({ steps: 16, perBeat: 4, beats: 4, meter: '4/4', meta: {} }),
            events: (b, s) => S.drumEvents(ctx.comp.patterns.A, s, { vel }).concat(S.bassBarEvents(ctx.comp.bass[b], ctx.comp.progression[b], s, vel)) });
          const q = ed.Question({
            prompt: 'Which version is forte (loud)?',
            play: [{ label: 'Version 1', fn: () => playClip(make(1)) }, { label: 'Version 2', fn: () => playClip(make(0.45)) }],
            assist: () => h('div.meters', h('div', h('p.small', 'Version 1'), h('span.meterbar', { style: { '--v': '100%' } })), h('div', h('p.small', 'Version 2'), h('span.meterbar', { style: { '--v': '45%' } }))),
            options: [{ id: '1', label: 'Version 1' }, { id: '2', label: 'Version 2' }],
            answer: '1',
            explain: (id, ok) => (ok ? 'Version 1 is forte. Version 2 is the same music at piano. Same notes, same timbre, different dynamics.' : 'Listen again. If your volume is very low, both can seem quiet; try turning it up a little.'),
          }, () => { ctx.data.q = true; ctx.refresh(); });
          body.append(q.el);
          if (ctx.data.q) q.el.appendChild(h('p.done-note', 'Answered.'));
          return {};
        },
        done: (ctx) => ctx.data.q,
        gateText: 'Answer the question to continue.',
        term: 'dynamics',
      },
      {
        id: 'song', title: 'Arrange the whole song',
        say: ['Here\'s my rough draft of your festival song. It\'s built from everything you made. It\'s not ready yet.',
          'Fix it: **start with an Intro** and **end with an Outro**, keep the **Intro thin** (2 layers or fewer), and make **every Chorus louder or thicker than every Verse**. Keep it between 8 and 32 bars. You can add a 3/4 waltz interlude or a break if you like.'],
        build(ctx, body) {
          if (!ctx.comp.song) ctx.comp.song = M.draftSong();
          const sb = ed.SongBuilder(ctx);
          body.append(h('div.rig', h('div.rig-head', h('span.rig-name', 'THE RIG'), h('span.rig-sub', 'Song arranger · layers, dynamics and sections')), sb.el));
          return sb;
        },
        check: (ctx) => R.song(ctx.comp.song || []),
        terms: ['texture', 'section'],
      },
      {
        id: 'soundtrack', title: 'Studio playback',
        say: ['Full playback, top to bottom. This is what Echo Studio plays now. Next stop: **the Rooftop Festival**.'],
        build(ctx, body) {
          const src = S.song(() => ctx.comp, { ending: true });
          const play = ed.playButton(() => src, { label: 'Play your song', loop: false });
          body.append(h('div.center-stack', play, h('p.muted', ctx.comp.song.map((s) => M.SECTION_LABEL[s.type]).join(' → '))));
          if (RC.audio.running()) tr.play(src, { loop: false });
          return { dispose: play._dispose };
        },
      },
    ],
  });
})(globalThis.RC || (globalThis.RC = {}));
