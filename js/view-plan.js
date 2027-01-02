/* Setting up the plan on the first visit, and changing it later. */
(function (DR) {
  'use strict';
  const E = DR.engine, S = DR.store, U = DR.ui, A = DR.app, { html, raw, icon } = U;
  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], WEEK = [1, 2, 3, 4, 5, 6, 0], TIMES = [0, 20, 30, 45, 60, 75, 90, 120, 150, 180, 240, 300];
  A.change = change => { if (S.state.cfg) A.setCfg(change); else { A.ui.setup.cfg = Object.assign({}, A.ui.setup.cfg, change); A.render(); } };
  const fits = new Map(); /** What a set of settings would lead to. */
  A.outlook = cfg => { const k = S.rev + A.day + JSON.stringify(cfg); if (!fits.has(k)) { if (fits.size > 60) fits.clear(); fits.set(k, E.fit(Object.assign({}, A.state, { cfg }), cfg, A.day)); } return fits.get(k); };
  const size = cfg => E.path(cfg).reduce((n, u) => n + (u.skip ? 0 : u.items.length), 0), by = f => f.finish ? U.full(E.str(f.finish)) : 'more than three years from now';

  const goals = cfg => html`<div class="cards" role="radiogroup" aria-label="Goal">${[1, 2, 3, 4].map(g => { const c = Object.assign({}, cfg, { goal: g, start: Math.min(cfg.start, g), target: null }), L = E.LEVELS[g]; return html`<button type="button" role="radio" aria-checked="${String(cfg.goal === g)}" tabindex="${cfg.goal === g ? 0 : -1}" class="card${cfg.goal === g ? ' on' : ''}" data-do="set-goal" data-g="${g}"><b>${L.name}</b><span>${L.what}</span><small>${size(c)} problems, done by ${by(A.outlook(c))}</small></button>`; })}</div>`;
  const starts = cfg => { const names = ['From zero', 'I know the foundations', 'I am interview ready', 'I know everything but contest topics']; return html`<div class="pills" role="radiogroup" aria-label="Starting point">${[1, 2, 3, 4].filter(l => l <= cfg.goal).map(l => html`<button type="button" role="radio" aria-checked="${String(cfg.start === l)}" tabindex="${cfg.start === l ? 0 : -1}" class="pill${cfg.start === l ? ' on' : ''}" data-do="set-start" data-l="${l}">${names[l - 1]}</button>`)}</div>`; };
  const week = cfg => html`<div class="week">${WEEK.map(d => html`<label data-key="w${d}"><span class="bar-box" aria-hidden="true"><i style="height:${(cfg.minutes[d] * 100 / Math.max(120, ...cfg.minutes)).toFixed(0)}%"></i></span><span>${DAYS[d].slice(0, 3)}</span><select data-change="week" data-d="${d}" aria-label="${DAYS[d]}">${(TIMES.includes(cfg.minutes[d]) ? TIMES : TIMES.concat(cfg.minutes[d]).sort((a, b) => a - b)).map(t => html`<option value="${t}" ${t === cfg.minutes[d] ? raw('selected') : ''}>${t ? U.time(t).replace(' min', 'm').replace(' h', 'h') : 'off'}</option>`)}</select></label>`)}</div><p class="mute">${U.time(cfg.minutes.reduce((a, b) => a + b))} a week in total.</p>`;
  const target = cfg => {
    const f = cfg.target ? A.outlook(cfg) : null, sprint = cfg.sprint, fixes = [];
    if (f && !f.ok) {
      const free = A.outlook(Object.assign({}, cfg, { target: null }));
      if (f.scale && f.scale <= 3) { const m = cfg.minutes.map(x => Math.ceil(x * f.scale / 5) * 5); fixes.push([`Study longer: ${U.time(m[1])} on a Monday instead of ${U.time(cfg.minutes[1])}, and the same share more on the other days`, { minutes: m }]); }
      if (f.essentialsLeft === 0) fixes.push([`Do only the essential problems: ${size(Object.assign({}, cfg, { essentials: true }))} instead of ${size(cfg)}`, { essentials: true }]);
      if (f.goal) fixes.push([`Aim for ${E.LEVELS[f.goal].name} first`, { goal: f.goal, start: Math.min(cfg.start, f.goal) }]);
      if (free.finish) fixes.push([`Move the date to ${U.full(E.str(free.finish + sprint + 1))}`, { target: E.str(free.finish + sprint + 1) }]);
    }
    return html`<div class="fields"><label>Date<input type="date" data-change="target" value="${cfg.target || ''}" min="${E.add(A.day, 1)}"></label>${cfg.target ? html`<label>Days kept free for revision before it<select data-change="sprint">${[0, 3, 5, 7, 10, 14, 21].map(n => html`<option value="${n}" ${n === sprint ? raw('selected') : ''}>${n}</option>`)}</select></label><button type="button" class="text-btn" data-do="no-target">Remove the date</button>` : ''}</div>
    ${!f ? '' : f.ok ? html`<p class="fine">${icon('check', 18)} This fits, with ${f.spare > 0 ? U.plural(f.spare, 'day') + ' to spare' : 'no day to spare'}.</p>` : html`<div class="warn"><p><b>${U.plural(f.left, 'item')} would be left over</b> by ${U.full(cfg.target)}.${f.trim ? ` Until you decide, the essential problems come first${f.core ? `, and ${f.core} of those would still be left` : '. All of those fit'}.` : ''} Any one of these solves it:</p><ul class="fixes">${fixes.map(([t], i) => html`<li><span>${t}</span><button type="button" class="btn quiet small" data-do="fix" data-i="${i}">Do this</button></li>`)}</ul>${fixes.length ? '' : html`<p>The date is too close for any of the usual changes. Pick a later date or a smaller goal.</p>`}</div>`}${(A.ui.fixes = fixes.map(x => x[1]), '')}`;
  };
  A.setMin = (days, m) => { const v = A.cfg.minutes.slice(); for (const d of days) v[d] = m; if (v.some(Boolean)) A.change({ minutes: v }); };

  A.views.setup = {
    title: 'Your plan',
    draw() {
      if (!A.ui.setup) A.ui.setup = { cfg: E.defaults() }; const cfg = A.ui.setup.cfg, st = Object.assign({}, A.state, { cfg }), f = A.outlook(cfg), first = E.todayPlan(st, cfg, A.day), wd = cfg.minutes[1], we = cfg.minutes[0], chip = (kind, now) => [20, 30, 45, 60, 90, 120, 180].concat(kind === 'end' ? [0] : []).map(m => html`<button type="button" class="pill${now === m ? ' on' : ''}" data-do="set-min" data-k="${kind}" data-m="${m}" aria-pressed="${String(now === m)}">${m ? U.time(m) : 'Off'}</button>`);
      const text = html`<p class="brand">${A.logo()}</p><h1>How far do you want to go?</h1><p class="sub">This is your city once everything is solved: a building for each topic, a window for each problem. Lights fade as you forget, and the app brings each one back in time.</p>`;
      return html`${A.hero({ state: st, cfg, width: A.width, here: null, share: 0.12 + cfg.goal * 0.22, text, id: 'city', show: 'on' })}
      <div class="wrap narrow setup"><section>${goals(cfg)}</section>
      <section><h2>Where do you start?</h2>${starts(cfg)}</section>
      <section><h2>How much time do you have?</h2><div class="time-row"><span>Weekdays</span><div class="pills">${chip('day', wd)}</div></div><div class="time-row"><span>Weekends</span><div class="pills">${chip('end', we)}</div></div></section>
      <section><h2>Is there a date?</h2><p class="mute">An interview, a placement season, an exam. You can leave this empty.</p>${target(cfg)}</section>
      <section class="first-day"><h2>Your first day</h2><ul class="plain">${first.items.length ? first.items.map(x => html`<li><span class="mute">${{ learn: 'Learn', solve: 'Solve', recall: 'Recall', revise: 'Revise' }[x.kind]}</span><b>${A.name(x)}</b><span class="mute">${U.time(x.m)}</span></li>`) : html`<li>Today is a day off in this plan.</li>`}</ul></section>
      <div class="go-bar"><p>${E.LEVELS[cfg.goal].name} by <b>${by(f)}</b></p><button type="button" class="btn big" data-do="begin">Start with this plan</button></div>
      <p class="mute restore">Moving from another device? <label class="file">Restore a backup<input type="file" accept=".json,application/json" data-change="restore"></label></p></div>`;
    },
    after(root, moved) { if (moved) A.aim(root); }
  };

  /** What was planned and what was done lately, in one sentence. */
  const managed = () => { const v = E.past(A.state, A.cfg, A.day, 14).filter(d => d.meant), meant = v.reduce((s, d) => s + d.meant, 0), did = v.reduce((s, d) => s + d.did, 0); return v.length > 2 ? html`<p class="mute">In the last ${U.plural(v.length, 'study day')} you worked ${U.time(did)} of the ${U.time(meant)} you had planned.</p>` : ''; };
  const off = () => Object.keys(A.state.d).filter(k => A.state.d[k].off && k >= A.day).sort();
  A.views.plan = {
    title: 'Plan',
    draw() {
      const cfg = A.cfg, f = A.fit(), LOAD = [['light', 'Light', 'Up to 40% of your time for revisions. New problems come faster, and you forget more.'], ['normal', 'Normal', 'Up to half of your time for revisions. The best balance while you learn.'], ['strong', 'Strong', 'Up to 60% of your time for revisions, for the last months before interviews.']], days = off(), sure = A.ui.sure === 'reset';
      return html`<div class="wrap narrow plan"><div class="page-head"><h1>Your plan</h1><p>${E.LEVELS[cfg.goal].name}, done by <b>${by(f)}</b>. Every change here moves the whole calendar at once. What you have already done always stays.</p></div>
      <section><h2>Goal</h2>${goals(cfg)}</section><section><h2>Starting point</h2><p class="mute">Levels below this are left out of the plan. You can still open them.</p>${starts(cfg)}</section>
      <section><h2>Study time</h2>${week(cfg)}</section>
      <section><h2>When you fall behind</h2><label class="check"><input type="checkbox" data-change="auto" ${cfg.auto ? raw('checked') : ''}><span><b>Adjust the plan by itself</b><br>After several days that you could not finish, the next ones get shorter, and longer again with every day you finish. After a break of four or more study days, revisions come first for up to two weeks. A topic that does not click yet slows down.</span></label>${managed()}</section>
      <section><h2>Target date</h2>${target(cfg)}</section>
      <section><h2>Problems</h2><label class="check"><input type="checkbox" data-change="essentials" ${cfg.essentials ? raw('checked') : ''}><span><b>Essential problems only</b><br>${size(Object.assign({}, cfg, { essentials: true }))} problems instead of ${size(Object.assign({}, cfg, { essentials: false }))}. Every pattern is still covered.</span></label></section>
      <section><h2>Revision</h2><div class="cards three" role="radiogroup" aria-label="Revision">${LOAD.map(([k, t, d]) => html`<button type="button" role="radio" aria-checked="${String(cfg.load === k)}" tabindex="${cfg.load === k ? 0 : -1}" class="card${cfg.load === k ? ' on' : ''}" data-do="set-load" data-k="${k}"><b>${t}</b><span>${d}</span></button>`)}</div></section>
      <section><h2>Days off</h2><p class="mute">Exams, travel, family. The plan moves around them.</p><form class="fields" data-form="off"><label>From<input type="date" name="from" min="${A.day}" required></label><label>To<input type="date" name="to" min="${A.day}"></label><button class="btn quiet" type="submit">Take off</button></form>${days.length ? html`<ul class="off-list">${days.map(d => html`<li data-key="${d}">${U.date(d, { weekday: 'short', day: 'numeric', month: 'short' })}<button type="button" class="tool" data-do="day-off" data-day="${d}" aria-label="Study on ${U.date(d)} after all">${icon('x', 16)}</button></li>`)}</ul>` : ''}</section>
      <section><h2>Reminders</h2><p class="mute">Put the next 60 days into Google Calendar, Outlook or Apple Calendar. Each day has its tasks, the LeetCode links and an alarm ten minutes before.</p><div class="fields"><label>Start time<input type="time" data-change="time" value="${cfg.time}"></label><button type="button" class="btn quiet" data-do="ics">${icon('save', 18)}Save calendar file</button></div></section>
      <section><h2>Your data</h2><p class="mute">${S.mode === 'cloud' && !['blocked', 'full'].includes(S.sync) ? 'Your progress is saved to your Claude account, and only you can read it.' : 'Your progress is saved in this browser only. Save a backup now and then, or to move to another device.'}</p><div class="fields"><button type="button" class="btn quiet" data-do="backup">${icon('save', 18)}Save a backup</button><label class="btn quiet file">${icon('load', 18)}Restore a backup<input type="file" accept=".json,application/json" data-change="restore"></label></div>
      ${sure ? html`<div class="warn"><p><b>Delete all progress, notes and settings?</b> A backup is the only way to get them back later.</p><div class="fields"><button type="button" class="btn" data-do="reset">Delete everything</button><button type="button" class="btn quiet" data-do="reset-no">Keep it</button></div></div>` : html`<button type="button" class="text-btn" data-do="reset-ask">Delete all progress</button>`}</section>
      ${A.cap.install === 'available' || A.cap.install === 'installed' ? html`<section><h2>Desktop app</h2><p class="mute">Open Skyline from your desktop, in its own window.</p><button type="button" class="btn quiet" data-do="install">${A.cap.install === 'installed' ? 'Open the app' : 'Install the app'}</button></section>` : ''}</div>`;
    }
  };

  Object.assign(A.acts, {
    'set-goal': el => { const g = +el.dataset.g; A.change({ goal: g, start: Math.min(A.cfg.start, g) }); }, 'set-start': el => A.change({ start: +el.dataset.l }), 'set-load': el => A.change({ load: el.dataset.k }),
    'set-min': el => A.setMin(el.dataset.k === 'day' ? [1, 2, 3, 4, 5] : [0, 6], +el.dataset.m), 'no-target': () => A.change({ target: null }), fix: el => A.change(A.ui.fixes[+el.dataset.i]),
    begin: () => { const cfg = Object.assign({}, A.ui.setup.cfg, { begun: A.day }); A.ui.setup = null; A.ui.dusk = true; setTimeout(() => { A.ui.dusk = false; }, 2600); S.put({ cfg }); if (location.hash && location.hash !== '#today') A.go('today'); },
    ics: () => { const days = [{ n: E.num(A.day), items: A.plan().items.filter(x => !x.entry), used: A.plan().left }].concat(A.ahead().days.slice(0, 59)); A.save('skyline-calendar.ics', E.ics(days, A.cfg), 'text/calendar'); },
    backup: () => A.save('skyline-backup-' + A.day + '.json', S.backup(), 'application/json'),
    'reset-ask': () => { A.ui.sure = 'reset'; A.render(); }, 'reset-no': () => { A.ui.sure = null; A.render(); },
    reset: () => { A.ui.sure = null; A.clock('clear'); A.forget(); const back = S.reset(); U.toast('Everything is deleted.', { label: 'Undo', action: back, ms: 20000 }); },
    install: () => { const i = A.cap.desktop && A.cap.desktop.install; if (!i) return; (A.cap.install === 'installed' && i.open ? i.open() : i.request()).then(s => { if (s === 'installed') { A.cap.install = s; A.render(); } }, () => {}); }
  });
  Object.assign(A.inputs, {
    week: el => A.setMin([+el.dataset.d], +el.value), target: el => { if (!el.value) A.change({ target: null }); else if (el.value > A.day) A.change({ target: el.value }); }, sprint: el => A.change({ sprint: +el.value }), essentials: el => A.change({ essentials: el.checked }), auto: el => A.change({ auto: el.checked }), time: el => { if (el.value) A.change({ time: el.value }); },
    restore: el => { const file = el.files && el.files[0]; if (!file) return; file.text().then(text => { const back = S.restore(text); A.ui.setup = null; U.toast('Your backup is restored.', { label: 'Undo', action: back, ms: 15000 }); A.render(); }).catch(e => U.toast(e.message)); el.value = ''; }
  });
  A.forms.off = form => { const from = form.from.value, to = form.to.value && form.to.value >= from ? form.to.value : from; if (!from || from < A.day) return; const n = Math.min(120, E.diff(from, to) + 1), put = {}; for (let i = 0; i < n; i++) { const d = E.add(from, i); put['d~' + d] = Object.assign({ entries: [] }, A.state.d[d], { off: 1 }); } S.put(put); form.reset(); U.toast(`${U.plural(n, 'day')} off. The plan has moved.`); };
})(globalThis.DR);
