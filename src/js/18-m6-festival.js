/* Mission 6 — Rooftop Festival: soundcheck, the full performance with a clear
   ending, and the way into free creation. */
(function (RC) {
  'use strict';
  const { h, clear } = RC.ui;
  const S = RC.sources;
  const M = RC.model;
  const R = RC.req;
  const tr = RC.transport;
  const ed = RC.ed;

  const layersUsed = (song) => M.LAYERS.filter((l) => (song || []).some((s) => s.layers[l]));

  RC.missions.register({
    id: 'festival',
    title: 'Rooftop Festival',
    place: 'The Festival Stage',
    mentor: 'dee',
    scene: 'festival',
    owns: ['song', 'bpm'],
    finishLabel: 'Take a bow',
    sceneLayout: { y: 66, scale: 0.62, span: [170, 630] },
    figures: (st) => ['dee', 'rosa', 'mo'].map((id) => Object.assign({ top: 0, mentor: true, label: RC.ui.MENTORS[id].name }, RC.ui.MENTORS[id].look))
      .concat([Object.assign({ label: 'You', mentor: true }, st.avatar)])
      .concat(['ines', 'sam'].map((id) => Object.assign({ top: 0, mentor: true, label: RC.ui.MENTORS[id].name }, RC.ui.MENTORS[id].look))),
    summary: 'Everything together: your beats, melody, harmony, meter and arrangement, performed live.',
    outro: 'You headlined the Rooftop Festival with a song you built from the first kick drum up. Riff City sounds like you now.',
    learned: ['Checked every part of your song before the show', 'Performed your full song to a clear ending', 'Opened the Studio for free creation with every tool you earned'],
    visitText: 'The festival stage plays your full song.',
    // The festival performs the song from Studio Time. If a repaired save lost it, start from
    // Sam's draft instead of failing (1.7.0).
    prepare(comp) { if (!comp.song) comp.song = RC.model.draftSong(); },
    soundtrack: (comp) => S.song(comp, { ending: true }),
    card: (comp) => h('div.songsheet',
      RC.missions.byId.block.card(comp), RC.missions.byId.rooftop.card(comp), RC.missions.byId.laundromat.card(comp),
      RC.missions.byId.junction.card(comp), RC.missions.byId.studio.card(comp)),
    steps: [
      {
        id: 'soundcheck', title: 'Soundcheck',
        say: ['Look at that crowd. Before we go on, a quick **soundcheck**: hear each part you made.', 'Change anything you want. The song just has to keep its shape and use all four layers somewhere.'],
        build(ctx, body) {
          const comp = () => ctx.comp;
          const parts = [
            ['Beats', 'Patterns A and B in your Block arrangement', S.arrangement(comp, () => comp().arrangement)],
            ['Melody', 'Rosa\'s call and your answer', S.melodyLoop(comp, { inst: comp().melodyInstrument })],
            ['Harmony', 'Your progression ' + comp().progression.join(' · ') + ' with your bass line', S.harmonyLoop(comp, { drums: false, chords: true, bass: 'line', melody: false })],
            ['Meter', 'Your waltz in 3/4 and syncopated groove in 4/4', RC.junctionSource(comp)],
          ];
          const grid = h('div.partgrid');
          parts.forEach(([title, desc, src]) => {
            const b = ed.playButton(() => src, { label: 'Hear ' + title.toLowerCase() });
            ctx.own(b._dispose);
            grid.appendChild(h('div.part', h('h4', title), h('p.small', desc), b));
          });
          const fills = h('input', { type: 'checkbox', id: 'fills', checked: Boolean(ctx.data.fills), onchange: () => { ctx.data.fills = fills.checked; ctx.save(); } });
          const sb = ed.SongBuilder(ctx);
          body.append(grid, h('div.rig', h('div.rig-head', h('span.rig-name', 'THE RIG'), h('span.rig-sub', 'Final song')), sb.el,
            h('label.check', fills, ' Add a drum fill at the end of every section during the show')));
          return sb;
        },
        check: (ctx) => {
          const song = ctx.comp.song || [];
          const shape = R.song(song);
          const used = layersUsed(song);
          return [
            { id: 'shape', label: 'The song keeps its shape (intro, verse, chorus, outro, contrast, 8 to 32 bars)', met: R.allMet(shape), hint: shape.filter((x) => !x.met).map((x) => x.label).join('; ') },
            { id: 'layers', label: 'Drums, bass, chords and melody each play somewhere', met: used.length === 4, hint: 'Missing: ' + M.LAYERS.filter((l) => !used.includes(l)).join(', ') + '.' },
          ];
        },
      },
      {
        id: 'show', title: 'Showtime',
        say: ['This is it. Hit **Start the show** and we play your song from the first bar to the last hit.', 'Want to add something live? Tap **Drum fill** to fill the end of the section you are in. It is optional; the song is already yours.'],
        build(ctx, body) {
          const src = S.song(() => ctx.comp, { ending: true });
          src.fillAll = Boolean(ctx.run.data.soundcheck && ctx.run.data.soundcheck.fills);
          const now = h('p.now-playing', { 'aria-live': 'polite' }, 'Ready when you are.');
          const bar = h('div.progress', h('i'));
          const total = () => S.songBars(ctx.comp.song).length + 1;
          const start = h('button.btn.primary.huge', { type: 'button' }, '▶ Start the show');
          const fill = h('button.btn', { type: 'button', disabled: true, onclick: () => {
            const cur = tr.current && tr.current.src === src ? tr.current.info.meta.si : undefined;
            if (cur === undefined) return;
            src.fillSection = cur; fill.disabled = true; fill.textContent = 'Fill coming up…';
          } }, '🥁 Drum fill');
          const done = h('div.showdone');
          start.addEventListener('click', () => {
            if (tr.isPlaying(src)) { tr.stop(); return; }
            clear(done);
            RC.audio.resume().then(() => tr.play(src, { loop: false, onEnd: () => {
              ctx.data.performed = true;
              now.textContent = 'That\'s the show!';
              bar.firstChild.style.width = '100%';
              done.append(h('p.big-line', 'The rooftop goes wild.'), h('p', 'You played ' + ctx.comp.song.length + ' sections and ' + (total() - 1) + ' bars of your own music, to the last hit.'));
              document.querySelector('.scene-wrap') && document.querySelector('.scene-wrap').classList.add('cheer');
              ctx.refresh();
            } }));
          });
          const off = RC.bus.on('step', (it) => {
            if (it.src !== src || it.step !== 0) return;
            const meta = it.info.meta;
            now.textContent = meta.ending ? 'Final hit!' : 'Now playing: ' + meta.section + ' · bar ' + (meta.k + 1) + ' (' + RC.model.DYN_LABEL[meta.dyn] + ')';
            bar.firstChild.style.width = Math.round(((it.bar + 1) / total()) * 100) + '%';
            if (meta.first) { fill.disabled = meta.ending; fill.textContent = '🥁 Drum fill'; }
          });
          const offT = RC.bus.on('transport', () => { start.textContent = tr.isPlaying(src) ? '■ Stop the show' : (ctx.data.performed ? '▶ Play the show again' : '▶ Start the show'); if (!tr.isPlaying(src)) fill.disabled = true; });
          body.append(h('div.stagebox', start, now, bar, h('div.row-gap.center', fill), done));
          if (ctx.data.performed) done.append(h('p.done-note', 'You have played the show. Play it again or take a bow.'));
          return { dispose() { off(); offT(); } };
        },
        done: (ctx) => ctx.data.performed,
        gateText: 'Play the show to the end to continue.',
      },
      {
        id: 'bow', title: 'Take a bow',
        say: ['Rosa, Mo, Ines, Sam and me: we just watched you headline. Every sound up there came from you.', 'The Studio is open with every tool you earned. Keep making music; the whole neighborhood plays it.'],
        build(ctx, body) {
          body.append(h('div.panel', h('h3', 'What you can do now'), h('ul.learned',
            h('li', 'Visit any place on the map. Each one plays the part you made there.'),
            h('li', 'Open the Studio to change beats, melody, chords, bass, meter, sounds and the whole song.'),
            h('li', 'Replay any mission. At the end you choose whether to keep the new version or your earlier one.'))));
          return {};
        },
      },
    ],
  });
})(globalThis.RC || (globalThis.RC = {}));
