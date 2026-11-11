/* Visual reactions that follow the musical timeline: dancers, beat lights and
   sound captions. Reactions describe what is playing (instruments, accents,
   density, section changes). They never score the music. */
(function (RC) {
  'use strict';
  const { h } = RC.ui;
  const react = {};
  const reduced = () => Boolean(RC.app && RC.app.reducedMotion && RC.app.reducedMotion());
  const anim = (el, frames, ms) => { try { el.animate(frames, { duration: ms, easing: 'ease-out' }); } catch (e) { /* older browsers */ } };

  const LABEL = { kick: 'Kick', snare: 'Snare', clap: 'Clap', hat: 'Hi-hat', open: 'Open hat', cowbell: 'Cowbell', shaker: 'Shaker', crash: 'Crash',
    can: 'Can', bottle: 'Bottle', gate: 'Gate', bass: 'Bass', pluck: 'Bass', keys: 'Keys', lead: 'Lead', bell: 'Bell', horn: 'Horn', pad: 'Chord', stab: 'Chord' };
  const nameOf = (e) => (e.kind === 'drum' ? e.voice : e.inst);

  // figs: SVG <g class="fig"> elements. opts.isMine(it) filters the timeline.
  react.crowd = (figs, opts) => {
    opts = opts || {};
    let barHits = 0;
    let density = 4;
    let lastSection = null;
    const off = RC.bus.on('step', (it) => {
      if (opts.isMine && !opts.isMine(it)) return;
      if (it.step === 0) { density = barHits || density; barHits = 0; }
      barHits += it.evs.length;
      const names = new Set(it.evs.map(nameOf));
      const sec = it.info && it.info.meta ? it.info.meta.section : null;
      const sectionChange = it.step === 0 && sec && lastSection !== null && sec !== lastSection;
      if (it.step === 0 && sec) lastSection = sec;
      const amp = Math.min(10, 3 + density * 0.35);
      figs.forEach((f, i) => {
        if (reduced()) {
          if (names.has('kick') || names.has('snare') || names.has('clap')) anim(f, [{ opacity: 1 }, { opacity: 0.75 }, { opacity: 1 }], 180);
          return;
        }
        if (sectionChange) { anim(f, [{ transform: 'scaleX(1)' }, { transform: 'scaleX(-1)' }, { transform: 'scaleX(1)' }], 420); return; }
        if (names.has('kick') || names.has('bass') || names.has('pluck')) anim(f, [{ transform: 'translateY(0px)' }, { transform: `translateY(${amp}px) scaleY(0.97)` }, { transform: 'translateY(0px)' }], 170);
        if (names.has('snare') || names.has('clap') || names.has('stab')) {
          const l = f.querySelector('.fig-arm-l, .cf-arm-l');
          const r = f.querySelector('.fig-arm-r, .cf-arm-r');
          if (l) anim(l, [{ transform: 'rotate(0deg)' }, { transform: 'rotate(135deg)' }, { transform: 'rotate(0deg)' }], 220);
          if (r) anim(r, [{ transform: 'rotate(0deg)' }, { transform: 'rotate(-135deg)' }, { transform: 'rotate(0deg)' }], 220);
        }
        if ((names.has('hat') || names.has('shaker')) && i % 2 === 0) {
          const hd = f.querySelector('.fig-head, .cf-head');
          if (hd) anim(hd, [{ transform: 'rotate(0deg)' }, { transform: 'rotate(7deg)' }, { transform: 'rotate(0deg)' }], 140);
        }
        if (f.classList.contains('mentor') && (names.has('keys') || names.has('lead') || names.has('bell') || names.has('horn'))) {
          const r = f.querySelector('.fig-arm-r, .cf-arm-r');
          if (r) anim(r, [{ transform: 'rotate(0deg)' }, { transform: 'rotate(-40deg)' }, { transform: 'rotate(0deg)' }], 200);
        }
      });
    });
    return { dispose: off };
  };

  // Beat lights: one light per beat; beat 1 is marked.
  react.beatLights = (opts) => {
    opts = opts || {};
    const el = h('div.beat-lights', { 'aria-hidden': 'true' });
    let n = 0;
    const build = (beats) => {
      if (beats === n) return;
      n = beats;
      RC.ui.clear(el);
      for (let i = 0; i < beats; i++) el.appendChild(h('span.bl' + (i === 0 ? '.one' : ''), String(i + 1)));
    };
    build(opts.beats || 4);
    const off = RC.bus.on('step', (it) => {
      if (opts.isMine && !opts.isMine(it)) return;
      const info = it.info;
      if (!info) return;
      build(info.beats || Math.round(info.steps / info.perBeat));
      if (it.step % info.perBeat !== 0) return;
      const b = it.step / info.perBeat;
      el.querySelectorAll('.bl').forEach((x, i) => x.classList.toggle('lit', i === b));
    });
    const offT = RC.bus.on('transport', () => { if (RC.transport.state !== 'playing') el.querySelectorAll('.bl').forEach((x) => x.classList.remove('lit')); });
    return { el, dispose() { off(); offT(); } };
  };

  // Sound captions: names of the sounds on each step, for players who cannot rely on hearing.
  react.captions = (opts) => {
    opts = opts || {};
    const el = h('div.captions', { 'aria-hidden': 'true' });
    const off = RC.bus.on('step', (it) => {
      if (!RC.app.settings().captions) { el.hidden = true; return; }
      el.hidden = false;
      if (opts.isMine && !opts.isMine(it)) return;
      if (!it.evs.length) return;
      const names = Array.from(new Set(it.evs.map((e) => LABEL[nameOf(e)] || nameOf(e))));
      RC.ui.clear(el);
      names.forEach((nm) => el.appendChild(h('span.cap', nm)));
    });
    const offT = RC.bus.on('transport', () => { if (RC.transport.state !== 'playing') RC.ui.clear(el); });
    return { el, dispose() { off(); offT(); } };
  };

  // Scene windows and bulbs blink with the kick and snare.
  react.sceneLights = (sceneEl, opts) => {
    opts = opts || {};
    const off = RC.bus.on('step', (it) => {
      if (opts.isMine && !opts.isMine(it)) return;
      const names = new Set(it.evs.map(nameOf));
      if (names.has('kick') || names.has('bass') || names.has('pluck')) sceneEl.classList.toggle('pulse-a');
      if (names.has('snare') || names.has('clap') || names.has('stab')) sceneEl.classList.toggle('pulse-b');
    });
    return { dispose: off };
  };

  RC.react = react;
})(globalThis.RC || (globalThis.RC = {}));
