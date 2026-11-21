/* DOM helpers, dialogs, toasts, characters and scene art. */
(function (RC) {
  'use strict';
  const ui = {};

  // h('button.primary', {onclick, 'aria-label': ...}, 'text', child, [children])
  ui.h = function h(sel, attrs, ...kids) {
    const m = /^([a-z0-9]+)?((?:[.#][\w-]+)*)$/i.exec(sel || 'div');
    const el = document.createElement((m && m[1]) || 'div');
    if (m && m[2]) m[2].replace(/([.#])([\w-]+)/g, (_, t, n) => { if (t === '.') el.classList.add(n); else el.id = n; });
    if (attrs && (typeof attrs !== 'object' || attrs instanceof Node || Array.isArray(attrs))) { kids.unshift(attrs); attrs = null; }
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        if (v === undefined || v === null || v === false) continue;
        if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
        else if (k === 'class') String(v).split(/\s+/).filter(Boolean).forEach((c) => el.classList.add(c));
        else if (k === 'html') el.innerHTML = v;
        else if (k === 'text') el.textContent = v;
        else if (k === 'style' && typeof v === 'object') {
          for (const [prop, val] of Object.entries(v)) {
            if (prop.startsWith('--')) el.style.setProperty(prop, val); else el.style[prop] = val;
          }
        }
        else if (k === 'dataset') Object.assign(el.dataset, v);
        else if (k in el && typeof v !== 'string' && k !== 'list') el[k] = v;
        else el.setAttribute(k, v === true ? '' : String(v));
      }
    }
    const add = (k) => {
      if (k === null || k === undefined || k === false) return;
      if (Array.isArray(k)) k.forEach(add);
      else el.appendChild(k instanceof Node ? k : document.createTextNode(String(k)));
    };
    kids.forEach(add);
    return el;
  };
  const h = ui.h;
  ui.clear = (el) => { while (el.firstChild) el.removeChild(el.firstChild); return el; };
  ui.svg = (markup) => { const t = document.createElement('template'); t.innerHTML = markup.trim(); return t.content.firstElementChild; };
  ui.esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // Tiny inline markup for dialogue: **bold** only.
  ui.rich = (text) => {
    const span = h('span');
    String(text).split(/(\*\*[^*]+\*\*)/).forEach((part) => {
      if (/^\*\*[^*]+\*\*$/.test(part)) span.appendChild(h('strong', part.slice(2, -2)));
      else if (part) span.appendChild(document.createTextNode(part));
    });
    return span;
  };

  // ---------- Toasts ----------
  ui.toast = (msg, kind) => {
    const box = document.getElementById('rc-toasts');
    if (!box) return;
    const t = h('div.toast' + (kind ? '.' + kind : ''), { role: 'status' }, msg);
    box.appendChild(t);
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 400); }, 3200);
  };

  // ---------- Dialogs (built in the page; the frame blocks alert/confirm) ----------
  let openDialog = null;
  ui.dialog = ({ title, body, actions, wide, onClose }) => {
    ui.closeDialog();
    const prevFocus = document.activeElement;
    const titleId = 'dlg-title-' + Date.now();
    const panel = h('div.dialog' + (wide ? '.wide' : ''), { role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': titleId },
      h('div.dialog-head', h('h2', { id: titleId }, title),
        h('button.icon-btn', { 'aria-label': 'Close', onclick: () => ui.closeDialog() }, '✕')),
      h('div.dialog-body', body),
      actions && actions.length ? h('div.dialog-actions', actions) : null);
    const shade = h('div.shade', { onclick: (e) => { if (e.target === shade) ui.closeDialog(); } }, panel);
    const onKey = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); ui.closeDialog(); }
      if (e.key === 'Tab') {
        const f = panel.querySelectorAll('button:not([disabled]), [href], input:not([disabled]), textarea, select, [tabindex]:not([tabindex="-1"])');
        if (!f.length) return;
        const first = f[0];
        const last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', onKey, true);
    document.body.appendChild(shade);
    openDialog = { shade, onKey, prevFocus, onClose };
    const focusable = panel.querySelector('.dialog-body button, .dialog-body input, .dialog-actions button');
    (focusable || panel.querySelector('.icon-btn')).focus();
    return panel;
  };
  ui.closeDialog = () => {
    if (!openDialog) return;
    const d = openDialog;
    openDialog = null;
    document.removeEventListener('keydown', d.onKey, true);
    d.shade.remove();
    if (d.onClose) d.onClose();
    if (d.prevFocus && d.prevFocus.focus && document.contains(d.prevFocus)) d.prevFocus.focus();
  };
  ui.confirm = ({ title, body, yes, no, danger }) => new Promise((resolve) => {
    let answered = false;
    const finish = (v) => { if (answered) return; answered = true; ui.closeDialog(); resolve(v); };
    ui.dialog({
      title,
      body: typeof body === 'string' ? h('p', body) : body,
      onClose: () => finish(false),
      actions: [
        h('button.btn', { onclick: () => finish(false) }, no || 'Cancel'),
        h('button.btn.' + (danger ? 'danger' : 'primary'), { onclick: () => finish(true) }, yes || 'OK'),
      ],
    });
  });

  // ---------- Characters ----------
  ui.SKIN = ['#F6D3B3', '#E8B48A', '#C98B5E', '#9A6440', '#6B4329'];
  ui.HAIR_COLOR = ['#1F1A24', '#5B3A21', '#B5651D', '#E3B44A', '#E8338A'];
  ui.TOP = ['#2E56E8', '#E8338A', '#12A383', '#FFB81C', '#7A4DE0', '#1B1838'];
  ui.HAIR_STYLES = ['Short', 'Curls', 'Bun', 'Long', 'Shaved'];
  ui.ACCESSORIES = [
    { id: 'none', label: 'None' },
    { id: 'headphones', label: 'Headphones', unlock: 'block' },
    { id: 'shades', label: 'Shades', unlock: 'rooftop' },
    { id: 'beanie', label: 'Beanie', unlock: 'laundromat' },
    { id: 'cap', label: 'Cap', unlock: 'junction' },
    { id: 'star', label: 'Star pin', unlock: 'studio' },
    { id: 'crown', label: 'Festival crown', unlock: 'festival' },
    { id: 'record-pin', label: 'Record pin', unlockTown: 'moon-record' },
    { id: 'five-pin', label: '5/4 pin', unlockCase2: true },
    { id: 'visor', label: 'Arcade visor', unlockArcade: 6 },
    { id: 'gold-phones', label: 'Gold headphones', unlockArcade: 20 },
    { id: 'neon-shades', label: 'Neon shades', unlockArcade: 39 },   // fixed: levels added in 1.8 must not re-lock earned shades
  ];

  const CHEST = ['star', 'record-pin', 'five-pin'];   // pins drawn on the shirt, not the head
  // Returns SVG markup for a character in a 100 x 160 box (feet at y=158).
  ui.figure = (o) => {
    const skin = ui.SKIN[o.skin % ui.SKIN.length];
    const hairC = ui.HAIR_COLOR[o.hairColor % ui.HAIR_COLOR.length];
    const top = o.topColor || ui.TOP[o.top % ui.TOP.length];
    const pants = o.pants || '#2A2650';
    const ink = '#1B1838';
    const hairBack = { 1: `<circle cx="50" cy="38" r="27" fill="${hairC}"/>`, 3: `<rect x="25" y="30" width="50" height="46" rx="16" fill="${hairC}"/>` }[o.hair] || '';
    const hairFront = {
      0: `<path d="M27 40 Q28 15 50 15 Q72 15 73 40 Q66 26 50 27 Q36 27 27 40Z" fill="${hairC}"/>`,
      1: `<path d="M28 36 Q30 18 50 17 Q70 18 72 36 Q60 26 50 28 Q40 26 28 36Z" fill="${hairC}"/>`,
      2: `<circle cx="50" cy="12" r="10" fill="${hairC}"/><path d="M27 40 Q28 17 50 17 Q72 17 73 40 Q64 28 50 28 Q36 28 27 40Z" fill="${hairC}"/>`,
      3: `<path d="M26 44 Q26 16 50 16 Q74 16 74 44 Q68 26 50 27 Q32 26 26 44Z" fill="${hairC}"/>`,
      4: `<path d="M29 34 Q32 20 50 20 Q68 20 71 34 Q60 27 50 27 Q40 27 29 34Z" fill="${hairC}" opacity="0.45"/>`,
    }[o.hair] || '';
    const acc = {
      headphones: `<path d="M26 40 Q26 12 50 12 Q74 12 74 40" fill="none" stroke="${ink}" stroke-width="4"/><rect x="20" y="34" width="10" height="16" rx="4" fill="#E8338A" stroke="${ink}" stroke-width="2"/><rect x="70" y="34" width="10" height="16" rx="4" fill="#E8338A" stroke="${ink}" stroke-width="2"/>`,
      shades: `<rect x="34" y="36" width="13" height="8" rx="3" fill="${ink}"/><rect x="53" y="36" width="13" height="8" rx="3" fill="${ink}"/><rect x="46" y="38" width="8" height="2" fill="${ink}"/>`,
      beanie: `<path d="M27 34 Q28 10 50 10 Q72 10 73 34Z" fill="#12A383" stroke="${ink}" stroke-width="2"/><rect x="25" y="30" width="50" height="8" rx="3" fill="#0E8A6E" stroke="${ink}" stroke-width="2"/>`,
      cap: `<path d="M28 32 Q29 13 50 13 Q71 13 72 32Z" fill="#FFB81C" stroke="${ink}" stroke-width="2"/><path d="M50 30 L84 30 Q84 36 72 35 L50 35Z" fill="#FFB81C" stroke="${ink}" stroke-width="2"/>`,
      star: `<path d="M64 82 l3 6 6 1 -4.5 4 1 6 -5.5 -3 -5.5 3 1 -6 -4.5 -4 6 -1Z" fill="#FFB81C" stroke="${ink}" stroke-width="1.5"/>`,
      crown: `<path d="M32 22 L36 6 L44 16 L50 4 L56 16 L64 6 L68 22Z" fill="#FFB81C" stroke="${ink}" stroke-width="2"/>`,
      'record-pin': `<circle cx="62" cy="84" r="6.5" fill="${ink}"/><circle cx="62" cy="84" r="2.4" fill="#E4577F"/>`,
      'five-pin': `<rect x="55" y="77" width="14" height="14" rx="3" fill="#2E56E8" stroke="${ink}" stroke-width="1.5"/><text x="62" y="88.5" text-anchor="middle" font-size="11" font-weight="700" fill="#FFFFFF">5</text>`,
      'neon-shades': `<rect x="33" y="35" width="15" height="10" rx="3" fill="#FF5FAB" stroke="${ink}" stroke-width="2"/><rect x="52" y="35" width="15" height="10" rx="3" fill="#FF5FAB" stroke="${ink}" stroke-width="2"/><rect x="46" y="38" width="8" height="2" fill="${ink}"/><path d="M36 38 L40 42 M55 38 L59 42" stroke="#FFFFFF" stroke-width="1.5"/>`,
      'gold-phones': `<path d="M26 40 Q26 12 50 12 Q74 12 74 40" fill="none" stroke="${ink}" stroke-width="5"/><path d="M26 40 Q26 12 50 12 Q74 12 74 40" fill="none" stroke="#FFD27A" stroke-width="2.5"/><rect x="19" y="33" width="12" height="18" rx="5" fill="#FFB81C" stroke="${ink}" stroke-width="2"/><rect x="69" y="33" width="12" height="18" rx="5" fill="#FFB81C" stroke="${ink}" stroke-width="2"/>`,
      visor: `<path d="M27 31 Q50 21 73 31 L73 37 Q50 28 27 37Z" fill="#2E8C99" stroke="${ink}" stroke-width="2"/><path d="M48 33 L84 30 Q83 39 68 39 L48 38Z" fill="#7FD3DD" stroke="${ink}" stroke-width="2"/>`,
    }[o.accessory] || '';
    const eyes = o.accessory === 'shades' || o.accessory === 'neon-shades' ? '' : `<circle cx="42" cy="40" r="2.6" fill="${ink}"/><circle cx="58" cy="40" r="2.6" fill="${ink}"/>`;
    const mouth = o.mood === 'oh' ? `<ellipse cx="50" cy="50" rx="3.5" ry="4" fill="${ink}"/>` : `<path d="M43 48 Q50 55 57 48" fill="none" stroke="${ink}" stroke-width="2.4" stroke-linecap="round"/>`;
    return `<g class="fig-body">
      <g class="fig-legs"><rect x="36" y="110" width="12" height="40" rx="6" fill="${pants}"/><rect x="52" y="110" width="12" height="40" rx="6" fill="${pants}"/>
      <rect x="31" y="146" width="19" height="10" rx="5" fill="${ink}"/><rect x="50" y="146" width="19" height="10" rx="5" fill="${ink}"/></g>
      <g class="fig-arm fig-arm-l" style="transform-origin:34px 76px"><path d="M34 76 L20 104" stroke="${top}" stroke-width="11" stroke-linecap="round"/><circle cx="20" cy="105" r="6" fill="${skin}"/></g>
      <g class="fig-arm fig-arm-r" style="transform-origin:66px 76px"><path d="M66 76 L80 104" stroke="${top}" stroke-width="11" stroke-linecap="round"/><circle cx="80" cy="105" r="6" fill="${skin}"/></g>
      <rect x="31" y="68" width="38" height="50" rx="12" fill="${top}" stroke="${ink}" stroke-width="2"/>
      <rect x="45" y="58" width="10" height="12" fill="${skin}"/>
      <g class="fig-head" style="transform-origin:50px 60px">${hairBack}<circle cx="50" cy="40" r="21" fill="${skin}" stroke="${ink}" stroke-width="2"/>${hairFront}${eyes}${mouth}
      <circle cx="37" cy="47" r="3" fill="#E8338A" opacity="0.25"/><circle cx="63" cy="47" r="3" fill="#E8338A" opacity="0.25"/>${CHEST.includes(o.accessory) ? '' : acc}</g>
      ${CHEST.includes(o.accessory) ? acc : ''}
    </g>`;
  };

  // Invented Riff City mentors. Appearance only; their words live in the missions.
  ui.MENTORS = {
    dee: { name: 'Dee', role: 'Block party DJ', look: { skin: 3, hair: 1, hairColor: 0, topColor: '#E8338A', accessory: 'headphones' } },
    rosa: { name: 'Rosa', role: 'Keyboard player', look: { skin: 1, hair: 3, hairColor: 1, topColor: '#7A4DE0', accessory: 'none' } },
    mo: { name: 'Mo', role: 'Bass player', look: { skin: 4, hair: 4, hairColor: 0, topColor: '#12A383', accessory: 'beanie' } },
    ines: { name: 'Ines', role: 'Dance teacher', look: { skin: 2, hair: 2, hairColor: 2, topColor: '#FFB81C', accessory: 'none' } },
    sam: { name: 'Sam', role: 'Recording engineer', look: { skin: 0, hair: 0, hairColor: 3, topColor: '#2E56E8', accessory: 'shades' } },
  };
  ui.portrait = (id, size) => {
    const m = ui.MENTORS[id];
    const s = size || 64;
    return ui.svg(`<svg class="portrait" viewBox="14 0 72 80" width="${s}" height="${s * 80 / 72}" aria-hidden="true">${ui.figure(Object.assign({ top: 0, hairColor: 0 }, m.look))}</svg>`);
  };

  // A row of dancers for scenes; returns { el, figures }.
  ui.dancers = (count, seed, extra) => {
    const r = RC.util.rng(seed);
    const figs = [];
    for (let i = 0; i < count; i++) {
      figs.push({ skin: Math.floor(r() * 5), hair: Math.floor(r() * 5), hairColor: Math.floor(r() * 4), top: Math.floor(r() * 6), accessory: r() > 0.75 ? 'cap' : 'none' });
    }
    return figs.concat(extra || []);
  };

  // ---------- Scene art ----------
  // Simple flat poster-style illustrations, drawn in a 800 x 240 viewBox.
  const windows = (x, y, cols, rows, w, hgt, gap, seed, cls) => {
    const r = RC.util.rng(seed);
    let s = '';
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const lit = r() > 0.45;
      s += `<rect class="${cls || 'win'}${lit ? ' lit' : ''}" x="${x + i * (w + gap)}" y="${y + j * (hgt + gap)}" width="${w}" height="${hgt}" rx="2"/>`;
    }
    return s;
  };
  const SCENES = {
    title: () => `${skyline(9)}<rect x="0" y="200" width="800" height="40" class="street"/>`,
    block: () => `${skyline(3)}
      <rect x="40" y="70" width="190" height="140" class="bldg b1"/>${windows(56, 86, 4, 3, 30, 26, 14, 1)}
      <rect x="250" y="50" width="150" height="160" class="bldg b2"/>${windows(266, 66, 3, 4, 30, 24, 14, 2)}
      <rect x="560" y="80" width="210" height="130" class="bldg b3"/>${windows(578, 96, 5, 3, 26, 22, 12, 3)}
      <path d="M40 66 Q215 110 400 64 Q585 110 770 74" class="wire"/>${[80, 140, 200, 260, 320, 380, 450, 520, 590, 660, 720].map((x, i) => `<circle class="bulb${i % 2 ? ' alt' : ''}" cx="${x}" cy="${78 + Math.sin(i) * 8}" r="5"/>`).join('')}
      <g class="speakers"><rect x="430" y="128" width="46" height="82" rx="4" class="spk"/><circle cx="453" cy="150" r="11" class="cone"/><circle cx="453" cy="184" r="15" class="cone"/>
      <rect x="484" y="146" width="40" height="64" rx="4" class="spk"/><circle cx="504" cy="166" r="9" class="cone"/><circle cx="504" cy="192" r="11" class="cone"/></g>
      <rect x="0" y="210" width="800" height="30" class="street"/>`,
    rooftop: () => `${skyline(5)}<rect x="0" y="176" width="800" height="64" class="roof"/>
      <g><rect x="620" y="70" width="70" height="64" rx="6" class="tank"/><path d="M612 70 L655 44 L698 70Z" class="tank-top"/><rect x="628" y="134" width="6" height="42" class="leg"/><rect x="676" y="134" width="6" height="42" class="leg"/></g>
      <rect x="70" y="150" width="150" height="26" rx="3" class="vent"/><path d="M30 176 L30 120 M30 130 L120 130" class="rail"/>`,
    laundromat: () => `<rect x="0" y="0" width="800" height="240" class="wall"/><rect x="0" y="0" width="800" height="240" fill="url(#sc-shade)" opacity="0.5"/>
      <rect x="0" y="0" width="800" height="36" class="sign-band"/><text x="400" y="26" class="scene-sign" text-anchor="middle">SPIN CYCLE LAUNDROMAT</text>
      ${[0, 1, 2, 3, 4].map((i) => `<g class="washer"><rect x="${60 + i * 140}" y="80" width="110" height="120" rx="8" class="wash"/><circle cx="${115 + i * 140}" cy="140" r="34" class="porthole"/><circle class="drum-spin" cx="${115 + i * 140}" cy="140" r="22"/><rect x="${70 + i * 140}" y="88" width="40" height="8" rx="3" class="dial"/></g>`).join('')}
      <rect x="0" y="200" width="800" height="40" class="floor"/>`,
    junction: () => `${skyline(7)}<rect x="0" y="150" width="800" height="90" class="platform"/>
      <rect x="0" y="196" width="800" height="8" class="rail-line"/><rect x="0" y="214" width="800" height="8" class="rail-line"/>
      ${RC.util.range(20).map((i) => `<rect x="${i * 42}" y="192" width="10" height="34" class="tie"/>`).join('')}
      <g><rect x="80" y="60" width="240" height="90" class="bldg b2"/><text x="200" y="92" text-anchor="middle" class="scene-sign">JUNCTION HALL</text>${windows(100, 104, 5, 1, 30, 30, 14, 5)}</g>
      <g><rect x="700" y="70" width="10" height="80" class="leg"/><rect x="688" y="54" width="34" height="56" rx="8" class="signal"/><circle class="sig-light" cx="705" cy="70" r="7"/><circle class="sig-light alt" cx="705" cy="94" r="7"/></g>`,
    studio: () => `<rect x="0" y="0" width="800" height="240" class="wall dark"/><rect x="0" y="0" width="800" height="240" fill="url(#sc-dots)"/>
      ${RC.util.range(8).map((i) => `<rect x="${i * 100 + 10}" y="10" width="80" height="80" rx="4" class="foam"/>`).join('')}
      <rect x="160" y="140" width="480" height="70" rx="8" class="desk"/>${RC.util.range(16).map((i) => `<rect x="${180 + i * 28}" y="${154 + (i % 3) * 6}" width="8" height="22" rx="2" class="fader"/>`).join('')}
      <g class="reel"><circle cx="90" cy="150" r="40" class="tape"/><circle cx="90" cy="150" r="10" class="hub"/></g><g class="reel"><circle cx="710" cy="150" r="40" class="tape"/><circle cx="710" cy="150" r="10" class="hub"/></g>
      <rect x="350" y="100" width="100" height="34" rx="4" class="meter-box"/><rect id="vu" x="358" y="110" width="10" height="14" class="vu"/>`,
    festival: () => `${skyline(11)}<rect x="0" y="170" width="800" height="70" class="roof"/>
      <path d="M140 170 L170 60 L630 60 L660 170Z" class="stage-back"/><rect x="120" y="150" width="560" height="26" class="stage"/>
      ${[200, 300, 400, 500, 600].map((x, i) => `<path class="beam${i % 2 ? ' alt' : ''}" d="M${x} 60 L${x - 60} 170 L${x + 60} 170Z"/>`).join('')}
      <text x="400" y="50" text-anchor="middle" class="scene-sign big">ROOFTOP FESTIVAL</text>`,
  };
  // Comic skyline: halftone sky, a moon with craters, inked buildings with a few lit windows.
  function skyline(seed) {
    const r = RC.util.rng(seed);
    let s = '<rect x="0" y="0" width="800" height="240" class="sky"/><rect x="0" y="0" width="800" height="150" fill="url(#sc-dots)" class="ht"/>' +
      '<circle cx="640" cy="54" r="34" class="moon-glow"/><circle cx="640" cy="54" r="26" class="moon"/><circle cx="632" cy="48" r="5" class="crater"/><circle cx="648" cy="62" r="3.5" class="crater"/>';
    let x = -10;
    while (x < 800) {
      const w = 40 + Math.floor(r() * 70);
      const hgt = 60 + Math.floor(r() * 110);
      const top = 210 - hgt;
      s += `<rect x="${x}" y="${top}" width="${w}" height="${hgt}" class="far"/><rect x="${x - 3}" y="${top - 5}" width="${w + 6}" height="6" class="far-cap"/>`;
      for (let wy = top + 12; wy < 196; wy += 18) for (let wx = x + 8; wx < x + w - 10; wx += 16) if (r() > 0.72) s += `<rect x="${wx}" y="${wy}" width="7" height="9" class="far-win"/>`;
      if (r() > 0.8 && w > 60) s += `<g class="far-tank"><rect x="${x + w / 2 - 10}" y="${top - 28}" width="20" height="18" rx="2"/><path d="M${x + w / 2 - 13} ${top - 28} L${x + w / 2} ${top - 37} L${x + w / 2 + 13} ${top - 28}Z"/><path d="M${x + w / 2 - 7} ${top - 10} V${top} M${x + w / 2 + 7} ${top - 10} V${top}"/></g>`;
      x += w + 4;
    }
    return s;
  }
  const SCENE_DEFS = '<defs><pattern id="sc-dots" width="9" height="9" patternUnits="userSpaceOnUse"><circle cx="4.5" cy="4.5" r="1.4" fill="#FFFFFF" fill-opacity="0.13"/></pattern>' +
    '<pattern id="sc-shade" width="7" height="7" patternUnits="userSpaceOnUse"><circle cx="3.5" cy="3.5" r="1.5" fill="#000" fill-opacity="0.22"/></pattern></defs>';
  ui.scene = (id) => `<svg class="scene comic" viewBox="0 0 800 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${SCENE_DEFS}${RC.townArt ? RC.townArt.defs() : ''}${(SCENES[id] || SCENES.title)()}<g class="crowd"></g></svg>`;

  // Options for a comic figure that match a flat figure's colors (so portraits and scenes agree).
  ui.comicLook = (f) => ({
    skin: f.skin, hair: f.hair, hairColor: f.hairColor, accessory: f.accessory,
    skinColor: ui.SKIN[(f.skin || 0) % ui.SKIN.length], hairHex: ui.HAIR_COLOR[(f.hairColor || 0) % ui.HAIR_COLOR.length],
    topColor: f.topColor || ui.TOP[(f.top || 0) % ui.TOP.length], pants: f.pants,
  });
  // Places figures in a scene's crowd layer. Returns the figure elements.
  ui.placeFigures = (sceneEl, figs, opts) => {
    opts = opts || {};
    const layer = sceneEl.querySelector('.crowd');
    ui.clear(layer);
    const n = figs.length;
    const out = [];
    const y0 = opts.y || 66;
    const span = opts.span || [80, 720];
    figs.forEach((f, i) => {
      const x = n === 1 ? (span[0] + span[1]) / 2 - 40 : span[0] + (i * (span[1] - span[0])) / (n - 1) - 40;
      const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      g.setAttribute('transform', `translate(${x} ${y0 + (i % 2) * 6}) scale(${opts.scale || 0.74})`);
      const inner = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      inner.setAttribute('class', 'fig' + (f.mentor ? ' mentor' : '') + (RC.townArt ? ' comic' : ''));
      // Since 1.3 scenes use the comic figures from Crate Lane, in the same 100 x 160 box.
      inner.innerHTML = RC.townArt ? `<g transform="translate(50 158) scale(0.92)">${RC.townArt.comicFigure(ui.comicLook(f))}</g>` : ui.figure(f);
      g.appendChild(inner);
      if (f.label) {
        const t = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        t.setAttribute('x', '50'); t.setAttribute('y', '176'); t.setAttribute('text-anchor', 'middle'); t.setAttribute('class', 'fig-label');
        t.textContent = f.label;
        g.appendChild(t);
      }
      layer.appendChild(g);
      out.push(inner);
    });
    return out;
  };

  RC.ui = ui;
})(globalThis.RC || (globalThis.RC = {}));
