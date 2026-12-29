/* The application core: what is shown, what a click does, the timer, and how finished work is written down. */
(function (DR) {
  'use strict';
  const E = DR.engine, S = DR.store, U = DR.ui, C = DR.city, { html, raw, icon } = U;
  const A = DR.app = { ui: {}, views: {}, acts: {}, inputs: {}, forms: {}, day: E.today(), route: { name: 'today', arg: '' }, ready: false };
  const fresh = () => ({ open: null, hints: {}, minutes: {}, quiz: {}, recall: {}, month: null, pick: null, find: {}, setup: null, rounds: {}, code: {}, more: {}, chat: {}, notes: {}, bench: {}, codes: {} });
  A.ui = fresh();
  Object.defineProperties(A, { state: { get: () => S.state }, cfg: { get: () => S.state.cfg || (A.ui.setup && A.ui.setup.cfg) || E.defaults() } });

  /* ---------- derived data, computed once per change ---------- */
  let cache = {}, stamp = '';
  A.memo = (name, f) => { const now = S.rev + '|' + A.day; if (now !== stamp) { cache = {}; stamp = now; } return name in cache ? cache[name] : cache[name] = f(); };
  A.plan = () => A.memo('plan', () => E.todayPlan(A.state, A.cfg, A.day));
  /** The days from tomorrow on, at least up to day number `until`. */
  A.ahead = until => { const need = Math.max(35, until ? until - E.num(A.day) : 0), step = Math.ceil(need / 92) * 92; return A.memo('ahead' + step, () => E.forecast(A.state, A.cfg, A.day, { minDays: step })); };
  A.stats = () => A.memo('stats', () => E.topicStats(A.state, A.cfg, A.day));
  A.ready4 = () => A.memo('readiness', () => E.readiness(A.state, A.cfg, A.day));
  A.news = () => A.memo('news', () => E.news(A.state, A.cfg, A.day));
  A.fit = () => A.memo('fit', () => E.fit(A.state, A.cfg, A.day));
  A.streak = () => A.memo('streak', () => E.streak(A.state, A.day));
  A.path = () => A.memo('path', () => E.path(A.cfg));
  A.card = x => A.state[x.kind === 'learn' || x.kind === 'recall' ? 't' : 'p'][x.id] || null;
  A.name = x => x.kind === 'learn' || x.kind === 'recall' ? E.lesson(x.id).name : E.problem(x.id).t;
  A.href = x => x.kind === 'learn' || x.kind === 'recall' ? '#t-' + x.id : '#p-' + x.id;
  A.nextUp = skip => A.plan().items.find(x => !x.entry && E.key(x) !== skip) || null;
  /** The topic the reader is working on: the next lesson or new problem of the path. */
  A.here = () => A.memo('here', () => { const q = A.plan().items.find(x => x.unit && !x.entry) || E.queue(A.state, A.cfg, 1)[0]; return q ? q.unit.split('@')[0] : null; });

  /* ---------- writing down work ---------- */
  A.log = (kind, id, g, m) => {
    const box = kind === 'learn' || kind === 'recall' ? 't' : 'p', prev = A.state[box][id] || null, rec = A.state.d[A.day] || { entries: [] }, plan = A.plan(), item = plan.items.find(x => E.key(x) === E.key({ kind, id })), old = prev ? Object.assign({}, prev) : null;
    if (old) delete old.skip;
    const before = plan.items.length ? plan.done / plan.items.length : 0;
    S.put({ [box + '~' + id]: E.rate(old, g, A.day, A.cfg, m), ['d~' + A.day]: Object.assign({}, rec, { goal: rec.goal || { n: plan.items.length, m: plan.minutes }, entries: rec.entries.concat({ id, kind, g, m: m || undefined, e: item ? item.m : E.minutes(kind, id), prev, at: Date.now() }) }) });
    if (A.timer.id === id) A.clock('clear');
    const now = A.plan(), share = now.items.length ? now.done / now.items.length : 1; A.flash = box === 'p' && !(prev && prev.S) ? id : null;
    return { full: share >= 1 && before < 1 && now.items.length > 0, first: !(prev && prev.S), card: A.state[box][id] };
  };
  A.unlog = (day, at) => {
    const rec = A.state.d[day], e = rec && rec.entries.find(x => x.at === at); if (!e) return; const rest = rec.entries.filter(x => x !== e), put = { ['d~' + day]: Object.assign({}, rec, { entries: rest, gone: (rec.gone || []).concat(at) }) };
    if (e.kind !== 'drill' && e.kind !== 'mock' && !rest.some(x => E.key(x) === E.key(e))) put[E.key(e)] = e.prev || null; S.put(put);
  };
  A.setCfg = change => S.put({ cfg: Object.assign({}, A.cfg, change) });
  A.setDay = (day, change) => { const rec = Object.assign({ entries: [] }, A.state.d[day], change); for (const k in change) if (change[k] === null) delete rec[k]; S.put({ ['d~' + day]: rec }); if (day !== A.day || !rec.goal || 'stop' in change) return; const n = A.plan().items.length; if (n < rec.goal.n) S.put({ ['d~' + day]: Object.assign({}, rec, { goal: { n, m: A.plan().minutes } }) }); };   // a day that was made shorter is finished sooner
  /** Marks something as known without counting it as today's work. */
  A.known = (kind, id) => { const key = E.key({ kind, id }), prev = S.doc(key); S.put({ [key]: Object.assign(E.rate(null, 4, A.day, A.cfg), {}) }); return () => S.put({ [key]: prev }); };

  /* ---------- the stopwatch ---------- */
  const TK = 'skyline.timer', readTimer = () => { try { const t = JSON.parse(localStorage.getItem(TK)); if (t && typeof t.id === 'string' && t.acc >= 0) return { id: t.id, acc: +t.acc, from: t.from > 0 ? +t.from : null }; } catch (e) { /* no storage */ } return { id: null, acc: 0, from: null }; };
  A.timer = readTimer();
  A.elapsed = id => A.timer.id !== id ? 0 : A.timer.acc + (A.timer.from ? Date.now() - A.timer.from : 0);
  A.clock = (what, id) => {
    const t = A.timer;
    if (what === 'clear') A.timer = { id: null, acc: 0, from: null };
    else if (what === 'start') { if (t.id !== id) A.timer = { id, acc: 0, from: Date.now() }; else if (!t.from) t.from = Date.now(); }
    else if (what === 'pause' && t.from) { t.acc += Date.now() - t.from; t.from = null; }
    try { localStorage.setItem(TK, JSON.stringify(A.timer)); } catch (e) { /* no storage */ }
  };
  A.mmss = ms => { const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s % 60).padStart(2, '0'); };
  setInterval(() => { if (A.timer.from) for (const el of document.querySelectorAll('[data-clock]')) { const t = A.mmss(A.elapsed(el.dataset.clock)); if (el.textContent !== t) el.textContent = t; } if (A.onSecond) A.onSecond(); const d = E.today(); if (d !== A.day) { A.day = d; A.render(); } }, 1000);

  /* ---------- pages ---------- */
  const NAV = [['today', 'Today'], ['calendar', 'Calendar'], ['path', 'Path'], ['practice', 'Practice'], ['ready', 'Interview'], ['problems', 'Problems'], ['progress', 'Progress'], ['reference', 'Reference'], ['plan', 'Plan']];   // the first four are the tabs on phones
  const SYNC = { local: 'Saved in this browser', memory: 'This browser does not allow saving', loading: 'Loading your progress', saving: 'Saving', synced: 'Saved to your account', retrying: 'Offline. Will save later', full: 'Your online storage is full', blocked: 'Saved in this browser only' };
  A.logo = () => html`<svg viewBox="0 0 34 30" width="34" height="30" aria-hidden="true"><path d="M2 28V15h7v13zM11 28V6h8v22zM21 28V11h11v17z" fill="#24367f"/><path d="M4 18h3v3H4zM13 9h4v3h-4zM24 14h2.500v3H24zM27.500 19h2.500v3h-2.500zM13 20h4v3h-4z" fill="#f7e463"/><path d="M13 14.500h4v3h-4zM24 19h2.500v3H24zM27.500 14h2.500v3h-2.500z" fill="#4fc1c6"/></svg><span>Skyline</span>`;
  A.parse = hash => { let h = (hash || '').replace(/^#/, ''); try { h = decodeURIComponent(h); } catch (e) { h = ''; } if (h.startsWith('t-') && E.lesson(h.slice(2))) return { name: 'topic', arg: h.slice(2) }; if (h.startsWith('p-') && E.problem(h.slice(2))) return { name: 'problem', arg: h.slice(2) }; return Object.hasOwn(A.views, h) && h !== 'topic' && h !== 'problem' && h !== 'setup' ? { name: h, arg: '' } : { name: 'today', arg: '' }; };
  const shell = body => {
    const here = A.route.name, from = here === 'topic' || here === 'problem' ? A.root() || (here === 'topic' ? 'path' : 'problems') : here, home = A.views[from].of || from, link = ([k, t]) => html`<a href="#${k}" class="nav${k === home ? ' on' : ''}" ${k === home ? html`aria-current="${k === here ? 'page' : 'true'}"` : ''} data-key="n-${k}">${icon(k)}<span>${t}</span>${k === 'today' && left ? html`<em class="togo">${left}<i> left</i></em>` : ''}</a>`, inMore = ['problems', 'progress', 'reference', 'plan', 'more'].includes(home), s = A.streak(), left = A.plan().items.length - A.plan().done;
    return html`<header class="rail"><button type="button" class="skip" data-do="skip">Skip to the page</button><div class="rail-top">${A.arrows()}<a class="brand" href="#today" aria-label="Skyline, today">${A.logo()}</a></div>
      <button type="button" class="finder" data-do="palette" aria-label="Search">${icon('search', 18)}<span>Search</span><kbd>${A.mac ? '⌘ K' : 'Ctrl K'}</kbd></button><nav aria-label="Pages">${NAV.map(n => link(n))}</nav>
      <div class="rail-end">${raw('<claude-share></claude-share>')}<p class="streak">${s.now ? html`${C.moon(1, 18)}<span><b>${U.plural(s.now, 'day')}</b> in a row</span>` : html`${C.moon(0, 18)}<span>No streak yet</span>`}</p><p class="sync ${S.sync}">${S.saveFailed ? 'This browser is out of space' : SYNC[S.sync]}</p></div></header>
      <main id="page" class="v-${here}" tabindex="-1">${body}</main>
      <nav class="tabs" aria-label="Main pages">${NAV.slice(0, 4).map(n => link(n))}<a href="#more" class="nav${inMore ? ' on' : ''}" ${inMore ? html`aria-current="${here === 'more' ? 'page' : 'true'}"` : ''}>${icon('more')}<span>More</span></a></nav>${A.nowCard()}`;
  };
  let last = null;
  A.render = again => {
    if (!A.ready) return; const root = document.getElementById('app'), v = A.state.cfg ? A.views[A.route.name] : A.views.setup, key = A.state.cfg ? A.route.name + '/' + A.route.arg : 'setup', moved = key !== last;
    A.width = A.state.cfg ? Math.max(320, (document.getElementById('page') || root).clientWidth || innerWidth) : innerWidth;
    let body; try { body = v.draw(A.route.arg); } catch (e) { console.error(e); body = html`<div class="wrap"><h1>This page failed to load</h1><p>Your progress is safe. Try another page, or reload.</p><p class="mute">${e.message}</p></div>`; }
    document.body.classList.toggle('first', !A.state.cfg); if (moved && last !== null && again !== 'width') root.querySelector('main') && root.querySelector('main').replaceChildren(); U.morph(root, A.state.cfg ? shell(body) : html`<main id="page" class="v-setup" tabindex="-1">${body}</main>`);
    if (again !== 'width' && Math.abs(document.getElementById('page').clientWidth - A.width) > 2) return A.render('width');   // the layout changed, draw for the new width
    for (const el of root.querySelectorAll('[data-run]')) if (DR.scenes[el.dataset.run]) DR.mountRun(el, el.dataset.run, A.runLeft(el.dataset.run));
    for (const el of root.querySelectorAll('[data-chat]')) DR.mountChat(el, el.dataset.chat); A.benches(root);
    const name = v.title ? typeof v.title === 'function' ? v.title(A.route.arg) : v.title : ''; document.title = name && name !== 'Today' ? name + ' · Skyline' : 'Skyline DSA prep';
    if (moved) { const first = last === null, link = A.arrive(); last = key; if (!first) (link || document.getElementById('page')).focus({ preventScroll: true }); }
    if (v.after) v.after(root, moved); A.flash = null;
    if (A.jump && A.jump.arg === A.route.arg) { const { to, mid } = A.jump, part = document.querySelector(to); A.jump = null; if (part) { part.scrollIntoView({ block: mid ? 'center' : 'start' }); if (mid) part.classList.add('came'); } }   // opened at one part of the page
    A.settled();
  };

  /* ---------- saving a file ---------- */
  A.cap = {};
  A.save = async (filename, text, type) => {
    if (A.cap.downloads) {
      try { await A.cap.downloads.save({ filename, data: new Blob([text], { type }) }); U.toast('Saved ' + filename + '.'); }
      catch (e) { const code = e && e.code; if (code !== 'declined') U.toast(code === 'rate_limited' ? 'Another file is still waiting for your answer. Try again in a moment.' : 'Files cannot be saved here. Open Skyline in a browser on a computer to save this one.'); }
      return;
    }
    if (S.mode === 'cloud') { U.toast('Downloads are not available here. Open the folder copy of Skyline to save files.'); return; }
    const url = URL.createObjectURL(new Blob([text], { type })), a = document.createElement('a'); a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000); U.toast(filename + ' is in your downloads.');
  };

  /* ---------- events ---------- */
  const run = (table, el, e) => { const f = table[el]; if (f) return f; return null; };
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-do]'); if (!el || el.closest('[data-run]')) return; const f = run(A.acts, el.dataset.do); if (!f) return; if (el.tagName === 'BUTTON') e.preventDefault(); f(el, e);
  });
  const field = e => { const el = e.target.closest && e.target.closest('[data-input]'); if (!el || el.closest('[data-run]')) return; const f = A.inputs[el.dataset.input]; if (f) f(el, e); };
  document.addEventListener('input', field); document.addEventListener('change', e => { const el = e.target; if (el.dataset && el.dataset.change) { const f = A.inputs[el.dataset.change]; if (f) f(el, e); } });
  document.addEventListener('submit', e => { const el = e.target.closest('[data-form]'); if (!el) return; e.preventDefault(); const f = A.forms[el.dataset.form]; if (f) f(el, e); });
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 'k') { e.preventDefault(); if (A.state.cfg) A.acts.palette(); return; }
    const one = e.target.closest && e.target.closest('[role=radio]'), by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];   // arrow keys move inside a set of choices
    if (one && by) { e.preventDefault(); const all = [...one.closest('[role=radiogroup]').querySelectorAll('[role=radio]')], to = all[(all.indexOf(one) + by + all.length) % all.length]; to.click(); to.focus(); return; }
    if (e.key === '/' && !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && !e.target.isContentEditable && A.state.cfg) { e.preventDefault(); A.acts.palette(); }
  });
  /* A small label that follows the pointer or the keyboard focus. */
  const tip = document.getElementById('tip'); let tipFor = null;
  const showTip = el => { if (el === tipFor) return; tipFor = el; if (!el) { tip.hidden = true; return; } const [a, b, c] = el.dataset.tip.split('|'); U.morph(tip, html`<b>${a}</b>${b ? html`<span>${b}</span>` : ''}${c ? html`<span>${c}</span>` : ''}`); tip.hidden = false; const r = el.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight, x = Math.min(innerWidth - w - 8, Math.max(8, r.left + r.width / 2 - w / 2)), y = r.top - h - 10 < 8 ? Math.min(innerHeight - h - 8, r.bottom + 10) : r.top - h - 10; tip.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`; };
  document.addEventListener('pointerover', e => { if (e.pointerType === 'touch') return; showTip(e.target.closest ? e.target.closest('[data-tip]') : null); });
  document.addEventListener('focusin', e => { const el = e.target.closest('[data-tip]'); showTip(el && el.matches(':focus-visible') ? el : null); });
  for (const n of ['scroll', 'pointerdown']) document.addEventListener(n, () => showTip(null), { passive: true, capture: true });
  window.addEventListener('hashchange', () => { A.moved(); A.route = A.parse(location.hash); showTip(null); A.render(); A.slide(); });
  let wide = 0; window.addEventListener('resize', () => { clearTimeout(wide); wide = setTimeout(() => { if (Math.abs(innerWidth - A.seen) > 1) { A.seen = innerWidth; A.render(); } }, 120); }); A.seen = innerWidth;

  Object.assign(A.acts, {
    skip: () => document.getElementById('page').focus(), 'toast-close': () => U.untoast(), 'toast-action': () => { const f = U.toastAction; U.untoast(); if (f) f(); },
    go: el => A.go(el.dataset.to), topic: el => A.go('t-' + el.dataset.id)
  });
  document.addEventListener('click', e => { const b = e.target.closest('.city .b'); if (b) A.go('t-' + b.dataset.topic); });

  /* ---------- start ---------- */
  /** The tab icon, drawn large enough for a desktop app. */
  const bigIcon = () => new Promise((good, bad) => { const img = new Image(); img.onload = () => { const c = document.createElement('canvas'); c.width = c.height = 256; c.getContext('2d').drawImage(img, 0, 0, 256, 256); good(c.toDataURL('image/png')); }; img.onerror = bad; img.src = document.querySelector('link[rel=icon]').href; });
  A.start = kept => {
    const claude = window.claude; if (kept && kept.ui) A.ui = Object.assign(fresh(), kept.ui); if (kept && kept.hash && !location.hash) history.replaceState(null, '', kept.hash);
    A.trail.start(kept && kept.trail); A.route = A.parse(location.hash); S.onChange(why => { if (why !== 'draft') A.render(); });
    S.start({ claude: claude && claude.use ? claude : null, ready: () => { A.ready = true; document.body.classList.remove('loading'); A.render(); }, slow: () => U.morph(document.querySelector('.wait-text'), html`<p>Your saved progress is taking a while to load.</p><button type="button" class="btn" data-do="offline">Open Skyline anyway</button><p class="mute">Anything you do now is added to it as soon as the connection is back.</p>`) });
    if (claude && claude.use) for (const n of ['sample', 'downloads', 'desktop']) claude.use(n).then(x => {
      A.cap[n] = x || null; if (!x) return; A.render(); if (n !== 'desktop') return;
      if (x.install) x.install.state().then(s => { A.cap.install = s === 'installed' && !x.install.open ? null : s; A.render(); }, () => {});
      if (x.app && x.app.dock) bigIcon().then(png => x.app.dock.setIcon(png)).catch(() => {});   // only there inside the installed app
    }, () => {});
  };
  A.acts.offline = () => S.goOffline && S.goOffline();
  A.boot = () => { const hot = window.claude && window.claude.hot; if (hot && hot.snapshot) hot.snapshot(() => ({ ui: A.ui, hash: location.hash, trail: A.trail.keep() })); if (hot && hot.ready) hot.ready(A.start); else A.start(hot && hot.data || {}); };
})(globalThis.DR);
