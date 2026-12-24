/* The calendar: what was done, what is planned, and changes to single days. */
(function (DR) {
  'use strict';
  const E = DR.engine, U = DR.ui, C = DR.city, A = DR.app, { html, raw, icon } = U;
  const monthOf = d => d.slice(0, 7), first = m => m + '-01', shift = (m, k) => { const [y, q] = m.split('-').map(Number), t = y * 12 + q - 1 + k; return Math.floor(t / 12) + '-' + String(t % 12 + 1).padStart(2, '0'); };
  const isT = x => x.kind === 'learn' || x.kind === 'recall', num = (v, ...k) => v.filter(x => k.includes(x.kind)).length, WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  /** Everything the calendar knows about one day. */
  const about = (day, F, ends) => {
    const n = E.num(day), k = E.diff(A.day, day), rec = A.state.d[day] || {}, begun = A.cfg.begun;
    if (k < 0) { const done = (rec.entries || []), items = [...new Map(done.map(e => [E.key(e), e])).values()]; return { day, past: true, off: !!rec.off, items, used: done.reduce((s, e) => s + (e.m || e.e || 0), 0), share: E.dayShare(A.state, day), missed: !done.length && !rec.off && begun && day >= begun && A.cfg.minutes[E.dow(n)] > 0 }; }
    if (k === 0) { const P = A.plan(); return { day, today: true, off: P.off, items: P.items, extra: P.extra, used: P.minutes, share: P.items.length ? P.done / P.items.length : P.extra.length ? 1 : 0, budget: P.budget, ends: [], level: [] }; }
    const d = F.days[k - 1] || { items: [], used: 0, budget: 0 }; return { day, off: !!rec.off, items: d.items, used: d.used, budget: d.budget, ends: ends.unit[n] || [], level: ends.level[n] || [] };
  };
  const milestones = F => { const unit = {}, level = {}; for (const u in F.unitEnd) (unit[F.unitEnd[u]] = unit[F.unitEnd[u]] || []).push(u); for (const l in F.levelEnd) (level[F.levelEnd[l]] = level[F.levelEnd[l]] || []).push(+l); return { unit, level }; };
  const unitName = id => { const u = E.allUnits().find(x => x.id === id); return E.lesson(u.topic).name + (u.round > 1 ? ' ' + u.round : ''); };
  const speak = d => d.past ? d.items.length ? `${U.plural(d.items.length, 'task')} done, ${U.time(d.used)}` : d.off ? 'day off' : d.missed ? 'nothing done' : 'before the plan' : d.off ? 'day off' : d.items.length ? `${A.sum(d.items)}, ${U.time(d.used)}` : 'nothing planned';

  const cell = (d, pick) => {
    const learn = d.items.filter(x => x.kind === 'learn'), again = num(d.items, 'revise', 'recall'), fresh = num(d.items, 'solve'), target = A.cfg.target === d.day;
    const inside = d.off ? html`<span class="d-off">Day off</span>` : d.past ? d.items.length ? html`${C.moon(d.share, 38)}<span class="d-time">${U.time(d.used)}</span>` : d.missed ? html`${C.moon(0, 38)}` : '' : html`${d.today && d.share > 0 ? C.moon(d.share, 26) : ''}${learn.length ? html`<b class="d-learn">${learn.map(x => E.lesson(x.id).name).join(', ')}</b>` : ''}${again + fresh ? html`<span class="d-win" aria-hidden="true">${Array.from({ length: Math.min(again, 9) }, () => raw('<i class="again"></i>'))}${Array.from({ length: Math.min(fresh, 9) }, () => raw('<i></i>'))}</span>` : ''}`;
    return html`<button type="button" class="day${d.today ? ' today' : ''}${d.past ? ' past' : ''}${pick ? ' pick' : ''}${target ? ' target' : ''}" data-do="pick" data-day="${d.day}" data-key="${d.day}" aria-pressed="${String(!!pick)}" aria-label="${U.long(d.day)}: ${speak(d)}${d.level && d.level.length ? `. ${E.LEVELS[d.level[0]].name} done` : ''}${target ? '. Your target date' : ''}"><span class="d-num">${+d.day.slice(8)}</span>${!d.past && d.used ? html`<span class="d-min">${d.used >= 60 ? `${Math.floor(d.used / 60)}h${d.used % 60 ? String(d.used % 60).padStart(2, '0') : ''}` : d.used + 'm'}</span>` : ''}<span class="d-in">${inside}${target ? html`<b class="d-goal">Target date</b>` : ''}${(d.level || []).map(l => html`<b class="d-goal">${E.LEVELS[l].name} done</b>`)}</span></button>`;
  };

  const line = (x, past) => { const p = isT(x) ? null : E.problem(x.id), drill = x.kind === 'drill' || x.kind === 'mock'; return drill ? html`<li><span class="d-row"><b>${x.kind === 'mock' ? 'Mock interview' : x.id === 'bugs' ? 'Find the bug' : 'Which pattern?'}</b><span>${x.n ? `${x.ok} of ${x.n} right` : ''}</span></span></li>` : html`<li><a class="d-row" href="${A.href(x)}"><b>${A.name(x)}</b><span>${A.KIND[x.kind]}${past || x.entry ? `, ${A.RATE[p ? 'p' : 't'][(x.entry || x).g][0].toLowerCase()}${(x.entry || x).m ? ` in ${U.time((x.entry || x).m)}` : ''}` : `, ${U.time(x.m)}`}</span></a>${p ? html`<a class="tool" href="${E.url(p.s)}" target="_blank" rel="noopener" data-do="leetcode" data-id="${p.s}" aria-label="Open ${p.t} on LeetCode">${icon('out', 18)}</a>` : ''}</li>`; };
  const TIMES = [15, 30, 45, 60, 75, 90, 120, 150, 180, 240, 300, 360];
  const panel = d => {
    const rec = A.state.d[d.day] || {}, usual = A.cfg.minutes[E.dow(E.num(d.day))], now = rec.min === undefined || rec.min === null ? usual : rec.min, sprint = A.cfg.target && d.day < A.cfg.target && E.diff(d.day, A.cfg.target) <= A.cfg.sprint;
    const groups = [['Learn', ['learn']], ['Solve', ['solve']], ['Revise', ['revise', 'recall']]].map(([t, k]) => [t, d.items.filter(x => k.includes(x.kind))]).filter(x => x[1].length);
    return html`<section class="day-panel" aria-live="polite"><h2>${U.long(d.day)}</h2><p class="mute">${d.past ? d.items.length ? `${U.time(d.used)}, ${Math.round(d.share * 100)}% of that day's plan` : d.off ? 'You took this day off.' : d.missed ? 'Nothing done. The plan moved on without losing anything.' : 'Before you started.' : d.off ? 'Day off. The plan moves around it.' : d.items.length ? `${A.sum(d.items).replace(/^./, c => c.toUpperCase())}, about ${U.time(d.used)}${sprint ? '. Revision only, your date is close' : ''}` : d.budget ? 'Nothing left to do on this day.' : 'No study time in your weekly plan.'}</p>
      ${d.day === A.cfg.target ? html`<p class="flag">This is your target date.</p>` : ''}${(d.level || []).map(l => html`<p class="flag">${E.LEVELS[l].name} is finished on this day.</p>`)}${(d.ends || []).length ? html`<p class="flag">Finishes ${d.ends.map(unitName).join(', ')}.</p>` : ''}
      ${d.past ? d.items.length ? html`<ul class="d-list">${d.items.map(x => line(x, true))}</ul>` : '' : groups.map(([t, v]) => html`<h3>${t}</h3><ul class="d-list">${v.map(x => line(x))}</ul>`)}
      ${d.past ? '' : html`<div class="day-tools">${d.off ? '' : html`<label>Time on this day<select data-change="day-min" data-day="${d.day}">${[...new Set(TIMES.concat(now || []))].sort((a, b) => a - b).map(t => html`<option value="${t}" ${t === now ? raw('selected') : ''}>${U.time(t)}</option>`)}${now ? '' : html`<option value="0" selected>None</option>`}</select></label>`}<button type="button" class="btn quiet" data-do="day-off" data-day="${d.day}">${d.off ? 'Study after all' : 'Take this day off'}</button>${d.today ? html`<a class="btn quiet" href="#today">Go to today</a>` : ''}</div>`}</section>`;
  };

  A.views.calendar = {
    title: 'Calendar',
    draw() {
      const now = monthOf(A.day), m = A.ui.month || now, f = E.num(first(m)), len = E.num(first(shift(m, 1))) - f, lead = (E.dow(f) + 6) % 7, F = A.ahead(f + len - 1), ends = milestones(F), days = Array.from({ length: len }, (_, i) => about(E.str(f + i), F, ends));
      const pick = A.ui.pick && monthOf(A.ui.pick) === m ? A.ui.pick : m === now ? A.day : first(m), chosen = days[+pick.slice(8) - 1], coming = days.filter(d => !d.past), gone = days.filter(d => d.past && d.items.length), all = coming.flatMap(d => d.items), road = Object.entries(F.levelEnd).map(([l, n]) => `${E.LEVELS[l].name} by ${U.full(E.str(n))}`);
      const sum = [gone.length ? `${U.time(gone.reduce((s, d) => s + d.used, 0))} done on ${U.plural(gone.length, 'day')}` : '', all.length ? `${U.plural(num(all, 'learn'), 'lesson')}, ${num(all, 'solve')} new problems and ${num(all, 'revise', 'recall')} revisions ahead` : ''].filter(Boolean).join('. ');
      return html`<div class="wrap wide"><div class="page-head"><h1>Calendar</h1><p>${road.length ? road.join(', ') + '.' : 'Every new problem of your goal is done. From here on it is revision.'} Miss a day and everything after it moves by itself.</p></div>
      <div class="cal"><section class="month night"><div class="month-top"><h2>${U.date(first(m), { month: 'long', year: 'numeric' })}</h2><div><button type="button" class="tool" data-do="month" data-k="-1" aria-label="Month before">${icon('prev')}</button>${m === now ? '' : html`<button type="button" class="pill" data-do="month" data-k="0">This month</button>`}<button type="button" class="tool" data-do="month" data-k="1" aria-label="Next month">${icon('next')}</button></div></div>${sum ? html`<p class="month-sum">${sum}.</p>` : ''}
        <div class="weekdays" aria-hidden="true">${WEEK.map(w => html`<span><b>${w.slice(0, 3)}</b></span>`)}</div><div class="days" data-key="${m}">${Array.from({ length: lead }, (_, i) => html`<span class="none-day" data-key="e${i}"></span>`)}${days.map(d => cell(d, d.day === pick))}</div>
        <ul class="cal-key"><li>${C.moon(0.7, 18)}Share of the plan you did</li><li><i class="again"></i>Revise</li><li><i></i>New problem</li></ul></section>${panel(chosen)}</div>
      <p class="cal-out"><button type="button" class="text-btn" data-do="ics">${icon('save', 18)}Put the next 60 days into your own calendar</button></p></div>`;
    }
  };
  Object.assign(A.acts, {
    pick: el => { A.ui.pick = el.dataset.day; A.render(); if (innerWidth < 1100) { const p = document.querySelector('.day-panel'); if (p && p.getBoundingClientRect().top > innerHeight * 0.8) p.scrollIntoView({ behavior: U.reduced() ? 'auto' : 'smooth', block: 'nearest' }); } },
    'pick-day': el => { A.ui.pick = el.dataset.day; A.ui.month = monthOf(el.dataset.day); if (A.route.name === 'calendar') A.render(); },
    month: el => { const k = +el.dataset.k, now = monthOf(A.day), m = k ? shift(A.ui.month || now, k) : now; if (E.diff(A.day, first(m)) > 1000 || E.diff(first(m), A.day) > 1500) return; A.ui.month = m; A.ui.pick = null; A.render(); }
  });
  A.inputs['day-min'] = el => { const m = +el.value, usual = A.cfg.minutes[E.dow(E.num(el.dataset.day))]; A.setDay(el.dataset.day, { min: m === usual ? null : m }); };
})(globalThis.DR);
