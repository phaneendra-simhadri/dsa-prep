/*
 * Finding your way: Back and Forward that return to the exact place, what comes before and after a lesson or problem,
 * the parts of a long page, the card for a problem that is open on LeetCode, and the keys.
 */
(function (DR) {
  'use strict';
  const E = DR.engine, U = DR.ui, C = DR.city, A = DR.app, { html, raw, icon } = U;
  const read = (where, key) => { try { return JSON.parse(window[where].getItem(key)); } catch (e) { return null; } };
  const write = (where, key, value) => { try { window[where].setItem(key, JSON.stringify(value)); } catch (e) { /* no storage */ } };
  const tidy = hash => { const r = A.parse(hash); return '#' + ({ topic: 't-', problem: 'p-' }[r.name] || r.name) + r.arg; }, deep = h => /^#[tp]-/.test(h);
  A.mac = /Mac|iPhone|iPad/.test(navigator.platform || '');
  A.titleOf = h => { const r = A.parse(h), t = A.views[r.name].title; return typeof t === 'function' ? t(r.arg) : t; };

  /* ---------- the trail ---------- */
  /*
   * T.list holds the pages in the order in which they were opened, and T.at says which one is shown. Each entry keeps how far its page was scrolled (y) and the link that was used on it (a).
   * T.steps is the browser's own history of this tab: the entry shown at each step, T.step being the current one. Back uses the browser's Back only where both agree.
   * So the buttons here, the browser's buttons and the keys all do the same, and Back never leaves Skyline by accident, for example after an update has reloaded the page.
   */
  const KEY = 'skyline.trail', MOST = 80, PLACES = ['open', 'find', 'more', 'month', 'pick', 'lists', 'run', 'runs', 'code', 'rounds'];
  const fresh = h => ({ id: Math.random().toString(36).slice(2, 10), next: 1, list: [{ n: 0, h }], at: 0, steps: [0], step: 0 });
  const sound = x => !!(x && x.id && Array.isArray(x.list) && Array.isArray(x.steps) && x.list[x.at] && x.list.every(e => e && typeof e.h === 'string'));
  let T = fresh('#today'), asked = null, linked = null, come = null, late = 0;
  const now = () => T.list[T.at], mark = () => { const m = history.state && history.state.sky; return m && m.id === T.id ? m : null; };
  const sign = () => { try { history.replaceState(Object.assign({}, history.state, { sky: { id: T.id, n: now().n, step: T.step } }), ''); } catch (e) { /* not allowed here */ } };
  const save = () => { const ui = {}; for (const k of PLACES) ui[k] = A.ui[k]; write('sessionStorage', KEY, Object.assign({ ui }, T)); };
  /** Remembers where the page stands before it goes away. */
  const note = () => { if (!A.ready || !A.state.cfg) return; const e = now(), a = linked && linked.i >= 0 && Date.now() - linked.t < 1500 ? linked : null; e.y = Math.round(scrollY); e.a = a && { h: a.h, i: a.i, all: a.all, y: a.y }; for (const el of document.querySelectorAll('[data-run]')) if (el._run) (A.ui.runs = A.ui.runs || {})[el._run.id] = { input: el._run.input, i: el._run.i }; };
  /** Where Back (-1) or Forward (1) leads. Without an earlier page, Back goes one level up. */
  const look = by => { const e = T.list[T.at + by]; if (e || by > 0) return e || null; const r = A.parse(now().h), h = r.name === 'problem' ? '#t-' + E.problem(r.arg).k : r.name === 'topic' ? '#path' : r.name === 'today' ? '' : '#' + (A.views[r.name].of || 'today'); return h ? { h, up: true, row: r.name === 'topic' ? E.allUnits().find(u => u.topic === r.arg).id : '' } : null; };
  const go = k => { const e = asked = T.list[k]; if (T.steps[T.step + k - T.at] !== e.n) { location.hash = e.h; return; } history.go(k - T.at); clearTimeout(late); late = setTimeout(() => { if (asked === e) location.hash = e.h; }, 600); };

  /** The address has changed: a link was followed, or somebody went back or forward. */
  A.moved = () => {
    const h = tidy(location.hash), m = mark(), was = T.at, before = now(), byLink = !!linked && Date.now() - linked.t < 1500; let k = -1, up = false; clearTimeout(late); note(); if (A.shut) A.shut();
    if (asked && asked.h === h) { up = !!asked.up; if (up) T.list.splice(T.at, 0, { n: T.next++, h }); k = up ? T.at : T.list.indexOf(asked); }
    else if (m) k = T.list.findIndex(e => e.n === m.n && e.h === h);
    else if (!byLink) { const i = [T.at - 1, T.at + 1].find(j => T.list[j] && T.list[j].h === h); if (i !== undefined) k = i; }   // moved from outside, for example by the window around the page
    come = k >= 0 ? T.list[k] : null;
    if (k >= 0) T.at = k; else if (before.h !== h) { T.list.length = T.at + 1; T.list.push({ n: T.next++, h, l: chain(before, h, byLink && linked.own) }); T.at++; if (T.list.length > MOST) { T.list.shift(); T.at--; } if (byLink && linked.own) now().own = 1; const v = A.views[A.parse(h).name]; if (v.anew) v.anew(); }
    if (m) T.step = m.step; else { T.step++; T.steps.length = T.step; } T.steps[T.step] = now().n;
    A.way = up || (k >= 0 && k < was) ? 'back' : 'next'; asked = linked = null; sign(); remember(h); save();
  };
  /** Where a dry run was left, for a page that is opened by going back or forward. */
  A.runLeft = id => come && (A.ui.runs || {})[id] || null;
  /** Called when another page has been drawn: back to the place where it was left, or to its top. Returns the link that was used there. */
  A.arrive = () => {
    const e = come; come = null; scrollTo(0, e && e.y || 0); root.classList.remove('down'); lastY = scrollY; if (!e || !e.a) return null;
    const v = document.querySelectorAll(`#page a[href="${e.a.h}"]`), el = v[e.a.i]; if (!el || v.length !== e.a.all || !el.getClientRects().length) return null;
    const off = el.getBoundingClientRect().top - e.a.y; if (Math.abs(off) > 1) { scrollBy(0, off); lastY = scrollY; } const row = el.closest('li'); if (row) row.classList.add('came'); return el;
  };
  /** A short slide in the direction of travel. */
  let sliding = null;   // one movement at a time, or the first one to end would uncover the second
  A.slide = () => { const el = document.getElementById('page'), app = document.getElementById('app'); if (!el || !el.animate || U.reduced()) return; if (sliding) { sliding.onfinish = sliding.oncancel = null; sliding.cancel(); } app.classList.add('moving'); const a = sliding = el.animate([{ opacity: 0.3, transform: `translateX(${A.way === 'back' ? -14 : 14}px)` }, { opacity: 1, transform: 'none' }], { duration: 190, easing: 'cubic-bezier(.3,.7,.2,1)' }); a.onfinish = a.oncancel = () => { sliding = null; app.classList.remove('moving'); }; };
  /** The main page from which a lesson or problem was opened, or null when it was opened from the search. */
  A.root = () => { for (let i = T.at; i >= 0; i--) { const e = T.list[i]; if (!deep(e.h)) return A.parse(e.h).name; if (e.own) return null; } return null; };
  A.arrows = () => {
    const b = look(-1), f = look(1), one = (e, act, word, k) => html`<button type="button" class="arrow" data-do="${act}" data-key="${act}" ${e ? html`aria-label="${word} to ${A.titleOf(e.h)}" data-tip="${word} to ${A.titleOf(e.h)}|${keyName(k)}"` : raw(`aria-label="${word}" disabled`)}>${icon(act)}${k ? '' : html`<span>${e ? A.titleOf(e.h) : ''}</span>`}</button>`;
    return html`<div class="arrows${b ? ' on' : ''}">${one(b, 'back', 'Back', 0)}${one(f, 'forward', 'Forward', 1)}</div>`;
  };
  A.trail = {
    start(kept) {
      try { history.scrollRestoration = 'manual'; } catch (e) { /* fine without */ }
      const h = tidy(location.hash), old = read('sessionStorage', KEY), m = history.state && history.state.sky, k = sound(old) && m && m.id === old.id ? old.list.findIndex(e => e.n === m.n && e.h === h) : -1;
      if (k >= 0) { for (const p of PLACES) if (old.ui && old.ui[p] !== undefined && !kept) A.ui[p] = old.ui[p]; delete old.ui; T = old; T.at = k; T.step = m.step; come = now(); }                    // the page was loaded again
      else if (sound(kept) && kept.list[kept.at].h === h) { T = Object.assign({}, kept, fresh(h), { next: kept.next, list: kept.list, at: kept.at }); T.steps = [now().n]; come = now(); }   // an update: the trail goes on, the browser's steps start anew
      else T = fresh(h);
      sign(); remember(h); save();
    },
    keep: () => { note(); return JSON.parse(JSON.stringify(T)); }
  };
  A.go = (hash, own) => { if (location.hash === '#' + hash) { scrollTo(0, 0); A.render(); } else { linked = { t: Date.now(), i: -1, own }; location.hash = hash; } };
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[href^="#"]'); if (!a || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const h = a.getAttribute('href'), r = A.parse(h); if (r.name === A.route.name && r.arg === A.route.arg) { e.preventDefault(); scrollTo({ top: 0, behavior: U.reduced() ? 'auto' : 'smooth' }); return; }   // the page that is already open: to its top
    const all = a.closest('#page') ? [...document.querySelectorAll(`#page a[href="${h}"]`)] : []; linked = { t: Date.now(), h, i: all.indexOf(a), all: all.length, y: a.getBoundingClientRect().top };
  }, true);
  window.addEventListener('pagehide', () => { note(); save(); });

  /* ---------- pages opened lately, and how far a lesson was read ---------- */
  const RECENT = 'skyline.recent', PLACE = 'skyline.place', PART = { idea: 'the idea', run: 'the dry run', when: 'the steps', code: 'the code', write: 'writing it yourself', check: 'the quick check', solve: 'the problems' };
  A.recent = () => { const v = read('localStorage', RECENT); return Array.isArray(v) ? v.filter(h => typeof h === 'string' && deep(h) && tidy(h) === h) : []; };
  const remember = h => { if (deep(h)) write('localStorage', RECENT, [h].concat(A.recent().filter(x => x !== h)).slice(0, 12)); };
  let places = null; const readTo = () => places = places || Object.assign({}, read('localStorage', PLACE));
  /** The part at which an unfinished lesson was left, if it was past the beginning. */
  A.place = id => { const c = A.state.t[id], k = readTo()[id]; return !(c && c.S) && Object.hasOwn(PART, k || '') ? { k, t: PART[k] } : null; };
  const setPlace = A.setPlace = (id, k) => { if (readTo()[id] === k) return; if (Object.hasOwn(PART, k)) places[id] = k; else delete places[id]; write('localStorage', PLACE, places); };
  A.forget = () => { places = {}; delete A.ui.plans; for (const k of [RECENT, PLACE, 'skyline.plans']) try { localStorage.removeItem(k); } catch (e) { /* no storage */ } };

  /* ---------- the parts of a long page ---------- */
  const root = document.documentElement; let part = null, stay = 0, lastY = 0, waiting = false;
  /** Marks the part that is being read in the bar above it. A part counts as reached after a few seconds, so that skimming to the end does not. */
  A.spy = () => {
    const bar = document.querySelector('.jumps'); if (!bar) { part = null; clearTimeout(stay); return; }
    const pills = [...bar.querySelectorAll('[data-to]')], line = bar.getBoundingClientRect().bottom + Math.min(170, innerHeight * 0.24); let at = null;
    for (const b of pills) { const s = document.getElementById('s-' + b.dataset.to); if (s && s.getBoundingClientRect().top <= line) at = b; }
    if (scrollY > 0 && scrollY + innerHeight >= root.scrollHeight - 3) at = pills[pills.length - 1];
    for (const b of pills) { b.classList.toggle('on', b === at); if (b === at) b.setAttribute('aria-current', 'location'); else b.removeAttribute('aria-current'); }
    const key = at && A.route.arg + '/' + at.dataset.to; if (key === part) return; part = key; clearTimeout(stay);
    if (at) { const box = at.parentNode; box.scrollTo({ left: at.offsetLeft - (box.clientWidth - at.offsetWidth) / 2, behavior: U.reduced() ? 'auto' : 'smooth' }); if (A.route.name === 'topic' && at.dataset.to !== 'ask') { const id = A.route.arg, k = at.dataset.to === 'idea' ? '' : at.dataset.to; stay = setTimeout(() => setPlace(id, k), 3500); } }
  };
  /* On phones the bar at the top makes room while reading on, and comes back as soon as the page is moved the other way. */
  const scrolled = () => { waiting = false; const y = scrollY, by = y - lastY; if (Math.abs(by) > 8 || y < 90) { root.classList.toggle('down', y > 130 && by > 0); lastY = y; } A.spy(); };
  window.addEventListener('scroll', () => { if (!waiting) { waiting = true; requestAnimationFrame(scrolled); } }, { passive: true });
  A.scrollTo = sel => { const el = document.querySelector(sel); if (!el) return; root.classList.toggle('down', el.getBoundingClientRect().top > innerHeight * 0.5); el.scrollIntoView({ behavior: U.reduced() ? 'auto' : 'smooth', block: 'start' }); };

  /* ---------- before and after ---------- */
  /** Which list the next page belongs to: today's tasks, the filtered problems, or none, which means the lesson's own order. */
  const chain = (from, h, own) => {
    const r = A.parse(from.h), today = A.plan().items.some(x => A.href(x) === h), id = h.slice(3); if (own) return '';
    if (r.name === 'today') return today ? 'today' : ''; if (r.name === 'problems' && h.startsWith('#p-') && (A.found || []).includes(id)) { A.ui.lists = { problems: A.found }; return 'problems'; }
    return deep(from.h) && (from.l === 'today' ? today : from.l && ((A.ui.lists || {})[from.l] || []).includes(id)) ? from.l : '';
  };
  /** What comes before and after this page. */
  A.turn = () => {
    const { name, arg } = A.route, here = tidy('#' + (name === 'topic' ? 't-' : 'p-') + arg), l = now().h === here ? now().l : '', units = E.allUnits();
    const plan = l === 'today' ? A.plan().items : [], i = plan.findIndex(x => A.href(x) === here), order = C.order(), lesson = (id, k) => id && { h: '#t-' + id, t: E.lesson(id).name, k };
    if (i >= 0 && plan.length > 1) { const one = (x, k) => x && { h: A.href(x), t: A.name(x), k }; return { i, n: plan.length, where: 'today', h: '#today', plan, prev: one(plan[i - 1], 'Previous today'), next: one(plan[i + 1], 'Next today') || { h: '#today', t: 'Today', k: 'Back to' } }; }
    if (name === 'topic') { const mine = [...new Set(units.filter(u => u.level <= A.cfg.goal).map(u => u.topic))], v = mine.includes(arg) ? mine : order, j = v.indexOf(arg); return { i: j, n: v.length, lesson: true, prev: lesson(v[j - 1], 'Previous lesson'), next: lesson(v[j + 1], 'Next lesson') }; }
    const p = E.problem(arg), list = l && (A.ui.lists || {})[l], own = !(list && list.length > 1 && list.includes(arg)), all = units.filter(u => u.topic === p.k), near = all.filter(u => u.level <= Math.max(A.cfg.goal, p.l)).flatMap(u => u.items).map(x => x.s), v = own ? near : list, j = v.indexOf(arg), one = (s, k) => s && { h: '#p-' + s, t: E.problem(s).t, k };
    return { i: j, n: v.length, where: own ? 'in ' + E.lesson(p.k).name : 'in your list', h: own ? '#t-' + p.k : '#problems', prev: one(v[j - 1], 'Previous') || (own ? lesson(p.k, 'The lesson') : null), next: one(v[j + 1], 'Next') || (own ? lesson(order[order.indexOf(p.k) + 1], 'Next lesson') : null) };
  };
  const keyName = k => A.mac ? '⌘ ' + '[]'[k] : 'Alt ' + '←→'[k];
  /** Back with the name of the page it leads to. On phones the bar at the top says it. */
  A.backTo = () => { const b = look(-1), to = b && A.titleOf(b.h); return b ? html`<button type="button" class="back-to" data-do="back" data-key="back-to" aria-label="Back to ${to}" data-tip="Back to ${to}|${keyName(0)}">${icon('back')}<span>${to}</span></button>` : ''; };
  /** The first line of a lesson or problem: the way back by name, where the page belongs, and its neighbours. What Back names already is not said twice. */
  A.topLine = (...crumbs) => {
    const t = A.turn(), b = look(-1), same = b ? crumbs.findIndex(c => c.h === b.h) : -1, side = (x, dir, key) => x ? html`<a class="tool" rel="${dir}" href="${x.h}" aria-label="${x.k}: ${x.t}" data-tip="${x.t}|${x.k}, key ${key}">${icon(dir)}</a>` : html`<span class="tool ended">${icon(dir)}</span>`;
    return html`<div class="top-line"><div class="way-back">${A.backTo()}<nav class="crumbs${same === crumbs.length - 1 ? ' named' : ''}" aria-label="Where this belongs">${crumbs.map((c, i) => { const cls = i <= same ? 'there' : ''; return c.h ? html`<a href="${c.h}" class="${cls}" data-do="up" ${c.row ? html`data-row="${c.row}"` : ''}>${c.t}</a>` : html`<span class="${cls}">${c.t}</span>`; })}</nav></div><div class="pager">${side(t.prev, 'prev', 'P')}${t.lesson ? html`<span class="pager-at">Lesson ${t.i + 1} of ${t.n}</span>` : html`<a class="pager-at" href="${t.h}" data-do="up">${t.plan ? html`<span class="dots" aria-hidden="true">${t.plan.map((x, i) => html`<i class="${x.entry ? 'lit' : ''}${i === t.i ? ' cur' : ''}"></i>`)}</span>` : ''}<span>${t.i + 1} of ${t.n}<span class="pager-in"> ${t.where}</span></span></a>`}${side(t.next, 'next', 'N')}</div></div>`;
  };
  A.turns = () => { const t = A.turn(), side = (x, dir) => x ? html`<a class="turn-${dir}" rel="${dir}" href="${x.h}">${dir === 'prev' ? icon('prev') : ''}<span><small>${x.k}</small><b>${x.t}</b></span>${dir === 'next' ? icon('next') : ''}</a>` : html`<span></span>`; return html`<nav class="turn" aria-label="Before and after this page">${side(t.prev, 'prev')}${side(t.next, 'next')}</nav>`; };
  /** What to do next, shown right where the answer was given. */
  A.onward = key => { const x = A.nextUp(key), s = A.sessionOn(key); return s ? s : x ? html`<div class="onward"><a class="btn" href="${A.href(x)}">Next: ${A.name(x)}</a><span class="mute">${A.KIND[x.kind]}, ${U.time(x.m)}</span></div>` : html`<div class="onward"><a class="btn" href="#today">Back to Today</a><span class="mute">Everything for today is done.</span></div>`; };

  /* ---------- the problem that is open on LeetCode ---------- */
  const LONG = 3 * 36e5;                                                // a stopwatch that ran for hours was forgotten
  A.spent = id => { const ms = A.elapsed(id); return ms > 45000 && ms < LONG ? Math.max(1, Math.round(ms / 60000)) : 0; };
  A.kindOf = id => { const x = A.plan().items.find(y => E.key(y) === 'p~' + id), c = A.state.p[id]; return x ? x.kind : c && c.S ? 'revise' : 'solve'; };
  const inPlace = id => A.route.name === 'problem' ? A.route.arg === id : A.route.name === 'today' && A.ui.open === 'p~' + id && A.plan().items.some(x => E.key(x) === 'p~' + id);   // its answers are on this page anyway
  A.nowCard = () => {
    const m = A.mock(); if (m && !m.end) return ['practice', 'interview'].includes(A.route.name) ? '' : html`<aside class="now" data-key="now" aria-label="Running interview"><div class="now-top"><a class="now-name" href="#interview"><b>Mock interview</b><span data-mock>${A.mockClock(m)}</span></a><a class="btn small" href="#interview">Go back to it</a></div></aside>`;
    const id = A.timer.id, p = id && E.problem(id); if (!p || inPlace(id) || (m && m.s === id && (!m.saved || A.route.name === 'interview'))) return ''; const old = A.elapsed(id) >= LONG, ask = old || A.ui.ask === id, kind = A.kindOf(id);
    return html`<aside class="now" data-key="now" aria-label="The problem you are working on"><div class="now-top"><a class="now-name" href="#p-${id}"><b>${p.t}</b>${old ? html`<span>Opened ${A.timer.from ? U.near(E.today(new Date(A.timer.from)), A.day) : 'earlier'}</span>` : html`<span data-clock="${id}">${A.mmss(A.elapsed(id))}</span>`}</a>${ask ? '' : html`<button type="button" class="btn small" data-do="now-ask">Rate it</button>`}<button type="button" class="tool" data-do="now-stop" aria-label="Stop the stopwatch" data-tip="Stop the stopwatch">${icon('x', 18)}</button></div>
      ${ask ? html`<div class="now-ask" role="group" aria-label="How did it go?"><p>How did it go?</p>${old ? '' : html`<button type="button" class="text-btn" data-do="now-later">Still working</button>`}<div class="now-rates">${A.RATE.p.map((r, g) => r && html`<button type="button" data-do="rate" data-kind="${kind}" data-id="${id}" data-g="${g}" data-tip="${r[1]}">${r[0]}</button>`)}</div></div>` : ''}</aside>`;
  };
  let left = 0; document.addEventListener('visibilitychange', () => {   // back from LeetCode: ask how it went
    if (document.hidden) { left = Date.now(); note(); save(); return; } const id = A.timer.id; if (!A.ready || !A.state.cfg || !A.timer.from || !left || Date.now() - left < 40000 || !E.problem(id)) return;
    if (!inPlace(id)) { A.ui.ask = id; A.render(); return; } const box = document.querySelector('#page .rate'); if (!box) return; const r = box.getBoundingClientRect(); if (r.top < 60 || r.bottom > innerHeight - 70) box.scrollIntoView({ behavior: U.reduced() ? 'auto' : 'smooth', block: 'center' }); box.classList.remove('came'); void box.offsetWidth; box.classList.add('came');
  });

  /** After every drawing: the marked part, and room for the card at the bottom. */
  A.settled = () => { A.spy(); const el = document.querySelector('.now'), h = el ? el.offsetHeight + 10 + 'px' : '0px'; if (root.style.getPropertyValue('--now') !== h) root.style.setProperty('--now', h); };

  /* ---------- keys ---------- */
  A.acts.keys = () => {
    const host = document.getElementById('overlay'), list = [[A.mac ? ['⌘ K', '/'] : ['Ctrl K', '/'], 'Search topics, problems and pages'], [A.mac ? ['⌘ [', '⌘ ]'] : ['Alt ←', 'Alt →'], 'Back and forward'], [['N', 'P'], 'Next and previous lesson or problem'], ...(A.desk() ? [[['←', '→'], 'Back and on in the steps of a lesson']] : []), [['T'], 'Today'], [['O'], 'Open the problem on LeetCode'], ...(A.desk() ? [[A.mac ? ["⌘ '", '⌘ Enter'] : ["Ctrl '", 'Ctrl Enter'], 'Run and check your code'], [['Alt ↑', 'Alt ↓'], 'Move a line of code'], [[A.mac ? '⌘ /' : 'Ctrl /'], 'Turn lines into comments and back']] : []), [['←', '→'], 'One step in a dry run, after a click into it'], [['1', '2', '3', '4'], A.desk() ? 'Answer in “Which pattern?” and “Questions out loud”' : 'Answer in “Which pattern?”'], [['?'], 'This list']];
    A.shut(); U.morph(host, html`<dialog class="palette keys" aria-labelledby="keys-h"><div class="pal-top"><h2 id="keys-h">Keys</h2><button type="button" class="tool" aria-label="Close" data-close>${icon('x', 18)}</button></div><dl>${list.map(([k, t]) => html`<div><dt>${k.map(x => html`<kbd>${x}</kbd>`)}</dt><dd>${t}</dd></div>`)}</dl></dialog>`);
    const box = host.firstElementChild; box.addEventListener('cancel', e => { e.preventDefault(); A.shut(); }); box.addEventListener('click', e => { if (e.target === box || e.target.closest('[data-close]')) A.shut(); }); box.showModal();
  };
  document.addEventListener('keydown', e => {
    if (!A.ready || !A.state.cfg || e.defaultPrevented || e.repeat || e.ctrlKey || e.metaKey || document.querySelector('dialog[open]')) return; const el = e.target, typing = /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable; if (typing) return;
    if (e.altKey) { if (!A.mac && !e.shiftKey && /^Arrow(Left|Right)$/.test(e.key)) { e.preventDefault(); A.acts[e.key === 'ArrowLeft' ? 'back' : 'forward'](); } return; }
    const press = sel => { const x = document.querySelector(sel); if (x) { e.preventDefault(); x.click(); } }, k = e.key.toLowerCase(), run = el.closest && el.closest('[data-run]');
    if (e.key === '?') { e.preventDefault(); A.acts.keys(); } else if (k === 'n' && !run) press('#page a[rel=next]'); else if (k === 'p' && !run) press('#page a[rel=prev]'); else if (k === 'o') press('#page .work a[data-do=leetcode]');
    else if (k === 't') press('.rail .nav[href="#today"]'); else if (e.key === 'ArrowRight' && !run && !el.closest('.code')) press('.step-go .btn:not(.quiet)'); else if (e.key === 'ArrowLeft' && !run && !el.closest('.code')) press('.step-go [data-do=step-back]'); else if (/^[1-4]$/.test(k) && A.route.name === 'patterns') press(`.drill .q-opts .opt:nth-child(${k}):not(:disabled)`); else if (/^[1-3]$/.test(k) && A.route.name === 'questions') press(`.drill .grades .btn:nth-child(${k})`);
  });

  /** Where on the way back a page is, or -1. Another main page in between ends the search. */
  const before = h => { for (let k = T.at - 1; k >= 0; k--) { if (T.list[k].h === h) return k; if (!deep(T.list[k].h)) break; } return -1; };
  A.up = h => { const k = before(h); if (k >= 0) go(k); else A.go(h.slice(1)); };
  const landOn = row => { if (row) A.jump = { arg: '', to: `[data-key="${row}"]`, mid: true }; };   // a row of the path
  Object.assign(A.acts, {
    back: () => { const e = look(-1); if (!e) return; if (!e.up) return go(T.at - 1); asked = e; landOn(e.row); location.hash = e.h; },
    forward: () => { if (T.list[T.at + 1]) go(T.at + 1); },
    /** One level up. If that page is on the way back, go there, to the place where it was left. */
    up: (el, e) => { const h = tidy(el.getAttribute('href')), k = before(h); if (k >= 0) { e.preventDefault(); go(k); } else landOn(el.dataset.row); },
    here: () => { const el = document.querySelector('.unit.here'); if (!el) return; el.scrollIntoView({ behavior: U.reduced() ? 'auto' : 'smooth', block: 'center' }); el.classList.add('came'); el.querySelector('a').focus({ preventScroll: true }); },
    resume: el => { A.jump = { arg: el.dataset.id, to: '#s-' + el.dataset.to }; },
    'now-ask': () => { A.ui.ask = A.timer.id; A.render(); const b = document.querySelector('.now-rates button'); if (b) b.focus({ preventScroll: true }); }, 'now-later': () => { A.ui.ask = null; A.render(); },
    'now-stop': () => { const old = A.timer; A.ui.ask = null; A.clock('clear'); A.render(); U.toast('The stopwatch is off.', { label: 'Undo', action: () => { A.timer = old; A.clock('keep'); A.render(); } }); }
  });
})(globalThis.DR);
