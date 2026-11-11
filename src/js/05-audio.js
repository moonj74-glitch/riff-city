/* Audio engine. Every sound in Riff City is synthesized here from oscillators and
   noise: there are no recorded samples. Drum hits are pre-rendered to buffers with
   an OfflineAudioContext; pitched instruments are synthesized live. */
(function (RC) {
  'use strict';
  const T = RC.theory;

  const audio = {
    ctx: null,
    ready: false,
    failed: '',
    buffers: {},
    volume: 0.8,
    muted: false,
    layerGain: { drums: 1, bass: 1, chords: 1, melody: 1 },
  };

  const noiseCache = new WeakMap();
  function noise(ctx) {
    if (noiseCache.has(ctx)) return noiseCache.get(ctx);
    const len = Math.floor(ctx.sampleRate * 2);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let seed = 22222;
    for (let i = 0; i < len; i++) { seed = (seed * 16807) % 2147483647; d[i] = (seed / 2147483647) * 2 - 1; }
    noiseCache.set(ctx, buf);
    return buf;
  }
  function noiseSrc(ctx, t, dur) {
    const s = ctx.createBufferSource();
    s.buffer = noise(ctx);
    s.start(t, Math.random() * 0.5);
    s.stop(t + dur);
    return s;
  }
  function osc(ctx, type, f, t, dur) {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    o.start(t);
    o.stop(t + dur);
    return o;
  }
  function filt(ctx, type, f, q) {
    const b = ctx.createBiquadFilter();
    b.type = type;
    b.frequency.value = f;
    if (q !== undefined) b.Q.value = q;
    return b;
  }
  function env(ctx, t, peak, attack, decayTo, decayTime) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(decayTo, t + attack + decayTime);
    return g;
  }
  const softCurve = (() => {
    const n = 1024;
    const c = new Float32Array(n);
    for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1; c[i] = Math.tanh(1.8 * x) / Math.tanh(1.8); }
    return c;
  })();

  // ---------------- Drum voices (work in any BaseAudioContext) ----------------
  const DRUMS = {
    kick(ctx, out, t, p) {
      p = p || { tune: 50, punch: 1, decay: 0.45 };
      const dur = p.decay + 0.06;
      const o = osc(ctx, 'sine', p.tune * (1 + 3 * p.punch), t, dur);
      o.frequency.exponentialRampToValueAtTime(p.tune * 1.25, t + 0.035 + 0.02 * p.punch);
      o.frequency.exponentialRampToValueAtTime(p.tune, t + Math.max(0.1, p.decay * 0.5));
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(1, t + 0.003);
      g.gain.exponentialRampToValueAtTime(0.45, t + Math.min(0.12, p.decay * 0.3));
      g.gain.exponentialRampToValueAtTime(0.0008, t + p.decay);
      const sh = ctx.createWaveShaper();
      sh.curve = softCurve;
      const lvl = ctx.createGain();
      lvl.gain.value = 0.9;
      o.connect(g); g.connect(sh); sh.connect(lvl); lvl.connect(out);
      const n = noiseSrc(ctx, t, 0.02);
      const hp = filt(ctx, 'highpass', 1800);
      const ng = env(ctx, t, 0.28 * Math.min(1.2, 0.4 + p.punch * 0.6), 0.001, 0.001, 0.008);
      n.connect(hp); hp.connect(ng); ng.connect(out);
      return dur;
    },
    snare(ctx, out, t) {
      const n = noiseSrc(ctx, t, 0.3);
      const hp = filt(ctx, 'highpass', 1300);
      const pk = filt(ctx, 'peaking', 5000, 1);
      pk.gain.value = 4;
      const ng = env(ctx, t, 0.55, 0.002, 0.001, 0.2);
      n.connect(hp); hp.connect(pk); pk.connect(ng); ng.connect(out);
      const o = osc(ctx, 'triangle', 260, t, 0.16);
      o.frequency.exponentialRampToValueAtTime(185, t + 0.03);
      const og = env(ctx, t, 0.55, 0.002, 0.001, 0.12);
      o.connect(og); og.connect(out);
      const o2 = osc(ctx, 'sine', 330, t, 0.1);
      const og2 = env(ctx, t, 0.2, 0.002, 0.001, 0.07);
      o2.connect(og2); og2.connect(out);
      return 0.3;
    },
    clap(ctx, out, t) {
      const n = noiseSrc(ctx, t, 0.3);
      const bp = filt(ctx, 'bandpass', 1150, 0.9);
      const hp = filt(ctx, 'highpass', 650);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      [0, 0.011, 0.023].forEach((d) => {
        g.gain.setValueAtTime(0.0001, t + d);
        g.gain.exponentialRampToValueAtTime(0.85, t + d + 0.001);
        g.gain.exponentialRampToValueAtTime(0.12, t + d + 0.009);
      });
      g.gain.setValueAtTime(0.0001, t + 0.034);
      g.gain.exponentialRampToValueAtTime(0.8, t + 0.035);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      n.connect(bp); bp.connect(hp); hp.connect(g); g.connect(out);
      return 0.3;
    },
    hat(ctx, out, t, open) {
      const dur = open ? 0.36 : 0.06;
      const mix = ctx.createGain();
      mix.gain.value = 0.16;
      [2, 3, 4.16, 5.43, 6.79, 8.21].forEach((r) => { osc(ctx, 'square', 40 * r, t, dur + 0.02).connect(mix); });
      const bp = filt(ctx, 'bandpass', 10000, 0.8);
      const hp = filt(ctx, 'highpass', 7000);
      const g = env(ctx, t, open ? 0.6 : 0.75, 0.001, 0.001, dur);
      mix.connect(bp); bp.connect(hp); hp.connect(g); g.connect(out);
      return dur + 0.02;
    },
    open(ctx, out, t) { return DRUMS.hat(ctx, out, t, true); },
    cowbell(ctx, out, t) {
      const mix = ctx.createGain();
      mix.gain.value = 0.25;
      [540, 800].forEach((f) => { osc(ctx, 'square', f, t, 0.4).connect(mix); });
      const bp = filt(ctx, 'bandpass', 1900, 0.8);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.9, t + 0.002);
      g.gain.exponentialRampToValueAtTime(0.25, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
      mix.connect(bp); bp.connect(g); g.connect(out);
      return 0.4;
    },
    shaker(ctx, out, t) {
      const n = noiseSrc(ctx, t, 0.14);
      const hp = filt(ctx, 'highpass', 5500);
      const g = env(ctx, t, 0.45, 0.018, 0.001, 0.09);
      n.connect(hp); hp.connect(g); g.connect(out);
      return 0.14;
    },
    crash(ctx, out, t) {
      const n = noiseSrc(ctx, t, 2.2);
      const hp = filt(ctx, 'highpass', 3500);
      const g = env(ctx, t, 0.45, 0.002, 0.001, 2.0);
      n.connect(hp); hp.connect(g); g.connect(out);
      const mix = ctx.createGain();
      mix.gain.value = 0.06;
      [2, 3, 4.16, 5.43, 6.79, 8.21].forEach((r) => { osc(ctx, 'square', 63 * r, t, 2.1).connect(mix); });
      const bp = filt(ctx, 'bandpass', 8000, 0.6);
      const g2 = env(ctx, t, 0.5, 0.002, 0.001, 1.6);
      mix.connect(bp); bp.connect(g2); g2.connect(out);
      return 2.2;
    },
    // Found sounds hidden around the neighborhood map.
    can(ctx, out, t) {
      [[410, 0.3], [1083, 0.18], [1530, 0.12], [2290, 0.07]].forEach(([f, d], i) => {
        const o = osc(ctx, 'sine', f, t, d + 0.02);
        const g = env(ctx, t, [0.5, 0.3, 0.22, 0.15][i], 0.001, 0.001, d);
        o.connect(g); g.connect(out);
      });
      const n = noiseSrc(ctx, t, 0.03);
      const bp = filt(ctx, 'bandpass', 3000, 1);
      const ng = env(ctx, t, 0.4, 0.001, 0.001, 0.02);
      n.connect(bp); bp.connect(ng); ng.connect(out);
      return 0.35;
    },
    bottle(ctx, out, t) {
      const o = osc(ctx, 'sine', 590, t, 0.3);
      o.frequency.exponentialRampToValueAtTime(640, t + 0.05);
      const g = env(ctx, t, 0.6, 0.004, 0.001, 0.24);
      o.connect(g); g.connect(out);
      const n = noiseSrc(ctx, t, 0.08);
      const bp = filt(ctx, 'bandpass', 640, 6);
      const ng = env(ctx, t, 0.5, 0.003, 0.001, 0.06);
      n.connect(bp); bp.connect(ng); ng.connect(out);
      return 0.3;
    },
    gate(ctx, out, t) {
      const n = noiseSrc(ctx, t, 0.24);
      const bp = filt(ctx, 'bandpass', 2600, 2.5);
      const am = ctx.createGain();
      am.gain.value = 0;
      const lfo = osc(ctx, 'square', 34, t, 0.24);
      const depth = ctx.createGain();
      depth.gain.value = 0.5;
      lfo.connect(depth); depth.connect(am.gain);
      const g = env(ctx, t, 0.9, 0.002, 0.001, 0.2);
      n.connect(bp); bp.connect(am); am.connect(g); g.connect(out);
      return 0.25;
    },
  };
  audio.DRUMS = DRUMS;
  audio.DRUM_LENGTH = { kick: 1.6, snare: 0.32, clap: 0.32, hat: 0.1, open: 0.4, cowbell: 0.42, shaker: 0.16, crash: 2.3, can: 0.4, bottle: 0.32, gate: 0.27 };

  // ---------------- Pitched voices ----------------
  function adsr(ctx, t, dur, a, peak, sus, rel) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, sus), t + a + Math.max(0.05, Math.min(0.4, dur * 0.5)));
    g.gain.setValueAtTime(Math.max(0.0002, sus), t + Math.max(a + 0.05, dur));
    g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(a + 0.05, dur) + rel);
    return g;
  }
  const VOICES = {
    // Electric-piano style tone made with simple FM synthesis.
    keys(ctx, out, t, midi, dur, vel) {
      const f = T.freq(midi);
      const end = dur + 0.45;
      const car = osc(ctx, 'sine', f, t, end);
      const mod = osc(ctx, 'sine', f, t, end);
      const idx = ctx.createGain();
      idx.gain.setValueAtTime(f * 2.2, t);
      idx.gain.exponentialRampToValueAtTime(f * 0.35, t + 0.45);
      mod.connect(idx); idx.connect(car.frequency);
      const tine = osc(ctx, 'sine', f * 4, t, 0.2);
      const tg = env(ctx, t, 0.05 * vel, 0.002, 0.0001, 0.15);
      tine.connect(tg); tg.connect(out);
      const g = adsr(ctx, t, dur, 0.005, 0.5 * vel, 0.24 * vel, 0.35);
      const lp = filt(ctx, 'lowpass', 4200, 0.4);
      car.connect(lp); lp.connect(g); g.connect(out);
    },
    lead(ctx, out, t, midi, dur, vel) {
      const f = T.freq(midi);
      const end = dur + 0.25;
      const a = osc(ctx, 'sawtooth', f, t, end);
      const b = osc(ctx, 'square', f, t, end);
      b.detune.value = 7;
      const vib = osc(ctx, 'sine', 5.5, t, end);
      const vd = ctx.createGain();
      vd.gain.setValueAtTime(0, t);
      vd.gain.linearRampToValueAtTime(5, t + Math.min(0.4, dur));
      vib.connect(vd); vd.connect(a.detune); vd.connect(b.detune);
      const lp = filt(ctx, 'lowpass', 2600, 1.2);
      lp.frequency.setValueAtTime(3200, t);
      lp.frequency.exponentialRampToValueAtTime(1500, t + 0.25);
      const mix = ctx.createGain();
      mix.gain.value = 0.5;
      const g = adsr(ctx, t, dur, 0.012, 0.46 * vel, 0.34 * vel, 0.18);
      a.connect(mix); b.connect(mix); mix.connect(lp); lp.connect(g); g.connect(out);
    },
    bell(ctx, out, t, midi, dur, vel) {
      const f = T.freq(midi);
      const end = Math.max(dur, 0.4) + 1.2;
      const car = osc(ctx, 'sine', f, t, end);
      const mod = osc(ctx, 'sine', f * 3.5, t, end);
      const idx = ctx.createGain();
      idx.gain.setValueAtTime(f * 3, t);
      idx.gain.exponentialRampToValueAtTime(f * 0.2, t + 1);
      mod.connect(idx); idx.connect(car.frequency);
      const g = env(ctx, t, 0.46 * vel, 0.002, 0.0001, end - 0.05);
      car.connect(g); g.connect(out);
    },
    bass(ctx, out, t, midi, dur, vel) {
      const f = T.freq(midi);
      const end = dur + 0.12;
      const saw = osc(ctx, 'sawtooth', f, t, end);
      const sub = osc(ctx, 'sine', f, t, end);
      const lp = filt(ctx, 'lowpass', 900, 5);
      lp.frequency.setValueAtTime(1100, t);
      lp.frequency.exponentialRampToValueAtTime(260, t + 0.22);
      const sg = ctx.createGain();
      sg.gain.value = 0.22;
      const subg = ctx.createGain();
      subg.gain.value = 0.45;
      const g = adsr(ctx, t, Math.max(0.08, dur - 0.02), 0.004, 0.62 * vel, 0.46 * vel, 0.06);
      saw.connect(sg); sg.connect(lp); sub.connect(subg); subg.connect(lp); lp.connect(g); g.connect(out);
    },
    pluck(ctx, out, t, midi, dur, vel) {
      const f = T.freq(midi);
      const a = osc(ctx, 'triangle', f, t, 0.6);
      const b = osc(ctx, 'sine', f, t, 0.6);
      const g = env(ctx, t, 0.6 * vel, 0.003, 0.0001, 0.5);
      a.connect(g); b.connect(g); g.connect(out);
    },
    horn(ctx, out, t, midi, dur, vel) {
      const f = T.freq(midi);
      const end = dur + 0.15;
      const a = osc(ctx, 'sawtooth', f, t, end);
      const b = osc(ctx, 'sawtooth', f, t, end);
      b.detune.value = -9;
      const lp = filt(ctx, 'lowpass', 900, 2);
      lp.frequency.setValueAtTime(700, t);
      lp.frequency.exponentialRampToValueAtTime(2400, t + 0.05);
      lp.frequency.exponentialRampToValueAtTime(1300, t + 0.2);
      const mix = ctx.createGain();
      mix.gain.value = 0.5;
      const g = adsr(ctx, t, dur, 0.02, 0.2 * vel, 0.14 * vel, 0.1);
      a.connect(mix); b.connect(mix); mix.connect(lp); lp.connect(g); g.connect(out);
    },
  };
  const CHORD_VOICES = {
    pad(ctx, out, t, midis, dur, vel) {
      const lp = filt(ctx, 'lowpass', 1500, 0.6);
      const g = adsr(ctx, t, dur, 0.04, 0.135 * vel, 0.1 * vel, 0.4);
      lp.connect(g); g.connect(out);
      midis.forEach((m) => {
        [-7, 7].forEach((d) => {
          const o = osc(ctx, 'sawtooth', T.freq(m), t, dur + 0.45);
          o.detune.value = d;
          o.connect(lp);
        });
      });
    },
    stab(ctx, out, t, midis, dur, vel) {
      const lp = filt(ctx, 'lowpass', 2300, 0.5);
      const g = env(ctx, t, 0.17 * vel, 0.004, 0.0001, 0.22);
      lp.connect(g); g.connect(out);
      midis.forEach((m) => {
        osc(ctx, 'triangle', T.freq(m), t, 0.3).connect(lp);
        const s = osc(ctx, 'sawtooth', T.freq(m), t, 0.3);
        const sg = ctx.createGain();
        sg.gain.value = 0.3;
        s.connect(sg); sg.connect(lp);
      });
    },
  };
  audio.VOICES = VOICES;
  audio.CHORD_VOICES = CHORD_VOICES;
  audio.LAYER_OF = { kick: 'drums', snare: 'drums', clap: 'drums', hat: 'drums', open: 'drums', cowbell: 'drums', shaker: 'drums', crash: 'drums',
    can: 'drums', bottle: 'drums', gate: 'drums', keys: 'melody', lead: 'melody', bell: 'melody', bass: 'bass', pluck: 'bass', horn: 'melody', pad: 'chords', stab: 'chords' };

  // ---------------- Graph ----------------
  function makeImpulse(ctx, seconds) {
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      let seed = 1234 + ch * 777;
      for (let i = 0; i < len; i++) {
        seed = (seed * 16807) % 2147483647;
        const r = (seed / 2147483647) * 2 - 1;
        const pre = i < ctx.sampleRate * 0.012 ? 0 : 1;
        d[i] = r * pre * Math.pow(1 - i / len, 3.2) * 0.6;
      }
    }
    return buf;
  }

  // Master chain shared by live playback and offline renders: headroom trim, gentle
  // compression, then a fast limiter so stacked layers never clip the output.
  // (From the unreleased 1.0 "final look" work; first shipped in 1.6.0.)
  const MIX_TRIM = 0.6;
  function masterChain(ctx, dest) {
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.knee.value = 10;
    comp.ratio.value = 3;
    comp.attack.value = 0.004;
    comp.release.value = 0.2;
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -1.5;
    limiter.knee.value = 0;
    limiter.ratio.value = 20;
    limiter.attack.value = 0.001;
    limiter.release.value = 0.1;
    comp.connect(limiter);
    limiter.connect(dest);
    return comp;
  }
  function buildGraph(ctx) {
    const musicIn = ctx.createGain();
    musicIn.gain.value = MIX_TRIM;
    const master = ctx.createGain();
    const send = ctx.createGain();
    send.gain.value = 0.14;
    const verb = ctx.createConvolver();
    verb.buffer = makeImpulse(ctx, 1.6);
    musicIn.connect(master);
    musicIn.connect(send); send.connect(verb); verb.connect(master);
    const comp = masterChain(ctx, ctx.destination);
    master.connect(comp);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 512;
    master.connect(analyser);
    return { musicIn, master, comp, analyser };
  }

  const Ctor = () => globalThis.AudioContext || globalThis.webkitAudioContext;
  const OfflineCtor = () => globalThis.OfflineAudioContext || globalThis.webkitOfflineAudioContext;
  audio.supported = () => Boolean(Ctor() && OfflineCtor());

  // Render one drum voice to a buffer. Used for the live kit and the 808 Lab.
  audio.renderDrum = (voice, params) => {
    const sr = audio.ctx ? audio.ctx.sampleRate : 44100;
    const len = Math.ceil(sr * (voice === 'kick' ? Math.min(1.6, params.decay + 0.1) : audio.DRUM_LENGTH[voice]));
    const Off = OfflineCtor();
    const oc = new Off(1, len, sr);
    DRUMS[voice](oc, oc.destination, 0, params);
    return oc.startRendering();
  };

  // Must be called from inside a user gesture (click, tap or key press).
  audio.init = () => {
    if (audio.ctx) return audio.resume();
    const C = Ctor();
    if (!C || !OfflineCtor()) {
      audio.failed = 'This browser cannot play Web Audio. Try a current version of Chrome, Edge, Firefox or Safari.';
      return Promise.reject(new Error(audio.failed));
    }
    try { if (globalThis.navigator && navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* optional */ }
    const ctx = new C({ latencyHint: 'interactive' });
    audio.ctx = ctx;
    audio.graph = buildGraph(ctx);
    audio.applyVolume();
    // Unlock on iOS by playing a silent buffer inside the gesture.
    const s = ctx.createBufferSource();
    s.buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
    s.connect(ctx.destination);
    s.start(0);
    const resumed = ctx.state === 'running' ? Promise.resolve() : ctx.resume();
    const voices = ['snare', 'clap', 'hat', 'open', 'cowbell', 'shaker', 'crash', 'can', 'bottle', 'gate'];
    const renders = voices.map((v) => audio.renderDrum(v, null).then((b) => { audio.buffers[v] = b; }));
    renders.push(audio.setKick('main', RC.model.KICK_DEFAULT));
    ctx.onstatechange = () => RC.bus.emit('audio:state', ctx.state);
    return Promise.all([resumed].concat(renders)).then(() => { audio.ready = true; RC.bus.emit('audio:ready'); });
  };
  audio.resume = () => {
    if (!audio.ctx) return Promise.reject(new Error('Audio has not started yet'));
    return audio.ctx.state === 'running' ? Promise.resolve() : audio.ctx.resume();
  };
  audio.running = () => Boolean(audio.ctx && audio.ctx.state === 'running');
  audio.now = () => (audio.ctx ? audio.ctx.currentTime : 0);
  // Best estimate of when scheduled audio actually reaches the speakers.
  audio.outputDelay = () => {
    const c = audio.ctx;
    if (!c) return 0;
    const v = (c.outputLatency || 0) || (c.baseLatency || 0);
    return Number.isFinite(v) ? Math.min(0.5, Math.max(0, v)) : 0;
  };

  // Convert a DOM event timestamp to audio-clock time as heard, using the browser's
  // own output timestamp. Device delay the browser does not report is not included.
  audio.eventTime = (e) => {
    const c = audio.ctx;
    if (!c) return 0;
    if (c.getOutputTimestamp && e && Number.isFinite(e.timeStamp)) {
      const ts = c.getOutputTimestamp();
      if (ts && ts.contextTime > 0 && ts.performanceTime > 0) return ts.contextTime + (e.timeStamp - ts.performanceTime) / 1000;
    }
    return c.currentTime - audio.outputDelay();
  };
  const kickParams = {};
  audio.kickParams = (kit) => kickParams[kit] || RC.model.KICK_DEFAULT;
  audio.setKick = (kit, params) => {
    kickParams[kit] = { tune: params.tune, punch: params.punch, decay: params.decay };
    if (!audio.ctx) return Promise.resolve();
    const want = JSON.stringify(kickParams[kit]);
    return audio.renderDrum('kick', kickParams[kit]).then((b) => {
      if (JSON.stringify(kickParams[kit]) === want) audio.buffers['kick:' + kit] = b;
    });
  };
  audio.syncKicks = (kicks) => Promise.all(['main', 'boom', 'tight'].map((k) => {
    const cur = kickParams[k];
    if (cur && JSON.stringify(cur) === JSON.stringify(kicks[k]) && audio.buffers['kick:' + k]) return Promise.resolve();
    return audio.setKick(k, kicks[k]);
  }));

  audio.setVolume = (v) => { audio.volume = v; audio.applyVolume(); };
  audio.setMuted = (m) => { audio.muted = m; audio.applyVolume(); };
  audio.applyVolume = () => {
    if (!audio.graph) return;
    const target = audio.muted ? 0 : audio.volume * audio.volume;
    audio.graph.master.gain.setTargetAtTime(target, audio.ctx.currentTime, 0.015);
  };
  audio.setLayerGain = (layer, g) => { audio.layerGain[layer] = g; };

  // Play one event at a time on a destination node. ev.kind: drum | note | chord.
  audio.play = (ev, t, dest, stepDur) => {
    const ctx = audio.ctx;
    if (!ctx) return;
    const name = ev.kind === 'drum' ? ev.voice : ev.inst;
    const layer = ev.layer || audio.LAYER_OF[name] || 'drums';
    const vel = (ev.vel === undefined ? 1 : ev.vel) * (audio.layerGain[layer] === undefined ? 1 : audio.layerGain[layer]);
    if (vel <= 0.001) return;
    let out = dest;
    if (ev.pan) {
      const p = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
      if (p) { p.pan.value = ev.pan; p.connect(dest); out = p; }
    }
    if (ev.kind === 'drum') {
      const key = ev.voice === 'kick' ? 'kick:' + (ev.kit || 'main') : ev.voice;
      const buf = audio.buffers[key] || (ev.voice === 'kick' ? audio.buffers['kick:main'] : null);
      if (!buf) return;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const g = ctx.createGain();
      g.gain.value = vel;
      src.connect(g); g.connect(out);
      src.start(t);
      return;
    }
    const dur = Math.max(0.05, (ev.len || 1) * stepDur - 0.01);
    if (ev.kind === 'note') VOICES[ev.inst](ctx, out, t, ev.midi, dur, Math.min(1.2, vel));
    else if (ev.kind === 'chord') CHORD_VOICES[ev.inst](ctx, out, t, ev.midis, dur, Math.min(1.2, vel));
  };

  // Short sounds for button presses and editor previews, outside the transport.
  audio.preview = (ev, stepDur) => {
    if (!audio.ctx || !audio.graph) return;
    audio.play(ev, audio.ctx.currentTime + 0.01, audio.graph.musicIn, stepDur || 0.16);
  };

  // Offline render of a list of {time, ev} for automated signal checks.
  audio.renderEvents = (items, seconds, stepDur, kicks, master) => {
    const sr = 44100;
    const Off = OfflineCtor();
    const oc = new Off(1, Math.ceil(sr * seconds), sr);
    const out = oc.createGain();
    if (master) {
      // Same chain as live playback at the default volume (0.8, applied squared).
      out.gain.value = MIX_TRIM * 0.64;
      out.connect(masterChain(oc, oc.destination));
    } else out.connect(oc.destination);
    items.forEach(({ time, ev }) => {
      if (ev.kind === 'drum') {
        const params = ev.voice === 'kick' ? (kicks && kicks[ev.kit || 'main']) || RC.model.KICK_DEFAULT : null;
        const g = oc.createGain();
        g.gain.value = ev.vel === undefined ? 1 : ev.vel;
        g.connect(out);
        DRUMS[ev.voice](oc, g, time, params);
      } else {
        const sd = typeof stepDur === 'function' ? stepDur(ev) : (ev.stepDur || stepDur);
        const dur = Math.max(0.05, (ev.len || 1) * sd - 0.01);
        if (ev.kind === 'note') VOICES[ev.inst](oc, out, time, ev.midi, dur, ev.vel || 1);
        else if (ev.kind === 'chord') CHORD_VOICES[ev.inst](oc, out, time, ev.midis, dur, ev.vel || 1);
      }
    });
    return oc.startRendering();
  };

  RC.audio = audio;
})(globalThis.RC || (globalThis.RC = {}));
