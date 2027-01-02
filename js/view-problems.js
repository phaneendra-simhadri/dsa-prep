/* All problems with search and filters, and the More page for phones. */
(function (DR) {
  'use strict';
  const E = DR.engine, S = DR.store, U = DR.ui, C = DR.city, A = DR.app, { html, raw, icon } = U;
  let sorted; const all = () => sorted = sorted || E.allUnits().flatMap(u => u.items);
  const card = p => A.state.p[p.s], noted = p => (A.state.n[p.s] || {}).text || '';
  const STATES = [['all', 'All'], ['todo', 'To solve'], ['due', 'Due now'], ['fading', 'Fading'], ['done', 'Solved'], ['notes', 'With notes'], ['here', 'With tests here'], ['out', 'Left out']];
  const inState = (p, k) => { const c = card(p), on = !!(c && c.S); return k === 'all' || (k === 'todo' ? !on && !(c && c.skip) : k === 'done' ? on : k === 'due' ? on && c.due <= A.day : k === 'fading' ? on && E.recallOn(c, A.day) < 0.85 : k === 'notes' ? !!noted(p) : k === 'here' ? A.desk() && A.tested(p.s) : !!(c && c.skip)); };
  const pickers = f => {
    const opt = (v, t, now) => html`<option value="${v}" ${String(now || '') === String(v) ? raw('selected') : ''}>${t}</option>`;
    return html`<div class="filters"><label class="grow"><span class="sr">Search problems</span><input type="search" data-input="find" data-k="q" value="${f.q || ''}" placeholder="Name, number or topic" autocomplete="off"></label>
      <label><span class="sr">Topic</span><select data-change="find" data-k="topic">${opt('', 'All topics', f.topic)}${C.order().map(t => opt(t, E.lesson(t).name, f.topic))}</select></label>
      <label><span class="sr">Level</span><select data-change="find" data-k="level">${opt('', 'My levels', f.level)}${[1, 2, 3, 4].map(l => opt(l, E.LEVELS[l].name, f.level))}${opt('any', 'All levels', f.level)}</select></label>
      <label><span class="sr">Difficulty</span><select data-change="find" data-k="d">${opt('', 'Any difficulty', f.d)}${[1, 2, 3].map(d => opt(d, U.DIFF[d], f.d))}</select></label>
      <label><span class="sr">Order</span><select data-change="find" data-k="sort">${opt('', 'Path order', f.sort)}${opt('faded', 'Most faded first', f.sort)}${opt('number', 'LeetCode number', f.sort)}</select></label></div>`;
  };
  A.views.problems = {
    title: 'Problems',
    draw() {
      const f = A.ui.find, q = (f.q || '').trim().toLowerCase(), show = f.show || 'all', n = f.n || 60, words = q.split(/\s+/), fits = p => { const t = (p.t + ' ' + E.lesson(p.k).name).toLowerCase(); return words.every(w => t.includes(w)); }, inNote = p => q.length > 2 && noted(p).toLowerCase().includes(q);
      let v = all().filter(p => (!f.topic || p.k === f.topic) && (f.level === 'any' || (f.level ? p.l === +f.level : q || f.topic || p.l <= A.cfg.goal || card(p) || noted(p))) && (!f.d || p.d === +f.d) && (!q || String(p.n) === q || fits(p) || inNote(p)));
      const counts = new Map(STATES.map(([k]) => [k, v.filter(p => inState(p, k)).length])); v = v.filter(p => inState(p, show));
      if (f.sort === 'number') v = v.slice().sort((a, b) => a.n - b.n); else if (f.sort === 'faded') { const r = p => { const c = card(p); return c && c.S ? E.recallOn(c, A.day) : 2; }; v = v.slice().sort((a, b) => r(a) - r(b)); }
      A.found = v.map(p => p.s);   // the order for "next problem"
      return html`<div class="wrap"><div class="page-head"><h1>Problems</h1></div>${pickers(f)}<div class="pills states" role="group" aria-label="Show">${STATES.filter(([k]) => k === 'all' || k === show || counts.get(k)).map(([k, t]) => html`<button type="button" class="pill${k === show ? ' on' : ''}" data-do="find-state" data-k="${k}" aria-pressed="${String(k === show)}">${t} ${counts.get(k)}</button>`)}${q || f.topic || f.level || f.d || f.sort ? html`<button type="button" class="text-btn" data-do="find-clear">Clear the filters</button>` : ''}</div>
      ${v.length ? html`<ul class="prows">${v.slice(0, n).map(p => A.prow(p, { topic: true, level: true, note: show === 'notes' || inNote(p) ? noted(p) : '' }))}</ul>${v.length > n ? html`<div class="extra-row"><button type="button" class="btn quiet" data-do="find-more">Show ${Math.min(60, v.length - n)} more</button><span class="mute">${n} of ${v.length}</span></div>` : ''}` : html`<div class="nothing"><p>No problem matches this.</p><button type="button" class="btn quiet" data-do="find-clear">Clear the search</button></div>`}</div>`;
    }
  };
  const set = change => { A.ui.find = Object.assign({}, A.ui.find, { n: 60 }, change); A.render(); };
  A.inputs.find = el => set({ [el.dataset.k]: el.value });
  Object.assign(A.acts, { 'find-state': el => set({ show: el.dataset.k }), 'find-more': () => set({ n: (A.ui.find.n || 60) + 60 }), 'find-clear': () => set({ q: '', topic: '', level: '', d: '', sort: '', show: 'all' }) });

  A.views.more = {
    title: 'More',
    draw() {
      const s = A.streak(), items = [['problems', 'Problems', `All ${DR.problems.length}, with search and filters`], ['progress', 'Progress', 'What you know and what is fading'], ['reference', 'Reference', 'Limits, patterns, Python costs and snippets'], ['plan', 'Plan', 'Goal, time, days off, reminders, backup']];
      return html`<div class="wrap narrow"><div class="page-head"><h1>More</h1></div><button type="button" class="finder-big" data-do="palette">${icon('search')}Search topics and problems</button><ul class="more-list">${items.map(([k, t, d]) => html`<li><a href="#${k}">${icon(k, 24)}<span><b>${t}</b><span>${d}</span></span>${icon('next', 18)}</a></li>`)}</ul><p class="more-foot">${C.moon(s.now ? 1 : 0, 20)}${s.now ? `${U.plural(s.now, 'day')} in a row` : 'No streak yet'}</p><p class="mute">${S.mode === 'cloud' ? 'Your progress is saved to your Claude account.' : 'Your progress is saved in this browser.'}</p></div>`;
    }
  };
})(globalThis.DR);
