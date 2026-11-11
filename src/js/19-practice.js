/* Tap-along practice: optional performance timing practice with an adjustable
   window. It never gates progress. Timings include any device delay the browser
   does not report (for example Bluetooth), and the text says so. */
(function (RC) {
  'use strict';
  const { h, clear } = RC.ui;
  const S = RC.sources;
  const tr = RC.transport;
  const ed = RC.ed;

  const WINDOWS = { relaxed: 0.15, normal: 0.09, tight: 0.045 };
  const RANGE = 0.25;   // seconds shown on each side of the meter

  ed.TapAlong = (ctx, o) => {
    o = o || {};
    let win = 'relaxed';
    let target = 'beats';
    const targets = [];
    const recent = [];
    let streak = 0;
    let best = 0;
    let hits = 0;
    const src = Object.assign(S.drumLoop(() => (o.pattern ? o.pattern() : ctx.comp.patterns.A), { bpm: () => ctx.comp.bpm }), { name: 'practice' });

    const msg = h('p.tap-msg', { 'aria-live': 'polite' }, 'Press Start, then tap with the beat.');
    const stats = h('p.tap-stats');
    const marks = h('div.tap-marks');
    const zone = h('div.tap-zone');
    const meter = h('div.tap-meter', { role: 'img', 'aria-label': 'Timing meter: early on the left, late on the right' },
      h('span.tm-early', 'early'), zone, h('i.tm-center'), marks, h('span.tm-late', 'late'));
    const pad = h('button.tap-pad', { type: 'button', 'aria-describedby': 'tap-help' }, h('b', 'TAP'), h('small', 'or press Space'));
    const play = ed.playButton(() => src, { label: 'Start practice', onPlay: () => { targets.length = 0; recent.length = 0; streak = 0; draw(); msg.textContent = 'Tap on ' + (target === 'beats' ? 'every beat: 1, 2, 3, 4.' : 'beats 2 and 4, the backbeat.'); } });
    const seg = (label, opts, get, set) => h('div.seg', { role: 'radiogroup', 'aria-label': label }, h('span.seg-label', label + ':'),
      opts.map(([v, txt]) => h('button.seg-btn', { type: 'button', role: 'radio', 'aria-checked': get() === v ? 'true' : 'false',
        onclick: (e) => { set(v); e.currentTarget.parentNode.querySelectorAll('.seg-btn').forEach((b) => b.setAttribute('aria-checked', b === e.currentTarget ? 'true' : 'false')); draw(); } }, txt)));

    const offSched = RC.bus.on('schedule', (it) => {
      if (it.src !== src || it.step % it.info.perBeat !== 0) return;
      const beat = it.step / it.info.perBeat;
      if (target === 'beats' || beat === 1 || beat === 3) targets.push({ t: it.t, beat: beat + 1 });
      if (targets.length > 24) targets.shift();
    });

    function judge(t) {
      if (!tr.isPlaying(src) || !targets.length) { msg.textContent = 'Press Start practice first.'; return null; }
      let near = targets[0];
      targets.forEach((x) => { if (Math.abs(x.t - t) < Math.abs(near.t - t)) near = x; });
      const off = t - near.t;
      const gap = (60 / ctx.comp.bpm) * (target === 'beats' ? 1 : 2);
      if (Math.abs(off) > gap / 2) { msg.textContent = 'That tap was nowhere near a target beat. Listen and try again.'; return null; }
      const ok = Math.abs(off) <= WINDOWS[win];
      const ms = Math.round(off * 1000);
      recent.push({ off, ok });
      if (recent.length > 8) recent.shift();
      if (ok) { hits++; streak++; best = Math.max(best, streak); } else streak = 0;
      msg.textContent = ok ? (Math.abs(ms) < 25 ? 'Right on beat ' + near.beat + '!' : 'On beat ' + near.beat + ' (' + Math.abs(ms) + ' ms ' + (ms < 0 ? 'early' : 'late') + ').')
        : (ms < 0 ? 'Early' : 'Late') + ' by ' + Math.abs(ms) + ' ms on beat ' + near.beat + '.';
      if (o.onHit && ok) o.onHit(streak);
      draw();
      return { off, ok };
    }
    function tap(e) {
      pad.classList.add('down');
      setTimeout(() => pad.classList.remove('down'), 90);
      return judge(RC.audio.eventTime(e));
    }
    function draw() {
      zone.style.left = (50 - (WINDOWS[win] / RANGE) * 50) + '%';
      zone.style.width = ((WINDOWS[win] / RANGE) * 100) + '%';
      clear(marks);
      recent.forEach((r, i) => {
        const x = Math.max(0, Math.min(100, 50 + (r.off / RANGE) * 50));
        marks.appendChild(h('i' + (r.ok ? '.ok' : '.miss'), { style: { left: x + '%', opacity: String(0.35 + (i + 1) / recent.length * 0.65) } }));
      });
      if (recent.length) {
        const offs = recent.map((r) => r.off * 1000);
        const avg = offs.reduce((a, b) => a + b, 0) / offs.length;
        const sd = Math.sqrt(offs.reduce((a, b) => a + (b - avg) * (b - avg), 0) / offs.length);
        stats.textContent = 'On target: ' + hits + ' · In a row: ' + streak + ' (best ' + best + ') · Last ' + offs.length + ' taps: average ' + Math.round(Math.abs(avg)) + ' ms ' + (avg < 0 ? 'early' : 'late') + ', spread ±' + Math.round(sd) + ' ms';
      } else stats.textContent = '';
    }
    pad.addEventListener('pointerdown', (e) => { e.preventDefault(); tap(e); });
    pad.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); tap(e); } });
    pad.addEventListener('click', (e) => { if (e.detail === 0) e.preventDefault(); });
    draw();
    const el = h('div.tapalong',
      h('div.rig-tools', play, ed.tempo(() => ctx.comp)),
      h('div.rig-tools',
        seg('Tap on', [['beats', 'Every beat'], ['backbeat', '2 and 4']], () => target, (v) => { target = v; targets.length = 0; }),
        seg('Timing window', [['relaxed', 'Relaxed'], ['normal', 'Normal'], ['tight', 'Tight']], () => win, (v) => { win = v; })),
      pad, meter, msg, stats,
      h('p.small.muted', { id: 'tap-help' }, 'These timings include any delay your device adds, for example Bluetooth headphones. Riff City cannot measure that delay. If you are always late by about the same amount, your device may be adding it. Practice is optional and never blocks your progress.'));
    return { el, src, judge, dispose() { offSched(); play._dispose(); } };
  };
})(globalThis.RC || (globalThis.RC = {}));
