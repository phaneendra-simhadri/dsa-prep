/* The path: every level, unit by unit, with what is done and when the rest is due. */
(function (DR) {
  'use strict';
  const E = DR.engine, U = DR.ui, C = DR.city, A = DR.app, { html, raw, icon } = U;
  const lit = p => { const c = A.state.p[p.s]; return !!(c && c.S); };
  A.unitName = u => E.lesson(u.topic).name + (u.round > 1 ? ' ' + u.round : '');
  const row = (u, F, here, outside) => {
    const L = E.lesson(u.topic), n = u.items.length, k = u.items.filter(lit).length, done = n > 0 && k === n, end = F.unitEnd[u.id], learnt = A.state.t[u.topic] && A.state.t[u.topic].S, open = !outside && !u.skip;
    return html`<li class="unit${done ? ' done' : ''}${open ? '' : ' out'}${here === u.id ? ' here' : ''}" data-key="${u.id}"><a href="#t-${u.topic}">${C.block(u.items, A.state, A.day, u.topic)}<span class="unit-text"><b>${A.unitName(u)}</b>${here === u.id ? html`<em>You are here</em>` : ''}<span>${u.first ? U.rich(L.line) : `Harder problems on ${L.name.toLowerCase()}. The lesson stays the same.`}</span></span><span class="unit-side"><b>${k ? `${k} of ${n}` : U.plural(n, 'problem')}</b><span>${done ? 'Done' : outside ? '' : u.skip ? 'Left out' : end ? (E.num(A.day) + 1 === end ? 'done tomorrow' : 'done by ' + U.short(E.str(end))) : 'done today'}${u.first && !learnt && !done && open ? `, ${L.min} min lesson` : ''}</span></span></a>${outside ? '' : done ? html`<span class="tool"></span>` : html`<button type="button" class="tool" data-do="skip-unit" data-id="${u.id}" data-tip="${u.skip ? 'Put back into the plan' : 'Leave out of the plan'}" aria-label="${u.skip ? 'Put' : 'Leave'} ${A.unitName(u)} ${u.skip ? 'back into' : 'out of'} the plan">${icon(u.skip ? 'restart' : 'x', 18)}</button>`}</li>`;
  };
  A.hereUnit = () => { const q = A.plan().items.find(x => x.unit && !x.entry) || E.queue(A.state, A.cfg, 1)[0]; return q ? q.unit : null; };
  A.views.path = {
    title: 'Path',
    draw() {
      const cfg = A.cfg, F = A.ahead(), here = A.hereUnit(), mine = new Map(A.path().map(u => [u.id, u])), r = A.ready4();
      return html`<div class="wrap path"><div class="page-head"><h1>Your path</h1><p>${r.solved ? `${r.solved} of ${r.total} problems solved. ` : ''}Topics come in the order in which they build on each other. Harder rounds of the same topic come back later, so nothing gets stale.</p>${here ? html`<p><button type="button" class="btn quiet" data-do="here">${icon('down', 18)}You are at ${A.unitName(A.path().find(u => u.id === here))}</button></p>` : ''}</div>
      ${[1, 2, 3, 4].map(l => {
        const inside = l <= cfg.goal, units = E.allUnits().filter(u => u.level === l).map(u => mine.get(u.id) || u).filter(u => u.items.length), L = E.LEVELS[l], items = units.filter(u => !u.skip).flatMap(u => u.items), k = items.filter(lit).length, end = F.levelEnd[l], open = inside || A.ui.more['level' + l];
        return html`<section class="level${inside ? '' : ' later'}" data-key="l${l}"><div class="level-head"><div><h2>${L.name}</h2><p>${L.what}</p></div><p class="level-side">${inside ? html`<b>${k} of ${items.length}</b><span>${items.length && k === items.length ? 'Done' : end ? 'by ' + U.full(E.str(end)) : items.length ? '' : 'Left out'}</span>` : html`<b>${items.length} problems</b><span>Not in your plan</span>`}</p></div>
        ${open ? html`<ul class="units">${units.map(u => row(u, F, here, !inside))}</ul>` : ''}${inside ? '' : html`<div class="extra-row"><button type="button" class="btn quiet" data-do="set-goal" data-g="${l}">Add this level to my plan</button><button type="button" class="text-btn" data-do="toggle" data-k="level${l}">${open ? 'Hide the topics' : `Show the ${units.length} topics`}</button></div>`}</section>`;
      })}</div>`;
    }
  };
  Object.assign(A.acts, {
    toggle: el => { const k = el.dataset.k; A.ui.more[k] = !A.ui.more[k]; A.render(); },
    'skip-unit': el => {
      const id = el.dataset.id, u = A.path().find(x => x.id === id), old = A.cfg.skip, skip = Object.assign({}, old), normal = u.level < A.cfg.start; if (!u.skip === normal) delete skip[id]; else skip[id] = !u.skip;
      A.setCfg({ skip }); const F = A.ahead(), end = F.finish; U.toast(html`<b>${A.unitName(u)}</b> is ${u.skip ? 'back in' : 'out of'} the plan.${end ? ` You finish on ${U.full(E.str(end))}.` : ''}`, { label: 'Undo', action: () => A.setCfg({ skip: old }) });
    }
  });
  void raw;
})(globalThis.DR);
