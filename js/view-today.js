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
    return html`<section class="goal"><h2>${L.name}</h2><p>${done ? 'Every problem of this level is solved. Keep the lights on, or raise the goal.' : f.finish ? html`At this pace you get there on <b>${U.full(E.str(f.finish))}</b>.` : 'At this pace it takes more than three years.'}</p><div class="meter" role="img" aria-label="${r.solved} of ${r.total} problems solved"><i style="width:${(r.solved * 100 / Math.max(1, r.total)).toFixed(1)}%"></i></div><p class="mute">${r.solved} of ${r.total} problems solved</p>${late ? html`<p class="warn">That is after your target, ${U.full(cfg.target)}. <a href="#plan">See what helps</a></p>` : html`<a class="quiet-link" href="#plan">Change the plan</a>`}</section>`;
  };
  A.views.today = {
    title: 'Today',
    draw() {
      const P = A.plan(), left = P.items.filter(x => !x.entry), all = P.items.length, done = all > 0 && !left.length, share = all ? P.done / all : P.extra.length ? 1 : 0, next = left[0], place = next && next.kind === 'learn' && A.place(next.id), groups = [['Revise first', 'These are fading. A few minutes now saves an hour later.', ['revise', 'recall']], ['Learn', '', ['learn']], ['Solve', '', ['solve']]];
      const h1 = P.off ? 'Day off' : done ? 'Done for today' : left.length ? A.sum(left).replace(/^./, c => c.toUpperCase()) : 'Nothing planned today', finished = A.path().filter(u => !u.skip && P.items.some(x => x.unit === u.id) && u.items.every(p => (A.state.p[p.s] && A.state.p[p.s].first) || P.items.some(x => x.id === p.s && x.kind === 'solve')));
      const sub = P.off ? 'Your plan has moved on by one day. Nothing is lost.' : done ? `You spent ${U.time(P.doneMin)}${P.extra.length ? ' and did more than planned' : ''}. Everything you did comes back at the right time.` : left.length ? `About ${U.time(P.left)}.${finished.length && !P.done ? ` After that, ${E.lesson(finished[0].topic).name} is ${finished[0].round > 1 ? 'one step further' : 'done for this level'}.` : P.done ? ` ${P.done} of ${all} already done.` : ''}` : 'Your weekly plan has no time for today. You can add some below.';
      const text = html`<p class="date">${U.long(A.day)}</p><h1>${h1}</h1><p class="sub">${sub}</p>${next ? html`<a class="btn big" href="${A.href(next)}" ${place ? A.resume(next.id, place) : ''}>${P.done || place ? 'Continue' : 'Start'}: ${A.name(next)}</a>` : P.off ? html`<button type="button" class="ghost-btn" data-do="day-off" data-day="${A.day}">Study today after all</button>` : done ? html`<div class="calm"><button type="button" class="ghost-btn" data-do="more">Add 30 minutes</button><a class="ghost-btn" href="#patterns">Practise patterns</a></div>` : html`<button type="button" class="btn big" data-do="more">Add 30 minutes</button>`}`;
      return html`${A.hero({ state: A.state, cfg: A.cfg, width: A.width, here: A.here(), share, text, fresh: A.flash, done, id: 'city', show: A.ui.dusk ? 'out' : '' })}
      <div class="wrap two"><div class="col-main">${groups.map(([t, why, kinds]) => { const v = P.items.filter(x => kinds.includes(x.kind)); return v.length ? html`<section class="group" data-key="${t}"><h2>${t}</h2>${why && v.some(x => !x.entry) ? html`<p class="mute">${why}</p>` : ''}<ul class="tasks">${v.map(x => A.task(x))}</ul></section>` : ''; })}
        ${P.extra.length ? html`<section class="group" data-key="extra"><h2>Also done today</h2><ul class="tasks">${P.extra.filter(e => e.kind !== 'drill' && e.kind !== 'mock').map(e => A.task({ kind: e.kind, id: e.id, m: e.e || 0, entry: e }))}${P.extra.filter(e => e.kind === 'drill' || e.kind === 'mock').map(e => html`<li class="task done" data-key="x${e.at}"><div class="task-row still"><span class="task-text"><b>${e.kind === 'mock' ? 'Mock interview' : e.id === 'bugs' ? 'Find the bug' : 'Which pattern?'}</b><span class="meta"><span>${e.n ? `${e.ok} of ${e.n} right` : ''}</span></span></span><span class="task-min">${e.m ? U.time(e.m) : ''}</span></div></li>`)}</ul></section>` : ''}
        ${P.off ? '' : html`<div class="extra-row">${all || P.extra.length ? html`<button type="button" class="btn quiet" data-do="more">Add 30 minutes</button>` : ''}${A.state.d[A.day] && A.state.d[A.day].extra ? html`<button type="button" class="text-btn" data-do="less">Take the extra time back out</button>` : ''}${done || P.done ? '' : html`<button type="button" class="text-btn" data-do="day-off" data-day="${A.day}">Take today off</button>`}</div>`}</div>
        <aside class="col-side">${ahead()}${summary()}<p class="key-title">How bright a window is</p>${C.legend()}</aside></div>`;
    },
    after(root, moved) { if (moved) A.aim(root); }
  };
  Object.assign(A.acts, {
    more: () => { const r = A.state.d[A.day] || {}; A.setDay(A.day, { extra: (r.extra || 0) + 30 }); },
    less: () => A.setDay(A.day, { extra: null }),
    'day-off': el => { const day = el.dataset.day, r = A.state.d[day]; A.setDay(day, { off: r && r.off ? null : 1 }); }
  });
  void icon;
})(globalThis.DR);
