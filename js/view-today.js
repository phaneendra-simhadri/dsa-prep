/* The Today page: the city, what to do now, and what comes next. */
(function (DR) {
  'use strict';
  const E = DR.engine, U = DR.ui, C = DR.city, A = DR.app, { html, raw, icon } = U;
  const count = (v, ...k) => v.filter(x => k.includes(x.kind)).length;
  A.sum = items => { const a = count(items, 'learn'), b = count(items, 'solve'), c = count(items, 'revise', 'recall'), out = []; if (c) out.push(c + ' to revise'); if (a) out.push(U.plural(a, 'lesson')); if (b) out.push(b + ' to solve'); return out.length > 2 ? out.slice(0, -1).join(', ') + ' and ' + out.at(-1) : out.join(' and '); };
  /** The night panel with the skyline. Used on Today and while setting up. */
  A.hero = (o) => {
    const h = 262, full = o.width, look = { w: Math.max(o.width < 760 ? o.width * 1.35 : o.width, 360), h, here: o.here, fresh: o.fresh, id: o.id, show: o.show }; let city = C.draw(o.state, o.cfg, A.day, look);
    const fit = full >= 760 && city.width > full && city.width * 0.66 <= full, scale = fit ? full / city.width : 1; if (fit && o.here) city = C.draw(o.state, o.cfg, A.day, Object.assign(look, { k: 1 / scale }));   // the label keeps its size when the city shrinks
    const lack = o.here ? Math.ceil(((full >= 760 && city.at[o.here] * scale > 460 ? 3 : 17) - city.flag * scale) / scale) : 0, tall = h + Math.max(0, lack); if (tall > h) city = C.draw(o.state, o.cfg, A.day, Object.assign(look, { h: tall }));   // more sky, so that the flag is neither cut off nor behind the button
    return html`<section class="hero${o.done ? ' done' : ''}">${C.sky(o.share, o.share >= 1, o.show === 'on' ? '' : undefined)}<div class="shoot" aria-hidden="true"><i></i><i></i><i></i></div><div class="hero-text">${o.text}</div><div class="city-scroll" data-at="${o.here && city.at[o.here] ? Math.round(city.at[o.here] * scale) : 0}"><div style="width:${Math.round(city.width * scale)}px;height:${Math.round(tall * scale)}px">${raw(city.svg.s.replace(/width="\d+" height="\d+" role/, `width="${Math.round(city.width * scale)}" height="${Math.round(tall * scale)}" role`))}</div></div></section>`;
  };
  A.aim = root => { const box = root.querySelector('.city-scroll'); if (box && box.scrollWidth > box.clientWidth + 4) box.scrollLeft = Math.max(0, +box.dataset.at - box.clientWidth * 0.42); };

  const ahead = () => {
    const F = A.ahead(), rows = F.days.slice(0, 7); return html`<section class="ahead"><h2>Next days</h2><ol>${rows.map((d, i) => { const day = E.str(d.n); return html`<li data-key="${day}"><a href="#calendar" data-do="pick-day" data-day="${day}"><span class="when">${i === 0 ? 'Tomorrow' : U.date(day, { weekday: 'long' })}</span><span class="what">${d.items.length ? E.dayTitle(d.items) : d.budget ? 'Nothing planned' : 'Day off'}</span><span class="mins-l">${d.used ? U.time(d.used) : ''}</span></a></li>`; })}</ol></section>`;
  };
  const summary = () => {
    const r = A.ready4(), f = A.fit(), cfg = A.cfg, L = E.LEVELS[cfg.goal], done = r.solved === r.total, late = cfg.target && !f.ok;
    return html`<section class="goal"><h2>${L.name}</h2><p>${done ? 'Every problem of this level is solved. Keep the lights on, or raise the goal.' : f.finish ? html`If you keep your study days, you get there around <b>${U.full(E.str(f.finish))}</b>. Mistakes and revisions are already counted.` : 'At this pace it takes more than three years.'}</p><div class="meter" role="img" aria-label="${r.solved} of ${r.total} problems solved"><i style="width:${(r.solved * 100 / Math.max(1, r.total)).toFixed(1)}%"></i></div><p class="mute">${r.solved} of ${r.total} problems solved</p>${late ? html`<p class="warn">That is after your target, ${U.full(cfg.target)}. <a href="#plan">See what helps</a></p>` : html`<a class="quiet-link" href="#plan">Change the plan</a>`}</section>`;
  };
  /** What the plan has changed by itself, and why, in plain words. */
  const list = v => v.length < 3 ? v.join(' and ') : v.slice(0, 2).join(', ') + ' and ' + (v.length - 2) + ' more';
  const usual = () => A.cfg.minutes[E.dow(E.num(A.day))];
  const adjusted = P => {
    const N = A.news(), cfg = A.cfg, out = [], own = (A.state.d[A.day] || {}).min !== undefined, moved = N.now && N.was && N.now > N.was ? ` Your plan now ends on ${U.full(E.str(N.now))} instead of ${U.full(E.str(N.was))}.` : '';
    if (N.missed && N.none) out.push(['The plan waited for you.', `It starts today, and everything after it has moved along.${moved}`]);
    else if (N.missed) out.push([`You missed ${U.plural(N.missed, 'study day')}. Nothing is lost.`, `What was open is back in the plan, a little each day.${moved}`]);
    else if (N.open.length) { const here = N.open.filter(x => P.items.some(y => E.key(y) === E.key(x))).length; out.push([`${list(N.open.map(A.name))} stayed open ${U.near(N.last, A.day)}.`, here === N.open.length ? (here > 1 ? 'They are' : 'It is') + ' on today’s list again.' : here ? `${here} of ${N.open.length} are on today’s list, the rest follows in the next days.` : 'The next days make room for them.']); }
    if (P.ease < 0.9 && !own && P.budget < usual()) out.push([`Today is ${U.time(P.budget)} instead of ${U.time(usual())}.`, 'That is close to what you managed lately. Each day you finish makes the next one longer.', html`<button type="button" class="text-btn" data-do="today-min" data-m="${usual()}">Use the full ${U.time(usual())}</button>`]);
    const hard = Object.keys(P.stuck); if (hard.length) out.push([`${list(hard.map(t => E.lesson(t).name))} did not click yet.`, 'You recall the lesson first, and its harder problems wait until the open ones work.']);
    if (N.pile) out.push(['Some things faded during your break.', `For ${N.pile.days > 1 ? `about ${U.plural(N.pile.days, 'day')}` : 'today'} most of your time goes to refreshing them, the most important first. New problems get the rest.`]);
    if (cfg.target && !cfg.essentials && cfg.auto && !A.fit().ok) out.push([`Not everything fits before ${U.date(cfg.target)}.`, 'So the essential problems come first, and the others fill what is left.', html`<a class="quiet-link" href="#plan">See the choices</a>`]);
    return out.length && A.ui.seen !== A.day ? html`<section class="adjust" data-key="adjust"><div class="adjust-top"><h2>Your plan adjusted itself</h2><button type="button" class="tool" data-do="seen" aria-label="Hide this for today">${icon('x', 18)}</button></div><ul>${out.map(([a, b, c]) => html`<li><p><b>${a}</b> ${b}</p>${c || ''}</li>`)}</ul></section>` : '';
  };
  /** How much time there is today. The list below fits itself to it at once. */
  const clockRow = P => { const now = P.budget - ((A.state.d[A.day] || {}).extra || 0), v = [...new Set([15, 30, 45, 60, 90, 120, now])].filter(m => m > 0).sort((a, b) => a - b); return html`<div class="time-now" role="group" aria-label="Time today"><span>Time today</span><div class="pills">${v.map(m => html`<button type="button" class="pill${m === now ? ' on' : ''}" data-do="today-min" data-m="${m}" aria-pressed="${String(m === now)}">${U.time(m)}</button>`)}</div></div>`; };
  A.views.today = {
    title: 'Today',
    draw() {
      const P = A.plan(), left = P.items.filter(x => !x.entry), all = P.items.length, stopped = P.stopped, done = all > 0 && !left.length && !stopped, share = stopped ? P.done / Math.max(1, all + P.moved.length) : all ? P.done / all : P.extra.length ? 1 : 0, next = left[0], place = next && next.kind === 'learn' && A.place(next.id), groups = [['Revise first', 'These are fading. A few minutes now saves an hour later.', ['revise', 'recall']], ['Learn', '', ['learn']], ['Solve', '', ['solve']]];
      const h1 = P.off ? 'Day off' : stopped ? 'Enough for today' : done ? 'Done for today' : left.length ? A.sum(left).replace(/^./, c => c.toUpperCase()) : 'Nothing planned today', finished = A.path().filter(u => !u.skip && P.items.some(x => x.unit === u.id) && u.items.every(p => (A.state.p[p.s] && A.state.p[p.s].first) || P.items.some(x => x.id === p.s && x.kind === 'solve')));
      const sub = P.off ? 'Your plan has moved on by one day. Nothing is lost.' : stopped ? `${P.done} of ${all + P.moved.length} done. ${P.moved.length ? `${list(P.moved.map(A.name))} ${P.moved.length > 1 ? 'move' : 'moves'} into the next days.` : ''}` : done ? `You spent ${U.time(P.doneMin)}${P.extra.length ? ' and did more than planned' : ''}. Everything you did comes back at the right time.` : left.length ? `About ${U.time(P.left)}.${finished.length && !P.done ? ` After that, ${E.lesson(finished[0].topic).name} is ${finished[0].round > 1 ? 'one step further' : 'done for this level'}.` : P.done ? ` ${P.done} of ${all} already done.` : ''}` : 'Your weekly plan has no time for today. You can add some below.';
      const text = html`<p class="date">${U.long(A.day)}</p><h1>${h1}</h1><p class="sub">${sub}</p>${next ? html`<a class="btn big" href="${A.href(next)}" ${place ? A.resume(next.id, place) : ''}>${P.done || place ? 'Continue' : 'Start'}: ${A.name(next)}</a>` : P.off ? html`<button type="button" class="ghost-btn" data-do="day-off" data-day="${A.day}">Study today after all</button>` : stopped ? html`<button type="button" class="ghost-btn" data-do="stop" data-on="0">Go on after all</button>` : done ? html`<div class="calm"><button type="button" class="ghost-btn" data-do="more">Add 30 minutes</button><a class="ghost-btn" href="#patterns">Practise patterns</a></div>` : html`<button type="button" class="btn big" data-do="more">Add 30 minutes</button>`}`;
      return html`${A.hero({ state: A.state, cfg: A.cfg, width: A.width, here: A.here(), share, text, fresh: A.flash, done, id: 'city', show: A.ui.dusk ? 'out' : '' })}
      <div class="wrap two"><div class="col-main">${P.off || stopped || done ? '' : html`${adjusted(P)}${clockRow(P)}`}${groups.map(([t, why, kinds]) => { const v = P.items.filter(x => kinds.includes(x.kind)); return v.length ? html`<section class="group" data-key="${t}"><h2>${t}</h2>${why && v.some(x => !x.entry) ? html`<p class="mute">${why}</p>` : ''}<ul class="tasks">${v.map(x => A.task(x))}</ul></section>` : ''; })}
        ${P.extra.length ? html`<section class="group" data-key="extra"><h2>Also done today</h2><ul class="tasks">${P.extra.filter(e => e.kind !== 'drill' && e.kind !== 'mock').map(e => A.task({ kind: e.kind, id: e.id, m: e.e || 0, entry: e }))}${P.extra.filter(e => e.kind === 'drill' || e.kind === 'mock').map(e => html`<li class="task done" data-key="x${e.at}"><div class="task-row still"><span class="task-text"><b>${A.extraName(e)}</b><span class="meta"><span>${e.n > 1 ? `${e.ok} of ${e.n} right` : ''}</span></span></span><span class="task-min">${e.m ? U.time(e.m) : ''}</span></div></li>`)}</ul></section>` : ''}
        ${P.off || stopped ? '' : html`<div class="extra-row">${all || P.extra.length ? html`<button type="button" class="btn quiet" data-do="more">Add 30 minutes</button>` : ''}${A.state.d[A.day] && A.state.d[A.day].extra ? html`<button type="button" class="text-btn" data-do="less">Take the extra time back out</button>` : ''}${done ? '' : P.done ? html`<button type="button" class="text-btn" data-do="stop" data-on="1">Stop here for today</button>` : html`<button type="button" class="text-btn" data-do="day-off" data-day="${A.day}">Take today off</button>`}</div>`}</div>
        <aside class="col-side">${A.weekCard()}${ahead()}${summary()}<p class="key-title">How bright a window is</p>${C.legend()}</aside></div>`;
    },
    after(root, moved) { if (moved) A.aim(root); }
  };
  Object.assign(A.acts, {
    more: () => { const r = A.state.d[A.day] || {}; A.setDay(A.day, { extra: (r.extra || 0) + 30 }); },
    'today-min': el => { const m = +el.dataset.m, auto = E.todayPlan(Object.assign({}, A.state, { d: Object.assign({}, A.state.d, { [A.day]: Object.assign({}, A.state.d[A.day], { min: null, extra: 0 }) }) }), A.cfg, A.day).budget; A.setDay(A.day, { min: m === auto ? null : m, extra: null }); },
    stop: el => { A.setDay(A.day, { stop: +el.dataset.on || null }); scrollTo({ top: 0, behavior: U.reduced() ? 'auto' : 'smooth' }); },
    seen: () => { A.ui.seen = A.day; A.render(); },
    'not-today': el => { const key = el.dataset.id, old = (A.state.d[A.day] || {}).not || [], x = A.plan().items.find(y => E.key(y) === key); if (!x) return; A.ui.open = null; A.setDay(A.day, { not: old.concat(key) }); U.toast(`${A.name(x)} waits until tomorrow.`, { label: 'Undo', action: () => A.setDay(A.day, { not: old.length ? old : null }) }); },
    less: () => A.setDay(A.day, { extra: null }),
    'day-off': el => { const day = el.dataset.day, r = A.state.d[day]; A.setDay(day, { off: r && r.off ? null : 1 }); }
  });
  void icon;
})(globalThis.DR);
