/* Riff Arcade screen: an illustrated arcade run by Juno, with cabinets of short challenge
   levels sponsored by the crew. Levels never change the player's own music: each one works
   on a copy. Data and checks are in 03b-arcade.js. */
(function (RC) {
  'use strict';
  const { h, clear } = RC.ui;
  const { clone, range } = RC.util;
  const A = RC.arcade;
  const M = RC.model;
  const S = RC.sources;
  const T = RC.theory;
  const tr = RC.transport;
  const ed = RC.ed;
  const own = (d) => RC.runner.own(d);
  const reduced = () => RC.app.reducedMotion();
  const INK = '#1B1530';

  const ROW_INFO = {};
  ed.DRUM_ROWS.forEach((r) => { ROW_INFO[r.key] = r; });
  ROW_INFO.open = { key: 'open', label: 'Open hi-hat', color: '#7FD3DD' };
  const rowsFor = (keys) => keys.map((k) => ROW_INFO[k]);

  // ---------- Juno and the crew ----------
  // Juno is an invented Riff City character: she rescues old arcade cabinets and rewires
  // them to play music. Each cabinet is sponsored by a crew member, in their own voice.
  const JUNO = { name: 'Juno', role: 'Arcade owner and cabinet fixer', look: { skin: 2, hair: 2, hairColor: 4, topColor: '#7A5CC8', accessory: 'visor', pants: '#3E3A62' } };
  const SPONSOR = {
    beat: { who: 'dee', tip: 'Count it out loud while you build: one-e-and-a. The grid is just counting you can see.',
      cheer: ['That groove would move my whole block.', 'Clean. I would play that one at the party.', 'You heard it, you built it. That is DJ work.'] },
    melody: { who: 'rosa', tip: 'Sing it before you write it. Your voice already knows where a melody wants to go.',
      cheer: ['Lovely line. I can hear it already.', 'That melody has somewhere to go.', 'Nice. Steps and leaps, right where you wanted them.'] },
    reader: { who: 'juno', tip: 'I learned to read notes from old cabinet manuals. Lines and spaces take turns: line, space, line, space. Each one is the next letter.',
      cheer: ['You read that like a cabinet manual. A good one.', 'Sharp eyes. The staff is starting to talk to you.'] },
    rhythm: { who: 'ines', tip: 'Dancers read rhythm with their feet. Notation is just footsteps on paper: count the beats and step where the notes are.',
      cheer: ['You read that like a dance step.', 'Every note right where it belongs.', 'My dancers could follow that from the page.'] },
    harmony: { who: 'mo', tip: 'Every chord has a root. Find it, and the bass knows where to stand.',
      cheer: ['Solid. The bass would sit right on that.', 'Strong roots, strong song.', 'That chord knows exactly where it is going.'] },
    meter: { who: 'ines', tip: 'Feel where your feet want to land. That is the strong beat. Count from there.',
      cheer: ['My dancers would find that beat in a second.', 'That one makes my feet move.', 'Right on the count.'] },
    sound: { who: 'sam', tip: 'Listen to how a sound starts and how it fades. That is half of recording.',
      cheer: ['Good ears. The studio needs those.', 'Spot on. You can sit in on my next session.', 'You listened closely. It shows.'] },
    encore: { who: 'crew', tip: 'Everything you have learned, in one cabinet. Take your time: there is no clock.',
      cheer: ['The whole crew is cheering.', 'That is a festival-ready finish.'] },
  };
  const castName = (who) => (who === 'juno' ? 'Juno' : who === 'crew' ? 'The crew' : RC.ui.MENTORS[who].name);
  function portrait(who, size) {
    if (who === 'crew') return h('span.crew-stack', ['dee', 'mo', 'ines'].map((m) => RC.ui.portrait(m, Math.round(size * 0.7))));
    if (who === 'juno') {
      return RC.ui.svg(`<svg class="portrait juno" viewBox="-36 -176 72 80" width="${size}" height="${size * 80 / 72}" aria-hidden="true">${RC.townArt.defs()}${RC.townArt.comicFigure(JUNO.look)}</svg>`);
    }
    return RC.ui.portrait(who, size);
  }
  const pick = (list, seed) => list[Math.abs(seed) % list.length];

  function junoLine(st) {
    const n = A.doneCount(st.arcade);
    const total = A.LEVELS.length;
    const open = A.CABINETS.filter((c) => A.cabinetOpen(st, c));
    if (!open.length && n === 0) return 'Hey, I am Juno. I rescue old arcade cabinets and rewire them to play music. Most of them need a mission\'s worth of music first, but a few games are free play right now. Try one!';
    if (!open.length) return n + ' cleared already! The rest of the cabinets plug in as you finish missions. Block Party with Dee is a good place to start.';
    if (n === total) return 'Every level cleared. Every single one. I am going to have to build more cabinets.';
    const fresh = open.find((c) => !A.LEVELS.some((l) => l.cab === c.id && st.arcade.done[l.id]));
    if (n === 0) return 'Welcome to the Riff Arcade! No coins, no timers, no game over. Pick a cabinet. If a level gets tricky, the goal list tells you exactly what to change.';
    if (fresh) return (SPONSOR[fresh.id].who === 'juno' ? 'I tuned the ' + fresh.title + ' myself' : castName(SPONSOR[fresh.id].who) + ' helped me tune the ' + fresh.title) + '. It is plugged in and waiting for you.';
    const next = A.REWARDS.find((r) => n < r.at);
    if (next) return n + ' cleared. Clear ' + (next.at - n) + ' more and the ' + next.label + ' ' + (next.accessory === 'visor' ? '(my spare!) ' : '') + 'are yours.';
    return n + ' levels cleared. Some of these cabinets have not sounded this good in years.';
  }

  // ---------- Rhythm notation: one bar of 4/4 on a single line ----------
  // tokens: q (quarter), qr (quarter rest), h (half), hr (half rest), e (eighth), er (eighth rest).
  // Two eighth notes inside the same beat are beamed. labels: write each symbol's beats underneath.
  function rhythmSvg(tokens, o) {
    o = o || {};
    const W = o.width || 360;
    const total = A.rhythmBeats(tokens) * 4;
    // A full 4/4 bar has a time signature and barlines. A loose group of notes (o.group: "How Many
    // Beats?" asks about groups of 2 to 5 beats) is NOT a bar: no time signature, no barlines, and the
    // spacing follows the group's own length, so a five-beat group never sits inside a 4/4 bar.
    const group = Boolean(o.group);
    const L = group ? 8 : 36;
    const R = 14;
    const Y = 44;
    const span = group ? Math.max(total, 4) : 16;
    const xOf = (t) => L + 10 + (t / span) * (W - L - R - 20);
    let t = 0;
    const items = tokens.map((k) => { const it = { k, t, x: xOf(t) }; t += A.DUR[k]; return it; });
    let svg = `<svg viewBox="0 0 ${W} ${o.labels ? 92 : 74}" class="rhythm-pic${group ? ' group' : ''}" role="img" aria-label="${RC.ui.esc(o.aria || 'Rhythm notation')}">`;
    if (group) {
      const x0 = xOf(0) - 12, x1 = xOf(total) - 4;
      svg += `<path d="M${x0} ${Y} H${x1}" stroke="currentColor" stroke-width="2"/>`;
    } else {
      svg += `<path d="M8 ${Y} H${W - 6}" stroke="currentColor" stroke-width="2"/><path d="M8 ${Y - 14} V${Y + 14} M${W - 6} ${Y - 14} V${Y + 14}" stroke="currentColor" stroke-width="2.5"/>`;
      svg += `<text x="14" y="${Y - 2}" font-size="13" font-weight="700" fill="currentColor">4</text><text x="14" y="${Y + 12}" font-size="13" font-weight="700" fill="currentColor">4</text>`;
    }
    const head = (x, hollow) => `<ellipse cx="${x}" cy="${Y}" rx="7" ry="5" transform="rotate(-20 ${x} ${Y})" fill="${hollow ? 'none' : 'currentColor'}" stroke="currentColor" stroke-width="2.2"/>`;
    const stem = (x) => `<path d="M${x + 6} ${Y - 2} V${Y - 34}" stroke="currentColor" stroke-width="2"/>`;
    items.forEach((it, i) => {
      const x = it.x;
      if (it.k === 'q') svg += head(x) + stem(x);
      else if (it.k === 'h') svg += head(x, true) + stem(x);
      else if (it.k === 'qr') svg += `<path d="M${x - 3} ${Y - 18} L${x + 4} ${Y - 10} L${x - 2} ${Y - 3} L${x + 4} ${Y + 5} Q${x - 6} ${Y + 2} ${x - 1} ${Y + 12}" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/>`;
      else if (it.k === 'hr') svg += `<rect x="${x - 8}" y="${Y - 7}" width="16" height="7" fill="currentColor"/>`;
      else if (it.k === 'er') svg += `<circle cx="${x - 3}" cy="${Y - 8}" r="3.2" fill="currentColor"/><path d="M${x - 1} ${Y - 7} Q${x + 3} ${Y - 7} ${x + 5} ${Y - 12} L${x - 1} ${Y + 10}" fill="none" stroke="currentColor" stroke-width="2.2"/>`;
      else if (it.k === 'e') {
        const prev = items[i - 1];
        const next = items[i + 1];
        const pairedNext = next && next.k === 'e' && Math.floor(next.t / 4) === Math.floor(it.t / 4);
        const pairedPrev = prev && prev.k === 'e' && Math.floor(prev.t / 4) === Math.floor(it.t / 4);
        svg += head(x) + stem(x);
        if (pairedNext) svg += `<path d="M${x + 6} ${Y - 33} H${next.x + 6}" stroke="currentColor" stroke-width="5"/>`;
        else if (!pairedPrev) svg += `<path d="M${x + 6} ${Y - 34} q8 6 6 18" fill="none" stroke="currentColor" stroke-width="2.4"/>`;
      }
      if (o.labels) svg += `<text x="${x}" y="${Y + 40}" text-anchor="middle" font-size="12" font-weight="700" fill="currentColor">${({ q: '1', qr: '1', h: '2', hr: '2', e: '½', er: '½' })[it.k]}</text>`;
    });
    svg += '</svg>';
    return RC.ui.svg(svg);
  }

  // ---------- Art ----------
  function cabinetArt(cab, open, cleared, total) {
    const lit = open ? cab.color : '#9C98AE';
    const screen = open ? '#14102A' : '#5A566C';
    const glyph = {
      beat: '<g fill="#FFE8A8">' + range(4).map((i) => `<rect x="${-30 + i * 16}" y="-6" width="11" height="11" rx="2" opacity="${i % 2 ? 0.45 : 1}"/>`).join('') + '</g>',
      melody: '<path d="M-30 6 L-14 -6 L0 2 L14 -10 L30 -2" fill="none" stroke="#7FD3DD" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>',
      reader: '<g stroke="#C9D8FF" stroke-width="1.6">' + range(5).map((i) => `<path d="M-30 ${-12 + i * 6} H30"/>`).join('') + '</g><ellipse cx="4" cy="-3" rx="6" ry="4.4" fill="#FFE8A8" transform="rotate(-20 4 -3)"/><path d="M9.5 -4 V-22" stroke="#FFE8A8" stroke-width="2"/>',
      rhythm: '<g fill="#FFE8A8" stroke="#FFE8A8"><ellipse cx="-16" cy="6" rx="6" ry="4.4" transform="rotate(-20 -16 6)"/><ellipse cx="8" cy="6" rx="6" ry="4.4" transform="rotate(-20 8 6)"/><path d="M-10.5 5 V-14 M13.5 5 V-14" stroke-width="2"/><path d="M-10.5 -14 H13.5" stroke-width="5"/></g>',
      harmony: '<g fill="#FFE8A8"><rect x="-26" y="-12" width="12" height="24" rx="2"/><rect x="-6" y="-12" width="12" height="24" rx="2" opacity="0.6"/><rect x="14" y="-12" width="12" height="24" rx="2"/></g>',
      meter: '<g fill="#D9C9FF"><circle cx="-24" cy="0" r="7"/><circle cx="-8" cy="0" r="4"/><circle cx="6" cy="0" r="4"/><circle cx="22" cy="0" r="7"/></g>',
      sound: '<path d="M-32 0 Q-26 -14 -20 0 T-8 0 T4 0 Q8 -6 12 0 T20 0 T32 0" fill="none" stroke="#9FE3A9" stroke-width="3.5" stroke-linecap="round"/>',
      encore: '<path d="M0 -14 L4 -4 L15 -4 L6 3 L9 14 L0 7 L-9 14 L-6 3 L-15 -4 L-4 -4Z" fill="#FFD27A" stroke="#14102A" stroke-width="1.5"/>',
    }[cab.id];
    return `<svg viewBox="-60 -82 120 150" class="cab-art" aria-hidden="true">
      <path d="M-44 -70 H44 L50 -50 V60 H-50 V-50Z" fill="${lit}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
      <path d="M-44 -70 H44 L50 -50 H-50Z" fill="#FFFFFF" opacity="0.25"/>
      <rect x="-40" y="-66" width="80" height="14" rx="3" fill="${INK}"/>
      <text x="0" y="-55.5" text-anchor="middle" class="cab-marquee" fill="${open ? '#FFE8A8' : '#C9C5D6'}" textLength="68" lengthAdjust="spacingAndGlyphs">${RC.ui.esc(cab.title.toUpperCase())}</text>
      <rect x="-36" y="-44" width="72" height="50" rx="6" fill="${screen}" stroke="${INK}" stroke-width="3.5"/>
      ${open ? glyph : '<text x="0" y="-12" text-anchor="middle" class="cab-plug" fill="#E9E6F2">UNPLUGGED</text>'}
      ${open ? `<text x="0" y="0" dy="24" text-anchor="middle" class="cab-score" fill="#FFE8A8">${cleared}/${total}</text>` : ''}
      <path d="M-50 14 H50 L46 30 H-46Z" fill="${INK}"/>
      <circle cx="-22" cy="22" r="5" fill="${open ? '#E4577F' : '#7B7790'}" stroke="#FFFFFF" stroke-width="1.5"/>
      <circle cx="-6" cy="22" r="5" fill="${open ? '#E9B44C' : '#7B7790'}" stroke="#FFFFFF" stroke-width="1.5"/>
      <path d="M18 24 V14" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round"/><circle cx="18" cy="12" r="5" fill="${open ? '#2E56E8' : '#7B7790'}" stroke="#FFFFFF" stroke-width="1.5"/>
      <rect x="-30" y="38" width="60" height="16" rx="3" fill="#00000033"/>
      <rect x="-8" y="42" width="16" height="7" rx="2" fill="${INK}"/>
    </svg>`;
  }

  // The arcade interior: neon sign, a row of cabinets along the back wall, a checkered floor
  // in perspective, a prize shelf and Juno. Open cabinets glow in their own colors.
  function arcadeScene(st) {
    const cabs = A.CABINETS.map((c, i) => {
      const open = A.cabinetOpen(st, c);
      const x = 70 + i * 92;
      const col = open ? c.color : '#5A566C';
      return `<g transform="translate(${x} 182)" class="sc-cab${open ? ' on' : ''}">
        <path d="M-30 -112 H30 L34 -98 V0 H-34 V-98Z" fill="${col}" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>
        <rect x="-26" y="-108" width="52" height="10" rx="2" fill="${INK}"/>
        <rect x="-24" y="-90" width="48" height="36" rx="4" fill="${open ? '#14102A' : '#3E3A52'}" stroke="${INK}" stroke-width="3"/>
        ${open ? `<rect x="-18" y="-82" width="36" height="20" rx="2" fill="${c.color}" opacity="0.55" class="sc-glow"/>` : ''}
        <path d="M-34 -46 H34 L31 -34 H-31Z" fill="${INK}"/>
        <circle cx="-12" cy="-40" r="3.5" fill="${open ? '#FFE8A8' : '#7B7790'}"/><circle cx="2" cy="-40" r="3.5" fill="${open ? '#FFE8A8' : '#7B7790'}"/>
        <rect x="-8" y="-24" width="16" height="6" rx="2" fill="${INK}" opacity="0.6"/></g>`;
    }).join('');
    const tiles = [];
    for (let r = 0; r < 4; r++) {
      const y0 = 186 + r * 14;
      const y1 = y0 + 14;
      const w0 = 1000 + r * 60;
      for (let c = 0; c < 18; c++) {
        if ((r + c) % 2) continue;
        const xa = 500 - w0 / 2 + (c * w0) / 18;
        const xb = 500 - w0 / 2 + ((c + 1) * w0) / 18;
        const w1 = w0 + 60;
        const xc = 500 - w1 / 2 + ((c + 1) * w1) / 18;
        const xd = 500 - w1 / 2 + (c * w1) / 18;
        tiles.push(`<path d="M${xa.toFixed(1)} ${y0} L${xb.toFixed(1)} ${y0} L${xc.toFixed(1)} ${y1} L${xd.toFixed(1)} ${y1}Z"/>`);
      }
    }
    const n = A.doneCount(st.arcade);
    const prize = (r, x) => `<g transform="translate(${x} 42)"><circle r="10" fill="${n >= r.at ? '#FFD27A' : '#5A566C'}" stroke="${INK}" stroke-width="2.5"/>
      <text y="4" text-anchor="middle" class="sc-tag" fill="${INK}">${n >= r.at ? '★' : r.at}</text></g>`;
    return `<svg viewBox="0 0 1000 240" class="arcade-scene" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
      ${RC.townArt.defs()}
      <defs><pattern id="ar-dots" width="10" height="10" patternUnits="userSpaceOnUse"><circle cx="5" cy="5" r="1.6" fill="#FFFFFF" fill-opacity="0.08"/></pattern></defs>
      <rect width="1000" height="240" fill="#2A2148"/><rect width="1000" height="186" fill="url(#ar-dots)"/>
      <rect x="0" y="182" width="1000" height="58" fill="#3E3A62"/>
      <g fill="#1F1A38">${tiles.join('')}</g>
      <path d="M0 186 H1000" stroke="${INK}" stroke-width="4"/>
      <g transform="translate(320 14)"><rect width="360" height="44" rx="10" fill="#14102A" stroke="${INK}" stroke-width="4"/>
        <text x="180" y="33" text-anchor="middle" class="sc-neon">RIFF ARCADE</text></g>
      ${cabs}
      <g transform="translate(838 34)"><rect width="150" height="64" rx="6" fill="#4B4078" stroke="${INK}" stroke-width="3.5"/>
        <text x="75" y="17" text-anchor="middle" class="sc-tag" fill="#FFE8A8">PRIZE SHELF</text>
        ${A.REWARDS.map((r, i) => prize(r, 42 + i * 66)).join('')}</g>
      <g transform="translate(772 182) scale(0.92)" class="juno">${RC.townArt.comicFigure(JUNO.look)}</g>
      <rect x="688" y="150" width="304" height="36" fill="#7A5CC8" stroke="${INK}" stroke-width="3.5"/><rect x="688" y="140" width="304" height="12" fill="#5C3F9E" stroke="${INK}" stroke-width="3"/>
      <text x="880" y="174" text-anchor="middle" class="sc-tag" fill="#FFE8A8">FREE PLAY · NO COINS</text>
    </svg>`;
  }

  // ---------- The arcade floor ----------
  function showArcade() {
    const st = RC.app.state;
    const a = st.arcade;
    const main = document.getElementById('main');
    const total = A.LEVELS.length;
    const done = A.doneCount(a);
    const nextReward = A.REWARDS.find((r) => done < r.at);
    const cabs = h('div.cab-grid');
    A.CABINETS.forEach((cab) => {
      const full = A.cabinetOpen(st, cab);
      const levels = A.LEVELS.filter((l) => l.cab === cab.id);
      const playable = levels.filter((l) => A.isOpen(st, l));
      const open = playable.length > 0;
      const cleared = levels.filter((l) => a.done[l.id]).length;
      const art = h('div.cab-art-wrap');
      art.innerHTML = cabinetArt(cab, open, cleared, levels.length);
      const unlockDef = RC.missions.byId[cab.unlock];
      const sp = SPONSOR[cab.id];
      const waiting = levels.length - playable.length;
      cabs.appendChild(h('article.cabinet' + (open ? '' : '.locked') + (full ? '' : '.partial') + (full && cleared === levels.length ? '.cleared' : ''), { style: { '--cab': cab.color }, dataset: { cab: cab.id } },
        art,
        h('div.cab-body', h('h3', cab.title),
          open ? h('p.cab-tip.small', portrait(sp.who, 30), h('span', h('b', castName(sp.who) + ': '), sp.tip)) : null,
          open ? h('ol.lv-list', playable.map((l) => h('li', h('button.lv-btn' + (a.done[l.id] ? '.done' : ''), { type: 'button', dataset: { level: l.id },
            'aria-label': l.title + (l.free && !full ? ', free play' : '') + (a.done[l.id] ? ', cleared' : '') + (a.ear && a.ear[l.id] ? ', cleared by ear' : ''),
            onclick: () => RC.app.go('arcade', { level: l.id }) },
          h('span.lv-tick', { 'aria-hidden': 'true' }, a.done[l.id] ? '★' : '☆'), h('span.lv-name', l.title),
          l.free && !full ? h('span.lv-free', { 'aria-hidden': 'true' }, 'FREE PLAY') : null,
          a.ear && a.ear[l.id] ? h('span.lv-ear', { 'aria-hidden': 'true', title: 'Cleared by ear' }, '🎧') : null)))) : null,
          waiting ? h('p.small.muted', (open ? waiting + ' more plug in' : 'Plugs in') + ' when you finish ' + unlockDef.title + '.') : null)));
    });
    const scene = h('div.arcade-scene-wrap');
    scene.innerHTML = arcadeScene(st);
    main.append(h('section.arcade',
      h('div.arcade-head',
        h('div', h('p.eyebrow', 'Riff Arcade'), h('h2.arcade-title', 'Riff Arcade')),
        h('div.arcade-actions', h('p.tickets', { role: 'status' }, h('b', '★ ' + done), ' of ' + total + ' levels cleared', A.earCount(a) ? h('span', ' · ', h('b', '🎧 ' + A.earCount(a)), ' by ear') : null),
          h('button.btn', { type: 'button', onclick: () => RC.app.go('map') }, '← Map'))),
      h('div.arcade-hero', scene, h('div.juno-bubble', { role: 'status' }, portrait('juno', 44), h('p', h('b', 'Juno: '), junoLine(st)))),
      h('p.muted.small', 'Short music challenges. No timers and no lives. Your own music is never changed here. ★ means cleared. On listening levels, 🎧 means you cleared it by ear: sound on and no picture hints.'),
      h('p.reward-line.small', nextReward ? 'Next prize: the ' + nextReward.label + ' at ' + nextReward.at + ' levels (' + done + ' of ' + nextReward.at + ').'
        : '★ Every prize unlocked. Try them on in "Change your look" on the map.'),
      cabs));
  }

  // ---------- One level ----------
  function showLevel(id) {
    const st = RC.app.state;
    const lv = A.byId[id];
    if (!lv || !A.isOpen(st, lv)) { RC.app.go('arcade'); return; }
    const cab = A.cabinet(lv.cab);
    const sp = SPONSOR[lv.cab];
    const peers = A.LEVELS.filter((l) => l.cab === lv.cab);
    const idx = peers.indexOf(lv);
    const main = document.getElementById('main');
    const checkBox = h('div.lv-check');
    const clearBox = h('div.lv-clear', { 'aria-live': 'polite' });
    const work = h('div.lv-work');
    // A copy of the player's music to work on; nothing here is saved into it.
    const sb = clone(st.comp);
    sb.bpm = sb.bpm || 96;
    let getValue = () => null;
    let shown = false;
    // "By ear" means sound on and no picture hints during this attempt.
    const mutedNow = () => Boolean(st.settings.muted || st.settings.volume <= 0.001 || !RC.audio.ctx);
    let usedPictures = false;
    let mutedEver = mutedNow();
    const notePictures = () => { usedPictures = true; };
    const before = st.arcade.done[id] ? h('p.small.muted.already', '★ You cleared this level before. Play it again any time.') : null;
    function renderClear(card) {
      clear(clearBox);
      if (before) clearBox.appendChild(before);
      if (card) {
        clearBox.appendChild(card);
        // Phones show the goal above the work (1.7.1): bring the "level clear" card into view.
        if (RC.ed.narrowKeys && RC.ed.narrowKeys() && card.scrollIntoView) card.scrollIntoView({ behavior: RC.app.reducedMotion() ? 'auto' : 'smooth', block: 'center' });
      }
    }

    function evaluate() {
      if (mutedNow()) mutedEver = true;
      if (lv.kind === 'quiz') return;
      const items = lv.check(getValue());
      clear(checkBox);
      checkBox.appendChild(ed.checklist(items, 'Goal'));
      const met = RC.req.allMet(items);
      if (met && !shown) win();
      else if (!met && shown) { shown = false; renderClear(null); }
    }
    function win() {
      const first = A.complete(st.arcade, id);
      if (first) {
        RC.app.saveNow();
        const n = A.doneCount(st.arcade);
        const r = A.REWARDS.find((x) => x.at === n);
        if (r) RC.ui.toast('★ ' + r.label + ' unlocked! Try them on in "Change your look".');
        burst();
      }
      shown = true;
      let earNote = null;
      if (lv.ear) {
        const byEar = !usedPictures && !mutedEver && !mutedNow();
        if (byEar) {
          const firstEar = A.completeEar(st.arcade, id);
          if (firstEar) RC.app.saveNow();
          earNote = h('p.ear-note.by-ear', h('b', '🎧 Cleared by ear. '), 'Sound on and no picture hints: that was all listening.' + (firstEar ? '' : ' (You had this one already.)'));
        } else {
          earNote = h('p.ear-note', h('b', 'Cleared with the pictures. '), 'That shows you can read it. To earn 🎧 for hearing it, play again with sound on and without "Show me".');
        }
      }
      // Only offer a level that is open; a locked one would bounce back to the lobby (1.8.1).
      const next = peers.slice(idx + 1).find((l) => A.isOpen(st, l)) || A.LEVELS.find((l) => !st.arcade.done[l.id] && A.isOpen(st, l));
      renderClear(h('div.clear-card', h('p.clear-pow', { 'aria-hidden': 'true' }, 'LEVEL CLEAR!'),
        h('p', h('b', (first ? 'Level cleared: ' : 'Cleared again: ') + lv.title + '.'), ' ' + A.doneCount(st.arcade) + ' of ' + A.LEVELS.length + ' levels cleared.'),
        earNote,
        h('p.cheer', portrait(sp.who, 34), h('span', h('b', castName(sp.who) + ': '), pick(sp.cheer, A.doneCount(st.arcade) + idx))),
        h('div.row-gap', next && next.id !== id ? h('button.btn.primary', { type: 'button', onclick: () => RC.app.go('arcade', { level: next.id }) }, 'Next: ' + next.title) : null,
          h('button.btn', { type: 'button', onclick: () => RC.app.go('arcade') }, 'Back to the arcade'))));
    }
    function burst() {
      if (reduced()) return;
      const colors = ['#E4577F', '#2E56E8', '#E9B44C', '#12A383', '#7A4DE0'];
      const b = h('div.confetti', { 'aria-hidden': 'true' }, range(24).map((i) => h('i', { style: {
        left: (Math.random() * 100).toFixed(1) + '%', background: colors[i % colors.length], animationDelay: (Math.random() * 0.4).toFixed(2) + 's' } })));
      document.body.appendChild(b);
      setTimeout(() => b.remove(), 2600);
    }

    // ----- builders by kind -----
    const builders = {
      grid() {
        const steps = lv.steps || 16;
        const perBeat = lv.perBeat || 4;
        const pat = lv.start();
        getValue = () => pat;
        const sub = lv.copy ? 'Your beat' : lv.groups ? 'Drum grid · one bar of ' + lv.meter + ', pulses grouped ' + lv.groups.join(' + ')
          : steps === 12 ? 'Drum grid · one bar of 3/4' : steps === 8 ? 'Drum grid · 4/4 in eighth notes' : 'Drum grid · one bar of 4/4';
        if (lv.example) work.appendChild(examplePanel(lv));
        if (lv.notation) {
          const lab = h('div.notation-box');
          const draw = (labels) => { clear(lab); lab.appendChild(rhythmSvg(lv.notation, { width: 420, labels, aria: 'One bar of rhythm notation to read' })); };
          draw(false);
          const tb = h('button.btn.small.ghost', { type: 'button', 'aria-pressed': 'false', onclick: () => {
            const onNow = tb.getAttribute('aria-pressed') !== 'true';
            tb.setAttribute('aria-pressed', onNow ? 'true' : 'false');
            tb.textContent = onNow ? 'Hide the beat counts' : 'Show me the beat counts';
            draw(onNow);
          } }, 'Show me the beat counts');
          work.appendChild(h('div.notation-panel', h('p.small.muted', 'Read this bar:'), lab, tb));
        }
        work.appendChild(drumRig(pat, steps, perBeat, lv.rows, sub, lv.groups, lv.meter));
        if (lv.copy) work.appendChild(copyPanel(lv.copy));
      },
      melody() { melodyRig(); },
      chord() {
        const cb = ed.ChordBuilder({ onChange: () => evaluate() });
        getValue = () => cb.notes();
        own(() => cb.dispose && cb.dispose());
        work.appendChild(h('div.rig', h('div.rig-head', h('span.rig-name', 'THE RIG'), h('span.rig-sub', 'Chord builder · tap keys to add or remove notes')), cb.el));
      },
      prog() {
        sb.progression = lv.start();
        sb.bass = M.bassFromStyle('roots');
        getValue = () => sb.progression;
        const src = Object.assign(S.harmonyLoop(() => sb, { drums: true, chords: true, bass: 'line' }), { name: 'arcade' });
        const hist = ed.History(() => sb.progression, (v) => { sb.progression = v; pe.render(); evaluate(); }, () => undo.sync());
        const pe = ed.ProgressionEditor({ get: () => sb.progression, history: hist, isMine: (it) => it.src === src, onChange: () => { evaluate(); undo.sync(); } });
        const undo = ed.undoBar(hist, () => { pe.render(); evaluate(); });
        const play = ed.playButton(() => src, { label: 'Play the chords' });
        own(() => { if (pe.dispose) pe.dispose(); play._dispose(); });
        work.appendChild(h('div.rig', h('div.rig-head', h('span.rig-name', 'THE RIG'), h('span.rig-sub', 'Chord progression · key of C')), h('div.rig-tools', play, undo), pe.el));
      },
      bass() {
        sb.progression = lv.prog.slice();
        sb.bass = lv.start();
        getValue = () => sb.bass;
        const src = Object.assign(S.harmonyLoop(() => sb, { drums: true, chords: true, bass: 'line' }), { name: 'arcade' });
        const hist = ed.History(() => sb.bass, (v) => { sb.bass = v; be.render(); evaluate(); }, () => undo.sync());
        const be = ed.BassEditor({ get: () => sb.bass, set: (v) => { sb.bass = v; }, prog: () => sb.progression, history: hist,
          isMine: (it) => it.src === src, onChange: () => { evaluate(); undo.sync(); } });
        const undo = ed.undoBar(hist, () => { be.render(); evaluate(); });
        const play = ed.playButton(() => src, { label: 'Play bass and chords' });
        own(() => { if (be.dispose) be.dispose(); play._dispose(); });
        work.appendChild(h('div.rig', h('div.rig-head', h('span.rig-name', 'THE RIG'), h('span.rig-sub', 'Bass line · ' + sb.progression.join(' · '))), h('div.rig-tools', play, ed.tempo(() => sb), undo), be.el));
      },
      arrange() {
        if (!sb.patterns.B) {
          const b = clone(sb.patterns.A);
          b.clap[4] = 1; b.clap[12] = 1; b.open[14] = 1;
          sb.patterns.B = b;
        }
        sb.arrangement = lv.start();
        getValue = () => sb.arrangement;
        const src = Object.assign(S.arrangement(() => sb, () => sb.arrangement), { name: 'arcade' });
        const hist = ed.History(() => sb.arrangement, (v) => { sb.arrangement = v; arr.render(); evaluate(); }, () => undo.sync());
        const arr = ed.Arranger({ get: () => sb.arrangement, history: hist, max: 8, isMine: (it) => it.src === src, onChange: () => { evaluate(); undo.sync(); } });
        const undo = ed.undoBar(hist, () => { arr.render(); evaluate(); });
        const play = ed.playButton(() => src, { label: 'Play the arrangement' });
        own(() => { arr.dispose(); play._dispose(); });
        work.appendChild(h('div.rig', h('div.rig-head', h('span.rig-name', 'THE RIG'), h('span.rig-sub', 'Arrangement · your patterns A and B')), h('div.rig-tools', play, ed.tempo(() => sb), undo),
          h('p.small.muted', 'Tap a bar to switch it between A and B.'), arr.el));
      },
      quiz() { quiz(); },
    };

    function drumRig(pat, steps, perBeat, rowKeys, sub, groups, meter) {
      const bar = { steps, perBeat, beats: groups ? groups.length : steps / perBeat, meter: meter || (steps === 12 ? '3/4' : '4/4'), meta: {} };
      const src = { name: 'arcade', bpm: () => sb.bpm, length: () => 1, bar: () => bar, events: (b, s) => S.drumEvents(pat, s) };
      const hist = ed.History(() => pat, (v) => { Object.keys(v).forEach((k) => { pat[k] = v[k]; }); grid.sync(); evaluate(); }, () => undo.sync());
      const grid = ed.StepGrid({ label: 'Drum grid', steps, perBeat, groups, rows: rowsFor(rowKeys), get: () => pat, history: hist,
        preview: (key) => RC.audio.preview({ kind: 'drum', voice: key, vel: 0.9 }), isMine: (it) => it.src === src,
        onChange: () => { evaluate(); undo.sync(); } });
      const undo = ed.undoBar(hist, () => { grid.sync(); evaluate(); });
      const play = ed.playButton(() => src, { label: 'Play your beat' });
      own(() => { grid.dispose(); play._dispose(); });
      return h('div.rig', h('div.rig-head', h('span.rig-name', 'THE RIG'), h('span.rig-sub', sub)), h('div.rig-tools', play, ed.tempo(() => sb), undo), grid.el);
    }

    function dotRow(label, hits, steps, perBeat) {
      return h('div.dotrow', h('span.dotrow-label', label), h('div.dotline', { role: 'img', 'aria-label': label + ': hits on ' + (hits.length ? hits.map((i) => (Math.floor(i / perBeat) + 1) + (i % perBeat ? [' ', ' e', ' and', ' a'][i % perBeat] : '')).join(', ') : 'nothing') },
        range(steps).map((i) => h('span' + (hits.includes(i) ? '.on' : '') + (i % perBeat === 0 ? '.beat' : '')))));
    }

    // 1.8: an example bar for grouped meters, shown and playable from the start (it is teaching, not a hint).
    function groupSource(rows, steps, groups, meter, bpm) {
      const p = A.pattern(rows, steps);
      const starts = groups.reduce((a, n) => a.concat(a[a.length - 1] + n), [0]).slice(0, -1);
      return { name: 'example', bpm: bpm || (() => sb.bpm), length: () => 2, bar: () => ({ steps, perBeat: 2, beats: groups.length, meter, meta: {} }),
        events: (b, s) => S.drumEvents(p, s).map((e) => (s === 0 ? Object.assign({}, e, { vel: Math.min(1.2, (e.vel || 1) * 1.25) }) : starts.includes(s) ? e : Object.assign({}, e, { vel: (e.vel || 1) * 0.7 }))) };
    }
    function groupDots(rows, steps, groups) {
      const starts = groups.reduce((a, n) => a.concat(a[a.length - 1] + n), [0]).slice(0, -1);
      return h('div.group-dots', { role: 'img', 'aria-label': steps + ' pulses grouped ' + groups.join(' + ') + '. Big dots start each group.' },
        groups.map((n, g) => h('span.gd-group', range(n).map((k) => h('i' + (k === 0 ? '.strong' : '') + (rows.kick && rows.kick.includes(starts[g] + k) ? '.kick' : ''), String(starts[g] + k + 1))))));
    }
    function examplePanel(l) {
      const play = ed.playButton(() => groupSource(l.example, l.steps, l.groups, l.meter), { label: 'Play the example' });
      own(play._dispose);
      return h('div.copy-panel', h('p.small.muted', 'Example: one bar of ' + l.meter + ', grouped ' + l.groups.join(' + ') + '. Each box is a group; the big dot starts it.'),
        groupDots(l.example, l.steps, l.groups), h('div.row-gap', play));
    }

    function copyPanel(target) {
      const tp = A.pattern(target);
      const src = { name: 'mystery', bpm: () => sb.bpm, length: () => 1, bar: () => ({ steps: 16, perBeat: 4, beats: 4, meter: '4/4', meta: {} }), events: (b, s) => S.drumEvents(tp, s) };
      const play = ed.playButton(() => src, { label: 'Play the mystery beat' });
      own(play._dispose);
      const hint = h('div.copy-hint');
      const btn = h('button.btn.small.ghost', { type: 'button', 'aria-expanded': 'false', onclick: () => {
        const openNow = btn.getAttribute('aria-expanded') !== 'true';
        if (openNow) notePictures();
        btn.setAttribute('aria-expanded', openNow ? 'true' : 'false');
        btn.textContent = openNow ? 'Hide the dots' : 'Show me (visual hint)';
        clear(hint);
        if (openNow) Object.keys(target).forEach((k) => hint.appendChild(dotRow(ROW_INFO[k].label, target[k], 16, 4)));
      } }, 'Show me (visual hint)');
      return h('div.copy-panel', h('div.row-gap', play, btn), hint);
    }

    function melodyRig() {
      const answer = lv.start();
      sb.melody = { call: lv.call ? lv.call.slice() : M.emptyBar8(), response: answer };
      getValue = () => sb.melody.response;
      const src = Object.assign(S.melodyLoop(() => sb, { inst: 'keys', drums: false, only: lv.call ? undefined : 'response' }), { name: 'arcade' });
      const bars = (lv.call ? [{ label: 'the call', locked: true, get: () => sb.melody.call }] : []).concat([{ label: 'your melody', get: () => sb.melody.response }]);
      const hist = ed.History(() => sb.melody.response, (v) => { sb.melody.response = v; roll.render(); drawStaff(); evaluate(); }, () => undo.sync());
      const roll = ed.PianoRoll({ bars, pitches: ed.MELODY_PITCHES, history: hist, inst: 'keys', isMine: (it) => it.src === src,
        onChange: () => { drawStaff(); evaluate(); undo.sync(); } });
      const staffBox = h('div.staff-box');
      function drawStaff() {
        clear(staffBox);
        const notes = [];
        const span = lv.call ? 16 : 8;
        if (lv.call) T.melodyEvents(sb.melody.call).forEach((n) => notes.push({ x: n.step / span, midi: n.midi, cls: 'call' }));
        T.melodyEvents(sb.melody.response).forEach((n) => notes.push({ x: ((lv.call ? 8 : 0) + n.step) / span, midi: n.midi, cls: 'mine' }));
        staffBox.appendChild(ed.staff(notes, { width: lv.call ? 640 : 420, split: Boolean(lv.call), names: RC.app.settings().labels, aria: 'Staff showing ' + (lv.call ? 'the call and your melody' : 'your melody') }));
      }
      const kb = ed.Keyboard({ lo: 60, hi: 76, whiteOnly: true, label: 'Keyboard: writes notes into your melody', labels: () => RC.app.settings().labels,
        onPress: (m) => { RC.audio.preview({ kind: 'note', inst: 'keys', midi: m, len: 2 }, 0.2); roll.write(m); } });
      const undo = ed.undoBar(hist, () => { roll.render(); drawStaff(); evaluate(); });
      const clearBtn = h('button.btn.small.ghost', { type: 'button', onclick: () => { hist.push(); sb.melody.response = M.emptyBar8(); roll.render(); drawStaff(); evaluate(); undo.sync(); } }, 'Clear');
      const play = ed.playButton(() => src, { label: lv.call ? 'Play call and melody' : 'Play your melody' });
      own(() => { roll.dispose(); kb.dispose(); play._dispose(); });
      drawStaff();
      work.appendChild(h('div.rig', h('div.rig-head', h('span.rig-name', 'THE RIG'), h('span.rig-sub', 'Piano roll · C major')),
        h('div.rig-tools', play, ed.tempo(() => sb), undo, clearBtn), roll.el,
        h('p.small.muted', 'Tap a square to place a note, or tap it again to remove it. The keyboard writes at the highlighted beat number.'),
        kb.el, staffBox));
    }

    // ----- listening and reading quizzes -----
    const playOnce = (src) => { if (!RC.audio.ctx) return; RC.audio.resume().then(() => { tr.stop(); tr.play(src, { loop: false }); }); };
    const playNotes = (midis, gap) => { if (ed.playNotes) ed.playNotes(midis, 'keys', gap || 0.5); };
    const staffOf = (midis, names, aria) => ed.staff(midis.map((m, i) => ({ x: midis.length === 1 ? 0.5 : i / (midis.length - 1), midi: m })), { width: 300, names, aria });
    function meterSource(q) {
      const steps = q.meter * 4;
      const p = A.pattern({ kick: [0], hat: range(q.meter).map((b) => b * 4), clap: q.meter === 4 ? [4, 12] : [] }, steps);
      if (q.meter === 3) { p.snare[4] = 1; p.snare[8] = 1; }
      return { name: 'quiz', bpm: () => q.bpm, length: () => 4, bar: () => ({ steps, perBeat: 4, beats: q.meter, meter: q.meter + '/4', meta: {} }),
        events: (b, s) => S.drumEvents(p, s).map((e) => (s === 0 ? Object.assign({}, e, { vel: Math.min(1.2, (e.vel || 1) * 1.25) }) : e)) };
    }
    function tempoSource(bpm) {
      const p = A.pattern({ kick: [0, 8], snare: [4, 12], hat: [0, 2, 4, 6, 8, 10, 12, 14] });
      return { name: 'quiz', bpm: () => bpm, length: () => 2, bar: () => ({ steps: 16, perBeat: 4, beats: 4, meter: '4/4', meta: {} }), events: (b, s) => S.drumEvents(p, s) };
    }
    function meterHint(q) {
      return h('div.meter-hint', { role: 'img', 'aria-label': 'Two bars of ' + q.meter + ' beats. The big dot is the strong first beat of each bar.' },
        range(2).map(() => h('span.mh-bar', range(q.meter).map((b) => h('i' + (b === 0 ? '.strong' : ''))))),
        h('small', 'Each box is one bar. Big dots are the strong beats.'));
    }
    function tempoHint(q) {
      const row = (k) => {
        const gap = Math.round((60 / q[k]) * 70);
        return h('div.tempo-row', h('b', k.toUpperCase()), h('span.tempo-dots', { style: { '--gap': gap + 'px' } }, range(6).map(() => h('i'))), h('small', q[k] + ' BPM'));
      };
      return h('div.tempo-hint', { role: 'img', 'aria-label': 'A is ' + q.a + ' beats per minute, B is ' + q.b + '. Closer dots mean a faster beat.' },
        row('a'), row('b'), h('small', 'Each dot is one beat. Closer dots mean a faster tempo.'));
    }
    const SOUND_WORDS = {
      kick: 'Short, low and dark. No hiss: a deep thump.',
      hat: 'Very short, very bright and all hiss: a tiny tick.',
      bell: 'Rings for a long time, bright and clear, with no hiss.',
      snare: 'Short and fairly bright, with a burst of hiss: a crack.',
      pluck: 'Starts at once and fades fast. Soft and round, like a plucked string.',
      horn: 'Holds steady for as long as the note lasts, then stops. Bright and a little buzzy.',
    };
    function soundHint(q) {
      const sh = q.shape;
      const w = 24 + sh.len * 150;
      let marks = '';
      const count = Math.round(sh.noise * 18);
      for (let i = 0; i < count; i++) {
        const x = 18 + ((i + 0.5) * w) / (count + 1);
        const env = 1 - (x - 16) / (w + 4);
        marks += `<path d="M${x.toFixed(1)} 60 V${(60 - 46 * env * (0.55 + 0.45 * ((i * 7) % 5) / 4)).toFixed(1)}" stroke="#E4577F" stroke-width="2.2"/>`;
      }
      const shape = sh.hold
        ? `M14 60 L26 18 H${(18 + w - 10).toFixed(1)} L${(18 + w).toFixed(1)} 60Z`
        : `M14 60 L18 12 Q${(18 + w * 0.25).toFixed(1)} ${(60 - 48 * (0.35 + 0.3 * sh.len)).toFixed(1)} ${(18 + w).toFixed(1)} 60Z`;
      const svg = `<svg viewBox="0 0 230 74" class="sound-pic" aria-hidden="true">
        <path d="${shape}" fill="#7FD3DD" fill-opacity="${sh.noise > 0.5 ? 0.35 : 0.9}" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/>
        ${marks}<path d="M10 60 H180" stroke="currentColor" stroke-width="2"/><text x="12" y="71" font-size="8" fill="currentColor">start</text><text x="180" y="71" text-anchor="end" font-size="8" fill="currentColor">time</text>
        <rect x="200" y="${(60 - 48 * sh.bright).toFixed(1)}" width="18" height="${(48 * sh.bright).toFixed(1)}" fill="#E9B44C" stroke="currentColor" stroke-width="2"/><text x="209" y="71" text-anchor="middle" font-size="8" fill="currentColor">bright</text></svg>`;
      const box = h('div.sound-hint');
      box.innerHTML = svg;
      box.appendChild(h('p.small', h('b', 'How it looks: '), SOUND_WORDS[q.answer], ' Width shows how long it rings, pink lines show hiss, and the yellow bar shows brightness.'));
      return box;
    }
    function mixSource(q, which) {
      const layers = q.type === 'tex' ? q[which] : ['drums', 'bass', 'chords'];
      const dyn = q.type === 'dyn' ? q[which] : 'mf';
      const sec = M.section('verse', 2, layers, dyn);
      const mc = clone(sb);
      mc.progression = ['C', 'Am', 'F', 'G'];
      mc.bass = M.bassFromStyle('roots');
      if (!T.melodyNotes(mc.melody.response).length) mc.melody.response = M.CALL.slice();
      return { name: 'quiz', bpm: () => sb.bpm, length: () => 2, bar: () => ({ steps: 16, perBeat: 4, beats: 4, meter: '4/4', meta: {} }),
        events: (b, s) => S.songEvents(mc, sec, b, s) };
    }
    function mixHint(q) {
      if (q.type === 'dyn') {
        const v = { p: 0.4, mf: 0.7, f: 1 };
        return h('div.mix-hint', { role: 'img', 'aria-label': 'A is ' + { p: 'soft', mf: 'medium', f: 'loud' }[q.a] + ', B is ' + { p: 'soft', mf: 'medium', f: 'loud' }[q.b] + '.' },
          ['a', 'b'].map((k) => h('div.mh-col', h('span.mh-level', { style: { height: Math.round(v[q[k]] * 60) + 'px' } }), h('b', k.toUpperCase()), h('small', q[k]))));
      }
      const ICON = { drums: '🥁 drums', bass: '🎸 bass', chords: '🎹 chords', melody: '🎵 melody' };
      return h('div.mix-hint.tex', ['a', 'b'].map((k) => h('div.mh-col', h('b', k.toUpperCase()), h('ul', q[k].map((l) => h('li', ICON[l]))))));
    }
    // A small keyboard picture with the chord's notes lit and the half steps between them counted.
    function chordHint(q) {
      const root = 60 + T.CHORDS[q.chord].root;
      const pcs = T.chordPcs(q.chord);
      const midis = [root, root + ((pcs[1] - pcs[0] + 12) % 12), root + ((pcs[2] - pcs[0] + 12) % 12)];
      const whites = [];
      for (let m = 60; m <= 83; m++) if (T.isWhite(m)) whites.push(m);
      const W = 22;
      let s = `<svg viewBox="0 0 ${whites.length * W + 4} 70" class="kb-pic" aria-hidden="true">`;
      whites.forEach((m, i) => { s += `<rect x="${2 + i * W}" y="2" width="${W}" height="64" fill="${midis.includes(m) ? '#FFD27A' : '#FFFFFF'}" stroke="${INK}" stroke-width="2"/>`; });
      whites.forEach((m, i) => { if (m + 1 <= 83 && !T.isWhite(m + 1)) s += `<rect x="${2 + i * W + 15}" y="2" width="14" height="38" fill="${midis.includes(m + 1) ? '#E9B44C' : INK}" stroke="${INK}" stroke-width="2"/>`; });
      whites.forEach((m, i) => { if (midis.includes(m)) s += `<text x="${2 + i * W + W / 2}" y="60" text-anchor="middle" font-size="11" font-weight="700" fill="${INK}">${T.letter(m)}</text>`; });
      s += '</svg>';
      const box = h('div.chord-hint');
      box.innerHTML = s;
      const g1 = midis[1] - midis[0];
      const g2 = midis[2] - midis[1];
      box.appendChild(h('p.small', T.letter(midis[0]) + ' to ' + T.letter(midis[1]) + ': ' + g1 + ' half steps. ' + T.letter(midis[1]) + ' to ' + T.letter(midis[2]) + ': ' + g2 + ' half steps. ',
        h('b', g1 === 4 ? 'Big gap first, then small: major.' : 'Small gap first, then big: minor.')));
      return box;
    }
    function lineSpaceGuide() {
      // Every note the quiz can ask is on the guide, including middle C below the staff (1.7.0).
      const all = [60, 62, 64, 65, 67, 69, 71, 72, 74, 76, 77];
      return h('div.staff-guide', ed.staff(all.map((m, i) => ({ x: i / (all.length - 1), midi: m })), { width: 460, names: true, aria: 'Guide: middle C on a short line below the staff, then D just under the bottom line; lines are E, G, B, D, F from bottom to top; spaces are F, A, C, E.' }),
        h('p.small', 'Lines from the bottom: E G B D F. Spaces from the bottom: F A C E. Below the staff: middle C sits on its own short line, and D sits just under the bottom line.'));
    }

    // Each quiz type builds its question spec: prompt, what to play, an optional picture that is
    // part of the question, a visual hint, and feedback.
    const QUIZ = {
      meter: (q) => ({ prompt: q.prompt, play: [{ label: 'Play the beat', fn: () => playOnce(meterSource(q)) }], assist: () => meterHint(q),
        explain: (x, ok) => (ok ? 'Yes: it counts in ' + (q.meter === 3 ? 'threes: 1 2 3, 1 2 3.' : 'fours: 1 2 3 4, 1 2 3 4.') : 'Not quite. Find the strong beat and count to the next one.') }),
      homeq: (q) => {
        const prog = (chords) => ({ name: 'quiz', bpm: () => 100, length: () => chords.length, bar: (i) => ({ steps: 4, perBeat: 1, beats: 4, meter: '4/4', meta: { barIndex: i } }),
          events: (b, s) => (s === 0 ? [{ kind: 'chord', inst: 'pad', midis: S.voiceChord(chords[b]), len: 4, vel: 0.9 }, { kind: 'note', inst: 'bass', midi: T.chordRoot(chords[b], 2), len: 4, vel: 0.8 }]
            : [{ kind: 'drum', voice: 'hat', vel: 0.3 }]) });
        const row = (k) => h('div.home-row', h('b', k.toUpperCase()), q[k].map((c, i) => h('span.home-chip' + (c === q.home ? '.home' : '') + (i === 3 ? '.last' : ''), c)));
        return { prompt: 'Key: ' + q.key + '. Which version ends at home?', play: [{ label: 'Play A', fn: () => playOnce(prog(q.a)) }, { label: 'Play B', fn: () => playOnce(prog(q.b)) }],
          assist: () => h('div.home-hint', { role: 'img', 'aria-label': 'Home in ' + q.key + ' is ' + T.CHORDS[q.home].label + '. A: ' + q.a.join(', ') + '. B: ' + q.b.join(', ') + '.' },
            h('p.small', 'The home chord of ' + q.key + ' is ', h('b', q.home), '. Highlighted chords are home; look at the last one.'), row('a'), row('b')),
          explain: (x, ok) => (ok ? 'Yes! It ends on ' + T.CHORDS[q.home].label + ', the home chord of ' + q.key + '.' : 'Not quite. Listen to the very last chord: does it sound finished?') };
      },
      sixes: (q) => {
        const groups = q.meter === '6/8' ? [3, 3] : [2, 2, 2];
        const rows = q.meter === '6/8' ? { kick: [0], snare: [3], hat: [0, 1, 2, 3, 4, 5] } : { kick: [0], snare: [2, 4], hat: [0, 1, 2, 3, 4, 5] };
        return { prompt: 'Six eighth notes per bar. Are they grouped in twos (3/4) or in threes (6/8)?',
          play: [{ label: 'Play the beat', fn: () => playOnce(groupSource(rows, 6, groups, q.meter, () => q.bpm)) }],
          assist: () => h('div', groupDots(rows, 6, groups), h('p.small', q.meter === '6/8' ? 'Two groups of three.' : 'Three groups of two.')),
          explain: (x, ok) => (ok ? 'Yes: ' + (q.meter === '6/8' ? 'two big beats, ONE two three FOUR five six.' : 'three beats, ONE two THREE four FIVE six.') : 'Not quite. Listen for the strong sounds and count the pulses between them.') };
      },
      sound: (q) => ({ prompt: 'Which sound is this?', play: [{ label: 'Play the sound', fn: () => RC.audio.resume().then(() => RC.audio.preview(Object.assign({ vel: 1, len: q.play.inst === 'horn' ? 4 : 2 }, q.play), 0.6)) }],
        assist: () => soundHint(q), explain: (x, ok) => (ok ? 'Yes! ' + SOUND_WORDS[q.answer] : 'Not quite. Listen to how it starts, how long it lasts and how bright it is.') }),
      mix: (q) => ({ prompt: q.prompt, play: [{ label: 'Play A', fn: () => playOnce(mixSource(q, 'a')) }, { label: 'Play B', fn: () => playOnce(mixSource(q, 'b')) }],
        assist: () => mixHint(q), explain: (x, ok) => (ok ? 'Yes! ' + (q.type === 'dyn' ? 'Louder is a dynamics change.' : 'More layers at once make a thicker texture.') : 'Not quite. Play both again and compare.') }),
      contour: (q) => ({ prompt: 'Where does this melody go?', play: [{ label: 'Play the melody', fn: () => playNotes(q.notes) }],
        assist: () => staffOf(q.notes, false, 'The melody on a staff'),
        explain: (x, ok) => (ok ? 'Yes! Follow the notes on the staff: higher notes sit higher.' : 'Not quite. Listen to the first and last notes, then the middle.') }),
      notename: (q) => ({ prompt: 'What is the name of this note?', show: () => staffOf([q.midi], false, 'One note on the staff'),
        play: [{ label: 'Hear it', fn: () => playNotes([q.midi]) }], assist: lineSpaceGuide,
        explain: (x, ok) => (ok ? 'Yes, that is ' + q.answer + '.' : 'Not quite. Count lines and spaces up from the bottom line, which is E.') }),
      highlow: (q) => ({ prompt: 'Is the second note higher, lower, or the same?', play: [{ label: 'Play both notes', fn: () => playNotes(q.notes, 0.7) }],
        assist: () => staffOf(q.notes, false, 'The two notes on a staff'),
        explain: (x, ok) => (ok ? 'Yes!' : 'Not quite. Play them again and hum along.') }),
      stepleap: (q) => ({ prompt: 'Is this a step or a leap?', show: () => staffOf(q.notes, false, 'Two notes on the staff'),
        play: [{ label: 'Hear them', fn: () => playNotes(q.notes, 0.6) }], assist: () => staffOf(q.notes, true, 'The two notes with their names'),
        explain: (x, ok) => (ok ? (q.answer === 'step' ? 'Yes: next letter, next line or space.' : 'Yes: it skips over at least one letter.') : 'Not quite. Line to the next space (or space to the next line) is a step.') }),
      chordq: (q) => ({ prompt: 'Is this chord major or minor?', play: [{ label: 'Play the chord', fn: () => { if (!RC.audio.ctx) return; RC.audio.resume().then(() => RC.audio.preview({ kind: 'chord', inst: 'pad', midis: S.voiceChord(q.chord), len: 6, vel: 1 }, 0.3)); } }],
        assist: () => chordHint(q), explain: (x, ok) => (ok ? 'Yes! ' + T.CHORDS[q.chord].label + '.' : 'Not quite. Count the half steps in the picture: 4 then 3 is major, 3 then 4 is minor.') }),
      whichrhythm: (q) => {
        const ans = q.options[{ a: 0, b: 1, c: 2 }[q.answer]];
        const steps = A.rhythmSteps(ans);
        const p = A.pattern({ kick: steps, hat: [0, 4, 8, 12] });
        const src = { name: 'quiz', bpm: () => 92, length: () => 2, bar: () => ({ steps: 16, perBeat: 4, beats: 4, meter: '4/4', meta: {} }), events: (b, st) => S.drumEvents(p, st) };
        return { prompt: 'Which bar matches the kick you hear?', show: () => h('div.rhythm-choices', q.options.map((tk, i) => h('div.rhythm-choice', h('b', 'ABC'[i]), rhythmSvg(tk, { width: 300, aria: 'Choice ' + 'ABC'[i] })))),
          play: [{ label: 'Play the rhythm', fn: () => playOnce(src) }], assist: () => dotRow('Kick', steps, 16, 4),
          explain: (x, ok) => (ok ? 'Yes! Each note in that bar lines up with a kick.' : 'Not quite. Count the beats and check where each note starts.') };
      },
      countbeats: (q) => ({ prompt: 'How many beats long is this group of notes and rests?', show: () => rhythmSvg(q.tokens, { width: 300, group: true, aria: 'A group of notes and rests (not a full bar)' }),
        assist: () => h('div', rhythmSvg(q.tokens, { width: 300, group: true, labels: true, aria: 'The same group with the beats of each symbol written underneath' }), h('p.small', 'Add the numbers: half notes 2, quarter notes and rests 1, eighth notes and rests ½.')),
        explain: (x, ok) => (ok ? 'Yes: ' + q.answer + ' beats.' : 'Not quite. Add the beats one symbol at a time.') }),
      tempo: (q) => ({ prompt: 'Which version is faster?', play: [{ label: 'Play A', fn: () => playOnce(tempoSource(q.a)) }, { label: 'Play B', fn: () => playOnce(tempoSource(q.b)) }],
        assist: () => tempoHint(q), explain: (x, ok) => (ok ? 'Yes! ' + Math.max(q.a, q.b) + ' BPM is faster than ' + Math.min(q.a, q.b) + ' BPM.' : 'Not quite. Tap along to each one.') }),
    };
    function quiz() {
      const qs = A.pickQuiz(lv); // a different selection and order each time the level is played
      let at = 0;
      const box = h('div.quiz');
      const progress = h('p.quiz-progress', { 'aria-live': 'polite' });
      work.append(progress, box);
      clear(checkBox);
      function next() {
        clear(box);
        if (at >= qs.length) { progress.textContent = 'All ' + qs.length + ' answered.'; win(); return; }
        progress.textContent = 'Question ' + (at + 1) + ' of ' + qs.length;
        const q = qs[at];
        const spec = Object.assign({ options: lv.options.map(([oid, label]) => ({ id: oid, label })), answer: A.answer(lv, q) }, QUIZ[lv.qtype](q));
        const qq = ed.Question(spec, () => {
          box.appendChild(h('div.row-gap', h('button.btn.primary', { type: 'button', onclick: () => { at++; tr.stop(); next(); } }, at + 1 < qs.length ? 'Next question' : 'Finish')));
        });
        qq.el.dataset.q = q.id;
        if (spec.show) qq.el.querySelector('.q-prompt').after(h('div.q-show', spec.show()));
        const hintBtn = qq.el.querySelector('button[aria-expanded]');
        if (hintBtn) hintBtn.addEventListener('click', () => { if (hintBtn.getAttribute('aria-expanded') === 'true') notePictures(); });
        qq.el.addEventListener('click', () => { if (mutedNow()) mutedEver = true; });
        box.appendChild(qq.el);
      }
      next();
    }

    const n = idx + 1;
    main.append(h('section.arcade.level-screen', { dataset: { level: id }, style: { '--cab': cab.color } },
      h('div.arcade-head',
        h('div', h('p.eyebrow', cab.title + ' · level ' + n + ' of ' + peers.length), h('h2.arcade-title', lv.title)),
        h('div.arcade-actions', h('button.btn', { type: 'button', onclick: () => RC.app.go('arcade') }, '← Arcade'))),
      h('div.teach', h('p', lv.teach),
        lv.ear ? h('p.ear-rule.small', '🎧 Listening level: using "Show me" or playing with sound off still clears it, but only a clear with sound on and no picture hints counts as by ear.') : null,
        h('p.cab-tip.small', portrait(sp.who, 30), h('span', h('b', castName(sp.who) + ': '), sp.tip))),
      h('div.lv-layout', work, h('div.lv-side', checkBox, clearBox))));
    renderClear(null);
    builders[lv.kind]();
    evaluate();
  }

  RC.arcadeUI = {
    show(level) { if (level) showLevel(level); else showArcade(); },
    cabinetArt, arcadeScene, rhythmSvg, JUNO, SPONSOR, junoLine,
  };
})(globalThis.RC || (globalThis.RC = {}));
