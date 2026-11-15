/* Mission framework: registry, step runner, completion and replays. */
(function (RC) {
  'use strict';
  const { h, clear } = RC.ui;
  const { clone } = RC.util;
  const tr = RC.transport;

  const missions = { list: [], byId: {} };
  missions.register = (def) => { missions.list.push(def); missions.byId[def.id] = def; };
  RC.missions = missions;

  // Words unlock only after the player has heard or played an example.
  RC.GLOSSARY = {
    pulse: ['Pulse', 'The steady beat you can tap your foot to.'],
    rhythm: ['Rhythm', 'The pattern of long and short sounds laid over the pulse.'],
    bar: ['Bar', 'One group of beats. In 4/4 a bar has four beats; Riff City\'s drum grid shows one bar.'],
    subdivision: ['Subdivision', 'Splitting each beat into smaller equal parts, like "1 and 2 and".'],
    backbeat: ['Backbeat', 'Accents on beats 2 and 4 of a 4/4 bar, common in funk, soul, rock and hip hop.'],
    loop: ['Loop', 'A section that repeats, like a one-bar pattern playing again and again.'],
    variation: ['Variation', 'A changed version of an idea that keeps some of what made it recognizable.'],
    arrangement: ['Arrangement', 'The order and combination of parts in a piece of music.'],
    break: ['Break', 'A section of a recording where most instruments drop out and the rhythm carries on, often drums and percussion, sometimes with bass or guitar.'],
    pitch: ['Pitch', 'How high or low a note sounds.'],
    step: ['Step', 'A move to the next letter name, like C to D.'],
    leap: ['Leap', 'A move that skips over at least one letter name, like C to E.'],
    phrase: ['Phrase', 'A short musical idea that feels like one sentence.'],
    callresponse: ['Call and response', 'One musical phrase answered by another. It appears in music from many parts of the world.'],
    staff: ['Staff', 'Five lines and four spaces. Higher notes sit higher on the staff.'],
    bassline: ['Bass line', 'The lowest part. It often connects the drums to the chords.'],
    triad: ['Triad', 'A chord of three notes stacked a third apart: root, third and fifth.'],
    root: ['Root', 'The note a chord is built on and named after.'],
    tonic: ['Tonic', 'The home note or home chord of a key. In this song it is C.'],
    progression: ['Chord progression', 'The order of chords in a song.'],
    meter: ['Meter', 'How beats are grouped. 4/4 groups them in fours; 3/4 groups them in threes.'],
    waltz: ['Waltz', 'A turning couple dance in 3/4, often accompanied by "oom-pah-pah".'],
    syncopation: ['Syncopation', 'Accents placed off the beat, especially when the beat right after is left empty.'],
    timbre: ['Timbre', 'The color of a sound: why a kick and a bell sound different at the same pitch and volume.'],
    envelope: ['Decay', 'How long a sound takes to fade away after it starts.'],
    dynamics: ['Dynamics', 'How loud or soft music is: p (soft), mf (medium), f (loud).'],
    texture: ['Texture', 'How many layers play at once and how they fit together: thin or thick.'],
    section: ['Section', 'A part of a song with its own job, like an intro, verse or chorus.'],
    synthesis: ['Synthesis', 'Making sounds electronically from oscillators and noise instead of recording them.'],
  };

  let disposers = [];
  const own = (d) => { if (d) disposers.push(typeof d === 'function' ? d : () => d.dispose && d.dispose()); };
  const disposeAll = () => { disposers.forEach((d) => { try { d(); } catch (e) { console.error(e); } }); disposers = []; };
  RC.runner = { disposeAll, own };

  function ensureRun(def) {
    const st = RC.app.state;
    let run = st.runs[def.id];
    if (!run) {
      run = { step: 0, replay: Boolean(st.progress.done[def.id]), comp: clone(st.comp), data: {} };
      if (def.prepare) def.prepare(run.comp, st);
      st.runs[def.id] = run;
    } else {
      // Bring in the latest parts from other missions; keep this mission's own work.
      const fresh = clone(st.comp);
      def.owns.forEach((k) => { fresh[k] = run.comp[k]; });
      run.comp = fresh;
      // A repaired save can lack a part an earlier mission made (for example the song): fill it in.
      if (def.prepare) def.prepare(run.comp, st);
    }
    run.step = Math.max(0, Math.min(def.steps.length - 1, run.step));
    return run;
  }

  RC.runner.open = (id) => {
    const def = missions.byId[id];
    if (!def || !RC.model.isUnlocked(RC.app.state, id)) { RC.app.go('map'); return; }
    ensureRun(def);
    renderStep(def);
  };

  RC.runner.restart = (id) => {
    const def = missions.byId[id];
    RC.ui.confirm({
      title: 'Restart ' + def.title + '?',
      body: 'Your unfinished work in this mission will be cleared. Finished missions and your saved track are not affected.',
      yes: 'Restart mission',
      danger: true,
    }).then((ok) => {
      if (!ok) return;
      delete RC.app.state.runs[id];
      RC.app.saveNow();
      RC.runner.open(id);
    });
  };

  function gate(step, ctx) {
    const items = step.check ? step.check(ctx) : null;
    const reqOk = items ? RC.req.allMet(items) : true;
    const doneOk = step.done ? Boolean(step.done(ctx)) : true;
    return { items, ok: reqOk && doneOk };
  }

  function renderStep(def) {
    disposeAll();
    tr.stop();
    const st = RC.app.state;
    const run = st.runs[def.id];
    const step = def.steps[run.step];
    const main = document.getElementById('main');
    clear(main);
    const mentor = RC.ui.MENTORS[def.mentor];

    // Scene banner
    const sceneWrap = h('div.scene-wrap');
    sceneWrap.innerHTML = RC.ui.scene(def.scene);
    const sceneEl = sceneWrap.firstElementChild;
    const crowdDef = RC.ui.dancers(def.crowd || 4, def.id.length * 7 + 3).map((f) => Object.assign({}, f));
    const mentorFig = Object.assign({ top: 0, mentor: true, label: mentor.name }, mentor.look);
    const all = def.figures ? def.figures(st) : [mentorFig].concat(crowdDef);
    const figs = RC.ui.placeFigures(sceneEl, all, def.sceneLayout || {});
    own(RC.react.crowd(figs));
    own(RC.react.sceneLights(sceneEl));
    const lights = RC.react.beatLights();
    const caps = RC.react.captions();
    own(lights); own(caps);
    if (step.hideLights) lights.el.hidden = true;
    sceneWrap.append(h('div.scene-hud', lights.el, caps.el));

    const total = def.steps.length;
    const dots = h('ol.dots', { 'aria-label': 'Mission steps' }, def.steps.map((s, i) =>
      h('li' + (i < run.step ? '.past' : '') + (i === run.step ? '.cur' : ''), { 'aria-current': i === run.step ? 'step' : undefined }, h('span.sr', (i + 1) + '. ' + s.title))));

    const heading = h('h2.step-title', { tabindex: '-1' }, step.title);
    const content = h('div.step-content');
    const side = h('aside.step-side');
    const contBtn = h('button.btn.primary.big', { type: 'button' }, run.step === total - 1 ? (def.finishLabel || 'Finish mission') : 'Continue →');
    const prevBtn = h('button.btn.nav-prev', { type: 'button', 'aria-label': 'Previous step', disabled: run.step === 0 ? true : undefined }, h('span.lbl-long', '← Previous'), h('span.lbl-short', { 'aria-hidden': 'true' }, '‹'));
    // Phones: the navigation bar stays at the bottom of the screen and shows how much of the
    // checklist is done; tapping it scrolls to the checklist (1.7.1).
    const progressBtn = h('button.nav-progress', { type: 'button', onclick: () => side.scrollIntoView({ behavior: RC.app.reducedMotion() ? 'auto' : 'smooth', block: 'start' }) });
    const status = h('p.gate-note', { 'aria-live': 'polite' });

    const ctx = {
      def, run, step, state: st,
      get comp() { return run.comp; },
      data: run.data[step.id] || (run.data[step.id] = {}),
      scene: { el: sceneEl, figs },
      own,
      save: () => RC.app.save(),
      mine: (src) => (it) => it.src === src,
      refresh,
      next: () => contBtn.click(),
    };

    const talk = h('div.talk', RC.ui.portrait(def.mentor, 56),
      h('div.bubble', h('p.who', mentor.name + ' · ' + mentor.role),
        (typeof step.say === 'function' ? step.say(ctx) : step.say || []).map((line) => h('p', RC.ui.rich(line)))));

    main.appendChild(h('section.mission', { dataset: { mission: def.id, step: step.id } },
      sceneWrap,
      h('div.mission-head',
        h('p.eyebrow', def.title + ' · Step ' + (run.step + 1) + ' of ' + total),
        heading, dots),
      h('div.mission-grid', h('div.mission-main', talk, content), side),
      h('nav.mission-nav', { 'aria-label': 'Mission navigation' },
        h('button.btn', { type: 'button', onclick: () => { RC.app.saveNow(); RC.app.go('map'); } }, '← Map'),
        prevBtn, h('span.flex'), progressBtn, contBtn)));

    function refresh() {
      const g = gate(step, ctx);
      clear(side);
      if (g.items) side.appendChild(RC.ed.checklist(g.items, step.checkTitle || 'Checklist'));
      if (step.sideNote) side.appendChild(h('p.side-note', step.sideNote));
      if (g.ok && step.term && RC.GLOSSARY[step.term]) {
        const [w, d] = RC.GLOSSARY[step.term];
        side.appendChild(h('div.term-card', h('p.eyebrow', 'New word'), h('h4', w), h('p', d)));
      }
      contBtn.disabled = !g.ok;
      contBtn.setAttribute('aria-disabled', g.ok ? 'false' : 'true');
      const met = g.items ? g.items.filter((x) => x.met).length : 0;
      progressBtn.textContent = g.ok ? '✓ Ready' : g.items ? met + '/' + g.items.length + ' done' : 'To do ↑';
      progressBtn.classList.toggle('ok', g.ok);
      progressBtn.setAttribute('aria-label', (g.ok ? 'Checklist complete' : g.items ? 'Checklist: ' + met + ' of ' + g.items.length + ' done' : 'What is left to do') + '. Show the checklist.');
      status.textContent = g.ok ? '' : (step.gateText || 'Finish the checklist to continue.');
      side.appendChild(status);
      RC.app.save();
    }

    contBtn.addEventListener('click', () => {
      const g = gate(step, ctx);
      if (!g.ok) { refresh(); RC.ui.toast(step.gateText || 'Finish the checklist to continue.'); return; }
      if (step.term) RC.app.unlockTerm(step.term);
      if (step.terms) step.terms.forEach((t) => RC.app.unlockTerm(t));
      if (run.step < total - 1) {
        run.step++;
        RC.app.saveNow();
        renderStep(def);
        focusTop();
      } else finish(def);
    });
    prevBtn.addEventListener('click', () => { run.step = Math.max(0, run.step - 1); RC.app.saveNow(); renderStep(def); focusTop(); });

    const built = step.build ? step.build(ctx, content) : null;
    own(built);
    refresh();
  }

  function focusTop() {
    window.scrollTo({ top: 0, behavior: 'auto' });
    const t = document.querySelector('.step-title');
    if (t) t.focus({ preventScroll: true });
  }

  function applyRun(def, run) {
    const st = RC.app.state;
    def.owns.forEach((k) => { st.comp[k] = clone(run.comp[k]); });
  }

  function finish(def) {
    disposeAll();
    tr.stop();
    const st = RC.app.state;
    const run = st.runs[def.id];
    const main = document.getElementById('main');
    clear(main);
    const complete = () => {
      const first = !st.progress.done[def.id];
      if (first) st.progress.done[def.id] = Date.now();
      st.progress.plays[def.id] = (st.progress.plays[def.id] || 0) + 1;
      delete st.runs[def.id];
      RC.app.saveNow();
      showComplete(def, first);
    };
    if (run.replay) {
      const keepNew = h('button.btn.primary', { type: 'button', onclick: () => { applyRun(def, run); complete(); } }, 'Keep my new version');
      const keepOld = h('button.btn', { type: 'button', onclick: () => complete() }, 'Keep my earlier version');
      main.appendChild(h('section.panel.complete', h('p.eyebrow', 'Replay finished'), h('h2', def.title),
        h('p', 'You finished this mission again. Which version should the neighborhood play?'),
        h('div.row-gap', keepNew, keepOld)));
      keepNew.focus();
      return;
    }
    applyRun(def, run);
    complete();
  }

  function showComplete(def, first) {
    const main = document.getElementById('main');
    clear(main);
    const i = RC.model.MISSIONS.indexOf(def.id);
    const next = missions.byId[RC.model.MISSIONS[i + 1]];
    const acc = RC.ui.ACCESSORIES.find((a) => a.unlock === def.id);
    const mentor = RC.ui.MENTORS[def.mentor];
    const st = RC.app.state;
    main.appendChild(h('section.panel.complete',
      h('p.eyebrow', 'Mission complete'),
      h('h2', { tabindex: '-1' }, def.title),
      h('p', def.outro),
      def.card ? h('div.track-card', h('h3', def.id === 'festival' ? 'Your song sheet' : 'What you made'), def.card(st.comp)) : null,
      h('h3', 'What you did'),
      h('ul.learned', def.learned.map((x) => h('li', x))),
      first && mentor && def.id !== 'festival' ? h('p', h('strong', mentor.name), ' joined your crew.') : null,
      first && acc ? h('p', 'New look unlocked: ', h('strong', acc.label), '. Change it from the map.') : null,
      first && next ? h('p', 'New place open: ', h('strong', next.place), '.') : null,
      first && RC.story && RC.story.cabinetFor(def.id).length ? h('p', 'New in the Riff Arcade: the ', h('strong', RC.story.cabinetFor(def.id).map((c) => c.title).join(' and ')), ' cabinet' + (RC.story.cabinetFor(def.id).length > 1 ? 's are' : ' is') + ' plugged in.') : null,
      h('div.row-gap',
        def.id === 'festival' ? null : h('button.btn.primary', { type: 'button', onclick: () => RC.app.go('place', { id: def.id }) }, 'Hear ' + def.place + ' play your music'),
        def.id === 'festival' ? h('button.btn.primary', { type: 'button', onclick: () => RC.app.go('studio') }, 'Keep creating in the Studio') : null,
        h('button.btn', { type: 'button', onclick: () => RC.app.go('map') }, 'Back to the map'))));
    main.querySelector('h2').focus();
    RC.bus.emit('mission:complete', def.id);
    if (!RC.app.reducedMotion()) {
      const colors = ['var(--pink)', 'var(--blue)', 'var(--sun)', 'var(--mint)', 'var(--violet)'];
      const burst = h('div.confetti', { 'aria-hidden': 'true' }, RC.util.range(36).map((i) => h('i', { style: {
        left: (Math.random() * 100).toFixed(1) + '%', background: colors[i % colors.length],
        animationDelay: (Math.random() * 0.6).toFixed(2) + 's', transform: 'rotate(' + Math.round(Math.random() * 360) + 'deg)' } })));
      document.body.appendChild(burst);
      setTimeout(() => burst.remove(), 3600);
    }
  }

  // Visiting a finished place: its soundtrack is now the player's music.
  RC.runner.visit = (id) => {
    disposeAll();
    tr.stop();
    const def = missions.byId[id];
    const st = RC.app.state;
    const main = document.getElementById('main');
    clear(main);
    const sceneWrap = h('div.scene-wrap');
    sceneWrap.innerHTML = RC.ui.scene(def.scene);
    const sceneEl = sceneWrap.firstElementChild;
    const mentor = RC.ui.MENTORS[def.mentor];
    const figs = RC.ui.placeFigures(sceneEl, def.figures ? def.figures(st) : [Object.assign({ top: 0, mentor: true, label: mentor.name }, mentor.look)].concat(RC.ui.dancers(def.crowd || 4, id.length * 7 + 3)), def.sceneLayout || {});
    own(RC.react.crowd(figs));
    own(RC.react.sceneLights(sceneEl));
    const lights = RC.react.beatLights();
    const caps = RC.react.captions();
    own(lights); own(caps);
    sceneWrap.append(h('div.scene-hud', lights.el, caps.el));
    const src = def.soundtrack(() => RC.app.state.comp);
    const play = RC.ed.playButton(() => src, { label: 'Play ' + def.place + '\'s soundtrack' });
    own(play._dispose);
    main.appendChild(h('section.mission.visit', sceneWrap,
      h('div.mission-head', h('p.eyebrow', 'Visit · ' + def.title), h('h2', { tabindex: '-1' }, def.place)),
      h('div.panel', RC.story && RC.story.visitLine(id, st) ? h('div.visit-talk', RC.ui.portrait(def.mentor, 48), h('p', h('b', mentor.name + ': '), RC.story.visitLine(id, st))) : null,
        h('p', def.visitText), h('div.row-gap', play,
        h('button.btn', { type: 'button', onclick: () => RC.app.go('studio') }, 'Edit in the Studio'),
        h('button.btn', { type: 'button', onclick: () => RC.runner.startReplay(id) }, 'Replay this mission'))),
      h('nav.mission-nav', h('button.btn', { type: 'button', onclick: () => RC.app.go('map') }, '← Map'))));
    if (RC.audio.running()) tr.play(src, { loop: true });
  };

  RC.runner.startReplay = (id) => {
    const st = RC.app.state;
    if (st.runs[id]) { RC.runner.open(id); return; }
    RC.ui.confirm({
      title: 'Replay ' + missions.byId[id].title + '?',
      body: 'You will play the mission on a copy of your work. At the end you choose whether to keep the new version or your earlier one.',
      yes: 'Start replay',
    }).then((ok) => { if (ok) RC.app.go('mission', { id }); });
  };
})(globalThis.RC || (globalThis.RC = {}));
