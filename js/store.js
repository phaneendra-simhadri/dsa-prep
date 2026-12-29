/*
 * Saved progress. Everything is a small document with a key and a time stamp `u`:
 *   cfg            the plan settings
 *   p~<slug>       one problem's card        t~<topic>   one lesson's card
 *   d~YYYY-MM-DD   one study day             n~<slug>    a note
 *   c~<slug>       code: `text` is what stands in the editor, `done` the last solution that passed all tests, on day `ok`; `on` is the day when the same text was written again
 * A copy always lives in this browser. When the page runs as a Claude artifact the same documents are
 * also kept in the viewer's private store, so they follow them to other devices. Newer documents win,
 * and the histories of two devices are joined, so nothing that was logged gets lost.
 */
(function (DR) {
  'use strict';
  const KEY = 'skyline.v1', DATE = /^\d{4}-\d{2}-\d{2}$/;
  const S = DR.store = { state: null, rev: 0, mode: 'local', sync: 'local', saveFailed: false };
  let docs = {}, dirty = new Set(), listeners = [], storage = null, timer = 0;

  /* ---------- checks: anything read from disk, the network or a backup passes through here ---------- */
  const num = (x, lo, hi, or) => typeof x === 'number' && isFinite(x) ? Math.min(hi, Math.max(lo, x)) : or;
  const str = (x, max) => typeof x === 'string' ? x.slice(0, max) : '';
  const cleanCard = c => {
    if (!c || !(c.S > 0) || !DATE.test(c.last) || !DATE.test(c.due)) return c && c.skip ? { skip: 1 } : null;
    const out = { S: num(c.S, 0.1, 36500, 1), D: num(c.D, 1, 10, 5), last: c.last, due: c.due, reps: num(c.reps, 0, 1e5, 1), lapses: num(c.lapses, 0, 1e5, 0), first: DATE.test(c.first) ? c.first : c.last,
      log: (Array.isArray(c.log) ? c.log : []).filter(e => e && DATE.test(e.d) && e.g >= 1 && e.g <= 4).slice(-40).map(e => e.m > 0 ? { d: e.d, g: e.g | 0, m: num(e.m, 0, 600, 0) } : { d: e.d, g: e.g | 0 }) };
    if (c.skip) out.skip = 1; return out;
  };
  const KINDS = { solve: 1, revise: 1, learn: 1, recall: 1, drill: 1, mock: 1 };
  const clean = (key, doc) => {
    if (!doc || typeof doc !== 'object' || Array.isArray(doc)) return null;
    const u = num(doc.u, 0, 8.64e15, 0); let out;
    if (doc.x) return key === 'cfg' || /^[ptnc]~[a-z0-9-]{1,120}$/.test(key) || (key.slice(0, 2) === 'd~' && DATE.test(key.slice(2))) ? { x: 1, u } : null;   // removed
    if (key === 'cfg') {
      const d = DR.engine.defaults(); out = {};
      out.goal = num(doc.goal, 1, 4, d.goal) | 0; out.start = Math.min(out.goal, num(doc.start, 1, 4, 1) | 0);
      out.minutes = Array.isArray(doc.minutes) && doc.minutes.length === 7 ? doc.minutes.map(m => num(m, 0, 600, 60) | 0) : d.minutes;
      if (!out.minutes.some(m => m > 0)) out.minutes = d.minutes;
      out.target = DATE.test(doc.target) ? doc.target : null; out.sprint = num(doc.sprint, 0, 30, d.sprint) | 0; out.essentials = !!doc.essentials; out.auto = doc.auto !== false;
      out.load = DR.engine.LOADS[doc.load] ? doc.load : 'normal'; out.time = /^([01]\d|2[0-3]):[0-5]\d$/.test(doc.time) ? doc.time : d.time; out.begun = DATE.test(doc.begun) ? doc.begun : null;
      out.skip = {}; if (doc.skip && typeof doc.skip === 'object') for (const k in doc.skip) if (/^[a-z0-9-]+@[1-4]$/.test(k)) out.skip[k] = doc.skip[k] ? 1 : 0;
    } else if (/^[pt]~[a-z0-9-]{1,120}$/.test(key)) { out = cleanCard(doc); if (!out) return null; }
    else if (/^n~[a-z0-9-]{1,120}$/.test(key)) out = { text: str(doc.text, 20000) };
    else if (/^c~[a-z0-9-]{1,120}$/.test(key)) { out = { text: str(doc.text, 20000) }; if (typeof doc.done === 'string' && DATE.test(doc.ok)) { out.done = str(doc.done, 20000); out.ok = doc.ok; if (DATE.test(doc.on)) out.on = doc.on; } }
    else if (key.slice(0, 2) === 'd~' && DATE.test(key.slice(2))) {
      out = { entries: (Array.isArray(doc.entries) ? doc.entries : []).filter(e => e && KINDS[e.kind] && typeof e.id === 'string' && e.id.length < 130).slice(0, 400).map(e => {
        const o = { id: e.id, kind: e.kind, at: num(e.at, 0, 8.64e15, 0), prev: e.prev ? cleanCard(e.prev) : null }; if (e.g >= 1 && e.g <= 4) o.g = e.g | 0; if (e.m > 0) o.m = num(e.m, 0, 600, 0); if (e.e > 0) o.e = num(e.e, 0, 600, 0); if (e.ok !== undefined) o.ok = num(e.ok, 0, 1000, 0); if (e.n) o.n = num(e.n, 0, 1000, 0); return o; }) };
      if (doc.goal) out.goal = { n: num(doc.goal.n, 0, 500, 0), m: num(doc.goal.m, 0, 2000, 0) };
      if (doc.off) out.off = 1; if (doc.stop) out.stop = 1; if (Array.isArray(doc.not)) { const v = doc.not.filter(x => typeof x === 'string' && /^[pt]~[a-z0-9-]{1,120}$/.test(x)).slice(0, 60); if (v.length) out.not = v; } if (typeof doc.min === 'number') out.min = num(doc.min, 0, 960, 60); if (doc.extra > 0) out.extra = num(doc.extra, 0, 960, 0);
      if (Array.isArray(doc.gone)) out.gone = doc.gone.filter(x => typeof x === 'number').slice(-200);
    } else return null;
    out.u = u; return out;
  };
  S.clean = clean;

  /* ---------- joining two versions of one document ---------- */
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const merge = S.merge = (key, a, b) => {
    if (!a) return b; if (!b) return a;
    const old = a.u > b.u ? b : a, neu = a.u > b.u ? a : b, kind = key[0];
    if (old.x || neu.x) return neu;
    if (kind === 'd') {
      const gone = [...new Set([...(old.gone || []), ...(neu.gone || [])])], seen = new Map();
      for (const e of [...old.entries, ...neu.entries]) if (!gone.includes(e.at)) seen.set(e.at + e.kind + e.id, e);
      const entries = [...seen.values()].sort((x, y) => x.at - y.at), out = Object.assign({}, neu, { entries });
      if (gone.length) out.gone = gone; if (!out.goal && old.goal) out.goal = old.goal;
      return same(out, neu) ? neu : out;
    }
    if ((kind === 'p' || kind === 't') && neu.log && old.log) {
      const seen = new Map(); for (const e of [...old.log, ...neu.log]) seen.set(e.d + e.g + (e.m || ''), e);
      if (seen.size === new Set(neu.log.map(e => e.d + e.g + (e.m || ''))).size) return neu;
      const log = [...seen.values()].sort((x, y) => x.d < y.d ? -1 : x.d > y.d ? 1 : 0).slice(-40);
      return Object.assign({}, neu, { log, reps: Math.max(neu.reps, old.reps, log.length), first: old.first < neu.first ? old.first : neu.first });
    }
    if (key === 'n~talk') try { const text = JSON.stringify(Object.assign(JSON.parse(old.text), JSON.parse(neu.text))); return text === neu.text ? neu : Object.assign({}, neu, { text }); } catch (e) { return neu; }   // the answers to the questions, see coach.js
    if (kind === 'c' && old.done && !(neu.ok >= old.ok)) return Object.assign({}, neu, { done: old.done, ok: old.ok });
    return neu;
  };

  /* ---------- the state the rest of the app reads ---------- */
  const BOX = { p: 'p', t: 't', d: 'd', n: 'n', c: 'c' };
  S.doc = key => docs[key] && !docs[key].x ? docs[key] : null;
  const build = () => {
    const st = { cfg: S.doc('cfg'), p: {}, t: {}, d: {}, n: {}, c: {} };
    for (const k in docs) if (k !== 'cfg' && !docs[k].x) st[BOX[k[0]]][k.slice(2)] = docs[k];
    S.state = st; S.rev++;
  };
  const tell = why => { for (const f of listeners) f(why); };
  S.onChange = f => { listeners.push(f); };

  /* ---------- this browser's copy ---------- */
  const readLocal = () => { try { const x = JSON.parse(storage.getItem(KEY) || 'null'); return x && x.docs ? x : null; } catch (e) { return null; } };
  const saveLocal = () => {
    clearTimeout(timer); timer = 0; if (!storage) return;
    try { storage.setItem(KEY, JSON.stringify({ docs, dirty: [...dirty] })); if (S.saveFailed) { S.saveFailed = false; tell('sync'); } }
    catch (e) { if (!S.saveFailed) { S.saveFailed = true; tell('sync'); } }
  };
  const soon = () => { if (!timer) timer = setTimeout(saveLocal, 120); };
  S.flush = () => { if (timer) saveLocal(); };

  /** Save several documents as one step. `null` removes one. `why` is what the listeners hear, 'put' unless said otherwise. */
  S.put = (changes, why) => {
    const now = Date.now();
    for (const k in changes) {
      const u = Math.max(now, ((docs[k] && docs[k].u) || 0) + 1), doc = changes[k] === null ? { x: 1, u } : JSON.parse(JSON.stringify(Object.assign({}, changes[k], { u })));
      docs[k] = doc; dirty.add(k);
    }
    build(); soon(); tell(why || 'put'); push();
  };

  /* ---------- the private store of the artifact ---------- */
  // Four lists instead of one, so that each stays small enough to be read whole, even after years of daily use.
  const LISTS = { main: '', days: '/lists/days', notes: '/lists/notes', code: '/lists/code' }, listOf = key => ({ d: 'days', n: 'notes', c: key[1] === '~' ? 'code' : 'main' })[key[0]] || 'main';
  let lists = null; const settled = () => !!lists && Object.values(lists).every(l => l.settled);   // settled: the store has answered, so writing is safe
  const LOST = ['invalid_argument', 'quota_exceeded', 'revoked', 'not_granted', 'capability_disabled', 'capability_removed', 'transform_error'];   // trying again cannot help; every other code is a passing trouble
  const busy = new Set(); let retry = 0, wait = 0, stopped = false;
  const setSync = s => { if (S.sync !== s) { S.sync = s; tell('sync'); } };
  const push = () => {
    if (!lists || stopped || wait) return;
    for (const k of dirty) {
      const list = lists[listOf(k)]; if (busy.size >= 6) break; if (busy.has(k) || !list.settled) continue;
      const doc = docs[k]; busy.add(k); setSync('saving');
      list.col.doc(k).set(doc).then(() => { busy.delete(k); retry = 0; if (docs[k] === doc) dirty.delete(k); soon(); if (!dirty.size && !busy.size && settled()) setSync('synced'); push(); }, err => {
        busy.delete(k); const code = err && err.code;
        if (!LOST.includes(code)) { retry++; setSync('retrying'); if (!wait) wait = setTimeout(() => { wait = 0; push(); }, Math.min(60000, 1500 * Math.pow(2, Math.min(retry, 5))) * (0.7 + Math.random() * 0.6)); }
        else { stopped = true; setSync(code === 'quota_exceeded' ? 'full' : 'blocked'); }
      });
    }
  };
  const receive = (name, snap) => {
    if (!lists) return; const list = lists[name], sure = !snap.metadata || !snap.metadata.fromCache; let changed = false; const seen = new Set();
    for (const d of snap.docs) {
      const remote = listOf(d.id) === name && clean(d.id, d.data()); if (!remote) continue; seen.add(d.id);
      const mine = docs[d.id], next = dirty.has(d.id) || !mine || !list.settled ? merge(d.id, mine, remote) : remote.u >= mine.u ? remote : mine;
      if (next !== mine && !same(next, mine)) { docs[d.id] = next; changed = true; }
      if (sure && !same(next, remote)) dirty.add(d.id); else if (sure && !busy.has(d.id)) dirty.delete(d.id);
    }
    if (sure && !list.settled) { list.settled = true; for (const k in docs) if (listOf(k) === name && !seen.has(k)) dirty.add(k); }   // documents only this device has
    if (sure && !dirty.size && settled()) setSync('synced');
    if (changed) { build(); soon(); }
    if (changed || sure) tell(changed ? 'remote' : 'sync');
    if (sure) push();
  };

  /**
   * Load what is saved. Calls `ready(found)` once there is something to show. In an artifact that is after the
   * private store has answered; if it takes longer than ten seconds, `slow()` is called and `S.goOffline()` carries on.
   */
  S.start = opts => {
    try { storage = opts.storage === undefined ? window.localStorage : opts.storage; if (storage) storage.getItem(KEY); } catch (e) { storage = null; }
    const local = storage && readLocal();
    if (local) { for (const k in local.docs) { const d = clean(k, local.docs[k]); if (d) docs[k] = d; } for (const k of local.dirty || []) if (docs[k]) dirty.add(k); }
    build();
    let shown = false; const show = () => { if (!shown) { shown = true; opts.ready(!!S.state.cfg); } };
    const claude = opts.claude;
    if (!claude || !claude.use) { S.sync = storage ? 'local' : 'memory'; show(); return Promise.resolve(); }
    S.mode = 'cloud'; S.sync = 'loading'; S.goOffline = () => { setSync('retrying'); show(); };
    if (S.state.cfg) show();                                               // this browser already knows the plan, so show it while the store answers
    const slow = setTimeout(() => { if (!settled()) { if (shown) setSync('retrying'); else opts.slow && opts.slow(); } }, opts.slowMs || 10000);
    const localOnly = () => { clearTimeout(slow); S.mode = 'local'; setSync(storage ? 'local' : 'memory'); show(); };
    return Promise.all([claude.use('db'), claude.use('user')]).then(([db, user]) => Promise.resolve(user && user.id()).then(id => {
      if (!db || !id) return localOnly();
      lists = {}; for (const name in LISTS) lists[name] = { col: db.collection('data/users/' + id + LISTS[name]), settled: false, tries: 0 };
      const listen = name => lists[name].col.onSnapshot(snap => { if (lists && !(snap.metadata && snap.metadata.fromCache)) lists[name].tries = 0; receive(name, snap); if (settled()) { clearTimeout(slow); show(); } }, err => {
        if (!lists) return; const code = err && err.code;
        if (!LOST.includes(code)) { setSync('retrying'); setTimeout(() => { if (lists) listen(name); }, Math.min(60000, 1000 * Math.pow(2, lists[name].tries++))); return; }   // this listener is dead, so start a new one
        clearTimeout(slow); lists = null; setSync('blocked'); show();
      });
      for (const name in LISTS) listen(name);
    })).catch(localOnly);
  };
  if (typeof window !== 'undefined' && window.addEventListener) {
    window.addEventListener('pagehide', () => S.flush());
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') S.flush(); });
    window.addEventListener('storage', e => {                            // another tab saved something
      if (e.key !== KEY || !e.newValue) return; const other = readLocal(); if (!other) return; let changed = false;
      for (const k in other.docs) { const d = clean(k, other.docs[k]); if (!d) continue; const next = merge(k, docs[k], d); if (!same(next, docs[k])) { docs[k] = next; changed = true; } }
      if (changed) { build(); tell('remote'); }
    });
  }

  /* ---------- backup ---------- */
  S.backup = () => JSON.stringify({ app: 'skyline', version: 1, saved: new Date().toISOString(), docs }, null, 1);
  /** Replace everything by a backup. Returns a function that brings the old state back, or throws with a readable message. */
  S.restore = text => {
    let x; try { x = JSON.parse(text); } catch (e) { throw new Error('This is not a Skyline backup: the file is not valid JSON.'); }
    if (!x || x.app !== 'skyline' || !x.docs || typeof x.docs !== 'object') throw new Error('This is not a Skyline backup.');
    const next = {}; for (const k in x.docs) { const d = clean(k, x.docs[k]); if (d) next[k] = d; }
    if (!next.cfg) throw new Error('The backup has no study plan in it.');
    return replace(next);
  };
  const replace = next => {
    const before = Object.assign({}, docs), put = {}; for (const k in docs) if (!next[k]) put[k] = null; for (const k in next) put[k] = next[k].x ? null : next[k];
    S.put(put); return () => { const back = {}; for (const k in docs) if (!before[k]) back[k] = null; for (const k in before) back[k] = before[k].x ? null : before[k]; S.put(back); };
  };
  S.reset = () => replace({});
  S._peek = () => ({ docs, dirty, busy, settled: settled() });
})(globalThis.DR = globalThis.DR || {});
