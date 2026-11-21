/* Riff City — core namespace, small utilities and an event bus.
   Every source file is a plain script wrapped in an IIFE that receives the
   shared RC namespace, so the same files run in the browser and in Node tests. */
(function (RC) {
  'use strict';

  RC.VERSION = '1.8.0';
  RC.BUILD = '__RC_BUILD__';

  const util = {
    clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); },
    range(n) { return Array.from({ length: n }, (_, i) => i); },
    clone(v) { return v === undefined ? undefined : JSON.parse(JSON.stringify(v)); },
    same(a, b) { return JSON.stringify(a) === JSON.stringify(b); },
    filled(n, v) { return Array.from({ length: n }, () => (typeof v === 'function' ? v() : v)); },
    hits(row) { return row.reduce((n, on) => n + (on ? 1 : 0), 0); },
    debounce(fn, ms) {
      let t = null;
      const d = (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
      d.flush = (...args) => { clearTimeout(t); fn(...args); };
      return d;
    },
    listJoin(items) {
      if (items.length <= 1) return items.join('');
      if (items.length === 2) return items[0] + ' and ' + items[1];
      return items.slice(0, -1).join(', ') + ' and ' + items[items.length - 1];
    },
    // Seeded random so dancers and decorations look the same every visit.
    rng(seed) {
      let s = seed >>> 0 || 1;
      return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; };
    },
  };
  RC.util = util;

  const handlers = new Map();
  RC.bus = {
    on(evt, fn) {
      if (!handlers.has(evt)) handlers.set(evt, new Set());
      handlers.get(evt).add(fn);
      return () => handlers.get(evt).delete(fn);
    },
    emit(evt, data) {
      const set = handlers.get(evt);
      if (!set) return;
      for (const fn of Array.from(set)) {
        try { fn(data); } catch (err) { console.error('[RC] handler for ' + evt + ' failed', err); }
      }
    },
  };
})(globalThis.RC || (globalThis.RC = {}));
