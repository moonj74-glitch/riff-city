/* Reusable editors: step grids, arranger, keyboard, staff, piano roll, chord tools,
   bass editor, 808 lab, song builder, listening questions and checklists. */
(function (RC) {
  'use strict';
  const { h, clear } = RC.ui;
  const T = RC.theory;
  const tr = RC.transport;
  const ed = {};

  // ---------- Undo history over any JSON-able value ----------
  ed.History = function (get, set, onChange) {
    const undo = [];
    const redo = [];
    const api = {
      push() { undo.push(JSON.stringify(get())); if (undo.length > 60) undo.shift(); redo.length = 0; if (onChange) onChange(); },
      undo() { if (!undo.length) return false; redo.push(JSON.stringify(get())); set(JSON.parse(undo.pop())); if (onChange) onChange(); return true; },
      redo() { if (!redo.length) return false; undo.push(JSON.stringify(get())); set(JSON.parse(redo.pop())); if (onChange) onChange(); return true; },
      canUndo: () => undo.length > 0,
      canRedo: () => redo.length > 0,
    };
    return api;
  };
  ed.undoBar = (hist, refresh) => {
    const u = h('button.btn.small', { type: 'button', onclick: () => { if (hist.undo()) refresh(); } }, '↶ Undo');
    const r = h('button.btn.small', { type: 'button', onclick: () => { if (hist.redo()) refresh(); } }, '↷ Redo');
    const sync = () => { u.disabled = !hist.canUndo(); r.disabled = !hist.canRedo(); };
    sync();
    const bar = h('div.undo-bar', u, r);
    bar.sync = sync;
    return bar;
  };

  // ---------- Play button bound to one source ----------
  ed.playButton = (getSource, o) => {
    o = o || {};
    const b = h('button.btn.play', { type: 'button' });
    // Only this button's own source counts: before its first press it has none, and another
    // button's music must not make it say "Stop" (pressing it then stopped instead of playing).
    const mine = () => Boolean(b._src) && tr.isPlaying(b._src);
    const label = () => {
      const on = mine();
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.textContent = on ? '■ Stop' : '▶ ' + (o.label || 'Play');
    };
    b.addEventListener('click', () => {
      if (!RC.audio.ctx) { RC.ui.toast('Tap "Start the Music" first.'); return; }
      RC.audio.resume().then(() => {
        if (mine()) { tr.stop(); return; }
        b._src = getSource();
        tr.play(b._src, { loop: o.loop !== false, onEnd: o.onEnd });
        if (o.onPlay) o.onPlay();
      });
    });
    const off = RC.bus.on('transport', label);
    b._dispose = off;
    label();
    return b;
  };

  ed.tempo = (getComp, onChange) => {
    const id = 'tempo-' + Math.random().toString(36).slice(2, 7);
    const out = h('output', { for: id }, getComp().bpm + ' BPM');
    const input = h('input', { type: 'range', id, min: '70', max: '130', step: '1', value: String(getComp().bpm),
      oninput: () => { getComp().bpm = Number(input.value); out.textContent = input.value + ' BPM'; if (onChange) onChange(); } });
    return h('div.tempo', h('label', { for: id }, 'Tempo'), input, out);
  };

  // ---------- Step grid (drums, waltz, syncopation, bass lock) ----------
  // rows: [{ key, label, color, locked }], get() -> { key: [0/1...] }
  ed.StepGrid = function (o) {
    const steps = o.steps;
    const perBeat = o.perBeat;
    const root = h('div.stepgrid', { role: 'group', 'aria-label': o.label || 'Step grid' });
    let perLine = steps;
    let focusRow = 0;
    let focusStep = 0;
    const cells = {};
    // Optional unequal beat groups counted in pulses, e.g. [3, 3] for 6/8 or [2, 2, 3] for 7/8 (1.8).
    const starts = o.groups ? o.groups.reduce((a, n) => a.concat(a[a.length - 1] + n), [0]).slice(0, -1) : null;
    const isStart = (i) => (starts ? starts.includes(i) : i % perBeat === 0);
    const gapAt = (i, from) => i !== from && (starts ? starts.includes(i) : (i - from) % perBeat === 0);
    const cellName = (i) => (starts ? 'pulse ' + (i + 1) + (isStart(i) ? ', start of group ' + (starts.indexOf(i) + 1) : '')
      : 'beat ' + (Math.floor(i / perBeat) + 1) + (i % perBeat === 0 ? '' : ' ' + counts(i)));
    const counts = o.counts || ((i) => {
      if (starts) return String(i + 1);
      const beat = Math.floor(i / perBeat) + 1;
      const sub = i % perBeat;
      if (sub === 0) return String(beat);
      if (perBeat === 2) return '&';
      if (perBeat === 4) return ['', 'e', '&', 'a'][sub];
      return '·';
    });
    function render() {
      clear(root);
      Object.keys(cells).forEach((k) => delete cells[k]);
      const lines = Math.ceil(steps / perLine);
      for (let L = 0; L < lines; L++) {
        const from = L * perLine;
        const to = Math.min(steps, from + perLine);
        const block = h('div.sg-block', { style: { '--cols': String(to - from) } });
        block.appendChild(h('div.sg-label.sg-count-label', { 'aria-hidden': 'true' }, L === 0 ? 'Count' : ''));
        for (let i = from; i < to; i++) {
          block.appendChild(h('div.sg-count' + (isStart(i) ? '.beat' : '') + (gapAt(i, from) ? '.gap' : ''), { 'aria-hidden': 'true', dataset: { step: String(i) } }, counts(i)));
        }
        o.rows.forEach((row, r) => {
          block.appendChild(h('div.sg-label', { style: { '--c': row.color } }, h('span.swatch'), row.label));
          for (let i = from; i < to; i++) {
            const on = Boolean(o.get()[row.key][i]);
            const name = row.label + ', ' + cellName(i);
            const c = h('button.cell' + (isStart(i) ? '.beat' : '') + (gapAt(i, from) ? '.gap' : '') + (row.locked ? '.locked' : ''), {
              type: 'button',
              style: { '--c': row.color },
              'aria-pressed': on ? 'true' : 'false',
              'aria-label': name,
              tabindex: r === focusRow && i === focusStep ? '0' : '-1',
              disabled: row.locked ? true : undefined,
              dataset: { row: String(r), step: String(i) },
            });
            c.addEventListener('click', () => toggle(r, i));
            c.addEventListener('keydown', (e) => nav(e, r, i));
            cells[r + ':' + i] = c;
            block.appendChild(c);
          }
        });
        root.appendChild(block);
      }
    }
    function toggle(r, i) {
      const row = o.rows[r];
      if (row.locked) return;
      if (o.history) o.history.push();
      const p = o.get();
      p[row.key][i] = p[row.key][i] ? 0 : 1;
      if (p[row.key][i] && o.preview) o.preview(row.key, i);
      focusRow = r; focusStep = i;
      sync();
      if (o.onChange) o.onChange();
    }
    function nav(e, r, i) {
      let nr = r;
      let ni = i;
      if (e.key === 'ArrowRight') ni = Math.min(steps - 1, i + 1);
      else if (e.key === 'ArrowLeft') ni = Math.max(0, i - 1);
      else if (e.key === 'ArrowDown') nr = Math.min(o.rows.length - 1, r + 1);
      else if (e.key === 'ArrowUp') nr = Math.max(0, r - 1);
      else if (e.key === 'Home') ni = 0;
      else if (e.key === 'End') ni = steps - 1;
      else return;
      e.preventDefault();
      const target = cells[nr + ':' + ni];
      if (!target) return;
      Object.values(cells).forEach((c) => c.setAttribute('tabindex', '-1'));
      target.setAttribute('tabindex', '0');
      focusRow = nr; focusStep = ni;
      target.focus();
    }
    function sync() {
      const p = o.get();
      o.rows.forEach((row, r) => {
        for (let i = 0; i < steps; i++) {
          const c = cells[r + ':' + i];
          if (c) c.setAttribute('aria-pressed', p[row.key][i] ? 'true' : 'false');
        }
      });
    }
    let lastNow = [];
    const offStep = RC.bus.on('step', (it) => {
      lastNow.forEach((el) => el.classList.remove('now'));
      lastNow = [];
      if (!o.isMine || !o.isMine(it)) return;
      root.querySelectorAll('[data-step="' + it.step + '"]').forEach((el) => { el.classList.add('now'); lastNow.push(el); });
    });
    const offTr = RC.bus.on('transport', () => { if (tr.state !== 'playing') { lastNow.forEach((el) => el.classList.remove('now')); lastNow = []; } });
    let ro = null;
    const fit = () => {
      const w = root.clientWidth || 800;
      const want = w < 560 && steps > 8 ? Math.ceil(steps / 2) : steps;
      if (want !== perLine) { perLine = want; render(); }
    };
    if (typeof ResizeObserver !== 'undefined') { ro = new ResizeObserver(fit); ro.observe(root); }
    render();
    requestAnimationFrame(fit);
    return { el: root, sync, render, dispose() { offStep(); offTr(); if (ro) ro.disconnect(); } };
  };

  // ---------- Arranger: chips for bars of A / B ----------
  ed.Arranger = function (o) {
    const root = h('div.arranger');
    const chips = h('div.arr-chips', { role: 'list' });
    const addB = h('button.btn.small', { type: 'button', onclick: () => change(() => o.get().push('A')) }, '+ Add bar');
    const remB = h('button.btn.small', { type: 'button', onclick: () => change(() => o.get().pop()) }, '− Remove last bar');
    root.append(chips, h('div.row-gap', addB, remB));
    function change(fn) { if (o.history) o.history.push(); fn(); render(); if (o.onChange) o.onChange(); }
    function render() {
      clear(chips);
      const slots = o.get();
      slots.forEach((id, i) => {
        chips.appendChild(h('div', { role: 'listitem' }, h('button.chip.pat-' + id, {
          type: 'button', dataset: { bar: String(i) },
          'aria-label': 'Bar ' + (i + 1) + ': Pattern ' + id + '. Click to switch.',
          onclick: () => change(() => { slots[i] = slots[i] === 'A' ? 'B' : 'A'; }),
        }, h('small', 'Bar ' + (i + 1)), h('b', id))));
      });
      addB.disabled = slots.length >= (o.max || 8);
      remB.disabled = slots.length <= 1;
    }
    let last = null;
    const off = RC.bus.on('step', (it) => {
      if (!o.isMine || !o.isMine(it)) return;
      if (last) last.classList.remove('now');
      last = chips.querySelector('[data-bar="' + it.bar + '"]');
      if (last) last.classList.add('now');
    });
    render();
    return { el: root, render, dispose: off };
  };

  // ---------- Keyboard ----------
  // o: { lo, hi, onPress(midi), labels(), selected: Set, marked: Set, compact }
  // Narrow screens (phones): a keyboard of more than ten white keys is shown as one row per
  // octave, low octave on top, so keys stay big enough to tap (1.7.0). Same keys and labels.
  ed.narrowKeys = () => { try { return window.matchMedia('(max-width: 560px)').matches; } catch (e) { return false; } };
  ed.Keyboard = function (o) {
    const keys = {};
    const whites = [];
    for (let m = o.lo; m <= o.hi; m++) if (T.isWhite(m)) whites.push(m);
    const split = whites.length > 10 && ed.narrowKeys();
    const rowOf = [];
    let rowEls = [];
    let root;
    if (split) {
      root = h('div.keyboard-rows', { role: 'group', 'aria-label': (o.label || 'Keyboard') + ', one row per octave, low notes on top' });
      const base = whites[0] - T.pc(whites[0]);   // the C at or below the lowest key
      whites.forEach((m) => rowOf.push(Math.floor((m - base) / 12)));
      const n = Math.max(...rowOf) + 1;
      rowEls = Array.from({ length: n }, (_, r) => {
        const row = h('div.keyboard.kb-row');
        row.style.setProperty('--whites', String(rowOf.filter((x) => x === r).length));
        root.appendChild(row);
        return row;
      });
    } else {
      root = h('div.keyboard', { role: 'group', 'aria-label': o.label || 'Keyboard' });
      root.style.setProperty('--whites', String(whites.length));
    }
    const holder = (wi) => (split ? rowEls[rowOf[wi]] : root);
    const indexIn = (wi) => (split ? rowOf.slice(0, wi).filter((x) => x === rowOf[wi]).length : wi);
    whites.forEach((m, wi) => {
      const k = h('button.key.white', { type: 'button', dataset: { midi: String(m) }, 'aria-label': T.name(m) },
        h('span.key-label', T.letter(m) + (T.letter(m) === 'C' ? T.octave(m) : '')));
      k.style.setProperty('--i', String(indexIn(wi)));
      keys[m] = k;
      holder(wi).appendChild(k);
      const black = m + 1;
      // In split rows a black key belongs with the white key to its left, so it never straddles rows.
      if (black <= o.hi && !T.isWhite(black) && !o.whiteOnly && (!split || T.pc(m) !== 11)) {
        const b = h('button.key.black', { type: 'button', dataset: { midi: String(black) }, 'aria-label': T.name(black) }, h('span.key-label', T.letter(black)));
        b.style.setProperty('--i', String(indexIn(wi)));
        keys[black] = b;
        holder(wi).appendChild(b);
      }
    });
    Object.entries(keys).forEach(([m, k]) => {
      // A tap gives pointerdown and then a click; a screen reader may give only the click. Count
      // the click only when no pointer press just happened here. (Chromium's touch taps send the
      // click with detail 0, so the old "detail === 0" test pressed the key twice: no change.)
      let downAt = -1e9;
      k.addEventListener('pointerdown', (e) => { e.preventDefault(); downAt = performance.now(); press(Number(m)); });
      k.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); press(Number(m)); } });
      k.addEventListener('click', () => { if (performance.now() - downAt > 800) press(Number(m)); });
    });
    function press(m) {
      const k = keys[m];
      k.classList.add('down');
      setTimeout(() => k.classList.remove('down'), 160);
      if (o.onPress) o.onPress(m);
    }
    function sync() {
      const showLabels = o.labels ? o.labels() : true;
      root.classList.toggle('no-labels', !showLabels);
      Object.entries(keys).forEach(([m, k]) => {
        const mm = Number(m);
        k.classList.toggle('sel', Boolean(o.selected && o.selected.has(mm)));
        k.classList.toggle('mark', Boolean(o.marked && o.marked.has(mm)));
        if (o.selected) k.setAttribute('aria-pressed', o.selected.has(mm) ? 'true' : 'false');
      });
    }
    // Computer keys A S D F G H J K L = white keys from the lowest C; W E T Y U = sharps.
    const map = { a: 0, w: 1, s: 2, e: 3, d: 4, f: 5, t: 6, g: 7, y: 8, h: 9, u: 10, j: 11, k: 12, o: 13, l: 14 };
    const onKey = (e) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const tag = (e.target && e.target.tagName) || '';
      if (/INPUT|TEXTAREA|SELECT/.test(tag)) return;
      if (!document.contains(root) || root.offsetParent === null) return;
      if (document.querySelector('.shade') && !root.closest('.shade')) return;   // a dialog is open over this keyboard
      const off = map[e.key.toLowerCase()];
      if (off === undefined) return;
      const base = o.lo - T.pc(o.lo);
      const m = base + off + (T.pc(o.lo) > 0 ? 12 : 0);
      if (keys[m]) { e.preventDefault(); press(m); }
    };
    document.addEventListener('keydown', onKey);
    sync();
    return { el: root, sync, keys, dispose() { document.removeEventListener('keydown', onKey); } };
  };

  // ---------- Staff (pitch only, simple) ----------
  // notes: [{ x: 0..1, midi, cls }]
  ed.staff = (notes, o) => {
    o = o || {};
    const W = o.width || 520;
    const H = 150;
    const gap = 12;
    const bottom = 98;
    const y = (pos) => bottom - pos * (gap / 2);
    const left = 56;
    let s = `<svg class="staff" viewBox="0 0 ${W} ${H}" role="img" aria-label="${RC.ui.esc(o.aria || 'Staff notation')}">`;
    for (let i = 0; i < 5; i++) s += `<line x1="8" x2="${W - 8}" y1="${y(i * 2)}" y2="${y(i * 2)}" class="st-line"/>`;
    s += `<text x="12" y="${y(2) + 18}" class="clef">𝄞</text>`;
    if (o.split) s += `<line x1="${left + (W - left - 16) / 2}" x2="${left + (W - left - 16) / 2}" y1="${y(8)}" y2="${y(0)}" class="st-bar"/>`;
    s += `<line x1="${W - 9}" x2="${W - 9}" y1="${y(8)}" y2="${y(0)}" class="st-bar"/>`;
    notes.forEach((n) => {
      const pos = T.staffPos(n.midi);
      const cx = left + n.x * (W - left - 24) + 8;
      const cy = y(pos);
      for (let p = -2; p >= pos; p -= 2) s += `<line x1="${cx - 11}" x2="${cx + 11}" y1="${y(p)}" y2="${y(p)}" class="st-line"/>`;
      for (let p = 10; p <= pos; p += 2) s += `<line x1="${cx - 11}" x2="${cx + 11}" y1="${y(p)}" y2="${y(p)}" class="st-line"/>`;
      if (!T.isWhite(n.midi)) s += `<text x="${cx - 22}" y="${cy + 5}" class="acc">♯</text>`;
      s += `<ellipse cx="${cx}" cy="${cy}" rx="7" ry="5" transform="rotate(-20 ${cx} ${cy})" class="head ${n.cls || ''}"/>`;
      if (o.names) s += `<text x="${cx}" y="${H - 10}" text-anchor="middle" class="st-name">${T.letter(n.midi)}</text>`;
    });
    s += '</svg>';
    return RC.ui.svg(s);
  };

  // ---------- Piano roll for one or more 8-slot bars ----------
  // o: { bars: [{ get, set?, locked, label }], pitches: [midi high..low], onChange, history, isMine(it) }
  ed.PianoRoll = function (o) {
    const root = h('div.pianoroll');
    const cells = {};
    let cursor = { bar: o.bars.findIndex((b) => !b.locked), slot: 0 };
    function render() {
      clear(root);
      const rows = o.pitches.concat(['r']);
      const blocks = h('div.pr-bars');
      o.bars.forEach((b, bi) => {
        const wrap = h('div.pr-grid', { role: 'group', 'aria-label': b.label });
        wrap.appendChild(h('div.pr-label.pr-head', b.label.charAt(0).toUpperCase() + b.label.slice(1)));
        wrap.appendChild(h('div.pr-label', { 'aria-hidden': 'true' }, ''));
        for (let k = 0; k < 8; k++) {
          const cls = '.pr-count' + (k % 2 === 0 ? '.beat' : '') + (!b.locked && cursor.bar === bi && cursor.slot === k ? '.cursor' : '');
          const txt = k % 2 === 0 ? String(k / 2 + 1) : '&';
          wrap.appendChild(b.locked ? h('div' + cls, { dataset: { col: String(bi * 8 + k) } }, txt)
            : h('button' + cls, { type: 'button', dataset: { col: String(bi * 8 + k) }, 'aria-label': 'Write the next keyboard note at ' + b.label + ', beat ' + (Math.floor(k / 2) + 1) + (k % 2 ? ' and' : ''),
              onclick: () => { cursor = { bar: bi, slot: k }; render(); } }, txt));
        }
        const slots = b.get();
        const evs = T.melodyEvents(slots);
        rows.forEach((p) => {
          wrap.appendChild(h('div.pr-label' + (p === 'r' ? '.rest' : ''), p === 'r' ? 'Rest' : T.letter(p) + T.octave(p)));
          for (let k = 0; k < 8; k++) {
            const v = slots[k];
            const start = v === p;
            const hold = typeof p === 'number' && v === null && evs.some((n) => n.midi === p && k > n.step && k < n.step + n.len);
            const cls = '.prc' + (start ? '.start' : '') + (hold ? '.hold' : '') + (b.locked ? '.locked' : '') + (k % 2 === 0 ? '.beat' : '');
            const label = (p === 'r' ? 'Rest' : T.name(p)) + ', ' + b.label + ', beat ' + (Math.floor(k / 2) + 1) + (k % 2 ? ' and' : '');
            const c = h('button' + cls, { type: 'button', 'aria-label': label, 'aria-pressed': start ? 'true' : 'false', disabled: b.locked ? true : undefined,
              dataset: { col: String(bi * 8 + k) } });
            c.addEventListener('click', () => setSlot(bi, k, p));
            cells[bi + ':' + k + ':' + p] = c;
            wrap.appendChild(c);
          }
        });
        blocks.appendChild(wrap);
      });
      root.appendChild(blocks);
    }
    function setSlot(bi, k, p) {
      const b = o.bars[bi];
      if (b.locked) return;
      if (o.history) o.history.push();
      const slots = b.get();
      slots[k] = slots[k] === p ? null : p;
      if (typeof p === 'number' && slots[k] === p) RC.audio.preview({ kind: 'note', inst: o.inst || 'keys', midi: p, len: 2 }, 0.2);
      cursor = { bar: bi, slot: Math.min(7, k + 1) };
      render();
      if (o.onChange) o.onChange();
    }
    // Write a note at the cursor (used by the keyboard).
    function write(midi) {
      if (cursor.bar < 0) return;
      const b = o.bars[cursor.bar];
      if (o.history) o.history.push();
      b.get()[cursor.slot] = midi;
      cursor.slot = (cursor.slot + 1) % 8;
      render();
      if (o.onChange) o.onChange();
    }
    let lastCol = [];
    const off = RC.bus.on('step', (it) => {
      lastCol.forEach((c) => c.classList.remove('now'));
      lastCol = [];
      if (!o.isMine || !o.isMine(it) || it.step % 2) return;
      const col = (o.colOf ? o.colOf(it) : it.bar * 8 + it.step / 2);
      root.querySelectorAll('[data-col="' + col + '"]').forEach((c) => { c.classList.add('now'); lastCol.push(c); });
    });
    render();
    return { el: root, render, write, cursor: () => cursor, setCursor(bar, slot) { cursor = { bar, slot }; }, dispose: off };
  };

  // ---------- Checklist ----------
  ed.checklist = (items, title) => h('div.checklist', { 'aria-live': 'polite' },
    title ? h('h4', title) : null,
    h('ul', items.map((x) => h('li' + (x.met ? '.met' : ''), h('span.tick', { 'aria-hidden': 'true' }, x.met ? '✓' : '○'),
      h('span', h('span.sr', x.met ? 'Done: ' : 'To do: '), x.label, !x.met && x.hint ? h('small.hint', x.hint) : null)))));

  // ---------- Listening question ----------
  // q: { prompt, play: [{ label, fn }], options: [{ id, label }], answer (id or null for any),
  //      explain(id) -> string, assist: () => Node }
  ed.Question = function (q, onDone) {
    const root = h('div.question');
    let answered = null;
    let tries = 0;
    const feedback = h('div.q-feedback', { 'aria-live': 'polite' });
    const assistBox = h('div.q-assist');
    root.appendChild(h('p.q-prompt', q.prompt));
    if (q.play && q.play.length) {
      root.appendChild(h('div.row-gap', q.play.map((p) => h('button.btn.listen', { type: 'button', onclick: () => p.fn() }, '♪ ' + p.label))));
    }
    if (q.assist) {
      const ab = h('button.btn.small.ghost', { type: 'button', 'aria-expanded': 'false', onclick: () => {
        const open = ab.getAttribute('aria-expanded') !== 'true';
        ab.setAttribute('aria-expanded', open ? 'true' : 'false');
        clear(assistBox);
        if (open) assistBox.appendChild(q.assist());
        ab.textContent = open ? 'Hide the visual hint' : 'Show me (visual hint)';
      } }, 'Show me (visual hint)');
      root.appendChild(h('div.row-gap', ab));
      root.appendChild(assistBox);
    }
    const opts = h('div.q-options', { role: 'group', 'aria-label': 'Answers' });
    q.options.forEach((op) => {
      opts.appendChild(h('button.btn.option', { type: 'button', dataset: { id: op.id }, onclick: () => choose(op.id) }, op.label));
    });
    root.append(opts, feedback);
    function choose(id) {
      if (answered) return;
      tries++;
      const right = q.answer === null || q.answer === undefined || q.answer === id;
      opts.querySelectorAll('.option').forEach((b) => {
        if (b.dataset.id === id) b.classList.add(right ? 'right' : 'wrong');
      });
      clear(feedback);
      feedback.appendChild(h('p', q.explain ? q.explain(id, right) : (right ? 'Yes!' : 'Not quite. Listen again and try another answer.')));
      if (right) {
        answered = id;
        opts.querySelectorAll('.option').forEach((b) => { b.disabled = true; });
        if (onDone) onDone(id, tries);
      }
    }
    return { el: root, done: () => Boolean(answered) };
  };

  // ---------- Small read-only pictures of what the player made (mission summary cards) ----------
  // rows: [{ key, label, color }], p: { key: [0/1...] }
  ed.miniGrid = (p, rows, steps, perBeat, title) => {
    const cw = 13;
    const gap = 3;
    const lw = 46;
    const W = lw + steps * (cw + gap) + Math.floor(steps / perBeat) * 3;
    const H = rows.length * (cw + gap);
    let s = `<svg class="mini" viewBox="0 0 ${W} ${H}" role="img" aria-label="${RC.ui.esc(title)}">`;
    rows.forEach((r, ri) => {
      const y = ri * (cw + gap);
      s += `<text x="0" y="${y + 11}" class="mini-l">${RC.ui.esc(r.label)}</text>`;
      for (let i = 0; i < steps; i++) {
        const x = lw + i * (cw + gap) + Math.floor(i / perBeat) * 3;
        const on = p[r.key] && p[r.key][i];
        s += `<rect x="${x}" y="${y}" width="${cw}" height="${cw}" rx="2" class="mini-c${on ? ' on' : ''}${i % perBeat === 0 ? ' b' : ''}"${on ? ` style="fill:${r.color}"` : ''}/>`;
      }
    });
    return RC.ui.svg(s + '</svg>');
  };
  ed.chordChips = (prog) => h('div.chordstrip', prog.map((c, i) => h('span', h('small', 'Bar ' + (i + 1)), h('b', c), h('small', T.chordLetters(c).join(' ')))));
  ed.songStrip = (song) => h('div.songstrip', { role: 'img', 'aria-label': 'Song: ' + song.map((s) => RC.model.SECTION_LABEL[s.type] + ' ' + s.bars + ' bars').join(', ') },
    song.map((sec) => h('span.t-' + sec.type, { style: { flexGrow: String(sec.bars) } }, h('b', RC.model.SECTION_LABEL[sec.type].replace(' (3/4)', '')), h('small', sec.bars + ' bars · ' + sec.dyn))));
  ed.melodyStaff = (comp) => {
    const notes = [];
    T.melodyEvents(comp.melody.call).forEach((n) => notes.push({ x: n.step / 16, midi: n.midi, cls: 'call' }));
    T.melodyEvents(comp.melody.response).forEach((n) => notes.push({ x: (8 + n.step) / 16, midi: n.midi, cls: 'mine' }));
    return ed.staff(notes, { width: 640, split: true, names: true, aria: 'Rosa\'s call and your answer on a staff' });
  };

  RC.ed = ed;
})(globalThis.RC || (globalThis.RC = {}));
