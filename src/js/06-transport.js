/* Transport: one musical timeline at a time, scheduled on the audio clock with a
   short lookahead. Visuals are driven from the same timeline via requestAnimationFrame. */
(function (RC) {
  'use strict';
  const A = RC.audio;
  const LOOKAHEAD = 0.12;   // seconds of audio scheduled ahead of the clock
  const INTERVAL = 25;      // ms between scheduler wakeups

  const tr = {
    state: 'stopped',       // stopped | playing | paused
    source: null,
    current: null,          // the step most recently heard (visual timeline)
    paused: null,           // { source, opts, bar } while paused
    stats: { plays: 0, stops: 0, scheduled: 0, late: 0, minLead: Infinity, resyncs: 0, liveBuses: 0 },
  };
  let timer = null;
  let bus = null;
  let nextTime = 0;
  let pos = { bar: 0, step: 0 };
  let queue = [];
  let opts = {};
  let raf = 0;

  function emitState() { RC.bus.emit('transport', { state: tr.state, source: tr.source }); }

  function releaseBus(b, delayMs) {
    if (!b) return;
    try { b.gain.setTargetAtTime(0, A.ctx.currentTime, 0.012); } catch (e) { /* ignore */ }
    setTimeout(() => { try { b.disconnect(); } catch (e) { /* ignore */ } tr.stats.liveBuses = Math.max(0, tr.stats.liveBuses - 1); }, delayMs);
  }

  function tick() {
    const ctx = A.ctx;
    if (!ctx || tr.state !== 'playing') return;
    if (nextTime < ctx.currentTime - 0.03) { nextTime = ctx.currentTime + 0.03; tr.stats.resyncs++; }
    const horizon = ctx.currentTime + LOOKAHEAD;
    const src = tr.source;
    let guard = 0;
    while (nextTime < horizon && guard++ < 256) {
      const len = src.length();
      if (len <= 0) { tr.stop(); return; }
      if (pos.bar >= len) {
        if (opts.loop) pos.bar = 0;
        else { finishAt(nextTime); return; }
      }
      const info = src.bar(pos.bar);
      const stepDur = 60 / src.bpm() / info.perBeat;
      const evs = src.events(pos.bar, pos.step, info) || [];
      const lead = nextTime - ctx.currentTime;
      tr.stats.scheduled++;
      if (lead < 0) tr.stats.late++;
      tr.stats.minLead = Math.min(tr.stats.minLead, lead);
      for (const ev of evs) A.play(ev, nextTime, bus, stepDur);
      const item = { t: nextTime, bar: pos.bar, step: pos.step, info, evs, stepDur, src, playId: tr.stats.plays };
      queue.push(item);
      RC.bus.emit('schedule', item);   // audio-clock time of each step, for the tap-along practice
      nextTime += stepDur;
      if (++pos.step >= info.steps) { pos.step = 0; pos.bar++; }
    }
  }

  function finishAt(t) {
    clearInterval(timer);
    timer = null;
    queue.push({ t: t, end: true, playId: tr.stats.plays });
  }

  function frame() {
    raf = requestAnimationFrame(frame);
    if (!A.ctx) return;
    const now = A.ctx.currentTime - A.outputDelay();
    while (queue.length && queue[0].t <= now) {
      const it = queue.shift();
      if (it.end) {
        const done = opts.onEnd;
        const b = bus;
        bus = null;
        tr.state = 'stopped';
        tr.source = null;
        tr.current = null;
        releaseBus(b, 4000);
        emitState();
        if (done) done();
        continue;
      }
      tr.current = it;
      RC.bus.emit('step', it);
    }
  }

  // Start playing a source. Any current playback is faded out first, so two
  // transports can never overlap.
  tr.play = (source, o) => {
    if (!A.ctx || !A.graph) return false;
    tr.stop(true);
    opts = Object.assign({ loop: true, startBar: 0 }, o || {});
    tr.source = source;
    tr.paused = null;
    bus = A.ctx.createGain();
    bus.connect(A.graph.musicIn);
    tr.stats.liveBuses++;
    tr.stats.plays++;
    pos = { bar: Math.max(0, Math.min(opts.startBar, Math.max(0, source.length() - 1))), step: 0 };
    nextTime = A.ctx.currentTime + 0.06;
    queue = [];
    tr.state = 'playing';
    if (source.onStart) source.onStart();
    timer = setInterval(tick, INTERVAL);
    tick();
    if (!raf) raf = requestAnimationFrame(frame);
    emitState();
    return true;
  };

  tr.stop = (quiet) => {
    if (timer) { clearInterval(timer); timer = null; }
    const was = tr.state;
    if (bus) { releaseBus(bus, 300); bus = null; }
    queue = [];
    tr.current = null;
    if (was !== 'stopped' || tr.source) tr.stats.stops++;
    tr.state = 'stopped';
    const src = tr.source;
    tr.source = null;
    tr.paused = null;
    if (src && src.onStop) src.onStop();
    if (!quiet || was !== 'stopped') emitState();
  };

  // Pause keeps the source and bar so playback can resume from the start of that bar.
  tr.pause = (reason) => {
    if (tr.state !== 'playing') return;
    const keep = { source: tr.source, opts: Object.assign({}, opts), bar: tr.current ? tr.current.bar : pos.bar, reason: reason || '' };
    tr.stop(true);
    tr.paused = keep;
    tr.state = 'paused';
    emitState();
  };
  tr.resume = () => {
    const p = tr.paused;
    if (!p) return false;
    return A.resume().then(() => tr.play(p.source, Object.assign({}, p.opts, { startBar: p.bar })));
  };
  tr.isPlaying = (source) => tr.state === 'playing' && (!source || tr.source === source);
  tr.toggle = (source, o) => {
    if (tr.isPlaying(source)) { tr.stop(); return false; }
    return tr.play(source, o);
  };

  // Step through a source without audio to list {time, ev}. Used by automated checks.
  tr.walk = (source, bars, startTime) => {
    const items = [];
    let t = startTime || 0;
    const total = Math.min(bars, source.length());
    for (let b = 0; b < total; b++) {
      const info = source.bar(b);
      const stepDur = 60 / source.bpm() / info.perBeat;
      for (let s = 0; s < info.steps; s++) {
        (source.events(b, s, info) || []).forEach((ev) => items.push({ time: t, ev, bar: b, step: s, stepDur }));
        t += stepDur;
      }
    }
    return { items, end: t };
  };

  RC.transport = tr;
})(globalThis.RC || (globalThis.RC = {}));
