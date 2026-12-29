/* The practice session, which picks one fitting problem after the other (E.nextDrill), and the Python pad. Both need the bench, so not on phones. */
(function (DR) {
  'use strict';
  const E = DR.engine, U = DR.ui, C = DR.city, A = DR.app, { html, icon } = U, KEY = 'skyline.session', LONGEST = 4 * 36e5;

  /* ---------- the session ---------- */
  const keep = s => { A.ui.session = s; try { s ? localStorage.setItem(KEY, JSON.stringify(s)) : localStorage.removeItem(KEY); } catch (e) { /* no storage */ } };
  /** { min, t0, list: [what was picked], not: [slugs that were passed over], end } or null. */
  const session = A.session = () => {
    if (A.ui.session !== undefined) return A.ui.session; let s = null; try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* no storage */ }
    return A.ui.session = s && s.t0 > 0 && Array.isArray(s.list) && s.list.every(x => E.problem(x.s)) && Array.isArray(s.not) && Date.now() - s.t0 < LONGEST ? s : null;
  };
  const open = () => { const s = session(); return s && !s.end ? s : null; }, left = s => Math.max(0, Math.ceil(s.min - (Date.now() - s.t0) / 60000));
  /** The answer that was given to a picked problem. It is looked up, so that Undo counts too. */
  const said = (s, x) => { for (const day of [A.day, E.add(A.day, -1)]) { const v = ((A.state.d[day] || {}).entries || []).filter(e => e.id === x.s && e.at >= s.t0 && e.g); if (v.length) return v[v.length - 1]; } return null; };
  const done = s => s.list.map(x => { const e = said(s, x); return e && { s: x.s, kind: x.kind, g: e.g, m: e.m || 0 }; }).filter(Boolean);
  const next = () => {
    const s = open(); if (!s) return; const cur = s.list[s.list.length - 1]; if (cur && !said(s, cur)) return A.go('p-' + cur.s);
    const d = done(s), pick = left(s) < 5 && d.length ? null : E.nextDrill(A.state, A.cfg, A.day, { done: d, left: Math.max(left(s), d.length ? 5 : 20), not: s.not, tested: A.tested });
    if (!pick) return end(); s.list.push(pick); keep(s); A.go('p-' + pick.s);
  };
  const end = () => { const s = open(); if (!s) return; s.end = Date.now(); s.list = s.list.filter(x => said(s, x)); keep(s.list.length ? s : null); if (s.list.length) A.go('session'); else { A.up('#practice'); U.toast('The session is over.'); } };
  const WHY = {
    weak: x => `It did not go well ${U.near(x.day, A.day).replace(/^\d/, 'on $&')}.`, fading: x => `It is fading: you remember about ${Math.round(x.r * 100)}% of it.`, easier: x => `An easier one of the same kind as ${E.problem(x.from).t}.`,
    harder: () => 'A step harder, because the last one went well.', weakest: () => 'New, from the topic where you are least safe.', new: () => 'New, and about as hard as what you can do now.'
  };
  /** The line above a problem that belongs to the running session. */
  A.sessionBar = id => {
    const s = open(), i = s ? s.list.findIndex(x => x.s === id) : -1; if (i < 0) return ''; const x = s.list[i], e = said(s, x);
    return html`<section class="sess" aria-label="Practice session"><p><b>Practice session, problem ${i + 1}</b><span>${left(s) ? `${left(s)} min left` : 'Time is up. Finish this one.'}</span></p>${e ? '' : html`<p>${WHY[x.why](x)}</p>`}<div>${e ? html`<button type="button" class="text-btn" data-do="sess-next">Next problem</button>` : html`<button type="button" class="text-btn" data-do="sess-other">Another one</button>`}<button type="button" class="text-btn" data-do="sess-end">End the session</button></div></section>`;
  };
  /** After an answer inside a session, the way on is the next problem of the session. */
  A.sessionOn = key => { const s = open(); return s && s.list.some(x => 'p~' + x.s === key) ? html`<div class="onward"><button type="button" class="btn" data-do="sess-next">${left(s) < 5 ? 'See how it went' : 'Next problem'}</button><span class="mute">${U.plural(done(s).length, 'problem')} done, ${left(s)} min left</span></div>` : ''; };
  const rows = (s, v) => html`<ul class="prows">${s.list.map(x => { const e = v.find(y => y.s === x.s), p = E.problem(x.s); return html`<li class="prow" data-key="${x.s}"><a class="prow-main" href="#p-${x.s}">${A.pane(e ? C.glow(1) : null)}<span class="task-text"><b>${p.t}</b><span class="meta"><span>${E.lesson(p.k).name}</span>${U.level(p.d)}</span></span><span class="task-min">${e ? html`${A.RATE.p[e.g][0]}${e.m ? `, ${e.m} min` : ''}` : 'Open'}</span></a></li>`; })}</ul>`;
  const LENGTHS = [20, 40, 60, 90], pick = () => A.ui.sessMin || 40, lengths = () => html`<div class="pills" role="group" aria-label="Length">${LENGTHS.map(m => html`<button type="button" class="pill${pick() === m ? ' on' : ''}" data-do="sess-min" data-m="${m}" aria-pressed="${String(pick() === m)}">${m} min</button>`)}</div>`;
  A.views.session = {
    title: 'Practice session', of: 'practice', anew: () => { const s = session(); if (s && s.end && Date.now() - s.end > 6e5) keep(null); },
    draw() {
      const s = session(); if (!s || !A.desk()) return A.views.practice.draw(); const v = done(s), good = v.filter(x => x.g > 2).length, again = [...new Set(v.filter(x => x.g < 3).map(x => E.problem(x.s).k))], spent = v.reduce((a, x) => a + x.m, 0);
      if (!s.end) return html`<div class="wrap narrow round-end"><h1>Your session is running</h1><p>${U.plural(v.length, 'problem')} done, ${left(s)} min left.</p>${rows(s, v)}<div class="work-go"><button type="button" class="btn" data-do="sess-next">Go on</button><button type="button" class="btn quiet" data-do="sess-end">End it</button></div></div>`;
      return html`<div class="wrap narrow round-end"><h1>${good} of ${v.length} on your own</h1><p>${again.length ? 'The ones that did not work come back in the next days, and sessions start with them.' : 'Everything worked. The next session starts a step harder.'}${spent ? ` You worked for ${U.time(spent)}.` : ''}</p>${rows(s, v)}${again.length ? html`<h2 class="h3">Read this once more</h2><div class="pills">${again.map(t => html`<a class="pill" href="#t-${t}">${E.lesson(t).name}</a>`)}</div>` : ''}${lengths()}<div class="work-go"><button type="button" class="btn" data-do="sess-start">Another session</button><a class="btn quiet" href="#practice" data-do="up">Back to practice</a></div></div>`;
    }
  };
  /** The first section of the Practice page. */
  A.sessionWay = () => {
    if (!A.desk()) return ''; const s = open(), k = E.stuck(A.state, A.cfg, A.day), weak = Object.keys(k)[0];
    return html`<section class="way tall"><div><h2>Practice session</h2><p>One problem after the other, picked for you: first what went wrong or is fading, then new ones. Harder when it goes well, easier when it does not.${weak ? ` ${E.lesson(weak).name} gets extra attention.` : ''}</p>${s ? html`<p class="mute">Running: ${U.plural(done(s).length, 'problem')} done, ${left(s)} min left</p></div><div class="way-go"><button type="button" class="btn" data-do="sess-next">Go on</button><button type="button" class="text-btn" data-do="sess-end">End it</button></div>` : html`<div class="mock-set">${lengths()}</div></div><button type="button" class="btn" data-do="sess-start">Start</button>`}</section>`;
  };
  Object.assign(A.acts, {
    'sess-min': el => { A.ui.sessMin = +el.dataset.m; A.render(); }, 'sess-start': () => { keep({ min: pick(), t0: Date.now(), list: [], not: [] }); next(); }, 'sess-next': next, 'sess-end': end,
    'sess-other': () => { const s = open(), x = s && s.list.pop(); if (!x) return; s.not.push(x.s); keep(s); if (A.timer.id === x.s) A.clock('clear'); next(); }
  });

  /* ---------- the Python pad ---------- */
  A.padWay = () => A.desk() ? html`<section class="way"><div><h2>Python pad</h2><p>An empty page for Python. Try an idea, test a line you are not sure about, or run the code of a lesson step by step.</p></div><a class="btn" href="#pad">Open</a></section>` : '';
  A.views.pad = {
    title: 'Python pad', of: 'practice',
    draw() {
      if (!A.desk()) return A.views.practice.draw(); const groups = DR.sheet.snippets, known = C.order().filter(t => A.state.t[t] && A.state.t[t].S), mine = (known.length ? known : C.order().slice(0, 4)).map(E.lesson);
      return html`<div class="desk pad"><div class="desk-ask"><div class="top-line"><div class="way-back">${A.backTo()}</div></div><div class="page-head"><h1>Python pad</h1><p>What you write here is saved. The value of the last line is shown, like in a Python console, and “Step through” runs it line by line.</p></div></div>
        ${A.bench('pad')}<div class="desk-rest"><section><h2>Code from ${known.length ? 'your lessons' : 'the first lessons'}</h2><ul class="pick-list">${mine.map(L => html`<li><span>${L.name}</span><div>${L.code.map((c, i) => html`<button type="button" class="pill" data-do="try-code" data-id="${L.id}" data-i="${i}">${c.name}</button>`)}</div></li>`)}</ul></section><section><h2>Short lines to try</h2>${groups.map(g => html`<h3>${g.name}</h3><ul class="snip-list">${g.rows.map(([w, c]) => html`<li><button type="button" data-do="pad-add" data-code="${c}"><span>${w}</span><code>${c}</code></button></li>`)}</ul>`)}</section></div></div>`;
    }
  };
  Object.assign(A.acts, {
    /** Opens the code of a lesson in the pad, together with a small call. */
    'try-code': el => { const L = E.lesson(el.dataset.id), i = el.dataset.i !== undefined ? +el.dataset.i : (A.ui.code[L.id] || {}).i || 0, was = A.touched('pad'), back = A.setCode('pad', L.code[i].py + '\n\n\n' + DR.tries[L.id + '/' + i] + '\n'); A.benchOf('pad').res = null; if (A.route.name === 'pad') { A.render(); scrollTo(0, 0); } else A.go('pad'); if (was) U.toast(`${L.code[i].name} is in the pad.`, { label: 'Undo', action: back }); },
    'pad-add': el => { const old = A.codeOf('pad').trimEnd(), back = A.setCode('pad', (old ? old + '\n\n' : '') + el.dataset.code + '\n'); A.benchOf('pad').res = null; A.render(); U.toast('Added at the end of the pad.', { label: 'Undo', action: back }); }
  });
})(globalThis.DR);
