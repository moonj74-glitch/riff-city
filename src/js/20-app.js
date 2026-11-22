/* App shell: state, saving, header, title, map, studio, settings and routing. */
(function (RC) {
  'use strict';
  const { h, clear } = RC.ui;
  const M = RC.model;
  const S = RC.sources;
  const tr = RC.transport;
  const ed = RC.ed;
  const store = RC.store;

  const app = { state: null, screen: 'title', params: {} };
  RC.app = app;

  // ---------- State and saving ----------
  let saveFailedShown = false;
  app.saveNow = () => {
    const ok = store.save(app.state);
    if (!ok && store.lastError && !saveFailedShown) { saveFailedShown = true; RC.ui.toast(store.lastError, 'warn'); }
    RC.bus.emit('saved', ok);
  };
  app.save = RC.util.debounce(app.saveNow, 400);
  // After the music is swapped (restore, song import, erase), beat loops must use the new kick sounds.
  const resyncKicks = () => { if (RC.audio.ctx) RC.audio.syncKicks(app.state.comp.kicks).catch(() => {}); };
  app.settings = () => app.state.settings;
  app.setSetting = (k, v) => {
    app.state.settings[k] = v;
    if (k === 'volume') RC.audio.setVolume(v);
    if (k === 'muted') RC.audio.setMuted(v);
    if (k === 'reducedMotion') document.documentElement.classList.toggle('reduce-motion', app.reducedMotion());
    app.save();
    RC.bus.emit('settings', k);
  };
  app.reducedMotion = () => Boolean(app.state && app.state.settings.reducedMotion) ||
    Boolean(globalThis.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  app.unlockTerm = (id) => { if (!app.state.progress.glossary.includes(id)) { app.state.progress.glossary.push(id); app.save(); } };
  app.isDone = (id) => Boolean(app.state.progress.done[id]);

  // ---------- Routing ----------
  app.go = (screen, params) => {
    RC.runner.disposeAll();
    tr.stop();
    RC.ui.closeDialog();
    app.screen = screen;
    app.params = params || {};
    const main = document.getElementById('main');
    clear(main);
    document.body.dataset.screen = screen;
    if (screen !== 'title' && !RC.audio.ctx) { screen = 'title'; app.screen = 'title'; }
    ({ title: showTitle, map: showMap, mission: () => RC.runner.open(app.params.id), place: () => RC.runner.visit(app.params.id), studio: showStudio, town: () => RC.town.show(), arcade: () => RC.arcadeUI.show(app.params.level) }[screen] || showMap)();
    window.scrollTo({ top: 0, behavior: 'auto' });
    const hd = main.querySelector('h1, h2');
    if (hd && screen !== 'title') { hd.setAttribute('tabindex', '-1'); hd.focus({ preventScroll: true }); }
    updateHeader();
  };

  // ---------- Header ----------
  const NAMES = { arrangement: 'The Block', melody: 'The Rooftop', harmony: 'The Laundromat', waltz: 'Waltz', junction: 'Junction Hall',
    song: 'Your song', drums: 'Drum loop', decks: 'DJ decks', clip: 'Listening example', sync: 'Groove', radio: 'Your music', demo: 'Mo\'s demonstration', arcade: 'Riff Arcade', mystery: 'Mystery beat', quiz: 'Listening example', practice: 'Practice' };
  function buildHeader() {
    const bar = document.getElementById('topbar');
    clear(bar);
    const word = h('button.wordmark', { type: 'button', 'aria-label': 'Riff City: go to the map', onclick: () => { if (RC.audio.ctx) app.go('map'); } }, h('span', 'RIFF'), h('span', 'CITY'));
    const np = h('div.nowplaying', { id: 'nowplaying', 'aria-live': 'polite' });
    const mute = h('button.icon-btn.mute', { type: 'button', id: 'mute-btn', onclick: () => app.setSetting('muted', !app.state.settings.muted) });
    const vol = h('input', { type: 'range', id: 'vol', min: '0', max: '1', step: '0.05', value: String(app.state.settings.volume), 'aria-label': 'Volume',
      oninput: (e) => app.setSetting('volume', Number(e.target.value)) });
    const gear = h('button.icon-btn', { type: 'button', 'aria-label': 'Settings and saving', onclick: showSettings }, '⚙');
    bar.append(word, np, h('div.top-controls', mute, h('span.vol-wrap', vol), gear));
    updateHeader();
  }
  function updateHeader() {
    const np = document.getElementById('nowplaying');
    const mute = document.getElementById('mute-btn');
    if (mute) {
      mute.textContent = app.state.settings.muted ? '🔇' : '🔊';
      mute.setAttribute('aria-label', app.state.settings.muted ? 'Unmute' : 'Mute');
      mute.setAttribute('aria-pressed', app.state.settings.muted ? 'true' : 'false');
    }
    if (!np) return;
    clear(np);
    if (tr.state === 'playing' && tr.source) {
      np.append(h('span.np-dot', { 'aria-hidden': 'true' }), h('span.np-name', 'Playing: ' + (NAMES[tr.source.name] || 'Music')),
        h('button.btn.small', { type: 'button', onclick: () => tr.stop() }, '■ Stop'));
    } else if (tr.state === 'paused') {
      np.append(h('span.np-name', tr.paused && tr.paused.reason === 'background' ? 'Paused while you were away' : 'Paused'),
        h('button.btn.small.primary', { type: 'button', onclick: () => tr.resume() }, '▶ Resume'));
    }
  }
  RC.bus.on('transport', updateHeader);
  RC.bus.on('settings', updateHeader);

  // ---------- Title ----------
  function showTitle() {
    const main = document.getElementById('main');
    const st = app.state;
    const done = M.MISSIONS.filter((id) => st.progress.done[id]).length;
    const wrap = h('div.scene-wrap.title-scene');
    wrap.innerHTML = RC.ui.scene('title');
    const figs = RC.ui.placeFigures(wrap.firstElementChild, ['dee', 'rosa', 'mo', 'ines', 'sam'].map((id) => Object.assign({ top: 0 }, RC.ui.MENTORS[id].look)), { y: 70, scale: 0.75, span: [150, 650] });
    RC.runner.own(RC.react.crowd(figs));
    const start = h('button.btn.primary.huge', { type: 'button', id: 'start-music' }, done || Object.keys(st.runs).length ? '⏻ Start the Music and continue' : '⏻ Start the Music');
    const err = h('p.error', { role: 'alert' });
    start.addEventListener('click', () => {
      start.disabled = true;
      start.textContent = 'Tuning up…';
      // Read app.state now, not the title's st: a recovery choice may have replaced it (1.8.1).
      RC.audio.init().then(() => {
        RC.audio.setVolume(app.state.settings.volume);
        RC.audio.setMuted(app.state.settings.muted);
        return RC.audio.syncKicks(app.state.comp.kicks);
      }).then(() => {
        const firstRun = !app.state.avatarChosen;
        app.go(hotData && hotData.screen && hotData.screen !== 'title' ? hotData.screen : 'map', hotData && hotData.params);
        hotData = null;
        if (firstRun) showAvatar(true);
      }).catch((e) => {
        start.disabled = false;
        start.textContent = '⏻ Start the Music';
        err.textContent = RC.audio.failed || ('Sound could not start: ' + (e && e.message ? e.message : e) + '. Tap the button again.');
      });
    });
    main.append(h('section.title', wrap,
      h('div.title-card',
        h('h1.logo', h('span.l1', 'RIFF'), h('span.l2', 'CITY')),
        h('p.tagline', 'Make the music. The neighborhood plays it back.'),
        start, err,
        h('p.muted', done ? 'Welcome back. ' + done + ' of 6 missions done.' : 'A music game about rhythm, melody, harmony and music history. No instrument or experience needed.'),
        h('p.small.muted', 'Every sound is made live in your browser. Headphones help. Your progress saves on this device only.'),
        store.notice ? h('p.notice', { role: 'status' }, store.notice) : null,
        store.mode === 'damaged' ? recoveryChoices() : null)));
  }
  // A damaged save never falls back silently: the player chooses.
  function recoveryChoices() {
    const box = h('div.recovery', { role: 'group', 'aria-label': 'What to do about the unreadable save' });
    const b = store.recovery && store.recovery.backup;
    const choose = (next, msg) => {
      store.resolveRecovery();
      app.state = next;
      const ok = store.save(app.state);
      clear(box);
      box.appendChild(h('p', ok ? msg : msg + ' ' + store.status()));
    };
    box.append(h('p', h('strong', 'What should Riff City do?')),
      b ? h('button.btn.primary', { type: 'button', onclick: () => choose(b, 'Your previous save was loaded.') }, 'Load my previous save (' + (Number.isFinite(b.updatedAt) ? new Date(b.updatedAt).toLocaleString() : 'date unknown') + ')') : null,
      h('button.btn', { type: 'button', onclick: () => choose(M.newState(), 'Started fresh. The unreadable save is still kept aside.') }, 'Start fresh'),
      h('p.small.muted', 'Or press Start the Music to play without saving for now; you can decide next time.'));
    return box;
  }

  // ---------- Avatar ----------
  function showAvatar(first) {
    const st = app.state;
    const a = st.avatar;
    const preview = h('div.avatar-preview');
    // Comic full-body preview on a small stage, matching how you appear in scenes and on Crate Lane.
    const draw = () => { preview.innerHTML = '<svg viewBox="-60 -190 120 200" width="132" height="220" aria-hidden="true">' + RC.townArt.defs() +
      '<ellipse cx="0" cy="2" rx="52" ry="10" fill="#7A5CC8" stroke="#1B1530" stroke-width="3"/><g class="av-fig">' + RC.townArt.comicFigure(RC.ui.comicLook(a)) + '</g></svg>'; };
    const row = (label, key, options) => h('div.av-row', h('p.av-label', label), h('div.av-opts', { role: 'radiogroup', 'aria-label': label }, options.map((op) =>
      h('button.av-opt', { type: 'button', role: 'radio', 'aria-checked': a[key] === op.v ? 'true' : 'false', 'aria-label': op.label + (op.locked ? ', locked' : ''), disabled: op.locked ? true : undefined,
        style: op.color ? { '--sw': op.color } : null,
        onclick: (e) => { a[key] = op.v; e.currentTarget.parentNode.querySelectorAll('.av-opt').forEach((b) => b.setAttribute('aria-checked', b === e.currentTarget ? 'true' : 'false')); draw(); app.save(); } },
        op.color ? h('span.sw') : op.label, op.locked ? h('small', '🔒') : null))));
    draw();
    const body = h('div.avatar-ed', preview, h('div',
      row('Skin tone', 'skin', RC.ui.SKIN.map((c, i) => ({ v: i, color: c, label: 'Skin tone ' + (i + 1) }))),
      row('Hair', 'hair', RC.ui.HAIR_STYLES.map((l, i) => ({ v: i, label: l }))),
      row('Hair color', 'hairColor', RC.ui.HAIR_COLOR.map((c, i) => ({ v: i, color: c, label: 'Hair color ' + (i + 1) }))),
      row('Top', 'top', RC.ui.TOP.map((c, i) => ({ v: i, color: c, label: 'Top color ' + (i + 1) }))),
      row('Extra', 'accessory', RC.ui.ACCESSORIES.map((x) => ({ v: x.id, label: x.label, locked: (x.unlock && !st.progress.done[x.unlock]) || (x.unlockTown && !st.town.observed.includes(x.unlockTown)) || (x.unlockArcade && RC.arcade.doneCount(st.arcade) < x.unlockArcade) || (x.unlockCase2 && !RC.kase2.isComplete(st.case2)) }))),
      h('p.small.muted', '🔒 Locked looks open up as you play: finish missions, clear arcade levels and solve the Crate Lane cases.')));
    RC.ui.dialog({ title: first ? 'Pick your look' : 'Your look', body, wide: true,
      actions: [h('button.btn.primary', { type: 'button', onclick: () => { st.avatarChosen = true; app.saveNow(); RC.ui.closeDialog(); } }, first ? 'Let\'s go' : 'Done')],
      onClose: () => { st.avatarChosen = true; app.save(); } });
  }
  app.showAvatar = showAvatar;

  // ---------- Map ----------
  const PLACES = {
    block: { x: 170, y: 430, art: 'brownstone' },
    rooftop: { x: 330, y: 205, art: 'tower' },
    laundromat: { x: 520, y: 450, art: 'shop' },
    junction: { x: 760, y: 410, art: 'hall' },
    studio: { x: 610, y: 190, art: 'studio' },
    festival: { x: 850, y: 150, art: 'stage' },
  };
  const FOUND = [
    { id: 'can', x: 70, y: 540, label: 'a tin can by the stoop', voice: 'can' },
    { id: 'bottle', x: 410, y: 300, label: 'a bottle on a fire escape', voice: 'bottle' },
    { id: 'gate', x: 930, y: 520, label: 'a chain-link gate by the tracks', voice: 'gate' },
  ];
  // Crate Lane status in words: the first case, then the second once it is open.
  function crateStatus(st) {
    const c2 = st.case2;
    if (RC.kase.isComplete(st.town) && c2.opened) return 'Counting in Five · ' + (RC.kase2.isComplete(c2) ? 'both cases solved' : c2.evidence.length ? 'in progress' : 'open');
    if (RC.kase.isComplete(st.town)) return 'The Song That Came Back · solved · Sam has a new idea';
    return 'The Song That Came Back · ' + (st.town.evidence.length ? 'in progress' : 'open');
  }
  function crateCard(st) {
    const first = RC.kase.isComplete(st.town);
    const c2 = st.case2;
    let title = 'The Song That Came Back';
    let text = 'A music-history case. Help Sam build a shop-window display about one song that kept coming back in new forms.';
    let sum = RC.kase.summary(st.town);
    let btn = st.town.evidence.length ? 'Continue the case' : 'Go to Crate Lane';
    let primary = true;
    if (first && !c2.opened) {
      text = 'Solved. Your display is in the shop window. Sam has an idea for the next window: ask him on Crate Lane.';
      btn = 'Visit Crate Lane';
    } else if (first && !RC.kase2.isComplete(c2)) {
      title = 'Counting in Five';
      text = 'The second case. Help Sam tell the story of "Take Five," a hit counted in five, and the four musicians who played it.';
      sum = RC.kase2.summary(c2);
      btn = c2.evidence.length ? 'Continue the case' : 'Go to Crate Lane';
    } else if (first) {
      title = 'Both cases solved';
      text = 'Both displays are yours. Put either one in the shop window from the notebook on Crate Lane.';
      sum = RC.kase.summary(st.town) + '. ' + RC.kase2.summary(c2);
      btn = 'Visit Crate Lane';
      primary = false;
    }
    return h('div.side-block.crate-card', h('p.eyebrow', 'Crate Lane'), h('h3', title), h('p.small', text), h('p.small.muted', sum + '.'),
      h('button.btn' + (primary ? '.primary' : ''), { type: 'button', onclick: () => app.go('town') }, btn));
  }
  function showMap() {
    const st = app.state;
    const main = document.getElementById('main');
    const nextId = M.MISSIONS.find((id) => !st.progress.done[id]);
    const radio = radioSource();
    const svg = '<svg class="map comic" viewBox="0 0 1000 620" role="group" aria-label="Map of Riff City">' + RC.mapArt.ground() + '</svg>';
    const mapWrap = h('div.map-wrap');
    mapWrap.innerHTML = svg;
    const map = mapWrap.firstElementChild;
    const NS = 'http://www.w3.org/2000/svg';
    M.MISSIONS.forEach((id, i) => {
      const def = RC.missions.byId[id];
      const p = PLACES[id];
      const open = M.isUnlocked(st, id);
      const done = Boolean(st.progress.done[id]);
      const g = document.createElementNS(NS, 'g');
      g.setAttribute('class', 'm-place' + (open ? '' : ' locked') + (done ? ' done' : '') + (id === nextId ? ' next' : ''));
      g.setAttribute('transform', `translate(${p.x} ${p.y})`);
      g.setAttribute('tabindex', open ? '0' : '-1');
      g.setAttribute('role', 'button');
      g.setAttribute('aria-label', def.place + ': ' + def.title + (done ? ', done' : open ? (st.runs[id] ? ', in progress' : ', open') : ', locked'));
      g.setAttribute('data-place', id);
      g.innerHTML = (id === nextId ? '<circle r="96" class="m-ring"/>' : '') + '<g class="m-art">' + RC.mapArt.place(p.art, { lit: done }) + '</g>' +
        `<g class="m-tag" transform="translate(0 46)"><rect x="-78" y="-15" width="156" height="30" rx="4"/><text y="6" text-anchor="middle">${RC.ui.esc((i + 1) + '. ' + def.title)}</text></g>` +
        (done ? '<g class="m-badge" transform="translate(70 -90)"><circle r="16"/><text y="6" text-anchor="middle">✓</text></g>' : '') +
        (!open ? '<g class="m-lock" transform="translate(0 -40)"><rect x="-14" y="-6" width="28" height="22" rx="4"/><path d="M-8 -6 V-14 a8 8 0 0 1 16 0 V-6" fill="none"/></g>' : '');
      const go = () => { if (open) openPlace(id); else RC.ui.toast('Finish ' + RC.missions.byId[M.MISSIONS[i - 1]].title + ' to open ' + def.place + '.'); };
      g.addEventListener('click', go);
      g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
      map.appendChild(g);
    });
    {
      const t = st.town;
      const done = RC.kase.isComplete(t);
      const g = document.createElementNS(NS, 'g');
      g.setAttribute('class', 'm-place crate' + (done ? ' done' : '') + (!t.arrived ? ' fresh' : ''));
      g.setAttribute('transform', 'translate(330 556)');
      g.setAttribute('tabindex', '0');
      g.setAttribute('role', 'button');
      g.setAttribute('aria-label', 'Crate Lane: ' + crateStatus(st));
      g.setAttribute('data-place', 'crate');
      g.innerHTML = (!t.arrived ? '<circle r="86" class="m-new"/>' : '') + '<g class="m-art">' + RC.mapArt.place('shopfront', { lit: done }) + '</g>' +
        '<g class="m-tag" transform="translate(0 40)"><rect x="-70" y="-15" width="140" height="30" rx="4"/><text y="6" text-anchor="middle">Crate Lane</text></g>' +
        (done ? '<g class="m-badge" transform="translate(66 -84)"><circle r="16"/><text y="6" text-anchor="middle">✓</text></g>' : '');
      g.addEventListener('click', () => app.go('town'));
      g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); app.go('town'); } });
      map.appendChild(g);
    }
    {
      const n = RC.arcade.doneCount(st.arcade);
      const anyOpen = RC.arcade.LEVELS.some((l) => RC.arcade.isOpen(st, l));
      const g = document.createElementNS(NS, 'g');
      g.setAttribute('class', 'm-place arcade' + (n === RC.arcade.LEVELS.length ? ' done' : ''));
      g.setAttribute('transform', 'translate(150 252)');
      g.setAttribute('tabindex', '0');
      g.setAttribute('role', 'button');
      g.setAttribute('aria-label', 'Riff Arcade: ' + n + ' of ' + RC.arcade.LEVELS.length + ' levels cleared');
      g.setAttribute('data-place', 'arcade');
      g.innerHTML = '<g class="m-art">' + RC.mapArt.place('arcade', { lit: anyOpen }) + '</g>' +
        '<g class="m-tag" transform="translate(0 46)"><rect x="-70" y="-15" width="140" height="30" rx="4"/><text y="6" text-anchor="middle">Riff Arcade</text></g>' +
        (n ? `<g class="m-badge star" transform="translate(64 -96)"><circle r="17"/><text y="6" text-anchor="middle">${n}</text></g>` : '');
      g.addEventListener('click', () => app.go('arcade'));
      g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); app.go('arcade'); } });
      map.appendChild(g);
    }
    FOUND.forEach((f) => {
      const found = st.progress.found.includes(f.id);
      const g = document.createElementNS(NS, 'g');
      g.setAttribute('class', 'm-found' + (found ? ' got' : ''));
      g.setAttribute('transform', `translate(${f.x} ${f.y})`);
      g.setAttribute('tabindex', '0');
      g.setAttribute('role', 'button');
      g.setAttribute('aria-label', found ? 'Found sound: ' + f.label : 'Something to tap: ' + f.label);
      g.innerHTML = '<circle r="46" class="m-found-hit"/><circle r="11" class="m-found-dot"/>';
      const tap = () => {
        RC.audio.preview({ kind: 'drum', voice: f.voice, vel: 1 });
        g.classList.add('pop'); setTimeout(() => g.classList.remove('pop'), 300);
        if (!st.progress.found.includes(f.id)) {
          st.progress.found.push(f.id);
          app.saveNow();
          RC.ui.toast('Found sound: ' + f.label + '. Use it in the Studio\'s extra percussion row.');
          g.classList.add('got');
          sideFound();
        }
      };
      g.addEventListener('click', tap);
      g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(); } });
      map.appendChild(g);
    });

    const crew = M.MISSIONS.filter((id) => st.progress.done[id] && id !== 'festival').map((id) => RC.missions.byId[id].mentor);
    const nextDef = nextId ? RC.missions.byId[nextId] : null;
    const foundBox = h('div.side-block');
    function sideFound() {
      clear(foundBox);
      foundBox.append(h('h3', 'Found sounds ' + st.progress.found.length + ' of ' + FOUND.length),
        h('p.small.muted', st.progress.found.length < FOUND.length ? 'Some things around the neighborhood make good sounds. Tap around the map.' : 'You found them all. They are in the Studio.'));
    }
    sideFound();
    const radioBtn = radio ? ed.playButton(() => radio, { label: 'Play your music' }) : null;
    if (radioBtn) RC.runner.own(radioBtn._dispose);
    const side = h('aside.map-side',
      nextDef ? h('div.side-block.next-card', h('p.eyebrow', st.runs[nextId] ? 'Continue' : 'Next stop'), h('h3', nextDef.title), h('p.small', nextDef.summary),
        h('button.btn.primary', { type: 'button', onclick: () => app.go('mission', { id: nextId }) }, (st.runs[nextId] ? 'Continue at ' : 'Go to ') + nextDef.place))
        : h('div.side-block.next-card', h('p.eyebrow', 'All six missions done'), h('h3', 'You headlined the festival'), h('p.small', 'Keep creating in the Studio, revisit places, or replay missions.')),
      crateCard(st),
      h('div.side-block.arcade-card', h('p.eyebrow', 'Riff Arcade'), h('h3', RC.arcade.doneCount(st.arcade) + ' of ' + RC.arcade.LEVELS.length + ' levels cleared'),
        h('p.small', 'Short music challenges. A few are free play from the start, and a new cabinet plugs in after each mission.'),
        h('button.btn', { type: 'button', onclick: () => app.go('arcade') }, 'Go to the arcade')),
      RC.story.block(st),
      h('div.side-block', h('h3', 'Your crew'), crew.length ? h('div.crew', crew.map((m) => h('button.crew-member', { type: 'button', 'aria-label': 'About ' + RC.ui.MENTORS[m].name, onclick: () => RC.story.showProfile(m) }, RC.ui.portrait(m, 44), h('span', RC.ui.MENTORS[m].name)))) : h('p.small.muted', 'Finish missions and the people you meet join your crew.'),
        RC.arcade.doneCount(st.arcade) || RC.arcade.CABINETS.some((c) => RC.arcade.cabinetOpen(st, c)) ? h('button.crew-member.juno-btn', { type: 'button', 'aria-label': 'About Juno', onclick: () => RC.story.showProfile('juno') }, h('small', 'and Juno at the arcade')) : null),
      h('div.side-block', h('h3', 'Your music'), radioBtn || h('p.small.muted', 'Finish Block Party and the neighborhood starts playing your music.'),
        st.progress.done.block ? h('button.btn', { type: 'button', onclick: () => app.go('studio') }, '🎛 Open the Studio') : null),
      foundBox,
      h('div.side-block.row-gap', h('button.btn.small', { type: 'button', onclick: () => showAvatar(false) }, 'Change your look'),
        h('button.btn.small', { type: 'button', onclick: showGlossary }, 'Words you know (' + st.progress.glossary.length + ')'),
        h('button.btn.small', { type: 'button', onclick: showAbout }, 'About and sources')));
    const list = h('ol.place-list', { 'aria-label': 'Places' }, M.MISSIONS.map((id) => {
      const def = RC.missions.byId[id];
      const open = M.isUnlocked(st, id);
      const done = Boolean(st.progress.done[id]);
      return h('li', h('button.place-btn' + (done ? '.done' : ''), { type: 'button', disabled: open ? undefined : true, onclick: () => openPlace(id) },
        h('b', def.title), h('small', def.place + ' · ' + (done ? 'done' : open ? (st.runs[id] ? 'in progress' : 'open') : 'locked'))));
    }));
    const crateBtn = h('button.place-btn.crate-btn' + (RC.kase.isComplete(st.town) ? '.done' : ''), { type: 'button', onclick: () => app.go('town') },
      h('b', 'Crate Lane'), h('small', crateStatus(st)));
    const arcadeBtn = h('button.place-btn.arcade-btn', { type: 'button', onclick: () => app.go('arcade') },
      h('b', 'Riff Arcade'), h('small', RC.arcade.doneCount(st.arcade) + ' of ' + RC.arcade.LEVELS.length + ' levels cleared'));
    main.append(h('section.mapscreen',
      h('div.map-head', h('h2', 'Riff City'), h('p.muted', 'Six mission places and one festival, plus Crate Lane and the Riff Arcade. Each place you finish plays your music.')),
      store.notice ? h('p.notice', { role: 'status' }, store.notice) : null,
      h('div.map-grid', h('div.map-col', mapWrap, list, h('div.extra-places', h('p.small.muted', 'Explore any time:'), crateBtn, arcadeBtn)), side)));
    store.notice = '';
  }
  function openPlace(id) {
    const st = app.state;
    if (st.progress.done[id] && !st.runs[id]) app.go('place', { id });
    else app.go('mission', { id });
  }
  // The most complete music the player has made so far.
  function radioSource() {
    const st = app.state;
    const comp = () => app.state.comp;
    for (let i = M.MISSIONS.length - 1; i >= 0; i--) {
      const id = M.MISSIONS[i];
      if (st.progress.done[id]) {
        const s = RC.missions.byId[id].soundtrack(comp);
        return Object.assign(s, { name: 'radio' });
      }
    }
    return null;
  }

  // ---------- Studio (free creation) ----------
  function studioCtx() {
    return {
      get comp() { return app.state.comp; },
      data: {},
      state: app.state,
      own: RC.runner.own,
      save: app.save,
      refresh: () => app.save(),
    };
  }
  const TABS = [
    { id: 'beats', label: 'Beats', need: 'block' },
    { id: 'melody', label: 'Melody', need: 'rooftop' },
    { id: 'harmony', label: 'Harmony', need: 'laundromat' },
    { id: 'meter', label: 'Meter', need: 'junction' },
    { id: 'sounds', label: 'Sounds', need: 'studio' },
    { id: 'song', label: 'Song', need: 'studio' },
    { id: 'practice', label: 'Practice', need: 'block' },
    { id: 'share', label: 'Share', need: 'block' },
  ];
  let studioTab = 'beats';
  function showStudio() {
    const st = app.state;
    const main = document.getElementById('main');
    if (!st.progress.done.block) { app.go('map'); return; }
    const avail = TABS.filter((t) => st.progress.done[t.need]);
    if (!avail.find((t) => t.id === studioTab)) studioTab = avail[0].id;
    const panel = h('div.studio-panel', { role: 'tabpanel', id: 'studio-panel' });
    const tabs = h('div.tabs', { role: 'tablist', 'aria-label': 'Studio tools' }, TABS.map((t) => {
      const ok = Boolean(st.progress.done[t.need]);
      return h('button.tab', { type: 'button', role: 'tab', id: 'tab-' + t.id, 'aria-selected': t.id === studioTab ? 'true' : 'false', 'aria-controls': 'studio-panel',
        disabled: ok ? undefined : true, title: ok ? '' : 'Unlocks when you finish ' + RC.missions.byId[t.need].title,
        onclick: () => { studioTab = t.id; RC.runner.disposeAll(); tr.stop(); showStudioTab(panel); tabs.querySelectorAll('.tab').forEach((b) => b.setAttribute('aria-selected', b.id === 'tab-' + t.id ? 'true' : 'false')); } },
        t.label, ok ? null : h('span.sr', ' (locked)'));
    }));
    // Echo Studio banner: Sam and you, dancing to whatever plays in the Studio.
    const banner = h('div.scene-wrap.studio-banner');
    banner.innerHTML = RC.ui.scene('studio');
    banner.firstElementChild.setAttribute('preserveAspectRatio', 'xMidYMax slice');
    studioFigs = RC.ui.placeFigures(banner.firstElementChild, [Object.assign({ top: 0, mentor: true, label: 'Sam' }, RC.ui.MENTORS.sam.look), Object.assign({ label: 'You' }, st.avatar)], { y: 92, scale: 0.78, span: [300, 500] });
    main.append(h('section.studio', banner, h('div.map-head', h('h2', 'The Studio'), h('p.muted', 'Free creation at Echo Studio. Everything you change here is saved and plays around the neighborhood.')),
      tabs, panel, h('nav.mission-nav', h('button.btn', { type: 'button', onclick: () => app.go('map') }, '← Map'))));
    showStudioTab(panel);
  }
  let studioFigs = null;
  function showStudioTab(panel) {
    clear(panel);
    if (studioFigs) RC.runner.own(RC.react.crowd(studioFigs));
    const ctx = studioCtx();
    const c = app.state.comp;
    const st = app.state;
    const own = RC.runner.own;
    panel.setAttribute('aria-labelledby', 'tab-' + studioTab);
    if (studioTab === 'beats') {
      let target = 'A';
      if (!c.patterns.B) c.patterns.B = RC.util.clone(c.patterns.A);
      const holder = h('div');
      const rows = ed.DRUM_ROWS.concat([{ key: 'open', label: 'Open hat', color: 'var(--hat)' }, { key: 'perc', label: 'Extra', color: 'var(--perc)' }]);
      const percOpts = [['shaker', 'Shaker'], ['cowbell', 'Cowbell']].concat(FOUND.filter((f) => st.progress.found.includes(f.id)).map((f) => [f.voice, f.id[0].toUpperCase() + f.id.slice(1) + ' (found)']));
      const percSel = h('select', { id: 'perc-voice', onchange: (e) => { c.percVoice = e.target.value; app.save(); } }, percOpts.map(([v, l]) => h('option', { value: v, selected: c.percVoice === v }, l)));
      const draw = () => {
        // disposeAll also ends the banner dancers and the old play button: stop the music and start the dancers again (1.8.1).
        tr.stop();
        RC.runner.disposeAll();
        if (studioFigs) own(RC.react.crowd(studioFigs));
        clear(holder);
        const p = ed.drumPanel(ctx, { title: 'Pattern ' + target, rows, perc: () => c.percVoice, get: () => c.patterns[target], set: (v) => { c.patterns[target] = v; } });
        own(p);
        const hist = ed.History(() => c.arrangement, (v) => { c.arrangement = v; arr.render(); });
        const asrc = S.arrangement(() => c, () => c.arrangement);
        const arr = ed.Arranger({ get: () => c.arrangement, history: hist, isMine: (it) => it.src === asrc, onChange: () => app.save() });
        own(arr);
        const ap = ed.playButton(() => asrc, { label: 'Play arrangement' });
        own(ap._dispose);
        holder.append(h('div.seg', { role: 'radiogroup', 'aria-label': 'Pattern to edit' }, h('span.seg-label', 'Edit:'),
          ['A', 'B'].map((id) => h('button.seg-btn', { type: 'button', role: 'radio', 'aria-checked': id === target ? 'true' : 'false', onclick: () => { target = id; draw(); } }, 'Pattern ' + id))),
          p.el, h('div.row-gap', h('label.small', { for: 'perc-voice' }, 'Extra row sound:'), percSel),
          h('div.rig', h('div.rig-head', h('span.rig-name', 'THE RIG'), h('span.rig-sub', 'Block arrangement')), h('div.rig-tools', ap, ed.undoBar(hist, () => arr.render())), arr.el));
      };
      panel.append(holder);
      draw();
    } else if (studioTab === 'melody') {
      const inst = h('div.seg', { role: 'radiogroup', 'aria-label': 'Melody sound' }, h('span.seg-label', 'Melody sound:'),
        [['keys', 'Keys'], ['lead', 'Lead synth'], ['bell', 'Bell']].map(([id, l]) => h('button.seg-btn', { type: 'button', role: 'radio', 'aria-checked': c.melodyInstrument === id ? 'true' : 'false',
          onclick: () => { c.melodyInstrument = id; app.save(); RC.runner.disposeAll(); showStudioTab(panel); } }, l)));
      const m = ed.melodyEditor(ctx);
      own(m);
      panel.append(inst, m.el);
    } else if (studioTab === 'harmony') {
      const src = S.harmonyLoop(() => c, { drums: true, chords: true, bass: 'line', melody: true });
      const play = ed.playButton(() => src, { label: 'Play harmony loop' });
      own(play._dispose);
      const pe = ed.ProgressionEditor({ get: () => c.progression, isMine: (it) => it.src === src, onChange: () => { be.render(); app.save(); } });
      const be = ed.BassEditor({ get: () => c.bass, set: (v) => { c.bass = v; }, prog: () => c.progression, isMine: (it) => it.src === src, onChange: () => app.save() });
      own(pe); own(be);
      panel.append(h('div.rig', h('div.rig-head', h('span.rig-name', 'THE RIG'), h('span.rig-sub', 'Chords and bass')), h('div.rig-tools', play, ed.tempo(() => c)), pe.el, be.el));
    } else if (studioTab === 'meter') {
      const w = ed.waltzGrid(ctx);
      const s = ed.syncGrid(ctx);
      own(w); own(s);
      panel.append(w.el, s.el);
    } else if (studioTab === 'sounds') {
      const lab = ed.KickLab(ctx, { kits: ['main', 'boom', 'tight'] });
      panel.append(h('div.rig', h('div.rig-head', h('span.rig-name', 'THE RIG'), h('span.rig-sub', '808 Lab · main kick, boom kick, tight kick')), lab.el));
    } else if (studioTab === 'practice') {
      const tp = ed.TapAlong(ctx);
      own(tp);
      panel.append(h('div.rig', h('div.rig-head', h('span.rig-name', 'THE RIG'), h('span.rig-sub', 'Tap-along practice with your Pattern A')), tp.el));
    } else if (studioTab === 'song') {
      if (!c.song) c.song = M.draftSong();
      const sb = ed.SongBuilder(ctx, { onChange: () => app.save() });
      own(sb);
      const items = RC.req.song(c.song);
      panel.append(h('div.rig', h('div.rig-head', h('span.rig-name', 'THE RIG'), h('span.rig-sub', 'Song arranger')), sb.el),
        h('p.small.muted', RC.req.allMet(items) ? 'Your song keeps the shape from Studio Time.' : 'Free creation: your song does not have to follow the Studio Time rules here. The festival soundcheck asks for them again if you replay it.'));
    } else if (studioTab === 'share') {
      panel.append(sharePanel());
    }
  }

  // ---------- Song codes (1.8): share one song as text; nothing is sent anywhere ----------
  const songSource = (comp) => (comp.song ? S.song(() => comp, { ending: true }) : S.arrangement(() => comp, () => comp.arrangement));
  function songSummary(c) {
    return h('dl.preview-list',
      h('dt', 'Tempo'), h('dd', c.bpm + ' BPM'),
      h('dt', 'Beat arrangement'), h('dd', c.arrangement.join(' · ')),
      h('dt', 'Chords'), h('dd', c.progression.join(' · ')),
      h('dt', 'Melody'), h('dd', RC.theory.melodyNotes(c.melody.response).length + ' notes in the answer phrase'),
      h('dt', 'Song'), h('dd', c.song ? c.song.map((s) => M.SECTION_LABEL[s.type]).join(' · ') : 'Not arranged yet (plays the beat arrangement)'));
  }
  function sharePanel() {
    const titleIn = h('input', { type: 'text', id: 'song-title', maxlength: '40', autocomplete: 'off', placeholder: 'My song' });
    const out = h('textarea', { id: 'song-code-out', rows: '3', readonly: true, 'aria-label': 'Your song code' });
    const copyBtn = h('button.btn.small', { type: 'button', onclick: () => {
      out.value = store.exportSong(app.state.comp, titleIn.value.trim());
      const done = () => RC.ui.toast('Song code copied. Send it to a friend however you like.');
      try { navigator.clipboard.writeText(out.value).then(done, () => { out.select(); RC.ui.toast('Select the code and copy it.'); }); } catch (e) { out.select(); }
    } }, 'Copy my song code');
    const inBox = h('textarea', { id: 'song-code-in', rows: '3', 'aria-label': 'Paste a friend\'s song code', placeholder: 'Paste a song code (it starts with ' + store.SONG_PREFIX + ')' });
    const openBtn = h('button.btn.small', { type: 'button', onclick: () => openSong(inBox.value) }, 'Open this song');
    return h('div.share-panel',
      h('div.rig', h('div.rig-head', h('span.rig-name', 'SHARE'), h('span.rig-sub', 'Send your song as a code')),
        h('p.small', 'A song code holds your Studio music only: beats, chords, bass, melody, sounds and song plan. It never includes your progress, your look or your name, unless you type one in the title.'),
        h('div.row-gap', h('label.small', { for: 'song-title' }, 'Song title (optional):'), titleIn), h('div.row-gap', copyBtn), out),
      h('div.rig', h('div.rig-head', h('span.rig-name', 'LISTEN'), h('span.rig-sub', 'Open a friend\'s song')),
        h('p.small', 'Paste a song code to listen first. Nothing changes unless you choose to put it in your Studio.'),
        inBox, h('div.row-gap', openBtn)));
  }
  function openSong(text) {
    let res;
    try { res = store.importSong(text); } catch (e) { RC.ui.toast(e.message, 'warn'); return; }
    const src = songSource(res.comp);
    const play = ed.playButton(() => src, { label: 'Play this song' });
    const title = res.title ? 'Song: ' + res.title : 'A friend\'s song';
    const top = [h('div.row-gap', play), songSummary(res.comp),
      res.fixed ? h('p.small.muted', 'Some parts of this code were not recognized and use the starting values instead.') : null];
    const done = () => { if (play._dispose) play._dispose(); tr.stop(); };
    // No replacement without a recoverable copy of the current song (GPT RCv44): listen only.
    if (!store.canWrite()) {
      RC.ui.dialog({ title, onClose: done, body: h('div', ...top,
        h('p.small', 'Riff City is not saving on this device right now, so it cannot keep a copy of your Studio song. You can listen to this one, but it cannot replace yours until saving works again (see Settings).')),
      actions: [h('button.btn.primary', { type: 'button', onclick: () => RC.ui.closeDialog() }, 'Close')] });
      return;
    }
    RC.ui.confirm({
      title, yes: 'Put it in my Studio', danger: true,
      body: h('div', ...top,
        h('p', h('strong', 'This replaces your Studio song.'), ' Your missions, arcade, Crate Lane progress and look stay the same, and a copy of your current save is kept first, so you can get your song back with Settings > Restore previous save.')),
    }).then((ok) => {
      done();
      if (!ok) return;
      app.saveNow();   // the kept copy must hold the Studio song as it is right now
      if (!store.backupBeforeRisk(app.state)) { RC.ui.toast('Riff City could not keep a copy of your current save, so nothing was replaced.', 'warn'); return; }
      app.state.comp = res.comp;
      const saved = store.save(app.state);
      resyncKicks();
      RC.ui.toast(saved ? 'The song is now in your Studio.' : 'The song is in your Studio, but it is not saved on this device yet. ' + store.status(), saved ? '' : 'warn');
      app.go('studio');
    });
  }

  // ---------- Settings, saving, about, glossary ----------
  // ---------- Save tools: preview, replace, backup files ----------
  function saveSummary(sv) {
    const done = M.MISSIONS.filter((id) => sv.progress.done[id]).map((id) => RC.missions.byId[id].title);
    const c = sv.comp;
    return h('dl.preview-list',
      h('dt', 'Missions finished'), h('dd', done.length ? done.length + ' of 6: ' + done.join(', ') : 'None yet'),
      h('dt', 'Block Party arrangement'), h('dd', c.arrangement.join(' · ')),
      h('dt', 'Chord progression'), h('dd', c.progression.join(' · ')),
      h('dt', 'Festival song'), h('dd', c.song ? c.song.length + ' sections' : 'Not arranged yet'),
      h('dt', 'Crate Lane'), h('dd', RC.kase.summary(sv.town) + (sv.case2 && sv.case2.opened ? '. ' + RC.kase2.summary(sv.case2) : '')),
      h('dt', 'Last saved'), h('dd', Number.isFinite(sv.updatedAt) ? new Date(sv.updatedAt).toLocaleString() : 'Unknown'));
  }
  // Replace everything with another validated save, after a preview. The current save is
  // copied to the backup slot first; if that copy fails, nothing is replaced.
  app.replaceState = (next, opts) => RC.ui.confirm({
    title: opts.title, yes: opts.yes || 'Replace my progress', danger: true,
    body: h('div', h('p', opts.body), h('p.small.muted', 'This is what you would get:'), saveSummary(next)),
  }).then((ok) => {
    if (!ok) return false;
    if (store.canWrite() && !store.backupBeforeRisk(app.state)) {
      RC.ui.toast('Riff City could not keep a copy of your current save, so nothing was replaced.', 'warn');
      return false;
    }
    app.state = next;
    const saved = store.save(app.state);
    resyncKicks();
    RC.ui.toast(saved ? opts.done : opts.done + ' It is not saved on this device yet. ' + store.status(), saved ? '' : 'warn');
    app.go('map');
    return true;
  });
  function downloadBackup() {
    const text = store.backupFileText(app.state);
    const name = 'riff-city-backup-' + new Date().toISOString().slice(0, 10) + '.txt';
    const viewer = globalThis.claude && typeof globalThis.claude.use === 'function'
      ? Promise.resolve(globalThis.claude.use('downloads')).catch(() => null) : Promise.resolve(null);
    viewer.then((dl) => {
      if (dl) {
        dl.save({ filename: name, data: text }).then(() => RC.ui.toast('Backup file saved.'),
          (e) => RC.ui.toast(e && e.code === 'declined' ? 'The backup file was not saved.' : 'This page cannot save files here. Use Copy save code instead.', 'warn'));
        return;
      }
      const url = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
      const a = h('a', { href: url, download: name });
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      RC.ui.toast('Backup file: ' + name + '. If no file appeared, use Copy save code instead.');
    });
  }
  function restoreFromText(text, what) {
    let res;
    try { res = store.importText(text); } catch (e) { RC.ui.toast(e.message, 'warn'); return; }
    app.replaceState(res.state, {
      title: 'Restore from this ' + what + '?',
      body: (res.from === 'v1' ? 'This ' + what + ' comes from Riff City 1.0; it will be copied into this version. '
        : res.from === 'v2-1.1' ? 'This ' + what + ' comes from Riff City 1.1; it will be updated for this version. '
          : res.from === 'v2-1.2' ? 'This ' + what + ' comes from Riff City 1.2, 1.3 or 1.4; it will be updated for this version. ' : '') +
        'Your current progress will be replaced. A copy of it is kept as your previous save first.',
      yes: 'Restore', done: 'Progress restored from the ' + what + '.',
    });
  }

  function showSettings() {
    const st = app.state;
    const s = st.settings;
    const toggle = (key, label, help) => h('label.check', h('input', { type: 'checkbox', checked: s[key], onchange: (e) => app.setSetting(key, e.target.checked) }), ' ', label, help ? h('small.hint', help) : null);
    const saveLine = h('p.small.save-status', { role: 'status' }, store.status());
    const codeBox = h('textarea', { id: 'save-code', rows: '4', 'aria-label': 'Save code', placeholder: 'Paste a save code here to load it' });
    const copyBtn = h('button.btn.small', { type: 'button', onclick: () => {
      codeBox.value = store.exportCode(app.state);
      const done = () => RC.ui.toast('Save code copied. Keep it somewhere safe.');
      try { navigator.clipboard.writeText(codeBox.value).then(done, () => { codeBox.select(); RC.ui.toast('Select the code and copy it.'); }); } catch (e) { codeBox.select(); }
    } }, 'Copy save code');
    const loadBtn = h('button.btn.small', { type: 'button', onclick: () => restoreFromText(codeBox.value, 'save code') }, 'Load save code');
    const fileIn = h('input.sr', { type: 'file', id: 'restore-file', accept: '.txt,text/plain', onchange: () => {
      const f = fileIn.files && fileIn.files[0];
      if (!f) return;
      if (f.size > 2000000) { RC.ui.toast('That file is too large to be a Riff City backup.', 'warn'); return; }
      const r = new FileReader();
      r.onload = () => { restoreFromText(String(r.result || ''), 'backup file'); fileIn.value = ''; };
      r.onerror = () => RC.ui.toast('That file could not be read.', 'warn');
      r.readAsText(f);
    } });
    const fileBtn = h('label.btn.small', { for: 'restore-file', tabindex: '0', role: 'button',
      onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileIn.click(); } } }, 'Restore from a backup file');
    const dlBtn = h('button.btn.small', { type: 'button', onclick: downloadBackup }, 'Download a backup file');
    const restoreBtn = store.hasBackup() ? h('button.btn.small', { type: 'button', onclick: () => {
      const b = store.loadBackup();
      if (!b) { RC.ui.toast('The previous save could not be read.', 'warn'); return; }
      app.replaceState(b, { title: 'Restore your previous save?', body: 'This goes back to the copy Riff City keeps of your earlier progress. Your current progress becomes the new previous save, so you can switch back.', yes: 'Restore', done: 'Previous save restored.' });
    } }, 'Restore previous save') : null;
    const eraseIn = h('input', { type: 'text', id: 'erase-confirm', autocomplete: 'off', 'aria-describedby': 'erase-help' });
    const eraseBtn = h('button.btn.small.danger', { type: 'button', disabled: true, onclick: () => {
      if (eraseIn.value.trim().toUpperCase() !== 'ERASE') return;
      if (store.canWrite() && !store.backupBeforeRisk(app.state)) { RC.ui.toast('Riff City could not keep a copy of your save, so nothing was erased.', 'warn'); return; }
      const saving = store.canWrite();
      store.clearSave();
      app.state = M.newState();
      app.saveNow();
      resyncKicks();
      RC.ui.closeDialog();
      RC.ui.toast(saving ? 'Everything was erased. Starting fresh. Settings > Restore previous save can undo this.'
        : 'Starting fresh for this visit. Riff City is not saving right now, so nothing saved on this device was changed.');
      app.go('map');
    } }, 'Erase everything');
    eraseIn.addEventListener('input', () => { eraseBtn.disabled = eraseIn.value.trim().toUpperCase() !== 'ERASE'; });
    RC.ui.dialog({ title: 'Settings', wide: true, body: h('div.settings',
      h('section', h('h3', 'Sound'),
        h('div.slider', h('label', { for: 'set-vol' }, 'Volume'), h('input', { type: 'range', id: 'set-vol', min: '0', max: '1', step: '0.05', value: String(s.volume),
          oninput: (e) => { app.setSetting('volume', Number(e.target.value)); const v = document.getElementById('vol'); if (v) v.value = e.target.value; } })),
        toggle('muted', 'Mute'),
        h('p.small.muted', 'On iPhone and iPad, check the side switch and the volume buttons if you hear nothing.')),
      h('section', h('h3', 'Help'),
        toggle('labels', 'Show note names on keys and staffs'),
        toggle('captions', 'Sound captions', 'Shows the names of the sounds playing, in the picture at the top of each place.'),
        toggle('reducedMotion', 'Reduce motion', 'Dancers glow instead of bouncing, and the camera on Crate Lane jumps instead of gliding.')),
      appSection(),
      h('section', h('h3', 'Your save'), saveLine,
        h('p.small.muted', 'Progress saves automatically on this device only. No account, and nothing is sent anywhere. A backup file or a save code is a copy you can keep or move to another browser. Restoring always shows you what you would get first.'),
        h('div.row-gap', dlBtn, fileBtn, fileIn, restoreBtn),
        h('div.row-gap', copyBtn, loadBtn), codeBox,
        h('p.small.muted', 'Riff City 1.0 save codes (RIFFCITY1:) still load. Saves from this version cannot be opened by Riff City 1.0.')),
      h('section.danger-zone', h('h3', 'Start over'), h('p.small', { id: 'erase-help' }, 'Type ERASE to erase all progress and music on this device.'), h('div.row-gap', eraseIn, eraseBtn))) });
  }
  app.showSettings = showSettings;

  // "Play it like an app": what this copy of Riff City can do, in plain words (1.6.0).
  function appSection() {
    const I = RC.install;
    const sec = h('section.app-section', h('h3', 'Play it like an app'));
    if (I && I.standalone()) {
      sec.append(h('p.small', 'Riff City is running as an app on this device.' + (I.state === 'offline-ready' ? ' It works without the internet, too.' : '')));
      return sec;
    }
    if (I && I.prompt) {
      sec.append(h('button.btn.small', { type: 'button', onclick: () => I.ask().then((ok) => { if (ok) RC.ui.toast('Riff City was added to this device.'); RC.ui.closeDialog(); }) }, 'Install Riff City'));
    }
    sec.append(h('p.small.muted', I && I.canUse()
      ? 'Add Riff City to your home screen to open it like an app.' + (I.state === 'offline-ready' ? ' This copy is saved for offline play.' : '') +
        ' iPhone or iPad: in Safari, tap Share, then Add to Home Screen. Android or a computer: use Install in the browser menu. On iPhone and iPad the home-screen app keeps its own saves, separate from Safari: use a save code to move your progress.'
      : 'When Riff City is opened from a website (https), it can be added to a home screen and played offline. Opened from a file or inside another page, it plays the same but cannot be installed.'));
    return sec;
  }

  function showGlossary() {
    const ids = app.state.progress.glossary;
    RC.ui.dialog({ title: 'Words you know', body: ids.length
      ? h('dl.glossary', ids.filter((id) => RC.GLOSSARY[id]).map((id) => [h('dt', RC.GLOSSARY[id][0]), h('dd', RC.GLOSSARY[id][1])]))
      : h('p', 'Words appear here after you hear or play an example of them in a mission.') });
  }
  function showAbout() {
    RC.ui.dialog({ title: 'About Riff City', wide: true, body: h('div.about',
      h('p', 'Riff City ', h('strong', 'v' + RC.VERSION), ' is a music game for beginners, around age 13 and up, about rhythm, melody, harmony, meter, sound and music history.'),
      h('h3', 'What is real and what is invented'),
      h('ul',
        h('li', 'All characters in Riff City (Dee, Rosa, Mo, Ines and Sam) and all places are invented.'),
        h('li', 'History cards marked "Real history" are based on the sources listed below. Cards marked "Where sources differ" explain disagreements. Cards marked "In the game" say what the game simplifies.'),
        h('li', 'All music and sounds are original and are synthesized live in your browser. The game uses no commercial recordings.')),
      h('h3', 'This release covers'),
      h('p', 'Six missions: Block Party, Rooftop Reply, Bass and Harmony, Rhythm Junction, Studio Time and the Rooftop Festival, plus the Studio for free creation, and Crate Lane, a walkable block with two music-history cases: "The Song That Came Back" and, after it, "Counting in Five". It is a compact introduction, not a survey of all music or all world traditions.'),
      h('h3', 'Crate Lane: what is real'),
      h('ul',
        h('li', 'Crate Lane, its shop, archive, neighbors and the poster wall are invented. The posters are made-up Riff City posters, not historical evidence.'),
        h('li', 'The three recordings of "Blue Moon of Kentucky", their labels and recording dates, and what Richard D. Smith\'s essay says are real and come from the sources below. The card designs are original; no photographs, album covers or label artwork are used.'),
        h('li', 'Mo\'s demonstration is an original tune made for the game, not the historical recordings or the song itself.'),
        h('li', 'In "Counting in Five", the Dave Brubeck Quartet, "Take Five" (written by Paul Desmond), its recording date and chart position, Brubeck\'s 1958 visit to Istanbul and the cancelled 1960 concerts are real and come from the sources below. Mo\'s counting-in-five groove is original; no part of the recording is used.')),
      h('h3', 'For teachers and parents'),
      h('p', 'Each mission takes roughly 10 to 20 minutes (estimates, not yet timed with players). Players can stop at any point; progress saves on this device.'),
      h('ul.teacher', RC.missions.list.map((m) => h('li', h('strong', m.title + ': '), m.summary))),
      h('p', 'Requirements check one musical feature at a time and accept many different answers. Every listening question has a visual hint, and no step needs split-second timing. The optional tap-along practice in Mission 1 and the Studio is the only timed activity. Crate Lane\'s two history cases teach checking claims against evidence; the Riff Arcade adds short practice levels.'),
      h('div.row-gap', h('button.btn', { type: 'button', onclick: showGuide }, 'Open the printable teacher guide')),
      h('h3', 'Keyboard'),
      h('p', 'P plays or stops the main music on screen. Arrow keys move around a grid and Space or Enter toggles a square. On the keyboard screens, the keys A to L play notes. On Crate Lane, arrow keys or W A S D walk and E or Enter looks or talks. Escape closes a window.'),
      h('h3', 'Play it like an app'),
      h('p', 'Hosted on a website, Riff City can be added to a home screen and played offline; see Settings. The game is the same either way.'),
      h('h3', 'Privacy'),
      h('p', 'No accounts, no ads, no tracking. Progress is stored only in this browser on this device.'),
      h('h3', 'History sources'),
      h('ul.reflist', Object.values(RC.REFS).map((r) => h('li', h('a', { href: r.url, target: '_blank', rel: 'noopener noreferrer' }, r.title), ' · ', r.pub))),
      h('p.small.muted', 'Build ' + RC.BUILD + '.')) });
  }
  app.showAbout = showAbout;

  // Teacher and parent guide (1.8): built from the game's own data, printable, and free of player data.
  function showGuide() {
    const A = RC.arcade;
    const NEW18 = ['two-big-beats', 'twos-or-threes', 'six-eight-groove', 'two-two-three', 'seven-eight-groove', 'build-g', 'build-d', 'build-am', 'find-home'];
    const body = h('div.guide',
      h('p', 'Riff City ' + RC.VERSION + ' is a browser music game for beginners, about ages 12 to 15. Players build beats, melodies, chords, bass lines and a whole song, then hear the neighborhood play it back. Music history is woven in, with sources listed in About. Each mission takes roughly 10 to 20 minutes (an estimate, not yet timed with players).'),
      h('h3', 'The six missions'),
      h('ol', RC.missions.list.map((m) => h('li', h('strong', m.title + '. '), m.summary, m.steps ? h('br') : null,
        m.steps ? h('small', 'Steps: ' + m.steps.map((s) => s.title).join(' · ')) : null))),
      h('h3', 'Riff Arcade: short practice levels'),
      h('p.small', 'Each cabinet opens when its mission is finished; a few levels are free from the start. 🎧 marks listening levels: each also has a picture hint, so it can be cleared with the sound off. ★ marks levels new in 1.8.'),
      h('ul', A.CABINETS.map((c) => h('li', h('strong', c.title + ' '), h('small', '(after ' + RC.missions.byId[c.unlock].title + '): '),
        A.LEVELS.filter((l) => l.cab === c.id).map((l) => l.title + (l.ear ? ' 🎧' : '') + (NEW18.includes(l.id) ? ' ★' : '')).join(', ')))),
      h('h3', 'Crate Lane: history detective work'),
      h('p', 'Two cases, "The Song That Came Back" ("Blue Moon of Kentucky") and "Counting in Five" (the Dave Brubeck Quartet\'s "Take Five"). Players collect evidence cards, put dates in order, choose an explanation the evidence supports and build a shop-window display. Wrong explanations are allowed to be tried; the game points back to the evidence.'),
      h('h3', 'Ways in for every player'),
      h('ul',
        h('li', 'No step needs quick timing. The tap-along practice is optional and has timing help on by default.'),
        h('li', 'Every listening question has a picture hint. Clearing a level "by ear" (sound on, no hints) is recorded separately and is never required.'),
        h('li', 'Settings: note names on keys and staffs, sound captions in the scene pictures, reduce motion, volume and mute.'),
        h('li', 'Keyboard: arrow keys move around grids, Space or Enter toggles a square, P plays or stops the music, and Escape closes a window. On Crate Lane, arrow keys or W A S D walk and E talks.'),
        h('li', 'Answers are checked one musical idea at a time and many different answers pass.')),
      h('h3', 'Things to talk about'),
      h('ul',
        h('li', 'After Block Party: why might a dancer want the "break" of a record to last longer? What did the early DJs do about it?'),
        h('li', 'After Rooftop Reply: how is a musical call and response like a conversation? Can you answer without copying?'),
        h('li', 'After Bass and Harmony: what changes when the bass plays the root, and what changes when it moves?'),
        h('li', 'After Rhythm Junction and the new meter levels: 3/4 and 6/8 both have six eighth notes in a bar. How do they feel different? Where do you feel the strong beats in 2 + 2 + 3?'),
        h('li', 'After the new key levels: what makes a chord sound like "home"? Is it the same note in every key?'),
        h('li', 'After Crate Lane: which claims had the strongest evidence? Where did the sources disagree, and how did the game say so?')),
      h('h3', 'Saving, backups and sharing'),
      h('ul',
        h('li', 'Progress saves automatically in this browser on this device only. There are no accounts and nothing is sent anywhere.'),
        h('li', 'Settings can make a backup file or a save code to move progress to another browser. Restoring always shows a preview first and keeps a copy of the current save.'),
        h('li', 'Studio > Share makes a song code that holds only the Studio music (no progress, look or name unless a title is typed). Opening a friend\'s code plays it first; it replaces the Studio music only if the player chooses, and a copy of the current save is kept.'),
        h('li', 'Over https, Riff City can be added to a home screen and played offline. On iPhone and iPad the home-screen app keeps its own saves.')),
      h('p.small.muted', 'Printed from Riff City ' + RC.VERSION + ' (build ' + RC.BUILD + '). This guide contains no player information.'));
    const print = h('button.btn.primary', { type: 'button', onclick: () => {
      document.body.classList.add('print-guide');
      const off = () => { document.body.classList.remove('print-guide'); window.removeEventListener('afterprint', off); };
      window.addEventListener('afterprint', off);
      window.print();
    } }, 'Print this guide');
    RC.ui.dialog({ title: 'Teacher and parent guide', wide: true, body: h('div', h('div.row-gap.no-print', print), body) });
  }
  app.showGuide = showGuide;

  // ---------- Keyboard shortcut: P plays or stops the main music on screen ----------
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'p' && e.key !== 'P') return;
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    if (/INPUT|TEXTAREA|SELECT/.test((e.target && e.target.tagName) || '') || document.querySelector('.shade')) return;
    if (RC.town && RC.town.isOpen()) return;   // Crate Lane uses letters for walking
    if (tr.state === 'playing') { e.preventDefault(); tr.stop(); return; }
    if (tr.state === 'paused') { e.preventDefault(); tr.resume(); return; }
    const btn = Array.from(document.querySelectorAll('#main .btn.play, #main .stagebox .btn.huge')).find((b) => !b.disabled && b.offsetParent !== null);
    if (btn) { e.preventDefault(); btn.click(); }
  });

  // ---------- Background and interruptions ----------
  document.addEventListener('visibilitychange', () => { if (document.hidden && tr.state === 'playing') tr.pause('background'); });
  window.addEventListener('pagehide', () => { if (app.state) app.saveNow(); });
  RC.bus.on('audio:state', (s) => { if (s !== 'running' && tr.state === 'playing') tr.pause('interrupted'); });

  // ---------- Boot ----------
  let hotData = null;
  function start(data) {
    hotData = data && data.screen ? data : null;
    app.state = store.load();
    document.documentElement.classList.toggle('reduce-motion', app.reducedMotion());
    buildHeader();
    if (!RC.audio.supported()) {
      const main = document.getElementById('main');
      main.append(h('section.panel', h('h2', 'Sound is not available'), h('p', 'Riff City needs Web Audio. Try a current version of Chrome, Edge, Firefox or Safari.')));
      return;
    }
    app.go('title');
  }
  app.boot = () => {
    const hot = globalThis.claude && globalThis.claude.hot;
    try { if (hot && hot.snapshot) hot.snapshot(() => ({ screen: app.screen, params: app.params })); } catch (e) { /* viewer hook is optional */ }
    if (hot && hot.ready) hot.ready(start); else start((hot && hot.data) || {});
  };
})(globalThis.RC || (globalThis.RC = {}));
