/* The panel for one piece of work (solve, revise, recall), shared by the Today page, problem pages and lessons. */
(function (DR) {
  'use strict';
  const E = DR.engine, S = DR.store, U = DR.ui, C = DR.city, A = DR.app, { html, raw, icon, rich } = U;
  const KIND = A.KIND = { learn: 'Learn', recall: 'Recall', solve: 'Solve', revise: 'Revise' };
  const RATE = A.RATE = { p: [null, ['Not solved', 'I needed the solution'], ['With help', 'A hint or a lot of time'], ['Solved', 'On my own'], ['Easy', 'No trouble at all']], t: [null, ['Lost it', 'Read it again soon'], ['Shaky', 'I had to look things up'], ['Clear', 'I could explain it'], ['Easy', 'I know this well']] };
  const isTopic = x => x.kind === 'learn' || x.kind === 'recall', box = x => isTopic(x) ? 't' : 'p';
  A.link = (p, cls, text) => html`<a class="${cls || 'btn'}" href="${E.url(p.s)}" target="_blank" rel="noopener" data-do="leetcode" data-id="${p.s}">${text || 'Open on LeetCode'}${icon('out', 17)}</a>`;
  A.video = p => p.v ? html`<a class="quiet-link" href="https://www.youtube.com/watch?v=${p.v}" target="_blank" rel="noopener">${icon('video', 18)}Video solution</a>` : '';

  const clock = id => { const on = A.timer.id === id, going = on && A.timer.from; return html`<span class="clock${going ? ' going' : ''}"><button type="button" class="tool" data-do="clock" data-id="${id}" aria-label="${going ? 'Pause the stopwatch' : 'Start the stopwatch'}">${icon(going ? 'pause' : 'play', 18)}</button><span data-clock="${id}">${A.mmss(A.elapsed(id))}</span></span>`; };
  const RUNGS = [['Hint', p => rich(p.h)], ['Approach', p => rich(p.a)], ['Cost', p => html`Time <b>${U.cost(p.c[0])}</b>, extra space <b>${U.cost(p.c[1])}</b>`]];
  A.ladder = p => { const n = A.ui.hints[p.s] || 0; return html`<div class="ladder">${n ? html`<dl>${RUNGS.slice(0, n).map(([t, f]) => html`<div data-key="${t}"><dt>${t}</dt><dd>${f(p)}</dd></div>`)}</dl>` : ''}${n < 3 ? html`<button type="button" class="pill" data-do="hint" data-id="${p.s}">${icon('bulb', 18)}${['Show a hint', 'Show the approach', 'Show the cost'][n]}</button>` : ''}</div>`; };
  /** Four answers with the day each one brings the work back. */
  A.rating = (x, o) => {
    const prev = A.card(x), t = prev && prev.last ? Math.max(0, E.diff(prev.last, A.day)) : 0, gaps = E.gaps(prev && prev.S ? prev : null, t, A.cfg), used = !isTopic(x) && (A.ui.hints[x.id] || 0) >= 2, ms = A.elapsed(x.id), typed = A.ui.minutes[x.id];
    return html`<div class="rate" role="group" aria-label="${o && o.ask || 'How did it go?'}"><div class="rate-top"><h4>${o && o.ask || 'How did it go?'}</h4>${isTopic(x) ? '' : html`<label class="mins">Minutes<input inputmode="numeric" data-input="minutes" data-id="${x.id}" value="${typed !== undefined ? typed : ms > 45000 ? Math.max(1, Math.round(ms / 60000)) : ''}" placeholder="${E.minutes(x.kind === 'solve' ? 'solve' : 'revise', x.id, 1)}" maxlength="3" autocomplete="off"></label>`}</div>
      <div class="rates">${RATE[box(x)].map((r, g) => r && html`<button type="button" class="rate-btn g${g}" data-do="rate" data-kind="${x.kind}" data-id="${x.id}" data-g="${g}"><b>${r[0]}</b><span>${r[1]}</span><small>${U.gap(gaps[g - 1]).replace(/^in /, 'Again in ').replace(/^tomorrow/, 'Again tomorrow')}</small></button>`)}</div>${used ? html`<p class="note">You read the approach, so <b>With help</b> is the honest answer. The app plans better with honest answers.</p>` : ''}</div>`;
  };
  const doneLine = (x, e) => { const c = A.card(x); return html`<div class="done-line"><span>${icon('check', 18)}<b>${RATE[box(x)][e.g][0]}</b>${e.m ? ` in ${U.time(e.m)}` : ''}${c && c.due ? html`. Next time ${U.near(c.due, A.day)}.` : ''}</span><button type="button" class="text-btn" data-do="undo" data-day="${A.day}" data-at="${e.at}">Undo</button></div>`; };
  A.doneLine = doneLine;

  A.solvePanel = (x, o) => {
    const p = E.problem(x.id), full = o && o.full;
    return html`<div class="work" data-key="w-${x.kind}-${x.id}"><p class="gist">${rich(p.g)}</p>
      ${x.kind === 'revise' ? html`<p class="how">Say the idea and its cost out loud first. If that works, write the code again without looking.</p>` : ''}
      <div class="work-go">${A.link(p)}${clock(p.s)}${A.video(p)}${full ? '' : html`<a class="quiet-link" href="#p-${p.s}">Notes and history</a>`}</div>
      ${A.ladder(p)}${x.entry ? doneLine(x, x.entry) : A.rating(x)}</div>`;
  };
  A.recallPanel = x => {
    const L = E.lesson(x.id), open = A.ui.recall[x.id];
    return html`<div class="work" data-key="w-recall-${x.id}"><p class="gist">Without looking, say out loud: when do you use ${L.name}, what are the steps, what does it cost, and what goes wrong?</p>
      ${open ? html`<div class="answers"><p class="line">${rich(L.line)}</p><h4>Use it when you see</h4><ul>${L.cues.map(t => html`<li>${rich(t)}</li>`)}</ul><h4>Steps</h4><ol>${L.steps.map(t => html`<li>${rich(t)}</li>`)}</ol><h4>Cost</h4><p>${L.cost.map(([a, b], i) => html`${i ? '; ' : ''}${rich(a)}: ${U.pow(b)}`)}</p><h4>Traps</h4><ul>${L.traps.map(t => html`<li>${rich(t)}</li>`)}</ul></div>` : ''}
      <div class="work-go">${open ? '' : html`<button type="button" class="btn" data-do="recall" data-id="${x.id}">Show me the answers</button>`}<a class="quiet-link" href="#t-${x.id}">Open the lesson</a></div>${x.entry ? doneLine(x, x.entry) : open ? A.rating(x, { ask: 'How much of it did you have?' }) : ''}</div>`;
  };
  A.panel = (x, o) => x.kind === 'recall' ? A.recallPanel(x) : A.solvePanel(x, o);

  /** A window: lit in the colour of the memory, or dark. */
  A.pane = lit => html`<svg class="pane" viewBox="0 0 22 26" width="22" height="26" aria-hidden="true"><rect x="1" y="1" width="20" height="24" rx="2" ${lit ? html`fill="${lit}"` : raw('class="off"')}/><path d="M11 1v24M1 11h20"/></svg>`;
  /** One line of a task list. */
  A.task = (x, o) => {
    const p = isTopic(x) ? null : E.problem(x.id), key = E.key(x), open = A.ui.open === key && x.kind !== 'learn', L = p ? E.lesson(p.k) : E.lesson(x.id), c = A.card(x);
    const lit = x.entry ? C.glow(1) : x.kind === 'revise' || x.kind === 'recall' ? C.glow(E.recallOn(c, A.day)) : null, meta = p ? html`<span>${L.name}</span>${U.level(p.d)}` : html`<span>${x.kind === 'learn' ? L.line : 'Say it from memory'}</span>`;
    const inner = html`${A.pane(lit)}<span class="task-text"><b>${A.name(x)}</b><span class="meta">${meta}</span></span><span class="task-min">${x.entry ? x.entry.m ? U.time(x.entry.m) : 'Done' : U.time(x.m)}</span>`;
    return html`<li class="task${x.entry ? ' done' : ''}${open ? ' open' : ''}" data-key="${key}">${x.kind === 'learn' ? html`<a class="task-row" href="#t-${x.id}">${inner}${icon('next', 18)}</a>` : html`<button type="button" class="task-row" data-do="open-task" data-id="${key}" aria-expanded="${String(open)}">${inner}${icon('down', 18)}</button>`}${open ? A.panel(x, o) : ''}</li>`;
  };
  /** The thin bar on lesson and problem pages that leads through today's work. */
  A.session = key => {
    const P = A.plan(); if (!P.items.length) return ''; const next = A.nextUp(key), i = P.items.findIndex(x => E.key(x) === key), cur = i >= 0 ? P.items[i] : null;
    return html`<div class="session"><a href="#today" class="dots" aria-label="Today: ${P.done} of ${P.items.length} done">${P.items.map(x => html`<i class="${x.entry ? 'lit' : ''}${E.key(x) === key ? ' cur' : ''}"></i>`)}</a><span>${P.done === P.items.length ? 'Today is done' : `Today: ${P.done} of ${P.items.length}`}</span>${next && (!cur || cur.entry) ? html`<a class="btn small${cur ? '' : ' quiet'}" href="${A.href(next)}">Next: ${A.name(next)}</a>` : next ? html`<a class="quiet-link" href="${A.href(next)}">Skip to ${A.name(next)}</a>` : ''}</div>`;
  };

  Object.assign(A.acts, {
    leetcode: el => { A.clock('start', el.dataset.id); setTimeout(A.render, 50); },
    clock: el => { const id = el.dataset.id; A.clock(A.timer.id === id && A.timer.from ? 'pause' : 'start', id); A.render(); },
    hint: el => { const id = el.dataset.id; A.ui.hints[id] = Math.min(3, (A.ui.hints[id] || 0) + 1); A.render(); },
    recall: el => { A.ui.recall[el.dataset.id] = true; A.render(); },
    'open-task': el => { const k = el.dataset.id; A.ui.open = A.ui.open === k ? null : k; A.render(); },
    rate: el => {
      const { kind, id } = el.dataset, g = +el.dataset.g, raw = A.ui.minutes[id], ms = A.elapsed(id), m = raw !== undefined ? parseInt(raw, 10) || 0 : ms > 45000 ? Math.max(1, Math.round(ms / 60000)) : 0, key = E.key({ kind, id });
      delete A.ui.minutes[id]; A.ui.recall[id] = false; const r = A.log(kind, id, g, m), at = A.state.d[A.day].entries.at(-1).at, next = A.nextUp(); A.ui.open = A.route.name === 'today' && next && next.kind !== 'learn' ? E.key(next) : null; A.render();
      const p = kind === 'solve' || kind === 'revise' ? E.problem(id) : null, when = U.near(r.card.due, A.day).replace(/^\d/, 'on $&');
      U.toast(r.full ? html`<b>That was everything for today.</b> The moon is full.` : p && r.first ? html`<b>A new window is lit.</b> ${p.t} comes back ${when}.` : html`<b>${A.name({ kind, id })}</b> comes back ${when}.`, { art: p ? C.mini(p.k, A.state, A.day, id) : C.moon(A.plan().items.length ? A.plan().done / A.plan().items.length : 1, 36), label: 'Undo', action: () => { A.unlog(A.day, at); A.ui.open = A.route.name === 'today' ? key : A.ui.open; A.render(); } });
      if (r.full) { document.body.classList.add('celebrate'); setTimeout(() => document.body.classList.remove('celebrate'), 5200); if (A.route.name === 'today') scrollTo({ top: 0, behavior: U.reduced() ? 'auto' : 'smooth' }); }
    },
    undo: el => A.unlog(el.dataset.day, +el.dataset.at),
    known: el => { const { kind, id } = el.dataset, back = A.known(kind, id); U.toast(`Marked as known. ${A.name({ kind, id })} will be checked ${U.near(A.card({ kind, id }).due, A.day).replace(/^\d/, 'on $&')}.`, { label: 'Undo', action: back }); },
    forget: el => { const { kind, id } = el.dataset, key = E.key({ kind, id }), old = S.doc(key); S.put({ [key]: null }); U.toast(`${A.name({ kind, id })} is new again.`, { label: 'Undo', action: () => S.put({ [key]: old }) }); }
  });
  A.inputs.minutes = el => { A.ui.minutes[el.dataset.id] = el.value.replace(/\D/g, '').slice(0, 3); if (el.value !== A.ui.minutes[el.dataset.id]) el.value = A.ui.minutes[el.dataset.id]; };
})(globalThis.DR);
