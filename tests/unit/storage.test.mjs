// Save generation 2: migration from Riff City 1.0, preservation of original bytes,
// damaged and future saves, failed writes, codes and backup files.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadRC, plain } from './load.mjs';

function memoryStorage(opts = {}) {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { if (opts.failOn && opts.failOn(k)) throw new Error('QuotaExceededError'); m.set(k, String(v)); },
    removeItem: (k) => m.delete(k),
    _m: m,
  };
}
// A save exactly as Riff City 1.0 wrote it (schema 1, no town).
function v1Save(RC, edit) {
  const st = RC.model.newState();
  delete st.town;
  st.schema = 1;
  st.version = '1.0.0';
  st.progress.done = { block: 111, rooftop: 222 };
  st.comp.arrangement = ['A', 'B', 'A', 'B'];
  st.comp.patterns.B = RC.model.starterPattern();
  st.comp.melody.response = [64, 67, 72, null, 69, 67, 60, 'r'];
  if (edit) edit(st);
  return JSON.stringify(st);
}

test('a brand-new player gets the current schema and nothing is written until the first save', () => {
  const ls = memoryStorage();
  const RC = loadRC({ localStorage: ls });
  const st = RC.store.load();
  assert.equal(st.schema, RC.model.SCHEMA);
  assert.equal(ls._m.size, 0);
  assert.equal(RC.store.save(st), true);
  assert.ok(ls.getItem('riffcity.save.v2'));
  assert.ok(ls.getItem('riffcity.v2.started'));
  assert.equal(ls.getItem('riffcity.save.v1'), null, 'v1 keys are never written');
});

test('a Riff City 1.0 save is copied into v2 once; the originals are archived and left untouched', () => {
  const ls = memoryStorage();
  const RC = loadRC({ localStorage: ls });
  const main = v1Save(RC);
  const backup = v1Save(RC, (s) => { s.comp.arrangement = ['A', 'A']; });
  ls.setItem('riffcity.save.v1', main);
  ls.setItem('riffcity.backup.v1', backup);
  ls.setItem('riffcity.corrupt.v1', '{old damage');
  const st = RC.store.load();
  assert.match(RC.store.notice, /copied into this version/);
  assert.deepEqual(plain(st.comp.arrangement), ['A', 'B', 'A', 'B']);
  assert.deepEqual(plain(Object.keys(st.progress.done)), ['block', 'rooftop']);
  assert.deepEqual(plain(st.comp.melody.response), [64, 67, 72, null, 69, 67, 60, 'r']);
  assert.equal(st.town.evidence.length, 0, 'town starts empty');
  assert.equal(ls.getItem('riffcity.save.v1'), main, 'v1 main unchanged byte for byte');
  assert.equal(ls.getItem('riffcity.backup.v1'), backup);
  assert.equal(ls.getItem('riffcity.corrupt.v1'), '{old damage');
  const arch = JSON.parse(ls.getItem('riffcity.migration.v2'));
  assert.equal(arch.length, 1);
  assert.equal(arch[0].main, main);
  assert.equal(arch[0].backup, backup);
  assert.equal(arch[0].corrupt, '{old damage');
  assert.equal(JSON.parse(ls.getItem('riffcity.save.v2')).schema, RC.model.SCHEMA);
});

test('once v2 exists, later changes made by an old 1.0 page are never imported', () => {
  const ls = memoryStorage();
  const RC = loadRC({ localStorage: ls });
  ls.setItem('riffcity.save.v1', v1Save(RC));
  const st = RC.store.load();
  st.town.evidence = ['columbia'];
  RC.store.save(st);
  // The old page keeps saving its own keys.
  ls.setItem('riffcity.save.v1', v1Save(RC, (s) => { s.comp.arrangement = ['B', 'B', 'B', 'B']; }));
  const RC2 = loadRC({ localStorage: ls });
  const again = RC2.store.load();
  assert.deepEqual(plain(again.town.evidence), ['columbia'], 'town progress survives');
  assert.deepEqual(plain(again.comp.arrangement), ['A', 'B', 'A', 'B'], 'old-page edits are not pulled in');
  // Even after v2 is erased, v1 is not re-imported.
  ls.removeItem('riffcity.save.v2');
  const RC3 = loadRC({ localStorage: ls });
  const fresh = RC3.store.load();
  assert.deepEqual(plain(fresh.progress.done), {});
});

test('a full migration archive is never overwritten; nothing is written and the old save stays', () => {
  const ls = memoryStorage();
  const RC = loadRC({ localStorage: ls });
  const full = [1, 2, 3].map((i) => ({ at: i, main: 'old ' + i, backup: null, corrupt: null }));
  ls.setItem('riffcity.migration.v2', JSON.stringify(full));
  const main = v1Save(RC);
  ls.setItem('riffcity.save.v1', main);
  const st = RC.store.load();
  assert.equal(RC.store.mode, 'unprotected');
  assert.equal(st.progress.done.block, 111, 'progress is still loaded to play');
  assert.equal(ls.getItem('riffcity.save.v2'), null, 'no v2 write without a preserved copy');
  assert.equal(JSON.parse(ls.getItem('riffcity.migration.v2')).length, 3);
  assert.equal(RC.store.save(st), false);
  assert.equal(ls.getItem('riffcity.save.v1'), main);
});

test('if the archive cannot be written, the migration is not committed', () => {
  const ls = memoryStorage({ failOn: (k) => k === 'riffcity.migration.v2' });
  const RC = loadRC({ localStorage: ls });
  ls._m.set('riffcity.save.v1', v1Save(RC));
  RC.store.load();
  assert.equal(RC.store.mode, 'unprotected');
  assert.equal(ls.getItem('riffcity.save.v2'), null);
});

test('an unreadable 1.0 main save falls back to the 1.0 backup during migration', () => {
  const ls = memoryStorage();
  const RC = loadRC({ localStorage: ls });
  ls.setItem('riffcity.save.v1', '{broken');
  ls.setItem('riffcity.backup.v1', v1Save(RC));
  const st = RC.store.load();
  assert.equal(st.progress.done.rooftop, 222);
  assert.equal(JSON.parse(ls.getItem('riffcity.migration.v2'))[0].main, '{broken');
});

test('a damaged v2 save is kept, nothing is written, and the player is offered the backup', () => {
  const ls = memoryStorage();
  const RC = loadRC({ localStorage: ls });
  const good = RC.model.newState();
  good.progress.done.block = 5;
  ls.setItem('riffcity.backup.v2', JSON.stringify(good));
  ls.setItem('riffcity.save.v2', '{"schema":2, broken');
  ls.setItem('riffcity.v2.started', '1');
  ls.setItem('riffcity.save.v1', v1Save(RC));
  RC.store.load();
  assert.equal(RC.store.mode, 'damaged');
  assert.equal(RC.store.recovery.backup.progress.done.block, 5);
  const rec = JSON.parse(ls.getItem('riffcity.recovery.v2'));
  assert.equal(rec[0].text, '{"schema":2, broken');
  assert.equal(rec[0].reason, 'damaged');
  assert.equal(RC.store.save(RC.model.newState()), false, 'no writes until the player chooses');
  assert.equal(ls.getItem('riffcity.save.v2'), '{"schema":2, broken');
  RC.store.resolveRecovery();
  assert.equal(RC.store.save(RC.store.recovery ? null : good), true);
});

test('a save from a newer version is neither repaired nor overwritten', () => {
  const ls = memoryStorage();
  const RC = loadRC({ localStorage: ls });
  const future = JSON.stringify({ schema: 6, progress: {}, futureThing: [1, 2, 3] });
  ls.setItem('riffcity.save.v2', future);
  const st = RC.store.load();
  assert.equal(RC.store.mode, 'future');
  assert.match(RC.store.status(), /newer version/);
  assert.equal(RC.store.save(st), false);
  assert.equal(RC.store.backupBeforeRisk(st), false);
  assert.equal(ls.getItem('riffcity.save.v2'), future, 'original bytes untouched');
  assert.equal(ls.getItem('riffcity.recovery.v2'), null);
});

test('unknown or invalid content is repaired only after the original is preserved', () => {
  const ls = memoryStorage();
  const RC = loadRC({ localStorage: ls });
  const st = RC.model.newState();
  st.mystery = { keep: 'me' };
  st.town.evidence = ['columbia', 'not-a-card'];
  const text = JSON.stringify(st);
  ls.setItem('riffcity.save.v2', text);
  const got = RC.store.load();
  assert.deepEqual(plain(got.town.evidence), ['columbia']);
  assert.match(RC.store.notice, /copy of the original was kept/);
  assert.equal(JSON.parse(ls.getItem('riffcity.recovery.v2'))[0].text, text);
  assert.equal(RC.store.mode, 'normal');
});

test('if the original cannot be preserved, a repaired save is not written over it', () => {
  const ls = memoryStorage({ failOn: (k) => k === 'riffcity.recovery.v2' });
  const RC = loadRC({ localStorage: ls });
  const st = RC.model.newState();
  st.mystery = 1;
  const text = JSON.stringify(st);
  ls._m.set('riffcity.save.v2', text);
  const got = RC.store.load();
  assert.equal(RC.store.mode, 'unprotected');
  assert.equal(RC.store.save(got), false);
  assert.equal(ls.getItem('riffcity.save.v2'), text);
});

test('failed writes keep the last save and never report "Saved"', () => {
  let fail = false;
  const ls = memoryStorage({ failOn: (k) => fail && k === 'riffcity.save.v2' });
  const RC = loadRC({ localStorage: ls });
  const st = RC.store.load();
  st.comp.arrangement = ['A', 'B', 'B', 'B'];
  assert.equal(RC.store.save(st), true);
  const before = ls.getItem('riffcity.save.v2');
  fail = true;
  st.comp.arrangement = ['B', 'B', 'B', 'B'];
  assert.equal(RC.store.save(st), false);
  assert.equal(ls.getItem('riffcity.save.v2'), before);
  assert.doesNotMatch(RC.store.status(), /^Saved/);
  assert.match(RC.store.status(), /full or blocked/);
});

test('blocked storage keeps the game playable in memory and says so', () => {
  const RC = loadRC({ get localStorage() { throw new Error('SecurityError'); } });
  const st = RC.store.load();
  assert.equal(RC.store.available, false);
  assert.equal(RC.store.mode, 'memory');
  assert.match(RC.store.notice, /blocking saved data/);
  assert.equal(RC.store.save(st), false);
  assert.match(RC.store.status(), /blocked/);
});

test('save codes and backup files: v2 round trip, 1.0 codes accepted, junk and future saves refused', () => {
  const RC = loadRC({ localStorage: memoryStorage() });
  const st = RC.model.newState();
  st.progress.done.block = 7;
  st.town.evidence = ['columbia', 'sun'];
  st.town.timeline = ['columbia', null, 'sun'];
  const code = RC.store.exportCode(st);
  assert.ok(code.startsWith('RIFFCITY2:'));
  const back = RC.store.importText(code);
  assert.equal(back.from, 'v2');
  assert.deepEqual(plain(back.state.town.timeline), ['columbia', null, 'sun']);
  const file = RC.store.backupFileText(st);
  assert.match(file, /^# Riff City save backup/);
  assert.deepEqual(plain(RC.store.importText(file).state), plain(back.state), 'file and code use the same validation');
  // A code made by Riff City 1.0.
  const v1json = v1Save(RC);
  const v1code = 'RIFFCITY1:' + Buffer.from(v1json, 'utf8').toString('base64');
  const fromV1 = RC.store.importText(v1code);
  assert.equal(fromV1.from, 'v1');
  assert.equal(fromV1.state.schema, RC.model.SCHEMA);
  assert.deepEqual(plain(fromV1.state.comp.arrangement), ['A', 'B', 'A', 'B']);
  assert.throws(() => RC.store.importText('hello'), /not a Riff City save code/);
  assert.throws(() => RC.store.importText('RIFFCITY2:abc'), /incomplete or damaged/);
  const futureCode = 'RIFFCITY2:' + Buffer.from(JSON.stringify({ schema: 9, progress: {} })).toString('base64');
  assert.throws(() => RC.store.importText(futureCode), /newer version/);
});

test('damaged fields inside a v2 save are repaired individually', () => {
  const ls = memoryStorage();
  const RC = loadRC({ localStorage: ls });
  const st = RC.model.newState();
  st.progress.done = { block: 1, rooftop: 2, junction: 3 };
  st.comp.arrangement = ['A', 'Z'];
  st.comp.bpm = 9999;
  ls.setItem('riffcity.save.v2', JSON.stringify(st));
  const got = RC.store.load();
  assert.deepEqual(plain(Object.keys(got.progress.done)), ['block', 'rooftop'], 'a gap in the mission chain is removed');
  assert.deepEqual(plain(got.comp.arrangement), ['A', 'A']);
  assert.equal(got.comp.bpm, 96);
});

test('a save written by a newer version in another tab after this page loaded is never overwritten', () => {
  const ls = memoryStorage();
  const RC = loadRC({ localStorage: ls });
  const st = RC.store.load();
  assert.equal(RC.store.save(st), true);
  const future = JSON.stringify({ schema: 6, fromTheFuture: true });
  ls.setItem('riffcity.save.v2', future);
  st.comp.arrangement = ['B', 'B'];
  assert.equal(RC.store.save(st), false);
  assert.equal(ls.getItem('riffcity.save.v2'), future);
  assert.equal(RC.store.mode, 'future');
  assert.match(RC.store.status(), /newer version/);
  assert.equal(RC.store.save(st), false, 'stays blocked');
});

// ---------- 1.2: schema 3 (adds the arcade). Riff City 1.1 saves are schema 2. ----------
function v11Save(RC, edit) {
  const st = RC.model.newState();
  delete st.arcade;
  delete st.case2;
  st.schema = 2;
  st.version = '1.1.0';
  st.progress.done = { block: 111 };
  st.town.evidence = ['columbia', 'smith'];
  st.comp.arrangement = ['A', 'B', 'B', 'A'];
  st.comp.patterns.B = RC.model.starterPattern();
  if (edit) edit(st);
  return JSON.stringify(st);
}

test('a Riff City 1.1 save (schema 2) is kept exactly before it is updated to the current schema', () => {
  const ls = memoryStorage();
  const RC = loadRC({ localStorage: ls });
  const text = v11Save(RC);
  ls.setItem('riffcity.save.v2', text);
  ls.setItem('riffcity.v2.started', '1');
  const st = RC.store.load();
  assert.equal(RC.store.mode, 'normal');
  assert.match(RC.store.notice, /updated for Riff City 1\.\d+\.\d+.*copy of the earlier save was kept.*Older versions of Riff City cannot open/);
  assert.deepEqual(plain(st.town.evidence), ['columbia', 'smith']);
  assert.deepEqual(plain(st.comp.arrangement), ['A', 'B', 'B', 'A']);
  assert.deepEqual(plain(st.arcade), { done: {}, ear: {} });
  assert.equal(ls.getItem('riffcity.save.v2'), text, 'nothing rewritten just by loading');
  const arch = JSON.parse(ls.getItem('riffcity.migration.v2'));
  assert.equal(arch.length, 1);
  assert.equal(arch[0].kind, 'schema2');
  assert.equal(arch[0].main, text, 'exact 1.1 text archived');
  assert.equal(RC.store.save(st), true);
  assert.equal(JSON.parse(ls.getItem('riffcity.save.v2')).schema, RC.model.SCHEMA);
  // Loading again: already current, no second archive entry, no notice.
  const RC2 = loadRC({ localStorage: ls });
  RC2.store.load();
  assert.equal(RC2.store.notice, '');
  assert.equal(JSON.parse(ls.getItem('riffcity.migration.v2')).length, 1);
});

test('if the 1.1 save cannot be archived, it is not updated and nothing is saved over it', () => {
  const ls = memoryStorage({ failOn: (k) => k === 'riffcity.migration.v2' });
  const RC = loadRC({ localStorage: ls });
  const text = v11Save(RC);
  ls._m.set('riffcity.save.v2', text);
  const st = RC.store.load();
  assert.equal(RC.store.mode, 'unprotected');
  assert.deepEqual(plain(st.town.evidence), ['columbia', 'smith'], 'still playable');
  assert.equal(RC.store.save(st), false);
  assert.equal(ls.getItem('riffcity.save.v2'), text);
});

test('current saves: arcade progress round-trips and bad arcade data is repaired after preserving the original', () => {
  const ls = memoryStorage();
  const RC = loadRC({ localStorage: ls });
  const st = RC.store.load();
  st.progress.done.block = 1;
  RC.arcade.complete(st.arcade, 'four-floor', 5);
  assert.equal(RC.store.save(st), true);
  const again = loadRC({ localStorage: ls }).store.load();
  assert.deepEqual(plain(again.arcade), { done: { 'four-floor': 5 }, ear: {} });
  const bad = JSON.parse(ls.getItem('riffcity.save.v2'));
  bad.arcade = { done: { 'four-floor': 5, stairway: -3 } };
  const badText = JSON.stringify(bad);
  ls.setItem('riffcity.save.v2', badText);
  const RC3 = loadRC({ localStorage: ls });
  const fixedState = RC3.store.load();
  assert.deepEqual(plain(fixedState.arcade), { done: { 'four-floor': 5 }, ear: {} });
  assert.match(RC3.store.notice, /repaired/);
  assert.equal(JSON.parse(ls.getItem('riffcity.recovery.v2')).pop().text, badText);
});

test('codes: 1.1 codes (schema 2) import as updates, current codes round-trip, a newer schema is refused', () => {
  const RC = loadRC({ localStorage: memoryStorage() });
  const v11code = 'RIFFCITY2:' + Buffer.from(v11Save(RC)).toString('base64');
  const r = RC.store.importText(v11code);
  assert.equal(r.from, 'v2-1.1');
  assert.deepEqual(plain(r.state.town.evidence), ['columbia', 'smith']);
  assert.deepEqual(plain(r.state.arcade), { done: {}, ear: {} });
  const st = RC.model.newState();
  st.progress.done.block = 1;
  RC.arcade.complete(st.arcade, 'half-time', 7);
  const back = RC.store.importText(RC.store.exportCode(st));
  assert.equal(back.from, 'v2');
  assert.deepEqual(plain(back.state.arcade), { done: { 'half-time': 7 }, ear: {} });
  const four = 'RIFFCITY2:' + Buffer.from(JSON.stringify({ schema: 6, progress: {} })).toString('base64');
  assert.throws(() => RC.store.importText(four), /newer version/);
});

// ---------- 1.4.1: schema 4 adds "by ear" records ----------
test('a 1.2 to 1.4 save (schema 3) is archived exactly, then updated; by-ear records validate', () => {
  const ls = memoryStorage();
  const RC = loadRC({ localStorage: ls });
  const st0 = RC.model.newState();
  st0.schema = 3; st0.version = '1.4.0';
  delete st0.case2;
  st0.progress.done.block = 1;
  st0.arcade = { done: { 'four-floor': 9, 'copy-cat': 10 } };
  const text = JSON.stringify(st0);
  ls.setItem('riffcity.save.v2', text);
  ls.setItem('riffcity.v2.started', '1');
  const st = RC.store.load();
  assert.equal(RC.store.mode, 'normal');
  assert.match(RC.store.notice, /updated for Riff City.*Older versions of Riff City cannot open the updated save; they leave it untouched/);
  assert.deepEqual(plain(st.arcade), { done: { 'four-floor': 9, 'copy-cat': 10 }, ear: {} });
  const arch = JSON.parse(ls.getItem('riffcity.migration.v2'));
  assert.equal(arch[arch.length - 1].kind, 'schema3');
  assert.equal(arch[arch.length - 1].main, text);
  assert.equal(ls.getItem('riffcity.save.v2'), text, 'nothing rewritten by loading');
  assert.equal(RC.arcade.completeEar(st.arcade, 'copy-cat', 11), true);
  assert.equal(RC.store.save(st), true);
  const again = loadRC({ localStorage: ls }).store.load();
  assert.deepEqual(plain(again.arcade.ear), { 'copy-cat': 11 });
  const code3 = 'RIFFCITY2:' + Buffer.from(text).toString('base64');
  assert.equal(RC.store.importText(code3).from, 'v2-1.2');
});

test('1.4.2: progress on levels this version does not know survives load and save (newer version, then older)', () => {
  const ls = memoryStorage();
  const RC = loadRC({ localStorage: ls });
  const st = RC.store.load();
  st.progress.done.block = 1;
  RC.arcade.complete(st.arcade, 'four-floor', 5);
  assert.equal(RC.store.save(st), true);
  // A newer version adds a level and clears it, by ear.
  const newer = JSON.parse(ls.getItem('riffcity.save.v2'));
  newer.arcade.done['level-from-the-future'] = 77;
  newer.arcade.ear['level-from-the-future'] = 78;
  ls.setItem('riffcity.save.v2', JSON.stringify(newer));
  // This version opens and saves it.
  const RC2 = loadRC({ localStorage: ls });
  const st2 = RC2.store.load();
  assert.equal(RC2.store.notice, '', 'nothing to repair');
  assert.equal(RC2.arcade.doneCount(st2.arcade), 1, 'the unknown level is not counted here');
  st2.comp.arrangement = ['B', 'A'];
  assert.equal(RC2.store.save(st2), true);
  const after = JSON.parse(ls.getItem('riffcity.save.v2'));
  assert.equal(after.arcade.done['level-from-the-future'], 77, 'and it is still in the save');
  assert.equal(after.arcade.ear['level-from-the-future'], 78);
});

// ---------- 1.8: song codes ----------
test('1.8 song codes: round trip one composition, reject damaged or wrong codes, never a whole save', () => {
  const RC = loadRC();
  const S = RC.store;
  const c = RC.model.newComp();
  c.bpm = 120; c.arrangement = ['A', 'B', 'B', 'A']; c.patterns.B = RC.model.starterPattern();
  c.progression = ['C', 'Am', 'F', 'G']; c.melody.response = [64, 67, 72, null, 69, 67, 60, 'r'];
  c.song = RC.model.draftSong();
  const code = S.exportSong(c, '<b>Penny</b> & me');
  assert.ok(code.startsWith('RIFFSONG1:'));
  const back = S.importSong('  ' + code.slice(0, 30) + '\n' + code.slice(30) + '  ');
  assert.equal(back.fixed, 0);
  assert.deepEqual(plain(back.comp), plain(Object.assign(RC.model.newComp(), c)));
  assert.equal(back.title, '<b>Penny</b> & me', 'title kept as plain text');
  assert.ok(!('progress' in back.comp) && !('avatar' in back.comp));
  // A save code is not a song code, and nonsense is refused with a plain message.
  const st = RC.model.newState();
  assert.throws(() => S.importSong(S.exportCode(st)), /not a Riff City song code/);
  assert.throws(() => S.importSong('RIFFSONG1:%%%'), /incomplete or damaged/);
  assert.throws(() => S.importSong('RIFFSONG1:' + Buffer.from(JSON.stringify({ app: 'other', kind: 'song', v: 1, comp: {} })).toString('base64')), /damaged/);
  assert.throws(() => S.importSong('RIFFSONG1:' + Buffer.from(JSON.stringify({ app: 'riff-city', kind: 'song', v: 2, comp: {} })).toString('base64')), /newer version/);
  assert.throws(() => S.importSong('RIFFSONG1:' + 'A'.repeat(50000)), /too long/);
  // Bad fields fall back to safe defaults and are counted.
  const bad = S.importSong('RIFFSONG1:' + Buffer.from(JSON.stringify({ app: 'riff-city', kind: 'song', v: 1, comp: { bpm: 9999, progression: ['C', 'D', 'C', 'C'], song: 'x' } })).toString('base64'));
  assert.equal(bad.comp.bpm, RC.model.newComp().bpm);
  assert.deepEqual(plain(bad.comp.progression), ['C', 'C', 'C', 'C'], 'D is not a Rig chord');
  assert.ok(bad.fixed >= 3);
});
// ---------- 1.8.1 ----------
test('1.8.1: the undo copy from a risky change survives later rolling backups', () => {
  let clock = 1000000;
  const FakeDate = class extends Date { static now() { return clock; } };
  const ls = memoryStorage();
  const RC = loadRC({ localStorage: ls, Date: FakeDate });
  const S = RC.store;
  const st = S.load();
  st.comp.bpm = 77; assert.ok(S.save(st));
  clock += 61000; st.comp.bpm = 78; assert.ok(S.save(st));
  assert.ok(S.backupBeforeRisk(st), 'copy before importing a friend\'s song');
  st.comp.bpm = 111; assert.ok(S.save(st));
  for (let i = 0; i < 3; i++) { clock += 61000; st.comp.bpm = 112 + i; assert.ok(S.save(st)); }
  assert.equal(JSON.parse(ls.getItem('riffcity.backup.v2')).comp.bpm, 113, 'the rolling backup moved on');
  assert.equal(S.loadBackup().comp.bpm, 78, '"Restore previous save" still gives the song from before the change');
});

test('1.8.1: a page never overwrites a save made by another tab of this version', () => {
  const ls = memoryStorage();
  const tabA = loadRC({ localStorage: ls });
  const a = tabA.store.load();
  a.comp.bpm = 90; assert.ok(tabA.store.save(a));
  const tabB = loadRC({ localStorage: ls });
  const b = tabB.store.load();
  b.progress.done.block = 5; assert.ok(tabB.store.save(b), 'tab B saves its newer progress');
  const newer = ls.getItem('riffcity.save.v2');
  a.comp.bpm = 91;
  assert.equal(tabA.store.save(a), false, 'stale tab A is refused (for example when it closes)');
  assert.equal(tabA.store.mode, 'stale');
  assert.match(tabA.store.status(), /another tab/);
  assert.equal(ls.getItem('riffcity.save.v2'), newer, 'tab B\'s progress is untouched');
  b.progress.done.rooftop = 6; assert.ok(tabB.store.save(b), 'the current tab keeps saving');
});
test('1.8.1 (Vibe RCv50 check): a stale tab cannot erase the newer save, and restoring the undo copy is itself undoable', () => {
  const ls = memoryStorage();
  const tabA = loadRC({ localStorage: ls });
  const a = tabA.store.load(); assert.ok(tabA.store.save(a));
  const tabB = loadRC({ localStorage: ls });
  const b = tabB.store.load(); b.progress.done.block = 5; assert.ok(tabB.store.save(b));
  const newer = ls.getItem('riffcity.save.v2');
  assert.equal(tabA.store.save(a), false);
  assert.equal(tabA.store.clearSave(), false, 'erase is refused in the stale tab');
  assert.equal(ls.getItem('riffcity.save.v2'), newer, 'the newer save is still there');

  // In tab B: a song import keeps an undo copy; later the player restores it (replaceState does
  // backupBeforeRisk on the current state, then saves the restored one), and can switch back.
  b.comp.bpm = 80; assert.ok(tabB.store.save(b));
  assert.ok(tabB.store.backupBeforeRisk(b));
  b.comp.bpm = 120; b.progress.done.rooftop = 7; assert.ok(tabB.store.save(b));   // imported song plus later progress
  const old = tabB.store.loadBackup();
  assert.equal(old.comp.bpm, 80);
  assert.ok(tabB.store.backupBeforeRisk(b));
  assert.ok(tabB.store.save(old));
  const back = tabB.store.loadBackup();
  assert.equal(back.comp.bpm, 120, 'the later state is the new previous save');
  assert.equal(back.progress.done.rooftop, 7, 'nothing from the later play is lost');
});