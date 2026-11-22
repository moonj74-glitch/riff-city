/* Local saving, save generation 2 (schema 3 since Riff City 1.2; schema 2 saves from 1.1 are
   upgraded after their exact text is archived).
   - The v2 save lives in its own keys. The v1 keys from Riff City 1.0 are only ever read:
     they are copied into v2 once, then left alone, so an old 1.0 page can keep using them
     without touching v2 progress.
   - Original bytes are preserved before any migration or repair, and a save from a newer
     version is never repaired or overwritten.
   - Every import (code or file) is fully validated before anything is replaced. */
(function (RC) {
  'use strict';
  const M = RC.model;
  const { clone } = RC.util;

  const V1 = { KEY: 'riffcity.save.v1', BACKUP: 'riffcity.backup.v1', CORRUPT: 'riffcity.corrupt.v1' };
  const V2 = { KEY: 'riffcity.save.v2', BACKUP: 'riffcity.backup.v2', RECOVERY: 'riffcity.recovery.v2', MIGRATION: 'riffcity.migration.v2', STARTED: 'riffcity.v2.started', UNDO: 'riffcity.undo.v2' };
  const CODE1 = 'RIFFCITY1:';
  const CODE2 = 'RIFFCITY2:';
  const MIGRATION_SLOTS = 3;
  const RECOVERY_SLOTS = 5;
  const TOP_KEYS = Object.keys(M.newState());

  const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
  const isRow = (v, n) => Array.isArray(v) && v.length === n && v.every((x) => x === 0 || x === 1);
  const isMelodySlot = (s) => s === null || s === 'r' || (Number.isInteger(s) && s >= 36 && s <= 96);
  const isBar8 = (v) => Array.isArray(v) && v.length === 8 && v.every(isMelodySlot);
  const BASS_DEG = [null, 'r', 'R', '3', '5', '8'];

  function validPattern(p) {
    return isObj(p) && M.ALL_ROWS.every((k) => isRow(p[k], M.STEPS));
  }
  function repairPattern(p) {
    if (!isObj(p)) return null;
    const out = M.emptyPattern();
    let any = false;
    M.ALL_ROWS.forEach((k) => { if (isRow(p[k], M.STEPS)) { out[k] = p[k].slice(); any = true; } });
    return any ? out : null;
  }
  function validKick(k) {
    return isObj(k) && [k.tune, k.punch, k.decay].every((x) => typeof x === 'number' && isFinite(x)) &&
      k.tune >= 30 && k.tune <= 90 && k.punch >= 0 && k.punch <= 2 && k.decay >= 0.05 && k.decay <= 1.5;
  }
  function validSection(s) {
    return isObj(s) && M.SECTION_TYPES.includes(s.type) && [2, 4].includes(s.bars) && M.DYNAMICS.includes(s.dyn) &&
      ['A', 'B'].includes(s.pattern) && ['main', 'boom', 'tight'].includes(s.kick) &&
      isObj(s.layers) && M.LAYERS.every((l) => typeof s.layers[l] === 'boolean');
  }

  // Repair a composition field by field; anything unusable falls back to the default.
  function repairComp(c) {
    const d = M.newComp();
    if (!isObj(c)) return { comp: d, fixed: 1 };
    let fixed = 0;
    const out = d;
    const take = (key, ok, val) => { if (ok) out[key] = clone(val); else if (val !== undefined) fixed++; };
    take('bpm', Number.isFinite(c.bpm) && c.bpm >= 60 && c.bpm <= 140, c.bpm);
    if (isObj(c.patterns)) {
      const a = repairPattern(c.patterns.A);
      if (a) out.patterns.A = a; else fixed++;
      out.patterns.B = c.patterns.B === null ? null : repairPattern(c.patterns.B);
    } else fixed++;
    take('arrangement', Array.isArray(c.arrangement) && c.arrangement.length >= 1 && c.arrangement.length <= 8 &&
      c.arrangement.every((x) => x === 'A' || x === 'B'), c.arrangement);
    if (isObj(c.melody) && isBar8(c.melody.response)) out.melody.response = c.melody.response.slice(); else fixed++;
    take('melodyInstrument', ['keys', 'lead', 'bell'].includes(c.melodyInstrument), c.melodyInstrument);
    take('percVoice', ['shaker', 'cowbell', 'can', 'bottle', 'gate'].includes(c.percVoice), c.percVoice);
    take('bassLock', isRow(c.bassLock, M.STEPS), c.bassLock);
    take('progression', Array.isArray(c.progression) && c.progression.length === 4 &&
      c.progression.every((x) => RC.theory.CHORD_ORDER.includes(x)), c.progression);
    take('bass', Array.isArray(c.bass) && c.bass.length === 4 &&
      c.bass.every((bar) => Array.isArray(bar) && bar.length === 8 && bar.every((x) => BASS_DEG.includes(x))), c.bass);
    take('waltz', isObj(c.waltz) && isRow(c.waltz.bass, 6) && isRow(c.waltz.chord, 6), c.waltz);
    take('sync', isObj(c.sync) && isRow(c.sync.kick, 8) && isRow(c.sync.accent, 8), c.sync);
    if (isObj(c.kicks)) ['main', 'boom', 'tight'].forEach((k) => { if (validKick(c.kicks[k])) out.kicks[k] = clone(c.kicks[k]); else fixed++; });
    else fixed++;
    take('song', c.song === null || (Array.isArray(c.song) && c.song.length >= 1 && c.song.length <= 12 && c.song.every(validSection)), c.song);
    if (out.patterns.B && !validPattern(out.patterns.B)) out.patterns.B = null;
    return { comp: out, fixed };
  }

  // Shared repair for the parts that are the same in v1 and v2 saves.
  function repairCommon(raw, st) {
    let fixed = 0;
    st.createdAt = Number.isFinite(raw.createdAt) ? raw.createdAt : Date.now();
    if (Number.isFinite(raw.updatedAt)) st.updatedAt = raw.updatedAt;
    if (isObj(raw.avatar)) {
      const a = raw.avatar;
      ['skin', 'hair', 'hairColor', 'top'].forEach((k) => { if (Number.isInteger(a[k]) && a[k] >= 0 && a[k] < 8) st.avatar[k] = a[k]; });
      if (typeof a.accessory === 'string' && a.accessory.length < 20) st.avatar.accessory = a.accessory;
    }
    if (typeof raw.avatarChosen === 'boolean') st.avatarChosen = raw.avatarChosen;
    if (isObj(raw.settings)) {
      const s = raw.settings;
      if (Number.isFinite(s.volume)) st.settings.volume = Math.min(1, Math.max(0, s.volume));
      ['muted', 'labels', 'captions', 'reducedMotion'].forEach((k) => { if (typeof s[k] === 'boolean') st.settings[k] = s[k]; });
    }
    const p = raw.progress;
    if (isObj(p.done)) M.MISSIONS.forEach((id) => { if (Number.isFinite(p.done[id])) st.progress.done[id] = p.done[id]; });
    if (isObj(p.plays)) M.MISSIONS.forEach((id) => { if (Number.isInteger(p.plays[id])) st.progress.plays[id] = p.plays[id]; });
    if (Array.isArray(p.found)) st.progress.found = p.found.filter((x) => typeof x === 'string').slice(0, 20);
    if (Array.isArray(p.glossary)) st.progress.glossary = p.glossary.filter((x) => typeof x === 'string').slice(0, 100);
    // Done missions must form an unbroken chain from the first one.
    let chain = true;
    M.MISSIONS.forEach((id) => { if (!chain) { if (st.progress.done[id]) { delete st.progress.done[id]; fixed++; } } else if (!st.progress.done[id]) chain = false; });
    const rc = repairComp(raw.comp);
    st.comp = rc.comp; fixed += rc.fixed;
    if (isObj(raw.runs)) {
      M.MISSIONS.forEach((id) => {
        const r = raw.runs[id];
        if (r === undefined) return;
        if (isObj(r) && Number.isInteger(r.step) && r.step >= 0 && r.step < 40 && M.isUnlocked(st, id)) {
          const rr = repairComp(r.comp);
          st.runs[id] = { step: r.step, replay: Boolean(r.replay), comp: rr.comp, data: isObj(r.data) ? clone(r.data) : {} };
          fixed += rr.fixed;
        } else fixed++;
      });
    }
    return fixed;
  }

  // A Riff City 1.0 save (schema 1) converted to the v2 shape. Throws if it is not one.
  function repairV1(raw) {
    if (!isObj(raw) || raw.schema !== 1 || !isObj(raw.progress)) throw new Error('Not a Riff City 1.0 save');
    const st = M.newState();
    const fixed = repairCommon(raw, st);
    return { state: st, fixed };
  }

  // A generation-2 save: schema 4 (this version), schema 3 (Riff City 1.2 to 1.4: arcade without
  // "by ear" records) or schema 2 (Riff City 1.1: no arcade). Older ones are upgraded after their
  // exact text is archived. Unknown fields are counted so the original can be preserved first.
  const OLDER = [2, 3, 4];
  const FROM = { 2: 'v2-1.1', 3: 'v2-1.2', 4: 'v2-1.4' };
  function repairV2(raw) {
    if (!isObj(raw) || (raw.schema !== M.SCHEMA && !OLDER.includes(raw.schema)) || !isObj(raw.progress)) throw new Error('Not a Riff City save');
    const st = M.newState();
    let fixed = repairCommon(raw, st);
    Object.keys(raw).forEach((k) => { if (!TOP_KEYS.includes(k) || (k === 'arcade' && raw.schema === 2) || (k === 'case2' && raw.schema < 5)) fixed++; });
    const rt = RC.kase.repairTown(raw.town);
    st.town = rt.town;
    fixed += rt.fixed;
    if (raw.schema >= 5) {
      const r2 = RC.kase2.repair(raw.case2, RC.kase.isComplete(st.town));
      st.case2 = r2.cs;
      fixed += r2.fixed;
    }
    if (raw.schema >= 3) {
      const ra = RC.arcade.repair(raw.arcade);
      st.arcade = ra.arcade;
      fixed += ra.fixed;
    }
    return { state: st, fixed, schema: raw.schema };
  }

  // Sort any parsed value: 'v2', 'v1', 'future' (a newer save format) or 'invalid'.
  function classify(raw) {
    if (!isObj(raw)) return 'invalid';
    if (raw.schema === M.SCHEMA || OLDER.includes(raw.schema)) return 'v2';
    if (raw.schema === 1) return 'v1';
    if (Number.isInteger(raw.schema) && raw.schema > M.SCHEMA) return 'future';
    return 'invalid';
  }
  // Parse and validate save text. Never throws.
  function readText(text, allowV1) {
    let raw;
    try { raw = JSON.parse(text); } catch (e) { return { kind: 'invalid' }; }
    const kind = classify(raw);
    try {
      if (kind === 'v2') { const r = repairV2(raw); return Object.assign({ kind, from: FROM[r.schema] || 'v2' }, r); }
      if (kind === 'v1' && allowV1) return Object.assign({ kind, from: 'v1' }, repairV1(raw));
    } catch (e) { return { kind: 'invalid' }; }
    return { kind: kind === 'v1' ? 'invalid' : kind };
  }

  const store = {
    available: false,
    mode: 'normal',        // normal | memory (storage blocked) | future | damaged | unprotected
    lastSavedAt: 0,
    lastError: '',
    notice: '',
    recovery: null,        // { backup } when a damaged v2 save needs the player's choice
  };

  function ls() {
    try { return globalThis.localStorage || null; } catch (e) { return null; }
  }
  const get = (k) => { try { return ls().getItem(k); } catch (e) { return null; } };
  const set = (k, v) => { ls().setItem(k, v); };
  store.probe = () => {
    const s = ls();
    if (!s) { store.available = false; return false; }
    try {
      s.setItem('riffcity.probe', '1');
      s.removeItem('riffcity.probe');
      store.available = true;
    } catch (e) { store.available = false; }
    return store.available;
  };
  store.canWrite = () => store.available && store.mode === 'normal';
  store.status = () => {
    if (!store.available) return 'Saving is blocked in this browser, so progress lasts only until you close the page. Copy a save code or download a backup to keep it.';
    if (store.mode === 'future') return 'Your saved progress comes from a newer version of Riff City. This version cannot open it and will not change it. You can play here, but nothing will be saved.';
    if (store.mode === 'damaged') return 'Your save could not be read. Choose what to do in the message on the title screen. Until then nothing is saved.';
    if (store.mode === 'unprotected') return 'Riff City could not keep a safe copy of your original save, so it is not saving anything over it. Free up browser storage and reload the page.';
    if (store.mode === 'stale') return 'Riff City was saved in another tab or window, so this page has stopped saving to keep that progress safe. Reload this page to continue from there.';
    if (store.lastError) return store.lastError;
    if (store.lastSavedAt) return 'Saved on this device at ' + new Date(store.lastSavedAt).toLocaleTimeString() + '.';
    return 'Progress saves on this device automatically.';
  };

  // Keep a bounded list of original save texts (newest last). Returns false if it could not.
  function pushRecovery(text, reason) {
    try {
      let list = [];
      try { list = JSON.parse(get(V2.RECOVERY) || '[]'); } catch (e) { list = []; }
      if (!Array.isArray(list)) list = [];
      if (list.some((x) => x && x.text === text)) return true;
      list.push({ at: Date.now(), reason, text });
      while (list.length > RECOVERY_SLOTS) list.shift();
      set(V2.RECOVERY, JSON.stringify(list));
      return true;
    } catch (e) { return false; }
  }
  // The migration archive keeps the exact v1 texts. Existing entries are never replaced.
  function archiveMigration(entry) {
    try {
      let list = [];
      const existing = get(V2.MIGRATION);
      if (existing) {
        list = JSON.parse(existing);
        if (!Array.isArray(list)) return false;
      }
      if (list.some((x) => x && x.main === entry.main && x.backup === entry.backup && x.corrupt === entry.corrupt)) return true;
      if (list.length >= MIGRATION_SLOTS) return false;
      list.push(entry);
      set(V2.MIGRATION, JSON.stringify(list));
      return get(V2.MIGRATION) === JSON.stringify(list);
    } catch (e) { return false; }
  }

  // Load the save. Never throws; reports what happened in store.notice and store.mode.
  store.load = () => {
    store.mode = 'normal';
    store.notice = '';
    store.recovery = null;
    store.probe();
    if (!store.available) {
      store.mode = 'memory';
      store.notice = 'This browser is blocking saved data, so progress lasts only until you close the page. Use a save code or a backup file in Settings to keep it.';
      return M.newState();
    }
    const t2 = get(V2.KEY);
    if (t2 !== null) {
      const r = readText(t2, false);
      if (r.kind === 'v2') {
        // An older save (schema 2 or 3): keep its exact text before this version ever rewrites it.
        if (r.schema < M.SCHEMA) {
          if (!archiveMigration({ at: Date.now(), app: RC.VERSION, kind: 'schema' + r.schema, main: t2, backup: get(V2.BACKUP) })) {
            store.mode = 'unprotected';
            store.notice = 'Riff City could not keep a safe copy of your save before updating it, so it has not changed anything. You can play, but progress will not be saved until browser storage has room. Reload to try again.';
            return r.state;
          }
          store.notice = 'Your save was updated for Riff City ' + RC.VERSION + '. A copy of the earlier save was kept. Older versions of Riff City cannot open the updated save; they leave it untouched.';
        }
        if (r.fixed) {
          if (pushRecovery(t2, 'repaired')) store.notice = 'Part of your save was damaged or not recognized and has been repaired. A copy of the original was kept.';
          else { store.mode = 'unprotected'; store.notice = store.status(); }
        }
        return r.state;
      }
      if (r.kind === 'future') {
        store.mode = 'future';
        store.notice = store.status();
        return M.newState();
      }
      // Damaged: keep the bytes, then let the player choose. Never fall back to old v1 progress.
      if (!pushRecovery(t2, 'damaged')) { store.mode = 'unprotected'; store.notice = store.status(); return M.newState(); }
      const b = get(V2.BACKUP);
      const rb = b ? readText(b, false) : { kind: 'none' };
      store.mode = 'damaged';
      store.recovery = { backup: rb.kind === 'v2' ? rb.state : null };
      store.notice = 'Your save could not be read. A copy was kept aside.';
      return M.newState();
    }
    // No v2 save. If v2 has been used before, start fresh: never re-import v1 automatically.
    if (get(V2.STARTED)) return M.newState();
    const t1 = get(V1.KEY);
    const b1 = get(V1.BACKUP);
    if (t1 === null && b1 === null) return M.newState();
    let source = null;
    [t1, b1].some((text) => {
      if (!text) return false;
      const r = readText(text, true);
      if (r.kind === 'v1') { source = r; return true; }
      return false;
    });
    const entry = { at: Date.now(), app: RC.VERSION, main: t1, backup: b1, corrupt: get(V1.CORRUPT) };
    const state = source ? source.state : M.newState();
    if (!archiveMigration(entry)) {
      store.mode = 'unprotected';
      store.notice = 'Riff City could not keep a safe copy of your Riff City 1.0 save, so it has not changed anything. You can play, but progress will not be saved until browser storage has room. Reload to try again.';
      return state;
    }
    if (!store.write(state)) {
      store.notice = 'Your Riff City 1.0 progress was loaded but could not be saved in this version yet: ' + store.lastError + ' Your old save was left untouched.';
      return state;
    }
    store.notice = source ? 'Your progress from Riff City 1.0 was copied into this version. Your old save was left untouched.'
      : 'Your Riff City 1.0 save could not be read, so this version started fresh. The old save was left untouched and a copy was kept.';
    return state;
  };

  // The exact save text this page last read or wrote (undefined until the first load), so a save
  // made by another tab of this version in the meantime is never overwritten (1.8.1).
  let known;
  const loadSave = store.load;
  store.load = () => { const st = loadSave(); known = get(V2.KEY); return st; };

  let lastBackupAt = 0;
  // Write the state as the v2 save. Returns true only when the browser accepted it.
  store.write = (state) => {
    if (!store.canWrite()) return false;
    try {
      state.schema = M.SCHEMA;
      state.version = RC.VERSION;
      const text = JSON.stringify(state);
      const prev = get(V2.KEY);
      // A newer version may have saved in another tab after this page loaded: never overwrite it.
      if (prev && !prev.startsWith('{"schema":' + M.SCHEMA + ',')) {
        let raw = null;
        try { raw = JSON.parse(prev); } catch (e) { raw = null; }
        if (classify(raw) === 'future') { store.mode = 'future'; store.lastError = store.status(); return false; }
      }
      if (known !== undefined && prev !== known) { store.mode = 'stale'; store.lastError = store.status(); return false; }
      // Keep a rolling backup of the previous good save, refreshed at most once a minute.
      if (prev && prev !== text && Date.now() - lastBackupAt > 60000) { set(V2.BACKUP, prev); lastBackupAt = Date.now(); }
      set(V2.KEY, text);
      known = text;
      if (!get(V2.STARTED)) set(V2.STARTED, String(Date.now()));
      store.lastSavedAt = Date.now();
      store.lastError = '';
      return true;
    } catch (e) {
      store.lastError = 'Saving failed because this browser\'s storage is full or blocked. Your last saved progress is still there. Copy a save code or download a backup to keep what you have now.';
      return false;
    }
  };
  store.save = (state) => {
    state.updatedAt = Date.now();
    return store.write(state);
  };
  // Copy the current save aside before a risky change. Returns true on success. The copy also goes
  // to the undo slot, which the once-a-minute rolling backup never overwrites (1.8.1), so
  // "Restore previous save" still undoes the change later.
  store.backupBeforeRisk = (state) => {
    if (!store.canWrite()) return false;
    try {
      const copy = get(V2.KEY) || JSON.stringify(state);
      set(V2.BACKUP, copy);
      set(V2.UNDO, copy);
      lastBackupAt = Date.now();
      return true;
    } catch (e) { return false; }
  };
  // The previous save: the undo copy from the last risky change if there is one, else the rolling backup.
  const previousText = () => [get(V2.UNDO), get(V2.BACKUP)].find((t) => t && readText(t, false).kind === 'v2') || null;
  store.hasBackup = () => store.available && Boolean(previousText());
  store.loadBackup = () => {
    const t = previousText();
    return t ? readText(t, false).state : null;
  };
  // Leave damaged/unprotected modes once the player has chosen what to do.
  store.resolveRecovery = () => { store.mode = 'normal'; store.recovery = null; };
  // Erase the current save but keep the backup, so an erase can still be undone.
  store.clearSave = () => {
    if (!store.canWrite()) return false;
    try { ls().removeItem(V2.KEY); known = null; return true; } catch (e) { return false; }
  };

  // ---------- Save codes and backup files ----------
  const b64enc = (str) => {
    const bytes = new TextEncoder().encode(str);
    let bin = '';
    bytes.forEach((b) => { bin += String.fromCharCode(b); });
    return btoa(bin);
  };
  const b64dec = (b64) => {
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  };
  store.exportCode = (state) => CODE2 + b64enc(JSON.stringify(Object.assign({}, state, { schema: M.SCHEMA, version: RC.VERSION })));
  store.backupFileText = (state) => '# Riff City save backup. Keep this file to restore your progress later.\n# Made ' +
    new Date().toISOString() + ' by Riff City ' + RC.VERSION + '.\n' + store.exportCode(state) + '\n';
  // Parse a save code or backup file text. Returns { state, from } or throws with a plain message.
  store.importText = (input) => {
    const text = String(input || '').split(/\r?\n/).filter((l) => !/^\s*#/.test(l)).join('').replace(/\s+/g, '');
    const prefix = text.startsWith(CODE2) ? CODE2 : text.startsWith(CODE1) ? CODE1 : null;
    if (!prefix) throw new Error('That is not a Riff City save code or backup. Codes start with ' + CODE2 + ' (or ' + CODE1 + ' from Riff City 1.0).');
    let json;
    try { json = b64dec(text.slice(prefix.length)); } catch (e) { throw new Error('That save code is incomplete or damaged. Copy the whole code and try again.'); }
    const r = readText(json, prefix === CODE1);
    if (r.kind === 'future') throw new Error('That save comes from a newer version of Riff City, so this version cannot open it. Nothing was changed.');
    if (r.kind !== 'v1' && r.kind !== 'v2') throw new Error('That save code is incomplete or damaged. Copy the whole code and try again.');
    if (prefix === CODE2 && r.kind !== 'v2') throw new Error('That save code is incomplete or damaged. Copy the whole code and try again.');
    return { state: r.state, from: r.from, fixed: r.fixed };
  };
  store.importCode = (code) => store.importText(code).state;

  // ---------- Song codes (1.8): one Studio song to share, never a whole save ----------
  const SONG1 = 'RIFFSONG1:';
  const SONG_MAX = 40000;   // a full composition encodes to well under 10 000 characters
  store.SONG_PREFIX = SONG1;
  store.exportSong = (comp, title) => SONG1 + b64enc(JSON.stringify({ app: 'riff-city', kind: 'song', v: 1, title: String(title || '').slice(0, 40), comp }));
  // Returns { comp, title, fixed } with every field validated, or throws with a plain message.
  store.importSong = (input) => {
    const text = String(input || '').replace(/\s+/g, '');
    const bad = 'That song code is incomplete or damaged. Copy the whole code and try again.';
    if (!text.startsWith(SONG1)) throw new Error('That is not a Riff City song code. Song codes start with ' + SONG1);
    if (text.length > SONG_MAX) throw new Error('That code is too long to be a Riff City song.');
    let raw;
    try { raw = JSON.parse(b64dec(text.slice(SONG1.length))); } catch (e) { throw new Error(bad); }
    if (!isObj(raw) || raw.app !== 'riff-city' || raw.kind !== 'song' || !isObj(raw.comp)) throw new Error(bad);
    if (raw.v !== 1) throw new Error('That song comes from a newer version of Riff City, so this version cannot open it.');
    const r = repairComp(raw.comp);
    return { comp: r.comp, fixed: r.fixed, title: typeof raw.title === 'string' ? raw.title.slice(0, 40) : '' };
  };

  store.repairComp = repairComp;
  store.repairV1 = repairV1;
  store.repairV2 = repairV2;
  store.readText = readText;
  store.KEYS = { V1, V2 };
  RC.store = store;
})(globalThis.RC || (globalThis.RC = {}));
