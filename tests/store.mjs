/* Checks for js/store.js, with a stand-in for the browser storage and the artifact's database.   node tests/store.mjs */
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
const js = path.join(path.dirname(fileURLToPath(import.meta.url)), '../js');
const files = ['lessons-1', 'lessons-2', 'lessons-3', 'lessons-4', 'lessons-5', 'lessons-6', 'lessons-7', 'problems', 'engine', 'store'].map(f => new vm.Script(readFileSync(path.join(js, f + '.js'), 'utf8'), { filename: f }));
/** A fresh copy of the app's data layer: one browser tab. */
const tab = () => { const box = vm.createContext({ setTimeout, clearTimeout, console, JSON, Math, Date }); box.globalThis = box; for (const f of files) f.runInContext(box); return box.DR; };
const plain = x => JSON.parse(JSON.stringify(x));
const disk = () => { const m = new Map(); return { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => { m.set(k, String(v)); }, m }; };
const wait = ms => new Promise(r => setTimeout(r, ms));
/** Waits until something is true, at most two seconds. Many tests share one thread, so a fixed pause can be too short. */
const until = async f => { for (let i = 0; i < 200 && !f(); i++) await wait(10); return f(); };
/** Behaves like the artifact store: cached first answer, frozen data, live updates to every listener, one write per document at a time. Days, notes and code must arrive in lists of their own. */
const cloud = (opts = {}) => {
  const data = new Map(), subs = { main: new Set(), days: new Set(), notes: new Set(), code: new Set() }, open = new Set(), log = [], heard = { main: 0, days: 0, notes: 0, code: 0 }, wants = id => id.startsWith('d~') ? 'days' : id.startsWith('n~') ? 'notes' : id.startsWith('c~') ? 'code' : 'main'; let fail = opts.fail || 0;
  const snap = list => ({ docs: [...data].filter(([id]) => wants(id) === list).map(([id, d]) => ({ id, exists: true, data: () => Object.freeze(plain(d)) })), metadata: { fromCache: false, hasPendingWrites: false } });
  const col = list => ({ doc: id => ({ set: async d => { assert.match(id, /^[A-Za-z0-9_.~:@+-]+$/); assert.equal(list, wants(id), id + ' in the wrong list'); assert.ok(heard[list], 'written before the list was read: ' + id); assert.ok(!open.has(id), 'two writes at once on ' + id); assert.equal(JSON.stringify(plain(d)), JSON.stringify(d)); open.add(id); await wait(2); open.delete(id); if (opts.reject) throw { code: opts.reject }; if (fail-- > 0) throw { code: 'unavailable' }; log.push(id); data.set(id, plain(d)); for (const f of subs[list]) f(snap(list)); } }),
    onSnapshot: (next, error) => {
      if (opts.drop && opts.drop[list] > 0) { opts.drop[list]--; setTimeout(() => error({ code: 'unavailable' }), 3); return () => {}; } if (opts.revoke === list) { setTimeout(() => error({ code: 'revoked' }), 3); return () => {}; }
      subs[list].add(next); if (opts.cached) setTimeout(() => next({ docs: [], metadata: { fromCache: true } }), 1); if (!opts.silent) setTimeout(() => { heard[list]++; next(snap(list)); }, opts.late && opts.late[list] || opts.delay || 5); return () => subs[list].delete(next); } });
  return { data, log, claude: { use: async n => n === 'db' ? (opts.none ? null : { collection: p => { const list = { 'data/users/u1': 'main', 'data/users/u1/lists/days': 'days', 'data/users/u1/lists/notes': 'notes', 'data/users/u1/lists/code': 'code' }[p]; assert.ok(list, 'unknown list ' + p); return col(list); } }) : { id: async () => 'u1' } } };
};
const open = (DR, o) => new Promise(ok => DR.store.start({ ...o, ready: found => ok(found) }));
let n = 0; const test = async (name, f) => { try { await f(); n++; } catch (e) { console.log('FAILED ' + name); throw e; } };
const day = '2026-12-24', cfg = DR => DR.engine.defaults(), card = (DR, g = 3, d = day, old = null) => DR.engine.rate(old, g, d, {});

await Promise.all([
  test('local: saved, reloaded, and nothing is written on load', async () => {
    const d = disk(), a = tab(); assert.equal(await open(a, { storage: d }), false); assert.equal(d.m.size, 0);
    a.store.put({ cfg: cfg(a), 'p~two-sum': card(a), 'd~2026-12-24': { entries: [{ id: 'two-sum', kind: 'solve', g: 3, at: 5, prev: null }], goal: { n: 3, m: 60 } } }); a.store.flush();
    const b = tab(); assert.equal(await open(b, { storage: d }), true); assert.deepEqual(plain(b.store.state), plain(a.store.state)); assert.equal(b.store.state.p['two-sum'].due, '2026-12-27');
    b.store.put({ 'p~two-sum': null }); b.store.flush(); assert.equal(b.store.state.p['two-sum'], undefined); const c = tab(); await open(c, { storage: d }); assert.equal(c.store.state.p['two-sum'], undefined);
  }),
  test('blocked storage still works for the visit', async () => { const a = tab(); await open(a, { storage: { getItem() { throw 1; }, setItem() { throw 1; } } }); assert.equal(a.store.sync, 'memory'); a.store.put({ cfg: cfg(a) }); assert.ok(a.store.state.cfg); }),
  test('full storage is reported', async () => { const a = tab(); await open(a, { storage: { getItem: () => null, setItem() { throw new Error('QuotaExceededError'); } } }); a.store.put({ cfg: cfg(a) }); a.store.flush(); assert.equal(a.store.saveFailed, true); }),
  test('cloud: an empty cached answer is not taken for an empty store', async () => {
    const c = cloud({ cached: true, delay: 30 }); { const a = tab(); c.data.set('cfg', { ...plain(cfg(a)), goal: 3, u: 10 }); }
    const a = tab(), found = await open(a, { storage: disk(), claude: c.claude }); assert.equal(found, true); assert.equal(a.store.state.cfg.goal, 3); await wait(20); assert.deepEqual(c.log, []); assert.equal(a.store.sync, 'synced');
  }),
  test('cloud: writes arrive, a second device sees them live', async () => {
    const c = cloud(), a = tab(), b = tab(); await open(a, { storage: disk(), claude: c.claude }); await open(b, { storage: disk(), claude: c.claude });
    a.store.put({ cfg: cfg(a) }); for (let i = 0; i < 5; i++) a.store.put({ 'p~two-sum': card(a, 1 + i % 4, '2026-12-2' + i) }); await wait(80);
    assert.equal(a.store.sync, 'synced'); assert.deepEqual(plain(b.store.state), plain(a.store.state)); assert.ok(c.log.filter(x => x === 'p~two-sum').length <= 5); const before = c.log.length; await wait(30); assert.equal(c.log.length, before, 'devices must not echo writes');
  }),
  test('cloud: work done offline on two devices is joined', async () => {
    const c = cloud(), d1 = disk(), d2 = disk(), a = tab(), b = tab(); await open(a, { storage: d1 }); await open(b, { storage: d2 });
    a.store.put({ cfg: cfg(a), 'p~two-sum': card(a, 1, '2026-12-20'), 'p~3sum': card(a), 'd~2026-12-20': { entries: [{ id: 'two-sum', kind: 'solve', g: 1, at: 1, prev: null }] } }); a.store.flush(); await wait(5);
    b.store.put({ cfg: { ...cfg(b), goal: 4 }, 'p~two-sum': card(b, 3, '2026-12-22'), 'p~valid-anagram': card(b), 'd~2026-12-20': { entries: [{ id: 'valid-anagram', kind: 'solve', g: 3, at: 2, prev: null }] } }); b.store.flush();
    const a2 = tab(), b2 = tab(); await open(a2, { storage: d1, claude: c.claude }); await wait(60); await open(b2, { storage: d2, claude: c.claude }); await wait(80);
    assert.deepEqual(plain(a2.store.state), plain(b2.store.state)); const s = a2.store.state; assert.equal(s.cfg.goal, 4); assert.equal(s.p['two-sum'].log.length, 2); assert.equal(s.p['two-sum'].last, '2026-12-22'); assert.ok(s.p['3sum'] && s.p['valid-anagram']); assert.equal(s.d['2026-12-20'].entries.length, 2);
  }),
  test('an undone entry does not come back from an older copy', async () => {
    const a = tab(), m = a.store.merge, e = at => ({ id: 'x', kind: 'solve', at, prev: null }); const r = m('d~2026-12-20', { u: 9, entries: [e(1)], gone: [2] }, { u: 5, entries: [e(1), e(2)] }); assert.deepEqual(plain(r.entries.map(x => x.at)), [1]);
    assert.equal(m('p~two-sum', { u: 9, x: 1 }, { ...card(a), u: 5 }).x, 1);
  }),
  test('cloud: temporary failures are retried', async () => { const c = cloud({ fail: 1 }), a = tab(); await open(a, { storage: disk(), claude: c.claude }); a.store.put({ cfg: cfg(a) }); await wait(20); assert.equal(a.store.sync, 'retrying'); await wait(4500); assert.equal(a.store.sync, 'synced'); assert.ok(c.data.get('cfg')); }),
  test('cloud: a refused write stops the syncing but keeps the local copy', async () => { const c = cloud({ reject: 'invalid_argument' }), d = disk(), a = tab(); await open(a, { storage: d, claude: c.claude }); a.store.put({ cfg: cfg(a) }); await wait(20); a.store.flush(); assert.equal(a.store.sync, 'blocked'); assert.ok(JSON.parse(d.getItem('skyline.v1')).docs.cfg); }),
  test('cloud: nothing counts as loaded or saved until every list has answered', async () => {
    const c = cloud({ late: { days: 400 } }), a = tab(); c.data.set('cfg', { ...plain(cfg(a)), u: 10 }); c.data.set('d~2026-12-20', { entries: [{ id: 'two-sum', kind: 'solve', g: 3, at: 2, prev: null }], u: 10 }); let ready = 0;
    a.store.start({ storage: disk(), claude: c.claude, ready: () => ready++ }); await wait(30); assert.equal(ready, 0); assert.equal(a.store.sync, 'loading'); a.store.put({ 'p~two-sum': card(a), 'd~2026-12-20': { entries: [{ id: '3sum', kind: 'solve', g: 3, at: 3, prev: null }] } });
    assert.ok(await until(() => c.log.length)); assert.deepEqual(c.log, ['p~two-sum']); assert.notEqual(a.store.sync, 'synced'); assert.ok(await until(() => a.store.sync === 'synced'), 'stuck at ' + a.store.sync); assert.equal(ready, 1); assert.deepEqual(plain(a.store.state.d['2026-12-20'].entries.map(e => e.id)), ['two-sum', '3sum']); assert.equal(c.data.get('d~2026-12-20').entries.length, 2);
  }),
  test('cloud: days, notes and code have their own lists, and none can outgrow a whole read', async () => {
    const c = cloud(), a = tab(), b = tab(); await open(a, { storage: disk(), claude: c.claude }); await open(b, { storage: disk(), claude: c.claude }); a.store.put({ cfg: cfg(a), 'p~two-sum': card(a), 't~arrays': card(a), 'n~two-sum': { text: 'map' }, 'd~2026-12-24': { entries: [] }, 'c~two-sum': { text: 'x = 1' } });
    assert.ok(await until(() => a.store.sync === 'synced' && c.data.size === 6 && b.store.state.n['two-sum'] && b.store.state.c['two-sum']));  assert.deepEqual(plain(b.store.state), plain(a.store.state)); assert.equal(b.store.state.n['two-sum'].text, 'map'); const units = a.engine.allUnits(), most = 1 + units.flatMap(u => u.items).length + new Set(units.map(u => u.topic)).size; assert.ok(most > 600 && most < 1000, 'main list: ' + most);
  }),
  test('cloud: a listener that dies is replaced', async () => { const c = cloud({ drop: { days: 1, main: 1 } }), a = tab(); c.data.set('cfg', { ...plain(cfg(a)), goal: 3, u: 10 }); const found = await open(a, { storage: disk(), claude: c.claude }); assert.equal(found, true); assert.equal(a.store.sync, 'synced'); a.store.put({ 'd~2026-12-24': { entries: [] } }); assert.ok(await until(() => c.log.length)); assert.deepEqual(c.log, ['d~2026-12-24']); }),
  test('cloud: losing the store keeps the page working in this browser', async () => { const c = cloud({ revoke: 'notes' }), d = disk(), a = tab(); await open(a, { storage: d, claude: c.claude }); assert.equal(a.store.sync, 'blocked'); await wait(20); a.store.put({ cfg: cfg(a) }); await wait(20); a.store.flush(); assert.equal(a.store.sync, 'blocked'); assert.deepEqual(c.log, []); assert.ok(JSON.parse(d.getItem('skyline.v1')).docs.cfg); }),
  test('cloud missing: falls back to this browser', async () => { const c = cloud({ none: true }), a = tab(); await open(a, { storage: disk(), claude: c.claude }); assert.equal(a.store.mode, 'local'); assert.equal(a.store.sync, 'local'); }),
  test('cloud silent: says so, and offline work is merged once it answers', async () => { const c = cloud({ silent: true }), a = tab(); let slow = 0, ready = 0; a.store.start({ storage: disk(), claude: c.claude, slowMs: 20, slow: () => slow++, ready: () => ready++ }); await wait(50); assert.deepEqual([slow, ready], [1, 0]); a.store.goOffline(); assert.equal(ready, 1); a.store.put({ cfg: cfg(a) }); await wait(20); assert.deepEqual(c.log, []); }),
  test('backup, restore and undo', async () => {
    const a = tab(); await open(a, { storage: disk() }); a.store.put({ cfg: cfg(a), 'p~two-sum': card(a), 'n~two-sum': { text: 'use a map <b>' } }); const file = a.store.backup(), was = plain(a.store.state);
    a.store.put({ 'p~3sum': card(a), 'n~two-sum': null }); const undo = a.store.restore(file); assert.equal(a.store.state.p['3sum'], undefined); assert.equal(a.store.state.n['two-sum'].text, 'use a map <b>'); undo(); assert.ok(a.store.state.p['3sum']); assert.equal(a.store.state.n['two-sum'], undefined);
    for (const bad of ['', '[]', '{"app":"other"}', '{"app":"skyline","docs":{}}']) assert.throws(() => a.store.restore(bad), /backup/); assert.ok(was.p['two-sum']);
    const again = a.store.reset(); assert.equal(a.store.state.cfg, null); assert.deepEqual(plain(a.store.state), { cfg: null, p: {}, t: {}, d: {}, n: {}, c: {} }); again(); assert.ok(a.store.state.cfg);
  }),
  test('code: a draft never loses the last solution that passed', async () => {
    const S = tab().store, old = { text: 'a', done: 'a', ok: '2026-12-20', u: 5 }; assert.deepEqual(plain(S.clean('c~two-sum', old)), old); assert.deepEqual(plain(S.clean('c~two-sum', { text: 'a', done: 'a', ok: 'soon', u: 5 })), { text: 'a', u: 5 }); assert.equal(S.clean('c~two-sum', { text: 'x'.repeat(30000), u: 1 }).text.length, 20000);
    assert.deepEqual(plain(S.merge('c~two-sum', old, { text: 'b', u: 9 })), { text: 'b', done: 'a', ok: '2026-12-20', u: 9 }); assert.deepEqual(plain(S.merge('c~two-sum', old, { text: 'b', done: 'b', ok: '2026-12-21', u: 9 })), { text: 'b', done: 'b', ok: '2026-12-21', u: 9 }); assert.equal(S.merge('c~two-sum', old, { x: 1, u: 9 }).x, 1);
  }),
  test('answers to questions and code from memory are kept, also from two places', async () => {
    const S = tab().store, note = (v, u) => ({ text: JSON.stringify(v), u }), day = { entries: [{ id: 'write:arrays/0', kind: 'drill', at: 5, ok: 1, n: 1, m: 3 }, { id: 'questions', kind: 'drill', at: 6, ok: 4, n: 6, m: 8 }] };
    assert.deepEqual(plain(S.clean('d~2026-12-24', day)).entries.map(e => [e.id, e.ok, e.n]), [['write:arrays/0', 1, 1], ['questions', 4, 6]]); assert.deepEqual(plain(S.clean('n~talk', note({ 'arrays/0': 3 }, 1))), note({ 'arrays/0': 3 }, 1));
    for (const [a, b] of [[note({ 'arrays/0': 1, 'arrays/1': 2 }, 1), note({ 'arrays/0': 3 }, 9)], [note({ 'arrays/0': 3 }, 9), note({ 'arrays/0': 1, 'arrays/1': 2 }, 1)]]) assert.deepEqual(JSON.parse(S.merge('n~talk', a, b).text), { 'arrays/0': 3, 'arrays/1': 2 }); assert.equal(S.merge('n~talk', { text: 'x', u: 1 }, note({}, 9)).text, '{}'); assert.equal(S.merge('n~two-sum', { text: 'a', u: 1 }, { text: 'b', u: 9 }).text, 'b');
  }),
  test('a reset stays a reset after reloading and on other devices', async () => {
    const c = cloud(), d = disk(), a = tab(); await open(a, { storage: d, claude: c.claude }); a.store.put({ cfg: cfg(a), 'p~two-sum': card(a), 'd~2026-12-24': { entries: [] } }); await wait(40); a.store.reset(); await wait(40); a.store.flush();
    const b = tab(); assert.equal(await open(b, { storage: disk(), claude: c.claude }), false); assert.deepEqual(plain(b.store.state), { cfg: null, p: {}, t: {}, d: {}, n: {}, c: {} }); const again = tab(); assert.equal(await open(again, { storage: d }), false);
    assert.equal(a.store.merge('d~2026-12-24', { x: 1, u: 9 }, { u: 5, entries: [] }).x, 1);
  }),
  test('damaged documents are dropped or repaired', async () => {
    const a = tab(), k = a.store.clean; for (const x of [null, 5, [], 'a']) assert.equal(k('cfg', x), null); assert.equal(k('zzz', {}), null); assert.equal(k('p~<b>', { x: 1 }), null); assert.equal(k('p~a', { S: 'x' }), null); assert.equal(k('d~2026-1-1', {}), null);
    const c = k('cfg', { goal: 99, start: -3, minutes: [0, 0, 0, 0, 0, 0, 0], target: 'soon', time: '25:00', skip: { 'arrays@1': 1, '<x>': 1 }, load: 'x' }); assert.deepEqual([c.goal, c.start, c.target, c.time, c.load], [4, 1, null, '19:00', 'normal']); assert.ok(c.minutes.some(Boolean)); assert.deepEqual(Object.keys(c.skip), ['arrays@1']);
    const good = card(a); assert.deepEqual(plain(k('p~a', { ...good, u: 3 })), { ...plain(good), u: 3 });
  })
]);
console.log(`${n} store tests passed`);
