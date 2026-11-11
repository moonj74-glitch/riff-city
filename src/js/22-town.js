/* Crate Lane: a walkable block with the investigation "The Song That Came Back".
   Keyboard (arrows/WASD, E or Enter), touch (tap to walk, on-screen pad) and a list of
   nearby things all work; nothing needs dragging, hearing or quick timing. */
(function (RC) {
  'use strict';
  const { h, clear } = RC.ui;
  const art = RC.townArt;
  const K1 = RC.kase;      // first case: The Song That Came Back (state in state.town)
  const K2 = RC.kase2;     // second case: Counting in Five (state in state.case2)
  const tr = RC.transport;
  const NS = 'http://www.w3.org/2000/svg';
  const town = {};

  // ---------- People (all invented) ----------
  const PEOPLE = {
    sam: { name: 'Sam', role: 'Recording engineer and record collector', pos: { x: 334, y: 420 },
      look: Object.assign({}, RC.ui.MENTORS.sam.look, { hold: 'record' }) },
    mo: { name: 'Mo', role: 'Bass player', pos: { x: 1030, y: 612 },
      look: Object.assign({}, RC.ui.MENTORS.mo.look, { hold: 'bass' }) },
    volunteer: { name: 'Archive volunteer', role: 'Neighborhood archive', pos: { x: 832, y: 432 },
      look: { skin: 3, hair: 2, hairColor: 0, topColor: '#E9B44C', accessory: 'glasses', chest: 'lanyard' } },
    'neighbor-bench': { name: 'Neighbor on the bench', role: 'Crate Lane neighbor', pos: { x: 492, y: 606 },
      look: { skin: 4, hair: 1, hairColor: 0, topColor: '#7A4DE0' } },
    'neighbor-lamp': { name: 'Neighbor by the lamp', role: 'Crate Lane neighbor', pos: { x: 652, y: 630 },
      look: { skin: 0, hair: 3, hairColor: 2, topColor: '#12A383' } },
  };

  // ---------- Things to look at or talk to ----------
  const SPOTS = [
    { id: 'window', label: 'Shop window', verb: 'Look at', at: { x: 240, y: 330 }, stand: { x: 300, y: 380 }, hint: 'the shop' },
    { id: 'crate', label: 'Record crate', verb: 'Look in', at: { x: 200, y: 380 }, stand: { x: 200, y: 432 }, card: 'columbia', hint: 'the crate out front of the shop' },
    { id: 'counter', label: 'Shop counter', verb: 'Look at', at: { x: 431, y: 330 }, stand: { x: 431, y: 380 }, card: 'decca', hint: 'the shop counter, through the door' },
    { id: 'sam', label: 'Sam', verb: 'Talk to', at: PEOPLE.sam.pos, stand: { x: 370, y: 440 }, person: 'sam' },
    { id: 'archive-table', label: 'Archive table', verb: 'Look at', at: { x: 710, y: 376 }, stand: { x: 710, y: 422 }, card: 'sun', hint: 'the table at the archive' },
    { id: 'binder', label: 'Archive binder', verb: 'Open', at: { x: 760, y: 290 }, stand: { x: 800, y: 404 }, card: 'smith', hint: 'the binder at the archive' },
    { id: 'volunteer', label: 'Archive volunteer', verb: 'Talk to', at: PEOPLE.volunteer.pos, stand: { x: 862, y: 452 }, person: 'volunteer' },
    { id: 'posters', label: 'Poster wall', verb: 'Look at', at: { x: 935, y: 300 }, stand: { x: 940, y: 384 } },
    { id: 'mo', label: 'Mo at the courtyard stage', verb: 'Talk to', at: { x: 1030, y: 700 }, stand: { x: 1030, y: 704 }, person: 'mo' },
    { id: 'neighbor-bench', label: 'Neighbor on the bench', verb: 'Talk to', at: { x: 492, y: 650 }, stand: { x: 492, y: 660 }, person: 'neighbor-bench' },
    { id: 'neighbor-lamp', label: 'Neighbor by the lamp', verb: 'Talk to', at: PEOPLE['neighbor-lamp'].pos, stand: { x: 690, y: 646 }, person: 'neighbor-lamp' },
  ];
  const SPOT = Object.fromEntries(SPOTS.map((s) => [s.id, s]));
  const NEAR = 92;
  const SPEED = 320;
  const START = { x: 560, y: 760 };

  // ---------- Reactions after the display goes in (authored, short) ----------
  const REACT = {
    sam: { columbia: 'Starting with the 1946 waltz, the earliest of the three. People will see where we begin.',
      sun: 'The trio\'s version up front. Same song, counted in four.', decca: 'Monroe\'s second recording in the spotlight. Three, then four.' },
    mo: { columbia: 'A waltz up front. ONE two three, ONE two three.', sun: 'ONE two three four. That\'s a whole different feel.',
      decca: 'That switch from three into four is my favorite part.' },
    volunteer: { columbia: 'The Columbia card, front and center. Nicely done.', sun: 'July 1954 in the spotlight, with the dates to back it up.',
      decca: 'The Decca card shows the switch. And your statement says exactly what the evidence supports.' },
    'neighbor-bench': { 'three-arrangements': 'One song, three arrangements. Now I want to hear all three.', 'came-back': 'The song that came back. I like that.',
      'earliest-of-three': '"The earliest of these three." Careful wording. I like it.' },
    'neighbor-lamp': { columbia: 'So it started as a slow waltz? I had no idea.', sun: 'I only knew the fast one. Now I know it was the second of these three.',
      decca: 'Monroe recorded it again? I didn\'t know that.' },
  };

  const REACT5 = {
    sam: { istanbul: 'The Istanbul card up front: a rhythm in nine, more than a year before "Take Five."', take5: '"Take Five" in the spotlight. ONE two three, FOUR five.',
      chart: 'The chart card up front: a hit two years after the session.', quartet: 'The four players up front. Good. People should know their names.' },
    mo: { istanbul: 'Nine, as 2, 2, 2, 3. Try clapping it. The long one comes last.', take5: 'Three plus two. My favorite way to count to five.',
      chart: 'A tune in five on the pop chart. That still makes me grin.', quartet: 'Eugene Wright on bass. That card means a lot to me.' },
    volunteer: { istanbul: 'The Istanbul card, front and center, with the dates to back it up.', take5: 'Written by Paul Desmond. Plenty of people get that one wrong.',
      chart: 'No. 25, two years later. Careful with numbers. Nicely done.', quartet: 'Thank you for putting the quartet card where people will read it.' },
    'neighbor-bench': { 'counting-five': 'Counting in five? I tried. I keep landing on four.', 'five-and-a-hit': 'Five beats to a bar, and a hit. I didn\'t know a song could do that.',
      'one-quartet': 'Four players, one quartet. Now I want to learn all four names.' },
    'neighbor-lamp': { istanbul: 'Street musicians in Istanbul, counting in nine. I want to hear that.', take5: 'So the saxophone player wrote it, not Brubeck?',
      chart: 'Two years before it was a hit. Some songs take their time.', quartet: 'They cancelled concerts rather than leave their bass player out. Good for them.' },
  };

  let S = null;   // live screen state, rebuilt on every visit

  // ---------- Helpers ----------
  const st = () => RC.app.state;
  const T = () => st().town;                       // the street, and the first case
  const five = () => Boolean(S && S.caseId === 'five');
  const AK = () => (five() ? K2 : K1);             // the case shown in the notebook
  const CS = () => (five() ? st().case2 : st().town);
  const spotCard = (sp) => (sp.card ? AK().AT[sp.id] : null);
  const canOpenFive = () => K1.isComplete(st().town);
  const fiveOpen = () => canOpenFive() && K2.isOpen(st().case2);
  const save = () => RC.app.save();
  const reduced = () => RC.app.reducedMotion();
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  function blocked(x, y) {
    const b = art.bounds;
    if (x < b.x1 || x > b.x2 || y < b.y1 || y > b.y2) return true;
    const r = 12;
    return art.obstacles.some(([ox, oy, w, hh]) => x > ox - r && x < ox + w + r && y > oy - 4 && y < oy + hh + 4);
  }
  // ---------- Path-finding (1.7.0) ----------
  // A walking grid over the street; routes go around the crate, benches, stage and planters
  // instead of getting stuck and jumping to the destination.
  const CELL = 16;
  let GRID = null;
  function grid() {
    if (GRID) return GRID;
    const cols = Math.ceil(1200 / CELL);
    const rows = Math.ceil(800 / CELL);
    const free = new Uint8Array(cols * rows);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) free[r * cols + c] = blocked(c * CELL + CELL / 2, r * CELL + CELL / 2) ? 0 : 1;
    GRID = { cols, rows, free };
    return GRID;
  }
  const cellOf = (p) => ({ c: Math.max(0, Math.min(grid().cols - 1, Math.floor(p.x / CELL))), r: Math.max(0, Math.min(grid().rows - 1, Math.floor(p.y / CELL))) });
  const centre = (c, r) => ({ x: c * CELL + CELL / 2, y: r * CELL + CELL / 2 });
  function nearestFree(p) {
    const g = grid();
    const s0 = cellOf(p);
    for (let rad = 0; rad < 30; rad++) {
      let best = null;
      for (let dr = -rad; dr <= rad; dr++) for (let dc = -rad; dc <= rad; dc++) {
        if (Math.max(Math.abs(dr), Math.abs(dc)) !== rad) continue;
        const c = s0.c + dc; const r = s0.r + dr;
        if (c < 0 || r < 0 || c >= g.cols || r >= g.rows || !g.free[r * g.cols + c]) continue;
        const q = centre(c, r);
        if (!best || dist(q, p) < dist(best, p)) best = q;
      }
      if (best) return best;
    }
    return null;
  }
  // Clear straight line between two points (sampled every 4 units).
  function clear2(a, b) {
    const n = Math.ceil(dist(a, b) / 4);
    for (let i = 1; i <= n; i++) if (blocked(a.x + (b.x - a.x) * i / n, a.y + (b.y - a.y) * i / n)) return false;
    return true;
  }
  // Waypoints from `from` to `to` (A* on the grid, 8 directions, no corner cutting, then
  // shortened to the fewest straight legs). Null when there is no way there.
  function findPath(from, to) {
    const goal = blocked(to.x, to.y) ? nearestFree(to) : to;
    if (!goal) return null;
    if (clear2(from, goal)) return [goal];
    const g = grid();
    const start = blocked(from.x, from.y) ? nearestFree(from) : from;
    if (!start) return null;
    // A goal in a gap narrower than a grid cell is reached from the nearest open cell that can
    // see it, with one straight last step.
    let approach = goal;
    const gc = cellOf(goal);
    if (!g.free[gc.r * g.cols + gc.c]) {
      approach = null;
      for (let rad = 1; rad < 20 && !approach; rad++) {
        for (let dr = -rad; dr <= rad; dr++) for (let dc = -rad; dc <= rad; dc++) {
          if (Math.max(Math.abs(dr), Math.abs(dc)) !== rad) continue;
          const c = gc.c + dc; const r = gc.r + dr;
          if (c < 0 || r < 0 || c >= g.cols || r >= g.rows || !g.free[r * g.cols + c]) continue;
          const q = centre(c, r);
          if (clear2(q, goal) && (!approach || dist(q, goal) < dist(approach, goal))) approach = q;
        }
      }
      if (!approach) return null;
    }
    const s0 = cellOf(start); const g0 = cellOf(approach);
    const idx = (c, r) => r * g.cols + c;
    const N = g.cols * g.rows;
    const cost = new Float32Array(N).fill(Infinity);
    const prev = new Int32Array(N).fill(-1);
    const shut = new Uint8Array(N);
    const open = [idx(s0.c, s0.r)];
    cost[open[0]] = 0;
    const hScore = (i) => Math.hypot((i % g.cols) - g0.c, Math.floor(i / g.cols) - g0.r);
    const target = idx(g0.c, g0.r);
    let found = false;
    while (open.length) {
      let bi = 0;
      for (let k = 1; k < open.length; k++) if (cost[open[k]] + hScore(open[k]) < cost[open[bi]] + hScore(open[bi])) bi = k;
      const cur = open.splice(bi, 1)[0];
      if (cur === target) { found = true; break; }
      shut[cur] = 1;
      const cc = cur % g.cols; const cr = Math.floor(cur / g.cols);
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
        if (!dr && !dc) continue;
        const c = cc + dc; const r = cr + dr;
        if (c < 0 || r < 0 || c >= g.cols || r >= g.rows) continue;
        const ni = idx(c, r);
        if (shut[ni] || !g.free[ni]) continue;
        if (dr && dc && (!g.free[idx(cc + dc, cr)] || !g.free[idx(cc, cr + dr)])) continue;
        const nc = cost[cur] + (dr && dc ? Math.SQRT2 : 1);
        if (nc < cost[ni]) { cost[ni] = nc; prev[ni] = cur; if (!open.includes(ni)) open.push(ni); }
      }
    }
    if (!found) return null;
    const cells = [];
    for (let i = target; i !== -1; i = prev[i]) cells.unshift(centre(i % g.cols, Math.floor(i / g.cols)));
    cells[cells.length - 1] = approach;
    if (approach !== goal) cells.push(goal);
    // Keep only the corners: from each point, jump to the farthest one in plain sight.
    const out = [];
    let at = from;
    let k = 0;
    while (k < cells.length) {
      let far = k;
      for (let j = cells.length - 1; j > k; j--) if (clear2(at, cells[j])) { far = j; break; }
      out.push(cells[far]);
      at = cells[far];
      k = far + 1;
    }
    return out;
  }
  // Walk along a route to `dest`; `then` runs on arrival.
  function route(dest, then) {
    const pts = findPath(S.pos, dest) || [Object.assign({}, dest)];
    S.target = pts.shift();
    S.path = pts;
    S.onArrive = then || null;
    S.stuck = 0;
    S.replans = 0;
    S.dest = Object.assign({}, dest);
  }

  function el(tag, attrs) {
    const n = document.createElementNS(NS, tag);
    Object.entries(attrs || {}).forEach(([k, v]) => n.setAttribute(k, v));
    return n;
  }
  function announce(text) {
    if (!S) return;
    S.live.textContent = '';
    setTimeout(() => { if (S) S.live.textContent = text; }, 30);
  }

  // ---------- Screen ----------
  town.show = () => {
    const t = T();
    const main = document.getElementById('main');
    clear(main);
    S = { pos: Object.assign({}, START), target: null, onArrive: null, keys: new Set(), dir: { x: 0, y: 0 }, facing: 1,
      walking: false, cam: 0, raf: 0, last: 0, nearIds: '', stuck: 0, bubbles: {}, notebookTab: 'evidence', panel: null, caseId: 'blue' };
    if (fiveOpen()) S.caseId = 'five';

    const svg = el('svg', { viewBox: '0 0 1200 800', class: 'town-svg', role: 'img', 'aria-label': 'Crate Lane: a record shop, a neighborhood archive with a poster wall, and a courtyard stage.' });
    svg.innerHTML = art.defs() + art.world() + '<g id="depth"></g><g id="markers"></g><g id="bubbles"></g><g id="sfx"></g>';
    svg.querySelector('#poster-thumbs').innerHTML = art.posterThumbs();
    S.svg = svg;
    S.depth = svg.querySelector('#depth');
    S.markers = svg.querySelector('#markers');
    // Hopping "! ? …" markers live in an HTML layer over the street, so their animation runs on
    // the GPU without repainting the street drawing (1.7.0; it was most of the paint work).
    S.overlay = h('div.town-overlay', { 'aria-hidden': 'true' });
    S.bubbleLayer = svg.querySelector('#bubbles');
    S.sfx = svg.querySelector('#sfx');
    // Props and actors share one layer, sorted by their feet so people walk behind and in front.
    S.sortables = art.props().map((p) => { const g = el('g', { class: 'prop' }); g.innerHTML = p.svg; g._y = p.y; return g; });
    S.actors = {};
    Object.entries(PEOPLE).forEach(([id, p]) => {
      const g = el('g', { class: 'actor', 'data-person': id, transform: `translate(${p.pos.x} ${p.pos.y}) scale(0.7)`, style: `--idle-delay:${(-(p.pos.x % 7) * 0.4).toFixed(1)}s` });
      g.innerHTML = art.comicFigure(p.look);
      g._y = p.pos.y;
      S.actors[id] = g;
      S.sortables.push(g);
    });
    const a = st().avatar;
    const me = el('g', { class: 'actor me', transform: `translate(${S.pos.x} ${S.pos.y}) scale(0.7)` });
    me.innerHTML = art.comicFigure({ skin: a.skin, hair: a.hair, hairColor: a.hairColor, top: a.top, accessory: a.accessory });
    me._y = S.pos.y;
    S.me = me;
    S.sortables.push(me);
    sortDepth(true);
    // Invisible tap targets on everything you can use.
    SPOTS.forEach((sp) => {
      const hit = el('circle', { cx: sp.at.x, cy: sp.at.y - (sp.person && sp.id !== 'mo' ? 58 : 0), r: sp.person ? 54 : 52, fill: 'transparent', class: 'hit', 'data-spot': sp.id });
      S.markers.appendChild(hit);
    });
    drawMarkers();
    drawWindow();

    S.live = h('p.sr', { 'aria-live': 'polite' });
    S.caption = h('div.town-caption', { hidden: true });
    S.panelHost = h('div.town-panel-host');
    const pad = h('div.dpad', { 'aria-label': 'Walk' },
      ['up', 'left', 'right', 'down'].map((d) => h('button.dpad-btn.d-' + d, { type: 'button', 'aria-label': 'Walk ' + d, dataset: { dir: d } }, { up: '▲', down: '▼', left: '◀', right: '▶' }[d])));
    S.actionBtn = h('button.btn.primary.town-action', { type: 'button', disabled: true }, 'Look or talk');
    S.world = h('div.town-world', { tabindex: '0', role: 'group', 'aria-label': 'Crate Lane street', 'aria-describedby': 'town-help' },
      svg, S.overlay, S.caption, pad, S.actionBtn, S.panelHost);
    S.nearList = h('ul.near-list');
    S.goList = h('ul.go-list');
    S.progress = h('div.case-progress');
    S.notebook = h('section.notebook', { 'aria-label': 'Notebook', hidden: true });
    const nbBtn = h('button.btn.nb-toggle', { type: 'button', 'aria-expanded': 'false' }, '📓 Notebook');
    S.nbBtn = nbBtn;
    nbBtn.addEventListener('click', () => toggleNotebook());
    const side = h('aside.town-side',
      h('div.side-block', h('h3', 'Nearby'), S.nearList, h('p.small.muted', { id: 'town-help' }, 'Arrow keys or W A S D walk. E or Enter looks or talks. Or tap where to go. The list below walks you anywhere.')),
      h('div.side-block', h('h3', 'The case'), S.progress),
      h('div.side-block', h('h3', 'Go to'), S.goList));
    S.eyebrow = h('p.eyebrow', 'Crate Lane · ' + AK().TITLE);
    main.append(h('section.town', { dataset: { complete: K1.isComplete(t) ? 'yes' : 'no', complete2: K2.isComplete(st().case2) ? 'yes' : 'no', case: S.caseId } },
      h('div.town-head',
        h('div', S.eyebrow, h('h2', { tabindex: '-1' }, 'Crate Lane')),
        h('div.row-gap', nbBtn, h('button.btn', { type: 'button', onclick: () => RC.app.go('map') }, '← Map'))),
      h('div.town-grid', h('div.town-main', S.world, S.live), h('div.town-col', S.notebook, side))));

    renderGoList();
    renderProgress();
    bindInput();
    if (!t.arrived) {
      showCaption('Welcome to Crate Lane. Walk around, look at things and talk to people. Anything you inspect goes into your notebook.');
      t.arrived = true;
      save();
    }
    S.last = performance.now();
    S.raf = requestAnimationFrame(frame);
    RC.runner.own(() => {
      cancelAnimationFrame(S && S.raf);
      if (S && S.onKeyDoc) document.removeEventListener('keydown', S.onKeyDoc);
      if (S && S.onResize) window.removeEventListener('resize', S.onResize);
      if (S && S.ro) S.ro.disconnect();
      stopDemo();
      S = null;
    });
    updateCamera(true);
    updateNear(true);
  };

  function showCaption(text) {
    clear(S.caption);
    S.caption.hidden = false;
    S.caption.append(h('p', text), h('button.icon-btn', { type: 'button', 'aria-label': 'Close message', onclick: () => { S.caption.hidden = true; S.world.focus(); } }, '✕'));
    announce(text);
  }

  // ---------- Drawing ----------
  function sortDepth(force) {
    const list = S.sortables.slice().sort((a, b) => a._y - b._y);
    const cur = Array.from(S.depth.children);
    if (!force && list.every((n, i) => cur[i] === n)) return;
    list.forEach((n) => S.depth.appendChild(n));
  }
  function drawMarkers() {
    const t = T();
    clear(S.overlay);
    const mark = (x, y, text, cls) => {
      S.overlay.appendChild(h('span.marker.' + cls, { style: { left: (x / 12).toFixed(3) + '%', top: (y / 8).toFixed(3) + '%' } }, h('i', text)));
    };
    const cs = CS();
    if (!t.noticed) mark(240, 196, '?', 'm-q');
    SPOTS.filter((sp) => spotCard(sp) && !cs.evidence.includes(spotCard(sp))).forEach((sp) => mark(sp.at.x, sp.at.y - 40, '!', 'm-ev'));
    if (samHasNews()) mark(PEOPLE.sam.pos.x, PEOPLE.sam.pos.y - 136, '…', 'm-talk');
  }
  // Sam has something new to say: the first meeting, or the second window idea.
  function samHasNews() {
    if (five()) return !st().case2.talked.includes('sam');
    return !T().talked.includes('sam') || (canOpenFive() && !st().case2.opened);
  }
  // The shop window shows one display: the second case's while it is "shown", else the first.
  const fiveShown = () => Boolean(st().case2.shown && st().case2.installed);
  function drawWindow() {
    const g = S.svg.querySelector('#window-display');
    g.innerHTML = fiveShown() ? art.windowDisplay2(st().case2.installed) : art.windowDisplay(T().installed);
    S.svg.classList.toggle('installed', Boolean(T().installed || fiveShown()));
  }
  function switchCase(id) {
    if (id === 'five' && !fiveOpen()) return;
    S.caseId = id;
    S.pick = null;
    S.eyebrow.textContent = 'Crate Lane · ' + AK().TITLE;
    S.svg.closest('.town').dataset.case = id;
    drawMarkers();
    renderGoList();
    renderProgress();
    if (S.notebook && !S.notebook.hidden) renderNotebook();
    showReactionsNear(nearSpots());
    announce('Case: ' + AK().TITLE);
  }
  function frame(now) {
    if (!S) return;
    const dt = Math.min(0.05, (now - S.last) / 1000);
    S.last = now;
    let vx = S.dir.x;
    let vy = S.dir.y;
    let remain = Infinity;   // never step past a waypoint (no wobbling around it on slow frames)
    if (!vx && !vy && S.target) {
      const dx = S.target.x - S.pos.x;
      const dy = S.target.y - S.pos.y;
      const d = Math.hypot(dx, dy);
      if (d < 6) {
        if (S.path && S.path.length) { S.target = S.path.shift(); S.stuck = 0; } else arrive();
      }
      if (S.target) {
        const ex = S.target.x - S.pos.x;
        const ey = S.target.y - S.pos.y;
        const e = Math.hypot(ex, ey);
        if (e >= 1) { vx = ex / e; vy = ey / e; remain = e; }
      }
    } else if (vx || vy) {
      const d = Math.hypot(vx, vy);
      vx /= d; vy /= d;
      S.target = null; S.onArrive = null; S.path = [];
    }
    const moving = Boolean(vx || vy);
    if (moving) {
      const step = Math.min(SPEED * dt, remain);
      let nx = S.pos.x + vx * step;
      let ny = S.pos.y + vy * step;
      if (blocked(nx, ny)) {
        if (!blocked(nx, S.pos.y)) ny = S.pos.y;
        else if (!blocked(S.pos.x, ny)) nx = S.pos.x;
        else { nx = S.pos.x; ny = S.pos.y; }
      }
      const progressed = Math.hypot(nx - S.pos.x, ny - S.pos.y) > step * 0.2;
      if (S.target) {
        S.stuck = progressed ? 0 : S.stuck + dt;
        if (S.stuck > 0.35) {
          // Blocked on the way: plan the route again from here. Only if that keeps failing, and
          // something is waiting at the end, step straight to the destination (a last resort).
          S.stuck = 0;
          S.replans = (S.replans || 0) + 1;
          if (S.replans <= 2 && S.dest) {
            const pts = findPath(S.pos, S.dest);
            if (pts) { S.target = pts.shift(); S.path = pts; }
          } else if (S.onArrive) { S.pos = Object.assign({}, S.dest || S.target); S.path = []; S.snaps = (S.snaps || 0) + 1; arrive(); } else { S.target = null; S.path = []; }
        }
      }
      if (vx) S.facing = vx < 0 ? -1 : 1;
      S.pos.x = nx; S.pos.y = ny;
      placeMe();
      updateNear();
      updateCamera(false);
    }
    if (moving !== S.walking) { S.walking = moving; S.me.classList.toggle('walking', moving && !reduced()); }
    S.raf = requestAnimationFrame(frame);
  }
  function placeMe() {
    S.me.setAttribute('transform', `translate(${S.pos.x.toFixed(1)} ${S.pos.y.toFixed(1)}) scale(${0.7 * S.facing} 0.7)`);
    S.me._y = S.pos.y;
    sortDepth(false);
  }
  function arrive() {
    const fn = S.onArrive;
    S.target = null;
    S.onArrive = null;
    placeMe();
    updateNear();
    updateCamera(false);
    if (fn) fn();
  }
  // A fixed camera on wide screens; on narrow screens it pans only to keep you in view.
  // 1.7.0: the whole street is drawn once at full width and the camera slides it with a GPU
  // transform. Changing the viewBox every frame made the browser lay out and repaint the whole
  // street each frame (the slowest part of walking on a phone). The box size is measured only
  // when it changes, not every frame.
  function measureBox() {
    const r = S.world.getBoundingClientRect();
    S.box = { w: r.width, h: r.height };
    if (S.overlay) S.overlay.style.setProperty('--s', String(Math.min(r.width / 1200, r.height / 800) || 0.6));
  }
  function updateCamera(snap) {
    if (!S.box || snap) measureBox();
    const box = S.box;
    const vw = box.w && box.h ? Math.min(1200, Math.max(420, 800 * box.w / box.h)) : 1200;
    if (vw >= 1199) {
      if (S.cam !== 0 || S.panning !== false) {
        S.cam = 0; S.panning = false;
        [S.svg, S.overlay].forEach((n) => { n.classList.remove('panning'); n.style.width = ''; n.style.height = ''; n.style.top = ''; n.style.transform = ''; });
      }
      return;
    }
    const lo = S.cam + vw * 0.3;
    const hi = S.cam + vw * 0.7;
    let want = S.cam;
    if (S.pos.x < lo) want = S.pos.x - vw * 0.3;
    if (S.pos.x > hi) want = S.pos.x - vw * 0.7;
    if (snap) want = S.pos.x - vw / 2;
    want = Math.max(0, Math.min(1200 - vw, want));
    const cam = snap || reduced() ? want : S.cam + (want - S.cam) * 0.25;
    const scale = Math.min(box.h / 800, box.w / vw);
    S.overlay.style.setProperty('--s', String(scale));   // markers match the panning street's scale
    const size = (1200 * scale).toFixed(1) + 'px';
    if (!S.panning || S.svg.style.width !== size) {
      S.panning = true;
      [S.svg, S.overlay].forEach((n) => {
        n.classList.add('panning');
        n.style.width = size;
        n.style.height = (800 * scale).toFixed(1) + 'px';
        n.style.top = ((box.h - 800 * scale) / 2).toFixed(1) + 'px';
      });
    }
    if (Math.abs(cam - S.cam) < 0.05 && !snap && S.svg.style.transform) return;
    S.cam = cam;
    const tf = `translate3d(${(-S.cam * scale).toFixed(1)}px, 0, 0)`;
    S.svg.style.transform = tf;
    S.overlay.style.transform = tf;
  }

  // ---------- Nearby and Go to ----------
  function nearSpots() {
    return SPOTS.map((sp) => ({ sp, d: Math.min(dist(S.pos, sp.stand), dist(S.pos, sp.at) - 30) })).filter((x) => x.d <= NEAR).sort((a, b) => a.d - b.d).map((x) => x.sp);
  }
  function updateNear(force) {
    const near = nearSpots();
    const ids = near.map((s) => s.id).join(',');
    if (!force && ids === S.nearIds) return;
    S.nearIds = ids;
    clear(S.nearList);
    if (!near.length) S.nearList.appendChild(h('li.muted.small', 'Nothing close by. Walk toward something.'));
    near.forEach((sp) => S.nearList.appendChild(h('li', h('button.btn.small.near-btn', { type: 'button', dataset: { spot: sp.id }, onclick: () => use(sp.id) }, sp.verb + ' ' + sp.label))));
    S.actionBtn.disabled = !near.length;
    S.actionBtn.textContent = near.length ? near[0].verb + ' ' + near[0].label : 'Look or talk';
    if (near.length) announce('Nearby: ' + near.map((s) => s.label).join(', '));
    showReactionsNear(near);
    // Only the nearest person sways (any motion in the street drawing repaints all of it).
    const who = (near.find((sp) => sp.person) || {}).person;
    Object.entries(S.actors).forEach(([id, g]) => g.classList.toggle('near', id === who));
  }
  function renderGoList() {
    const cs = CS();
    clear(S.goList);
    SPOTS.forEach((sp) => {
      const card = spotCard(sp);
      const fresh = (card && !cs.evidence.includes(card)) || (sp.person === 'sam' && samHasNews()) ||
        (sp.person && sp.person !== 'sam' && !cs.talked.includes(sp.person) && ['mo', 'volunteer'].includes(sp.person));
      S.goList.appendChild(h('li', h('button.go-btn', { type: 'button', dataset: { go: sp.id }, onclick: () => goTo(sp.id, true) },
        sp.label, fresh ? h('span.new-tag', 'new') : null)));
    });
  }
  function goTo(id, andUse) {
    const sp = SPOT[id];
    if (reduced()) { S.target = null; S.path = []; S.onArrive = andUse ? () => use(id) : null; S.pos = Object.assign({}, sp.stand); arrive(); return; }
    route(sp.stand, andUse ? () => use(id) : null);
  }

  // ---------- Input ----------
  function bindInput() {
    const keyDir = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0], W: [0, -1], S: [0, 1], A: [-1, 0], D: [1, 0] };
    const recompute = () => {
      if (!S) return;
      let x = 0; let y = 0;
      S.keys.forEach((k) => { const v = keyDir[k] || S.padDirs && S.padDirs[k]; if (v) { x += v[0]; y += v[1]; } });
      S.dir = { x, y };
    };
    S.recompute = recompute;
    S.world.addEventListener('keydown', (e) => {
      if (!S || S.panel) return;
      if (keyDir[e.key]) { e.preventDefault(); S.keys.add(e.key); recompute(); return; }
      if ((e.key === 'e' || e.key === 'E' || e.key === 'Enter' || e.key === ' ') && e.target === S.world) {
        e.preventDefault();
        const n = nearSpots()[0];
        if (n) use(n.id);
      }
    });
    // The street can lose focus after the screen is closed (S is cleared then): ignore that.
    S.world.addEventListener('keyup', (e) => { if (S && keyDir[e.key]) { S.keys.delete(e.key); recompute(); } });
    S.world.addEventListener('blur', () => { if (S) { S.keys.clear(); recompute(); } });
    // Tap or click to walk; tapping something walks there and uses it.
    S.svg.addEventListener('pointerdown', (e) => {
      if (S.panel) return;
      const spotId = e.target && e.target.getAttribute && e.target.getAttribute('data-spot');
      if (spotId) { e.preventDefault(); goTo(spotId, true); return; }
      const pt = S.svg.createSVGPoint();
      pt.x = e.clientX; pt.y = e.clientY;
      const m = S.svg.getScreenCTM();
      if (!m) return;
      const w = pt.matrixTransform(m.inverse());
      route({ x: Math.max(art.bounds.x1, Math.min(art.bounds.x2, w.x)), y: Math.max(art.bounds.y1 + 8, Math.min(art.bounds.y2, w.y)) }, null);
      showTapMark(S.target && S.path.length === 0 ? S.target : (S.path[S.path.length - 1] || S.target));
    });
    // On-screen pad: hold to walk; a keyboard press on a pad button takes one step.
    S.padDirs = { 'pad-up': [0, -1], 'pad-down': [0, 1], 'pad-left': [-1, 0], 'pad-right': [1, 0] };
    S.world.querySelectorAll('.dpad-btn').forEach((b) => {
      const key = 'pad-' + b.dataset.dir;
      const release = () => { if (S) { S.keys.delete(key); recompute(); } };
      let downAt = -1e9;
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); downAt = performance.now(); S.keys.add(key); recompute(); b.setPointerCapture && b.setPointerCapture(e.pointerId); });
      b.addEventListener('pointerup', release);
      b.addEventListener('pointercancel', release);
      b.addEventListener('lostpointercapture', release);
      // Keyboard or screen-reader press (no pointer just now): one step. A touch tap already walked
      // while held; its click (sent with detail 0 by some browsers) must not add a lurch.
      b.addEventListener('click', () => {
        if (!S || performance.now() - downAt < 800) return;
        const v = S.padDirs[key];
        S.target = { x: S.pos.x + v[0] * 60, y: S.pos.y + v[1] * 60 };
        S.onArrive = null; S.path = []; S.dest = null;
      });
    });
    S.actionBtn.addEventListener('click', () => { const n = nearSpots()[0]; if (n) use(n.id); });
    S.onKeyDoc = (e) => {
      if (e.key === 'Escape' && S && S.panel && !document.querySelector('.shade')) { e.preventDefault(); closePanel(); }
    };
    document.addEventListener('keydown', S.onKeyDoc);
    S.onResize = () => { if (S) updateCamera(true); };
    // The street's box also changes when the notebook opens beside it: re-measure then too.
    if (typeof ResizeObserver !== 'undefined') {
      S.ro = new ResizeObserver(() => { if (S) updateCamera(true); });
      S.ro.observe(S.world);
    }
    window.addEventListener('resize', S.onResize, { passive: true });
  }

  // ---------- Using things ----------
  function use(id) {
    const sp = SPOT[id];
    if (spotCard(sp)) { inspect(spotCard(sp)); return; }
    if (sp.person) { talk(sp.person); return; }
    if (id === 'window') { lookWindow(); return; }
    if (id === 'posters') openPosters();
  }

  // Inspecting a card keeps it in the notebook automatically.
  function inspect(cardId) {
    const t = CS();
    const K = AK();
    const isNew = !t.evidence.includes(cardId);
    if (isNew) { t.evidence.push(cardId); RC.app.saveNow(); }
    drawMarkers();
    renderGoList();
    renderProgress();
    if (S.notebook && !S.notebook.hidden) renderNotebook();
    const card = cardView(cardId);
    RC.ui.dialog({ title: K.cardTitle(cardId), wide: true,
      body: h('div', card, h('p.saved-note', { role: 'status' }, isNew ? '✓ Added to your notebook (' + t.evidence.length + ' of 4).' : 'Already in your notebook.')),
      actions: [h('button.btn', { type: 'button', onclick: () => RC.ui.closeDialog() }, 'Back to the street'),
        h('button.btn.primary', { type: 'button', onclick: () => { RC.ui.closeDialog(); openNotebook(t.evidence.length === 4 ? 'timeline' : 'evidence'); } }, 'Open notebook')],
      onClose: () => { if (S) S.world.focus(); } });
  }

  // A recording or source card, as readable text with original card art.
  function cardView(id) {
    if (five()) return cardView5(id);
    const c = K1.CARDS[id];
    if (c.kind === 'source') {
      return h('article.ev-card.source', { dataset: { card: id } },
        h('p.ev-kind', 'Source'), h('h3', c.title), h('p.ev-by', c.author + ' · ' + c.publisher),
        h('h4', 'What the essay says'), h('ul', c.says.map((x) => h('li', x))),
        h('ul.ev-links', c.links.map((l) => h('li', h('a', { href: l.url, target: '_blank', rel: 'noopener noreferrer' }, l.text)))),
        h('p.small.muted', 'The essay is a real source. Riff City quotes only what it says; the card design is original.'));
    }
    return h('article.ev-card.rec.c-' + id, { dataset: { card: id } },
      h('div.ev-art', { 'aria-hidden': 'true' }, h('span.ev-disc'), h('span.ev-lab', c.label)),
      h('div.ev-text',
        h('p.ev-kind', 'Recording card'),
        h('h3', '"' + c.title + '"'),
        h('p.ev-by', c.artist),
        h('dl.ev-facts', h('dt', 'Label'), h('dd', c.label), h('dt', 'Recorded'), h('dd', c.recorded), h('dt', 'Counted'), h('dd', c.countText)),
        h('ul', c.notes.map((x) => h('li', x))),
        h('p.small.muted', 'Source: Richard D. Smith\'s essay for the Library of Congress National Recording Registry. Card art is original, not label artwork.')));
  }
  function cardView5(id) {
    const c = K2.CARDS[id];
    const pic = h('div.ev-art', { 'aria-hidden': 'true' });
    pic.innerHTML = art.card5(id);
    return h('article.ev-card.rec.five.c-' + id, { dataset: { card: id } }, pic,
      h('div.ev-text',
        h('p.ev-kind', K2.KIND_LABEL[c.kind]),
        h('h3', c.kind === 'recording' ? '"' + c.title + '"' : c.title),
        h('p.ev-by', c.by),
        h('dl.ev-facts', c.facts.map(([k, v]) => [h('dt', k), h('dd', v)]).flat()),
        h('ul', c.notes.map((x) => h('li', x))),
        c.differ ? h('p.ev-differ', c.differ) : null,
        h('ul.ev-links', c.refs.map((r) => RC.REFS[r]).filter(Boolean).map((r) => h('li', h('a', { href: r.url, target: '_blank', rel: 'noopener noreferrer' }, r.title), ' · ', r.pub))),
        h('p.small.muted', 'Source: ' + c.source + ' Card art is original, not album or label artwork.')));
  }

  function lookWindow() {
    const t = T();
    const first = !t.noticed;
    t.noticed = true;
    save();
    drawMarkers();
    const c2 = st().case2;
    const shown5 = fiveShown();
    const label = shown5 ? 'The shop window display: ' + K2.HEADLINES[c2.installed.headline].text
      : t.installed ? 'The shop window display: ' + K1.HEADLINES[t.installed.headline].text : 'An empty shop window with a sign: New display soon. One song, many forms?';
    const pic = RC.ui.svg(`<svg viewBox="0 0 244 110" class="window-big" role="img" aria-label="${RC.ui.esc(label)}">${shown5 ? art.windowDisplay2(c2.installed) : art.windowDisplay(t.installed)}</svg>`);
    let text;
    if (shown5) text = 'Your Counting in Five display is in the window. Headline: "' + K2.HEADLINES[c2.installed.headline].text + '". Featured: ' + K2.CARDS[c2.installed.featured].short + '. Both cases stay solved; either display can go back in the window from the notebook.';
    else if (t.installed) text = 'Your display is in the window. Headline: "' + K1.HEADLINES[t.installed.headline].text + '". Featured: ' + K1.CARDS[t.installed.featured].short + '. You can change it any time; the case stays solved.' +
      (c2.opened && !K2.isComplete(c2) ? ' Sam\'s next window will be about "Take Five."' : '');
    else text = 'An empty window with a sign: "New display soon. One song, many forms?" ' + (first ? 'Someone is planning a display about how one song came back in different forms.' : 'Sam is planning the display.');
    const body = h('div', pic, h('p', text));
    RC.ui.dialog({ title: 'Shop window', wide: true, body,
      actions: [
        t.installed ? h('button.btn', { type: 'button', onclick: () => { RC.ui.closeDialog(); if (shown5) switchCase('five'); else if (five()) switchCase('blue'); openNotebook('window'); } }, 'Change the display') : null,
        !t.talked.includes('sam') ? h('button.btn.primary', { type: 'button', onclick: () => { RC.ui.closeDialog(); goTo('sam', true); } }, 'Ask Sam about it') : null,
        h('button.btn', { type: 'button', onclick: () => RC.ui.closeDialog() }, 'Back to the street')].filter(Boolean),
      onClose: () => { if (S) S.world.focus(); } });
  }

  // ---------- Conversations ----------
  function where(missing) {
    return missing.map((id) => AK().hint(id));
  }
  function lines(id) {
    if (five()) return lines5(id);
    const t = T();
    const K = K1;
    const C = K1.IDS;
    const done = K.isComplete(t);
    const missing = C.CARDS.filter((c) => !t.evidence.includes(c));
    const met = t.talked.includes(id);
    const feat = t.installed && t.installed.featured;
    if (id === 'sam') {
      if (done && !st().case2.opened) {
        return { say: [REACT.sam[feat], 'People keep stopping at the window. So I have an idea for the next one, if you want to help again.'],
          choices: [['What\'s the next window?', openFive], ['Change this display', () => { closePanel(); openNotebook('window'); }], ['Later', closePanel]] };
      }
      if (done) return { say: [REACT.sam[feat], 'The display is yours. Rearrange it whenever you like.'], choices: [['Change the display', () => { closePanel(); openNotebook('window'); }], ['Back to "Take Five"', () => { closePanel(); switchCase('five'); }], ['See you', closePanel]] };
      if (!met) {
        return { say: ['Hi! I\'m Sam. Most days I\'m the engineer at Echo Studio, but I also collect records, and tonight this shop window is my project.',
          'It\'s about one song from my collection: "Blue Moon of Kentucky." It was recorded in different forms, and it kept coming back.',
          'I want the story in the window to be right. Can you help me work out how the song changed, and in what order?'],
        choices: [['Where should I start?', () => say('sam', ['Two recording cards are here at the shop: one in the crate out front and one on the counter, through the door. The archive across the lane has the third card, plus an essay we can quote.', 'Whatever you look at goes into your notebook.'], [['Thanks, I\'ll look around', closePanel]])],
          ['I\'ll look around', closePanel]] };
      }
      if (missing.length) return { say: ['You\'ve found ' + t.evidence.length + ' of 4 so far.', 'Still to find: ' + RC.util.listJoin(where(missing)) + '.'], choices: [['Open notebook', () => { closePanel(); openNotebook('evidence'); }], ['On it', closePanel]] };
      return { say: ['You\'ve got all four. In your notebook: put the three recordings in recorded order, back up one statement with evidence, then pick a headline and a card to feature.', 'No rush. Check the cards as often as you like.'],
        choices: [['Open notebook', () => { closePanel(); openNotebook(K.checkTimeline(t).right ? 'statement' : 'timeline'); }], ['Okay', closePanel]] };
    }
    if (id === 'mo') {
      const intro = met ? [] : ['Hey, I\'m Mo. I play bass.'];
      const react = done ? [REACT.mo[feat]] : [];
      return { say: intro.concat(react, ['Want to hear the difference between counting in three and counting in four? It\'s a tune I made up, not the old recordings.', 'You don\'t need it for the window. It\'s just for fun.']),
        choices: [['Play the demonstration', () => { closePanel(); openDemo(); }], ['Maybe later', closePanel]] };
    }
    if (id === 'volunteer') {
      if (!done) {
        return { say: met ? ['The trio\'s card is on the table, and the essay is in the binder. Take your time.']
          : ['Welcome to the neighborhood archive. I volunteer here. We keep copies of articles and notes about recordings that anyone can look at.',
            'If you\'re helping Sam: the card on the table is about the trio\'s 1954 recording, and the binder has an essay from the Library of Congress you can quote.'],
        choices: [['Thanks', closePanel]] };
      }
      const found = t.observed.includes('moon-record');
      return { say: [REACT.volunteer[feat]].concat(found ? ['And you found the moon that is really a record. Our poster artist will be thrilled.']
        : ['Want a puzzle? The posters on this wall are Riff City community posters. We made them up for neighborhood events, so they aren\'t historical evidence.',
          'Our poster artist hides a doodle in each one. Can you find the moon that is really a record?']),
      choices: found ? [['Look at the posters again', () => { closePanel(); openPosters(); }], ['Bye', closePanel]] : [['Look at the posters', () => { closePanel(); openPosters(); }], ['Later', closePanel]] };
    }
    if (id === 'neighbor-bench') {
      return { say: [done ? REACT['neighbor-bench'][t.installed.headline] : 'That shop window has been empty all week. I wonder what Sam is putting in it.'], choices: [['Bye', closePanel]] };
    }
    return { say: [done ? REACT['neighbor-lamp'][feat] : 'I love that shop. Sam always has some record to tell you about.'], choices: [['Bye', closePanel]] };
  }
  function talk(id) {
    const cs = CS();
    const ln = lines(id);
    if (['sam', 'mo', 'volunteer'].includes(id) && !cs.talked.includes(id)) { cs.talked.push(id); if (id === 'sam') T().noticed = true; save(); drawMarkers(); renderGoList(); }
    say(id, ln.say, ln.choices);
  }

  // ---------- The second case: Counting in Five ----------
  function openFive() {
    const c2 = st().case2;
    if (!canOpenFive()) return;
    c2.opened = true;
    if (!c2.talked.includes('sam')) c2.talked.push('sam');
    RC.app.saveNow();
    switchCase('five');
    say('sam', ['This one is about a record that counts in five: "Take Five," by the Dave Brubeck Quartet. Most songs you know count in four. This one goes ONE two three, FOUR five.',
      'I want the window to get it right: what came before it, when it was recorded, when it became a hit, and who played on it.',
      'Four cards again, in the same places: two here at the shop, two at the archive. Your first display stays solved.'],
    [['Thanks, I\'ll look around', closePanel], ['Open notebook', () => { closePanel(); openNotebook('evidence'); }]]);
  }
  function lines5(id) {
    const cs = st().case2;
    const done = K2.isComplete(cs);
    const missing = K2.IDS.CARDS.filter((c) => !cs.evidence.includes(c));
    const met = cs.talked.includes(id);
    const feat = cs.installed && cs.installed.featured;
    const nb = (tab) => () => { closePanel(); openNotebook(tab); };
    if (id === 'sam') {
      if (done) return { say: [REACT5.sam[feat], 'Both windows are yours now. Put either one back in the window from your notebook.'], choices: [['Change the display', nb('window')], ['Back to the first case', () => { closePanel(); switchCase('blue'); }], ['See you', closePanel]] };
      if (missing.length) return { say: ['You\'ve found ' + cs.evidence.length + ' of 4 so far.', 'Still to find: ' + RC.util.listJoin(where(missing)) + '.'], choices: [['Open notebook', nb('evidence')], ['On it', closePanel]] };
      return { say: ['All four. Same as last time: the timeline, one statement with evidence, then a headline and a card to feature.', 'This timeline is not only recordings. It is about when things happened.'],
        choices: [['Open notebook', nb(K2.checkTimeline(cs).right ? 'statement' : 'timeline')], ['Okay', closePanel]] };
    }
    if (id === 'mo') {
      const intro = done ? [REACT5.mo[feat]] : [];
      return { say: intro.concat(['Want to hear counting in five? And counting in nine, grouped the way the Istanbul card says: 2, 2, 2, 3.', 'It\'s my own groove, not the record. Just for fun.']),
        choices: [['Play the demonstration', () => { closePanel(); openDemo5(); }], ['Maybe later', closePanel]] };
    }
    if (id === 'volunteer') {
      if (done) return { say: [REACT5.volunteer[feat]], choices: [['Thanks', closePanel]] };
      return { say: met ? ['The Istanbul card is on the table, and the quartet card is in the binder. Take your time.']
        : ['Sam told me about the new window. I pulled two cards for you.',
          'The one on the table is about Brubeck\'s 1958 tour. The one in the binder is about the quartet. Part of it is hard history: concerts cancelled because of who was in the band. Read it carefully.'],
      choices: [['Thanks', closePanel]] };
    }
    if (id === 'neighbor-bench') return { say: [done ? REACT5['neighbor-bench'][cs.installed.headline] : 'Sam says the next window counts in five. I can barely count in four.'], choices: [['Bye', closePanel]] };
    return { say: [done ? REACT5['neighbor-lamp'][feat] : 'A new window already? Sam never sits still.'], choices: [['Bye', closePanel]] };
  }
  // The conversation panel sits inside the street view (a sheet on phones).
  // People turn toward you when you talk to them, and you turn toward them (1.7.0).
  function faceEachOther(id) {
    const p = PEOPLE[id];
    const g = S.actors[id];
    if (!p || !g) return;
    const toMe = S.pos.x < p.pos.x ? -1 : 1;
    g.setAttribute('transform', `translate(${p.pos.x} ${p.pos.y}) scale(${0.7 * toMe} 0.7)`);
    S.facing = -toMe;
    placeMe();
    Object.values(S.actors).forEach((a) => a.classList.toggle('talking', a === g));
  }
  function say(id, text, choices) {
    const p = PEOPLE[id];
    faceEachOther(id);
    clear(S.panelHost);
    const face = RC.ui.svg(`<svg viewBox="-34 -170 68 80" class="talk-face" aria-hidden="true">${art.comicFigure(p.look)}</svg>`);
    const btns = choices.map(([label, fn]) => h('button.btn', { type: 'button', onclick: fn }, label));
    const panel = h('div.talk-panel', { role: 'dialog', 'aria-modal': 'false', 'aria-label': 'Talking with ' + p.name },
      h('div.talk-who', face, h('div', h('p.talk-name', p.name), h('p.talk-role', p.role))),
      h('div.talk-text', text.map((x) => h('p', x))),
      h('div.row-gap.talk-choices', btns));
    S.panelHost.appendChild(panel);
    S.panel = panel;
    S.bubbleLayer.innerHTML = '';
    S.keys.clear();
    S.recompute();
    announce(p.name + ': ' + text.join(' '));
    (btns[0] || panel).focus();
  }
  function closePanel() {
    if (!S) return;
    Object.values(S.actors).forEach((a) => a.classList.remove('talking'));
    clear(S.panelHost);
    S.panel = null;
    showReactionsNear(nearSpots());
    S.world.focus();
  }

  // ---------- Reactions in the street after the display goes in ----------
  function showReactionsNear(near) {
    const t = CS();
    S.bubbleLayer.innerHTML = '';
    if (!AK().isComplete(t) || S.panel) return;
    const person = near.find((sp) => sp.person);
    if (!person) return;
    const id = person.person;
    const line = (five() ? REACT5 : REACT)[id][id === 'neighbor-bench' ? t.installed.headline : t.installed.featured];
    const p = PEOPLE[id].pos;
    S.bubbleLayer.innerHTML = art.bubble(p.x, p.y - 124, line);
  }

  // ---------- The case panel ----------
  function renderProgress() {
    const t = CS();
    const K = AK();
    const r = K.readiness(t);
    clear(S.progress);
    if (fiveOpen()) {
      S.progress.append(h('div.case-switch', { role: 'group', 'aria-label': 'Choose a case' },
        [['blue', 'The Song That Came Back'], ['five', 'Counting in Five']].map(([id, label]) => h('button.btn.small', {
          type: 'button', 'aria-pressed': S.caseId === id ? 'true' : 'false', dataset: { case: id }, onclick: () => switchCase(id) },
        label, (id === 'blue' ? K1.isComplete(st().town) : K2.isComplete(st().case2)) ? ' ✓' : ''))));
    }
    if (K.isComplete(t)) {
      S.progress.append(h('p.case-done', '✓ Case solved'), h('p.small', 'Headline: "' + K.HEADLINES[t.installed.headline].text + '"' + (isShown() ? ' (in the window now)' : '')),
        h('button.btn.small', { type: 'button', onclick: () => openNotebook('window') }, 'Change the display'));
      return;
    }
    S.progress.append(h('p.small', 'Evidence found: ' + t.evidence.length + ' of 4'),
      h('ul.mini-check', r.items.map((x) => h('li' + (x.met ? '.met' : ''), h('span.tick', { 'aria-hidden': 'true' }, x.met ? '✓' : '○'), h('span', h('span.sr', x.met ? 'Done: ' : 'To do: '), x.label)))));
  }

  // ---------- Notebook ----------
  function openNotebook(tab) {
    if (tab) S.notebookTab = tab;
    S.notebook.hidden = false;
    S.nbBtn.setAttribute('aria-expanded', 'true');
    document.body.classList.add('nb-open');
    renderNotebook();
    const head = S.notebook.querySelector('h2');
    if (head) head.focus();
  }
  function closeNotebook() {
    S.notebook.hidden = true;
    S.nbBtn.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('nb-open');
    S.world.focus();
  }
  function toggleNotebook() { if (S.notebook.hidden) openNotebook(); else closeNotebook(); }
  const TABS = [['evidence', 'Evidence'], ['timeline', 'Timeline'], ['statement', 'Statement'], ['window', 'Window']];
  // Whether the case in the notebook has its display in the window right now.
  const isShown = () => (five() ? fiveShown() : !fiveShown() && Boolean(T().installed));
  function renderNotebook() {
    const t = CS();
    const nb = S.notebook;
    clear(nb);
    const tabs = h('div.nb-tabs', { role: 'tablist', 'aria-label': 'Notebook pages' }, TABS.map(([id, label]) => h('button.nb-tab', {
      type: 'button', role: 'tab', id: 'nbtab-' + id, 'aria-selected': S.notebookTab === id ? 'true' : 'false', 'aria-controls': 'nb-page',
      onclick: () => { S.notebookTab = id; renderNotebook(); const b = nb.querySelector('#nbtab-' + id); if (b) b.focus(); } },
    label, id === 'evidence' ? ' (' + t.evidence.length + '/4)' : '')));
    const page = h('div.nb-page', { role: 'tabpanel', id: 'nb-page', 'aria-labelledby': 'nbtab-' + S.notebookTab });
    nb.append(h('div.nb-head', h('div', h('h2', { tabindex: '-1' }, 'Notebook'), fiveOpen() ? h('p.small.nb-case', AK().TITLE) : null), h('button.icon-btn', { type: 'button', 'aria-label': 'Close notebook', onclick: closeNotebook }, '✕')), tabs, page);
    ({ evidence: pageEvidence, timeline: pageTimeline, statement: pageStatement, window: pageWindow }[S.notebookTab])(page, t);
  }
  function pageEvidence(page, t) {
    page.append(h('p.small.muted', 'Everything you inspect is kept here. Tap a card to read it again.'));
    const list = h('ul.ev-list');
    const K = AK();
    K.IDS.CARDS.forEach((id) => {
      const got = t.evidence.includes(id);
      const [b, small] = K.chip(id);
      list.appendChild(h('li', got
        ? h('button.ev-chip.c-' + id, { type: 'button', onclick: () => inspect(id) }, h('b', b), h('small', small))
        : h('div.ev-chip.empty', h('b', 'Not found yet'), h('small', 'Look at ' + K.hint(id)))));
    });
    page.append(list);
    if (t.evidence.length === 4) page.append(h('button.btn.primary', { type: 'button', onclick: () => { S.notebookTab = 'timeline'; renderNotebook(); } }, 'Next: the timeline →'));
  }
  function pageTimeline(page, t) {
    const K = AK();
    const lab = (id) => K.chip(id)[0];
    const aria = (id) => lab(id) + ', ' + K.when(id).replace(/^Recorded/, 'recorded');
    const pool = K.TL.filter((id) => t.evidence.includes(id) && !t.timeline.includes(id));
    page.append(h('p.small.muted', K.TEXT.timelineHelp));
    const poolBox = h('div.tl-pool', { role: 'group', 'aria-label': 'Cards to place' }, pool.length ? pool.map((id) => h('button.ev-chip.c-' + id, {
      type: 'button', 'aria-pressed': S.pick === id ? 'true' : 'false',
      onclick: () => { S.pick = S.pick === id ? null : id; renderNotebook(); } }, h('b', lab(id)), h('small', K.when(id))))
      : h('p.small', K.TL.every((id) => t.evidence.includes(id)) ? 'All found cards are on the timeline.' : 'Find more ' + (five() ? 'dated' : 'recording') + ' cards to place them here.'));
    const slots = h('ol.tl-slots', { 'aria-label': 'Timeline, earliest first' }, t.timeline.map((id, i) => h('li', h('button.tl-slot' + (id ? '.filled.c-' + id : ''), {
      type: 'button', 'aria-label': ['First (earliest)', 'Second', 'Third (latest)'][i] + ': ' + (id ? aria(id) : 'empty') + (S.pick ? '. Place ' + lab(S.pick) + ' here' : ''),
      onclick: () => placeOnTimeline(i) },
    h('small', ['1st', '2nd', '3rd'][i]), id ? h('b', lab(id)) : h('b.empty', 'Empty'), id ? h('small', K.chip(id)[1]) : null),
    id ? h('button.btn.small.ghost', { type: 'button', 'aria-label': 'Take ' + lab(id) + ' off the timeline', onclick: () => { t.timeline[i] = null; S.pick = null; save(); renderNotebook(); renderProgress(); } }, 'Take off') : null)));
    const chk = K.checkTimeline(t);
    const fb = h('p.nb-feedback' + (chk.right ? '.ok' : ''), { role: 'status' }, chk.right ? K.TEXT.timelineOk : chk.filled ? '↻ ' + chk.hint : '');
    page.append(poolBox, h('p.tl-axis', { 'aria-hidden': 'true' }, h('span', 'Earliest'), h('span', '→'), h('span', 'Latest')), slots, fb);
    if (chk.right) page.append(h('button.btn.primary', { type: 'button', onclick: () => { S.notebookTab = 'statement'; renderNotebook(); } }, 'Next: the statement →'));
  }
  function placeOnTimeline(i) {
    const t = CS();
    const tl = t.timeline;
    if (S.pick) {
      const from = tl.indexOf(S.pick);
      if (from >= 0) { tl[from] = tl[i]; tl[i] = S.pick; } else { tl[i] = S.pick; }
      S.pick = null;
    } else if (tl[i]) {
      S.pick = tl[i];
    }
    save();
    renderNotebook();
    renderProgress();
    const slot = S.notebook.querySelectorAll('.tl-slot')[i];
    if (slot) slot.focus();
  }
  function pageStatement(page, t) {
    page.append(h('p.small.muted', 'Choose one statement for a small card in the window, then attach the evidence that backs it up. Several statements are accurate.'));
    const K = AK();
    const ids = K.IDS.EXPLANATIONS;
    const radios = h('div.st-list', { role: 'radiogroup', 'aria-label': 'Statements' }, ids.map((id) => h('button.st-opt', {
      type: 'button', role: 'radio', 'aria-checked': t.explanation === id ? 'true' : 'false',
      onclick: () => { t.explanation = id; save(); renderNotebook(); renderProgress(); const b = S.notebook.querySelector('[data-st="' + id + '"]'); if (b) b.focus(); },
      dataset: { st: id } }, K.EXPLANATIONS[id].text)));
    const attach = h('div.at-list', { role: 'group', 'aria-label': 'Attach evidence' }, t.evidence.length ? t.evidence.map((id) => h('button.ev-chip.c-' + id, {
      type: 'button', 'aria-pressed': t.attached.includes(id) ? 'true' : 'false', dataset: { at: id },
      onclick: () => { const k = t.attached.indexOf(id); if (k >= 0) t.attached.splice(k, 1); else t.attached.push(id); save(); renderNotebook(); renderProgress(); const b = S.notebook.querySelector('[data-at="' + id + '"]'); if (b) b.focus(); } },
    h('b', (t.attached.includes(id) ? '📎 ' : '') + K.chip(id)[0]), h('small', K.chip(id)[1])))
      : h('p.small', 'Inspect some evidence first.'));
    const chk = K.checkExplanation(t);
    const fb = h('p.nb-feedback' + (chk.ok ? '.ok' : ''), { role: 'status' }, t.explanation ? (chk.ok ? '✓ Backed up by your evidence.' : '↻ ' + chk.hint) : '');
    page.append(radios, h('h3', 'Attach evidence'), attach, fb);
    if (chk.ok) page.append(h('button.btn.primary', { type: 'button', onclick: () => { S.notebookTab = 'window'; renderNotebook(); } }, 'Next: the window →'));
  }
  function pageWindow(page, t) {
    const K = AK();
    const done = K.isComplete(t);
    page.append(h('p.small.muted', done ? 'The case is solved. Change the headline or the featured card whenever you like.' : K.TEXT.featureHelp));
    const heads = h('div.st-list', { role: 'radiogroup', 'aria-label': 'Headline' }, K.IDS.HEADLINES.map((id) => h('button.st-opt', {
      type: 'button', role: 'radio', 'aria-checked': t.headline === id ? 'true' : 'false', dataset: { hl: id },
      onclick: () => { t.headline = id; save(); renderNotebook(); renderProgress(); const b = S.notebook.querySelector('[data-hl="' + id + '"]'); if (b) b.focus(); } }, K.HEADLINES[id].text)));
    const hl = K.checkHeadline(t.headline);
    const feats = h('div.at-list', { role: 'radiogroup', 'aria-label': 'Featured card' }, K.FEATURABLE.map((id) => h('button.ev-chip.c-' + id, {
      type: 'button', role: 'radio', 'aria-checked': t.featured === id ? 'true' : 'false', disabled: t.evidence.includes(id) ? undefined : true, dataset: { ft: id },
      onclick: () => { t.featured = id; save(); renderNotebook(); renderProgress(); const b = S.notebook.querySelector('[data-ft="' + id + '"]'); if (b) b.focus(); } },
    h('b', K.chip(id)[0]), h('small', t.evidence.includes(id) ? K.chip(id)[1] : 'Not found yet'))));
    const r = K.readiness(t);
    const draw = five() ? art.windowDisplay2 : art.windowDisplay;
    const preview = r.ready ? RC.ui.svg(`<svg viewBox="0 0 244 110" class="window-big" role="img" aria-label="${RC.ui.esc('Preview: ' + K.HEADLINES[t.headline].text + ', featuring ' + K.CARDS[t.featured].short)}">${draw({ headline: t.headline, featured: t.featured, explanation: t.explanation })}</svg>`) : null;
    const same = t.installed && t.installed.headline === t.headline && t.installed.featured === t.featured && t.installed.explanation === t.explanation;
    const showing = same && isShown();
    const installBtn = h('button.btn.primary.big', { type: 'button', disabled: r.ready && !showing ? undefined : true, onclick: installDisplay },
      done ? (showing ? 'This is in the window now' : same ? 'Put it back in the window' : 'Update the window') : 'Put it in the window');
    page.append(h('h3', 'Headline'), heads,
      t.headline ? h('p.nb-feedback' + (hl.ok ? '.ok' : ''), { role: 'status' }, hl.ok ? '✓ Accurate.' : '↻ ' + hl.hint) : null,
      h('h3', 'Featured card'), feats,
      h('h3', 'Ready?'), RC.ed.checklist(r.items),
      preview ? h('div.preview-box', h('p.small.muted', 'Preview'), preview) : null,
      installBtn);
  }
  function installDisplay() {
    const t = CS();
    const K = AK();
    const wasDone = K.isComplete(t);
    if (!K.install(t, Date.now())) { renderNotebook(); return; }
    if (!five()) st().case2.shown = false;   // the first display goes back in the window
    RC.app.saveNow();
    drawWindow();
    renderProgress();
    renderNotebook();
    S.svg.closest('.town').dataset[five() ? 'complete2' : 'complete'] = 'yes';
    pop('NEW DISPLAY!', 240, 190);
    announce('The display is in the shop window.');
    if (!wasDone) {
      closeNotebook();
      if (five()) celebrate5(); else celebrate();
    } else RC.ui.toast('The window display was updated.');
    updateNear(true);
  }
  function pop(text, x, y) {
    if (reduced()) return;
    S.sfx.innerHTML = `<g class="pow" transform="translate(${x} ${y})" aria-hidden="true"><path d="M0 -58 L14 -24 L50 -38 L30 -6 L62 12 L24 18 L32 54 L4 30 L-20 60 L-22 22 L-60 26 L-32 0 L-56 -32 L-18 -22Z" fill="#FFE8A8" stroke="#1B1838" stroke-width="4"/><text y="8" text-anchor="middle" class="t-sign" font-size="17" fill="#C8463A">${RC.ui.esc(text)}</text></g>`;
    setTimeout(() => { if (S) S.sfx.innerHTML = ''; }, 2400);
  }
  function celebrate() {
    const t = T();
    const K = K1;
    RC.ui.dialog({ title: 'Case solved: The Song That Came Back', wide: true,
      body: h('div.case-summary',
        h('p', 'Your display is in the window of Crate Lane Records, and the neighbors are already talking about it.'),
        h('h3', 'What you showed'),
        h('ul', h('li', 'Three recordings of "Blue Moon of Kentucky" in recorded order: Columbia (September 16, 1946), Sun (July 1954) and Decca (September 4, 1954).'),
          h('li', 'Your statement: ' + K.EXPLANATIONS[t.installed.explanation].text),
          h('li', 'Your headline: "' + K.HEADLINES[t.installed.headline].text + '", featuring ' + K.CARDS[t.installed.featured].short + '.')),
        h('h3', 'Things to try'),
        h('ul', h('li', 'Change the display whenever you like. The case stays solved.'),
          h('li', 'Ask Mo to play counting in three and counting in four.'),
          h('li', 'Ask the archive volunteer about the poster wall.'))),
      actions: [h('button.btn.primary', { type: 'button', onclick: () => RC.ui.closeDialog() }, 'Back to the street')],
      onClose: () => { if (S) S.world.focus(); } });
    confetti();
  }
  function celebrate5() {
    const c = st().case2;
    RC.ui.dialog({ title: 'Case solved: Counting in Five', wide: true,
      body: h('div.case-summary',
        h('p', 'Your "Take Five" display is in the window of Crate Lane Records. Sam has already counted it out loud twice.'),
        h('p', 'New look unlocked: ', h('strong', '5/4 pin'), '. Change it from the map.'),
        h('h3', 'What you showed'),
        h('ul', h('li', 'Three dated cards in time order: the rhythm in nine Brubeck heard in Istanbul (March 1958), "Take Five" recorded (July 1, 1959), and the hit single (October 1961).'),
          h('li', 'Your statement: ' + K2.EXPLANATIONS[c.installed.explanation].text),
          h('li', 'Your headline: "' + K2.HEADLINES[c.installed.headline].text + '", featuring ' + K2.CARDS[c.installed.featured].short + '.')),
        h('h3', 'Things to try'),
        h('ul', h('li', 'Ask Mo to play counting in five and counting in nine.'),
          h('li', 'Switch cases in your notebook to put either display in the window.'),
          h('li', 'In the Riff Arcade, the Meter Mixer has more ways to count.'))),
      actions: [h('button.btn.primary', { type: 'button', onclick: () => RC.ui.closeDialog() }, 'Back to the street')],
      onClose: () => { if (S) S.world.focus(); } });
    confetti();
  }
  function confetti() {
    if (!reduced()) {
      const colors = ['#E4577F', '#2E56E8', '#E9B44C', '#12A383', '#7A4DE0'];
      const burst = h('div.confetti', { 'aria-hidden': 'true' }, RC.util.range(30).map((i) => h('i', { style: {
        left: (Math.random() * 100).toFixed(1) + '%', background: colors[i % colors.length], animationDelay: (Math.random() * 0.5).toFixed(2) + 's' } })));
      document.body.appendChild(burst);
      setTimeout(() => burst.remove(), 3400);
    }
  }

  // ---------- Mo's demonstration: an original tune counted in three, then in four ----------
  const TUNE = [64, 67, 69, 67, 64, 62, 60, 62];
  const demoSource = (mode) => {
    const three = { steps: 3, perBeat: 1, beats: 3, meter: '3/4', meta: { section: 'In three' } };
    const four = { steps: 8, perBeat: 2, beats: 4, meter: '4/4', meta: { section: 'In four' } };
    const plan = { three: ['3', '3', '3', '3'], four: ['4', '4', '4', '4'], both: ['3', '3', '3', '3', '4', '4', '4', '4'] }[mode];
    // In three: E (2 beats) G | A (2) G | E D C | D (3). In four: E G A G | E D C D, twice.
    const bars3 = [[[64, 2], [67, 1]], [[69, 2], [67, 1]], [[64, 1], [62, 1], [60, 1]], [[62, 3]]];
    const chords3 = ['C', 'F', 'C', 'G'];
    const chords4 = ['C', 'G', 'C', 'G'];
    return {
      name: 'demo',
      bpm: () => 116,
      length: () => plan.length,
      bar: (i) => Object.assign({}, plan[i] === '3' ? three : four, { meta: { section: plan[i] === '3' ? 'In three' : 'In four', idx: i } }),
      events: (b, s) => {
        const out = [];
        if (plan[b] === '3') {
          const k = plan.slice(0, b + 1).filter((x) => x === '3').length - 1;
          const bar = bars3[k % 4];
          let pos = 0;
          bar.forEach(([m, len]) => { if (pos === s) out.push({ kind: 'note', inst: 'keys', midi: m, len, vel: 0.9 }); pos += len; });
          if (s === 0) out.push({ kind: 'note', inst: 'pluck', midi: RC.theory.chordRoot(chords3[k % 4], 2), len: 1, vel: 0.9 });
          else out.push({ kind: 'chord', inst: 'stab', midis: RC.sources.voiceChord(chords3[k % 4]), len: 1, vel: 0.65 });
          out.push({ kind: 'drum', voice: 'shaker', vel: s === 0 ? 0.5 : 0.28 });
        } else {
          const k = plan.slice(0, b + 1).filter((x) => x === '4').length - 1;
          if (s % 2 === 0) {
            const note = TUNE[(k % 2) * 4 + s / 2];
            out.push({ kind: 'note', inst: 'keys', midi: note, len: 2, vel: 0.85 });
          }
          if (s === 0 || s === 4) out.push({ kind: 'drum', voice: 'kick', vel: 0.9 }, { kind: 'note', inst: 'bass', midi: RC.theory.chordRoot(chords4[k % 4], 2), len: 3, vel: 0.85 });
          if (s === 2 || s === 6) out.push({ kind: 'drum', voice: 'snare', vel: 0.75 });
          out.push({ kind: 'drum', voice: 'hat', vel: s % 2 ? 0.25 : 0.38, pan: -0.2 });
        }
        return out;
      },
    };
  };
  let demoOff = null;
  function stopDemo() {
    if (tr.source && tr.source.name === 'demo') tr.stop();
    if (demoOff) { demoOff(); demoOff = null; }
  }
  function openDemo() {
    const t = T();
    const lights = h('div.count-lights', { 'aria-hidden': 'true' });
    const now = h('p.demo-now', { role: 'status' }, 'Choose a version to play.');
    const drawLights = (beats, lit) => {
      clear(lights);
      for (let i = 0; i < beats; i++) lights.appendChild(h('span' + (i === 0 ? '.one' : '') + (i === lit ? '.lit' : ''), i === 0 ? 'ONE' : ['two', 'three', 'four'][i - 1]));
    };
    drawLights(3, -1);
    const mk = (mode, label) => {
      const src = demoSource(mode);
      const b = RC.ed.playButton(() => src, { label, loop: false, onPlay: () => { t.demoHeard = true; save(); } });
      return b;
    };
    const b3 = mk('three', 'In three');
    const b4 = mk('four', 'In four');
    const b34 = mk('both', 'Three, then four');
    demoOff = RC.bus.on('step', (it) => {
      if (!it.src || it.src.name !== 'demo' || it.info.meta.kind) return;
      const beats = it.info.beats;
      if (it.step % it.info.perBeat !== 0) return;
      const beat = it.step / it.info.perBeat;
      drawLights(beats, beat);
      now.textContent = 'Now: ' + it.info.meta.section + ' (' + ['ONE', 'two', 'three', 'four'].slice(0, beats).map((w, i) => (i === beat ? w.toUpperCase() : w.toLowerCase())).join(' ') + ')';
    });
    RC.ui.dialog({ title: 'Counting in three and four', wide: true,
      body: h('div.demo',
        h('p.demo-badge', 'Original demonstration—not the historical recording.'),
        h('div.row-gap', b3, b4, b34),
        lights, now,
        h('h3', 'What to listen for'),
        h('p', 'In three, the strong beat comes every three beats: ONE two three, ONE two three, like a waltz. In four, it comes every four: ONE two three four.'),
        h('p', 'Mo\'s tune keeps the same notes in both versions. Only the count and the feel change. The Decca card describes a recording that starts in three and then changes into four, and "Three, then four" does the same with Mo\'s tune.'),
        h('p.small.muted', 'Sound is optional. The lights and words above show the count while it plays.')),
      actions: [h('button.btn', { type: 'button', onclick: () => RC.ui.closeDialog() }, 'Done')],
      onClose: () => { stopDemo(); [b3, b4, b34].forEach((b) => b._dispose && b._dispose()); if (S) S.world.focus(); } });
  }
  town.demoSource = demoSource;

  // ---------- Mo's second demonstration: an original groove counted in five, then in nine ----------
  const GROUPS = { five: [3, 2], nine: [2, 2, 2, 3] };
  const WORDS = { five: ['ONE', 'two', 'three', 'FOUR', 'five'], nine: ['ONE', 'two', 'THREE', 'four', 'FIVE', 'six', 'SEVEN', 'eight', 'nine'] };
  const starts = (g) => g.reduce((a, n) => a.concat([a.length ? a[a.length - 1] + g[a.length - 1] : 0]), []).slice(0, g.length);
  const demo5Source = (mode) => {
    const plan = { five: ['five', 'five', 'five', 'five'], nine: ['nine', 'nine', 'nine', 'nine'], both: ['five', 'five', 'five', 'five', 'nine', 'nine', 'nine', 'nine'] }[mode];
    const CH = { five: [['C', 'F'], ['C', 'G']], nine: [['C', 'C', 'F', 'G'], ['Am', 'Am', 'F', 'G']] };
    return {
      name: 'demo',
      bpm: () => 132,
      length: () => plan.length,
      bar: (i) => {
        const k = plan[i];
        return { steps: k === 'five' ? 5 : 9, perBeat: k === 'five' ? 1 : 2, beats: k === 'five' ? 5 : 9, meter: k === 'five' ? '5/4' : '9/8',
          meta: { section: k === 'five' ? 'In five' : 'In nine', kind: k, idx: i } };
      },
      events: (b, s) => {
        const k = plan[b];
        const g = GROUPS[k];
        const st0 = starts(g);
        const gi = st0.indexOf(s);
        const n = plan.slice(0, b + 1).filter((x) => x === k).length - 1;
        const out = [];
        if (gi >= 0) {
          const chord = CH[k][n % 2][gi];
          out.push({ kind: 'drum', voice: 'kick', vel: gi === 0 ? 0.95 : 0.75 },
            { kind: 'note', inst: 'bass', midi: RC.theory.chordRoot(chord, 2), len: g[gi], vel: 0.85 },
            { kind: 'chord', inst: 'stab', midis: RC.sources.voiceChord(chord), len: 1, vel: gi === 0 ? 0.7 : 0.55 });
          if (k === 'five' && gi === 1) out.push({ kind: 'drum', voice: 'snare', vel: 0.6 });
        }
        out.push({ kind: 'drum', voice: k === 'five' ? 'hat' : 'shaker', vel: gi >= 0 ? 0.45 : 0.26, pan: -0.2 });
        return out;
      },
    };
  };
  function openDemo5() {
    const c2 = st().case2;
    const lights = h('div.count-lights.groups', { 'aria-hidden': 'true' });
    const now = h('p.demo-now', { role: 'status' }, 'Choose a version to play.');
    const drawLights = (kind, lit) => {
      clear(lights);
      const st0 = starts(GROUPS[kind]);
      // Numbers, so nine fit in one row on a phone; the strong beat of each group is marked.
      WORDS[kind].forEach((w, i) => lights.appendChild(h('span' + (st0.includes(i) ? '.one' : '') + (st0.includes(i) && i ? '.gap' : '') + (i === lit ? '.lit' : ''), String(i + 1))));
    };
    drawLights('five', -1);
    const mk = (mode, label) => RC.ed.playButton(() => demo5Source(mode), { label, loop: false, onPlay: () => { c2.demoHeard = true; save(); } });
    const b5 = mk('five', 'In five');
    const b9 = mk('nine', 'In nine');
    const b59 = mk('both', 'Five, then nine');
    demoOff = RC.bus.on('step', (it) => {
      if (!it.src || it.src.name !== 'demo' || !it.info.meta.kind) return;
      const kind = it.info.meta.kind;
      drawLights(kind, it.step);
      now.textContent = 'Now: ' + it.info.meta.section + ' (' + WORDS[kind].map((w, i) => (i === it.step ? '[' + w + ']' : w)).join(' ') + ')';
    });
    RC.ui.dialog({ title: 'Counting in five and nine', wide: true,
      body: h('div.demo',
        h('p.demo-badge', 'Original demonstration—not the historical recording.'),
        h('div.row-gap', b5, b9, b59),
        lights, now,
        h('h3', 'What to listen for'),
        h('p', 'In five, Mo\'s groove leans on ONE and FOUR: ONE two three, FOUR five. That is three plus two. The Take Five card says the record is felt that way too.'),
        h('p', 'In nine, the strong beats are ONE, THREE, FIVE and SEVEN: 2 + 2 + 2 + 3, so the last group is a little longer. That is how the Istanbul card groups the rhythm Brubeck heard.'),
        h('p', 'Both are built from twos and threes, like the rhythms you met at Rhythm Junction.'),
        h('p.small.muted', 'Sound is optional. The lights and words above show the count while it plays.')),
      actions: [h('button.btn', { type: 'button', onclick: () => RC.ui.closeDialog() }, 'Done')],
      onClose: () => { stopDemo(); [b5, b9, b59].forEach((b) => b._dispose && b._dispose()); if (S) S.world.focus(); } });
  }
  town.demo5Source = demo5Source;

  // ---------- Poster wall: spot the made-up doodles ----------
  function openPosters() {
    const t = T();
    const msg = h('p.nb-feedback', { role: 'status' });
    const box = h('div.posters');
    const draw = () => {
      clear(box);
      art.POSTERS.forEach((p) => {
        const got = t.observed.includes(p.detail);
        const holder = h('figure.poster', { dataset: { poster: p.id } });
        holder.innerHTML = art.poster(p, { found: t.observed });
        holder.querySelectorAll('[data-detail]').forEach((n) => n.addEventListener('click', () => spot(p)));
        holder.appendChild(h('figcaption', h('button.btn.small', { type: 'button', 'aria-pressed': got ? 'true' : 'false', onclick: () => spot(p) }, got ? '✓ ' + p.detailLabel : 'Look closely at the ' + p.title.toLowerCase() + ' poster')));
        box.appendChild(holder);
      });
    };
    const spot = (p) => {
      const isNew = !t.observed.includes(p.detail);
      if (isNew) { t.observed.push(p.detail); RC.app.saveNow(); }
      msg.textContent = p.detail === 'moon-record'
        ? 'You found it: the moon on the Rooftop Festival poster is drawn as a record.' + (isNew ? ' New look unlocked: Record pin. Change your look from the map.' : '')
        : 'Nice find: ' + p.detailLabel.charAt(0).toLowerCase() + p.detailLabel.slice(1) + '.';
      draw();
    };
    draw();
    RC.ui.dialog({ title: 'Poster wall', wide: true,
      body: h('div', h('p.demo-badge', 'Made-up Riff City posters — not historical evidence'),
        h('p', K1.isComplete(t) ? 'The volunteer\'s puzzle: find the moon that is really a record. Each poster hides a doodle.' : 'Community posters for Riff City events. Each one hides a little doodle.'),
        box, msg),
      actions: [h('button.btn', { type: 'button', onclick: () => RC.ui.closeDialog() }, 'Back to the street')],
      onClose: () => { if (S) S.world.focus(); } });
  }

  // A small ring where you tapped, so you can see where you are walking to.
  function showTapMark(p) {
    if (!p || !S) return;
    const old = S.markers.querySelector('.tap-mark');
    if (old) old.remove();
    const g = el('g', { class: 'tap-mark', transform: `translate(${p.x.toFixed(0)} ${p.y.toFixed(0)})`, 'aria-hidden': 'true' });
    g.innerHTML = '<ellipse rx="18" ry="7" fill="none" stroke="#FFE8A8" stroke-width="4"/><ellipse rx="18" ry="7" fill="none" stroke="#1B1838" stroke-width="1.5"/>';
    S.markers.appendChild(g);
    setTimeout(() => g.remove(), reduced() ? 600 : 900);
  }

  town.SPOTS = SPOTS;
  // For tests: where you are, and how often a route had to fall back to stepping across.
  town.debug = () => (S ? { pos: Object.assign({}, S.pos), walking: Boolean(S.target), snaps: S.snaps || 0 } : null);
  town.findPath = (a, b) => findPath(a, b);
  town.isOpen = () => Boolean(S);
  town.caseId = () => (S ? S.caseId : null);
  town.switchCase = (id) => { if (S) switchCase(id); };
  town.goTo = (id) => goTo(id, true);
  RC.town = town;
})(globalThis.RC || (globalThis.RC = {}));
