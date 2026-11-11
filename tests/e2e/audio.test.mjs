// Automated audio checks: offline renders of the real synth voices and timelines,
// plus live scheduling statistics. These verify generated timing and signal
// properties only. They cannot measure a device's output latency or replace listening.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { launch, open, startMusic } from './harness.mjs';

let browser; let page; let errors;
before(async () => { browser = await launch(); ({ page, errors } = await open(browser)); await startMusic(page); });
after(async () => { await browser.close(); });

test('drum hits land on the grid: onsets within 2 ms of the expected step times (the kick has a 3 ms attack)', async () => {
  const r = await page.evaluate(async () => {
    const p = RC.model.emptyPattern();
    p.kick = RC.model.row([0, 4, 8, 12]);
    const src = RC.sources.drumLoop(() => p, { bpm: () => 120 });
    const twoBars = Object.assign({}, src, { length: () => 2 });
    const walk = RC.transport.walk(twoBars, 2, 0.1);
    const buf = await RC.audio.renderEvents(walk.items.map((x) => ({ time: x.time, ev: x.ev })), walk.end + 1, 0.125);
    const d = buf.getChannelData(0);
    const sr = buf.sampleRate;
    // Onsets: 1 ms windows whose level jumps well above the previous 5 ms.
    const win = Math.round(sr / 1000);
    const lv = [];
    for (let i = 0; i + win <= d.length; i += win) { let m = 0; for (let j = i; j < i + win; j++) m = Math.max(m, Math.abs(d[j])); lv.push(m); }
    const onsets = [];
    for (let k = 5; k < lv.length; k++) {
      const before = Math.max(lv[k - 5], lv[k - 4], lv[k - 3], lv[k - 2], lv[k - 1]);
      if (lv[k] > 0.05 && lv[k] > before * 3 + 0.01 && (!onsets.length || k / 1000 - onsets[onsets.length - 1] > 0.1)) {
        let i0 = k * win;
        for (let i = (k - 2) * win; i < (k + 1) * win; i++) if (Math.abs(d[i]) > 0.01 && Math.abs(d[i]) > before * 2) { i0 = i; break; }
        onsets.push(i0 / sr);
      }
    }
    return { onsets, expected: walk.items.map((x) => x.time), peak: d.reduce((m, v) => Math.max(m, Math.abs(v)), 0) };
  });
  assert.equal(r.onsets.length, r.expected.length, 'one onset per scheduled kick: ' + JSON.stringify(r.onsets));
  r.onsets.forEach((t, i) => assert.ok(t - r.expected[i] > -0.0005 && t - r.expected[i] < 0.002, `onset ${i} at ${t.toFixed(4)} vs ${r.expected[i].toFixed(4)}`));
  assert.deepEqual(r.expected.map((t) => +(t - 0.1).toFixed(6)), [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5]);
});

test('every synthesized voice makes sound, stays finite and has the expected brightness order', async () => {
  const r = await page.evaluate(async () => {
    const out = {};
    const voices = [['kick', { kind: 'drum', voice: 'kick' }], ['snare', { kind: 'drum', voice: 'snare' }], ['clap', { kind: 'drum', voice: 'clap' }],
      ['hat', { kind: 'drum', voice: 'hat' }], ['open', { kind: 'drum', voice: 'open' }], ['cowbell', { kind: 'drum', voice: 'cowbell' }],
      ['shaker', { kind: 'drum', voice: 'shaker' }], ['crash', { kind: 'drum', voice: 'crash' }], ['can', { kind: 'drum', voice: 'can' }],
      ['bottle', { kind: 'drum', voice: 'bottle' }], ['gate', { kind: 'drum', voice: 'gate' }],
      ['keys', { kind: 'note', inst: 'keys', midi: 72, len: 4 }], ['lead', { kind: 'note', inst: 'lead', midi: 72, len: 4 }], ['bell', { kind: 'note', inst: 'bell', midi: 72, len: 4 }],
      ['bass', { kind: 'note', inst: 'bass', midi: 36, len: 4 }], ['pluck', { kind: 'note', inst: 'pluck', midi: 36, len: 2 }], ['horn', { kind: 'note', inst: 'horn', midi: 76, len: 4 }],
      ['pad', { kind: 'chord', inst: 'pad', midis: [60, 64, 67], len: 8 }], ['stab', { kind: 'chord', inst: 'stab', midis: [60, 64, 67], len: 1 }]];
    for (const [name, ev] of voices) {
      const buf = await RC.audio.renderEvents([{ time: 0.01, ev }], 2.4, 0.125);
      const d = buf.getChannelData(0);
      let peak = 0; let sum = 0; let zc = 0; let loud = 0; let finite = true;
      for (let i = 0; i < d.length; i++) { if (!Number.isFinite(d[i])) finite = false; peak = Math.max(peak, Math.abs(d[i])); sum += d[i] * d[i]; }
      // Brightness inside the audible part only. The zero-crossing rate saturates for noise (snare
      // and hi-hat both near 0.38, so the order flipped from run to run); the slope energy relative
      // to the signal energy grows with frequency and separates them (about 0.03 / 0.97 / 1.15).
      let e = 0; let de = 0;
      for (let i = 1; i < d.length; i++) if (Math.abs(d[i]) > peak * 0.05) { loud++; if ((d[i - 1] < 0) !== (d[i] < 0)) zc++; e += d[i] * d[i]; de += (d[i] - d[i - 1]) ** 2; }
      let lastLoud = 0;
      for (let i = 0; i < d.length; i++) if (Math.abs(d[i]) > peak * 0.01) lastLoud = i;
      out[name] = { peak, rms: Math.sqrt(sum / d.length), zcr: zc / Math.max(1, loud), bright: Math.sqrt(de / Math.max(1e-12, e)), finite, tail: lastLoud / buf.sampleRate };
    }
    return out;
  });
  for (const [name, v] of Object.entries(r)) {
    assert.ok(v.finite, name + ' is finite');
    assert.ok(v.peak > 0.05, name + ' makes sound (peak ' + v.peak.toFixed(3) + ')');
    assert.ok(v.peak < 1.6, name + ' does not blow up (peak ' + v.peak.toFixed(3) + ')');
  }
  assert.ok(r.kick.bright * 5 < r.snare.bright && r.snare.bright * 1.08 < r.hat.bright, 'kick darker than snare, snare darker than hi-hat: ' + [r.kick.bright, r.snare.bright, r.hat.bright].map((x) => x.toFixed(3)).join(' < '));
  assert.ok(r.bell.tail > r.keys.tail, 'the bell rings longer than the keys, as the timbre quiz says');
  assert.ok(r.open.tail > r.hat.tail, 'the open hat rings longer than the closed hat');
});

test('the 808 Lab decay setting really changes how long the kick rings', async () => {
  const r = await page.evaluate(async () => {
    const len = async (decay) => {
      const b = await RC.audio.renderDrum('kick', { tune: 50, punch: 1, decay });
      const d = b.getChannelData(0); let peak = 0; d.forEach((v) => { peak = Math.max(peak, Math.abs(v)); });
      let last = 0; for (let i = 0; i < d.length; i++) if (Math.abs(d[i]) > peak * 0.01) last = i;
      return last / b.sampleRate;
    };
    return { tight: await len(0.2), boom: await len(0.8) };
  });
  assert.ok(r.boom > r.tight * 2.5, 'boom ' + r.boom.toFixed(2) + ' s vs tight ' + r.tight.toFixed(2) + ' s');
});

test('a full song renders with every layer, its 3/4 interlude timing and a final hit', async () => {
  const r = await page.evaluate(async () => {
    const c = RC.model.newComp();
    c.patterns.A.snare = RC.model.row([4, 12]);
    c.patterns.B = RC.util.clone(c.patterns.A);
    c.melody.response = [64, 67, 72, null, 69, 67, 60, 'r'];
    c.progression = ['C', 'F', 'G', 'C'];
    c.bass = RC.model.bassFromStyle('rootFifth');
    c.waltz = { bass: [1, 0, 0, 0, 0, 0], chord: [0, 0, 1, 0, 1, 0] };
    const S = (t, b, l, d) => RC.model.section(t, b, l, d);
    c.song = [S('intro', 2, ['chords'], 'p'), S('verse', 4, ['drums', 'bass', 'chords'], 'mf'), S('interlude', 2, ['bass', 'chords', 'melody'], 'mf'),
      S('chorus', 4, ['drums', 'bass', 'chords', 'melody'], 'f'), S('outro', 2, ['chords', 'melody'], 'p')];
    const src = RC.sources.song(() => c, { ending: true });
    const w = RC.transport.walk(src, src.length(), 0);
    const kinds = new Set(w.items.map((x) => (x.ev.kind === 'drum' ? x.ev.voice : x.ev.inst)));
    const interludeSteps = w.items.filter((x) => x.bar >= 6 && x.bar < 8).map((x) => x.stepDur);
    const buf = await RC.audio.renderEvents(w.items.map((x) => ({ time: x.time, ev: Object.assign({ stepDur: x.stepDur }, x.ev) })), w.end + 2.5, 0.156, c.kicks, true);
    const d = buf.getChannelData(0);
    const sr = buf.sampleRate;
    const rmsAt = (t0, t1) => { let s = 0; let n = 0; for (let i = Math.floor(t0 * sr); i < Math.min(d.length, t1 * sr); i++) { s += d[i] * d[i]; n++; } return Math.sqrt(s / Math.max(1, n)); };
    const bar = 60 / 96 * 4;
    let peak = 0; d.forEach((v) => { peak = Math.max(peak, Math.abs(v)); });
    return { bars: src.length(), end: w.end, kinds: Array.from(kinds), interludeStep: interludeSteps[0], peak,
      introRms: rmsAt(0.2, 2 * bar), chorusRms: rmsAt(2 * bar + 4 * bar + 2 * 1.875 + 0.2, 2 * bar + 4 * bar + 2 * 1.875 + 4 * bar),
      endingRms: rmsAt(w.end - bar + 0.05, w.end - bar + 1.5) };
  });
  assert.equal(r.bars, 15, '14 bars plus the final hit');
  for (const k of ['kick', 'snare', 'hat', 'bass', 'pad', 'keys', 'pluck', 'stab', 'crash']) assert.ok(r.kinds.includes(k), 'song uses ' + k);
  assert.ok(Math.abs(r.interludeStep - 60 / 96 / 2) < 1e-9, '3/4 interlude steps are eighth notes at the song tempo');
  assert.ok(r.chorusRms > r.introRms * 1.5, 'the loud, thick chorus is clearly louder than the thin, soft intro');
  assert.ok(r.endingRms > 0.01, 'the final hit is audible');
  assert.ok(r.peak < 1.2, 'the mastered mix stays in range (peak ' + r.peak.toFixed(2) + ')');
});

test('live scheduling: steps are scheduled ahead of the clock at exact spacing', { timeout: 30000 }, async () => {
  const r = await page.evaluate(async () => {
    const p = RC.model.starterPattern();
    const src = RC.sources.drumLoop(() => p, { bpm: () => 110 });
    const times = [];
    const off = RC.bus.on('step', (it) => { if (it.src === src) times.push(it.t); });
    RC.transport.stats.late = 0; RC.transport.stats.minLead = Infinity;
    RC.transport.play(src, { loop: true });
    await new Promise((res) => setTimeout(res, 3000));
    RC.transport.stop();
    off();
    const gaps = times.slice(1).map((t, i) => t - times[i]);
    return { n: times.length, gaps, late: RC.transport.stats.late, minLead: RC.transport.stats.minLead, step: 60 / 110 / 4 };
  });
  assert.ok(r.n >= 18, 'steps were heard: ' + r.n);
  assert.equal(r.late, 0, 'no step scheduled after its time');
  assert.ok(r.minLead > 0.005, 'minimum lead ' + r.minLead.toFixed(3) + ' s');
  r.gaps.forEach((g) => assert.ok(Math.abs(g - r.step) < 1e-6, 'gap ' + g));
});

test('no script errors', () => { assert.deepEqual(errors, []); });
