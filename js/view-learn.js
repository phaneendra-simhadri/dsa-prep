/* Lesson pages and problem pages. */
(function (DR) {
  'use strict';
  const E = DR.engine, S = DR.store, U = DR.ui, C = DR.city, A = DR.app, { html, raw, icon, rich } = U;
  const card = p => A.state.p[p.s], solved = p => { const c = card(p); return !!(c && c.S); };
  /** Today's entry for a task, wherever it was logged. */
  A.entryOf = key => { const r = A.state.d[A.day], v = r && r.entries ? r.entries.filter(e => E.key(e) === key) : []; return v.length ? v[v.length - 1] : null; };

  /* ---------- one problem in a list ---------- */
  A.when = c => !c ? '' : c.skip ? 'Left out' : !c.S ? '' : c.due <= A.day ? 'Due now' : 'Again ' + U.near(c.due, A.day);
  A.prow = (p, o) => { const c = card(p), on = c && c.S; return html`<li class="prow" data-key="${p.s}"><a class="prow-main" href="#p-${p.s}">${A.pane(on ? C.glow(E.recallOn(c, A.day)) : null)}<span class="task-text"><b>${o && o.level ? p.n + '. ' : ''}${p.t}</b><span class="meta">${o && o.topic ? html`<span>${E.lesson(p.k).name}</span>` : ''}${U.level(p.d)}${o && o.level ? html`<span>${E.LEVELS[p.l].name}</span>` : ''}${c ? html`<span class="when-in">${A.when(c)}</span>` : ''}</span>${o && o.note ? html`<span class="prow-note">${o.note}</span>` : ''}</span><span class="task-min">${A.when(c)}</span></a><a class="tool" href="${E.url(p.s)}" target="_blank" rel="noopener" data-do="leetcode" data-id="${p.s}" aria-label="Open ${p.t} on LeetCode" data-tip="Open on LeetCode">${icon('out', 18)}</a></li>`; };

  /* ---------- lesson ---------- */
  const HALF = '01101001';                                             // which lines the first round of hiding takes
  const DEF = /^\s*(def|class|import|from|@)\b/, hideable = l => l.trim() && !DEF.test(l) && !/^\s*#/.test(l);
  const pyLines = py => U.flat(U.python(py)).split('\n');
  const codeBlock = (L, i) => {
    const t = L.code[i], ui = A.ui.code[L.id] || {}, src = t.py.split('\n'), out = pyLines(t.py); let k = 0;
    const lines = src.map((l, j) => { const can = hideable(l); if (can) k++; const gone = ui.hide && can && (ui.hide === 2 || HALF[k % 8] === '1') && !(ui.shown || {})[j]; return gone ? html`<button type="button" class="ln gap" data-do="line" data-id="${L.id}" data-j="${j}" aria-label="Show line ${j + 1}">${/^\s*/.exec(l)[0]}<span style="width:${Math.max(6, l.trim().length)}ch"></span></button>` : html`<span class="ln">${raw(out[j] || ' ')}</span>`; });
    return html`<div class="tpl" data-key="${L.id}-${i}"><p class="tpl-note">${rich(t.note)}</p><pre class="code" tabindex="0"><code>${lines}</code></pre></div>`;
  };
  A.templates = L => {
    const ui = A.ui.code[L.id] || {}, i = ui.i || 0;
    return html`<div class="tpls"><div class="tpl-bar">${L.code.length > 1 ? html`<div class="pills" role="tablist" aria-label="Templates">${L.code.map((t, k) => html`<button type="button" role="tab" aria-selected="${String(k === i)}" class="pill${k === i ? ' on' : ''}" data-do="tpl" data-id="${L.id}" data-i="${k}">${t.name}</button>`)}</div>` : html`<h3>${L.code[0].name}</h3>`}<div class="tpl-tools"><button type="button" class="text-btn" data-do="gaps" data-id="${L.id}">${icon('eye', 18)}${!ui.hide ? 'Test yourself' : ui.hide === 1 ? 'Hide everything' : 'Show the code'}</button><button type="button" class="text-btn" data-do="copy-code" data-id="${L.id}">${icon('copy', 18)}Copy</button></div></div>${ui.hide ? html`<p class="mute">${ui.hide === 1 ? 'Half of the lines are hidden.' : 'Only the outline is left.'} Say each hidden line out loud, then tap it to check.</p>` : ''}${codeBlock(L, i)}</div>`;
  };
  A.quiz = (L, only) => {
    const a = A.ui.quiz[L.id] || {}, list = L.quiz.map((q, i) => [q, i]).filter(x => only === undefined || x[1] === only), right = list.filter(([q, i]) => a[i] === q[2]).length, all = list.every(([, i]) => a[i] !== undefined);
    return html`<div class="quiz">${list.map(([[ask, opts, ok, why], i]) => html`<div class="q" data-key="q${i}" role="group" aria-label="Question ${i + 1}"><p class="q-ask">${rich(ask)}</p><div class="q-opts">${opts.map((o, k) => { const said = a[i] !== undefined; return html`<button type="button" class="opt${said ? k === ok ? ' yes' : k === a[i] ? ' no' : ' rest' : ''}" data-do="quiz" data-id="${L.id}" data-q="${i}" data-k="${k}" ${said ? raw('disabled') : ''}>${said && k === ok ? icon('check', 18) : said && k === a[i] ? icon('x', 18) : ''}<span>${rich(o)}</span></button>`; })}</div>${a[i] !== undefined ? html`<p class="q-why" role="status"><b>${a[i] === ok ? 'Right.' : 'Not quite.'}</b> ${rich(why)}</p>` : ''}</div>`)}${all && list.length > 1 ? html`<p class="q-sum"><b>${right} of ${list.length} right.</b> ${right === list.length ? 'You have the idea. Now use it.' : 'Read the part you missed once more before you rate it.'} <button type="button" class="text-btn" data-do="quiz-again" data-id="${L.id}">Ask me again</button></p>` : ''}</div>`;
  };

  A.views.topic = {
    title: id => E.lesson(id).name,
    draw(id) {
      const L = E.lesson(id), c = A.state.t[id], key = 't~' + id, entry = A.entryOf(key), units = E.allUnits().filter(u => u.topic === id), first = units[0].level, top = Math.max(first, A.cfg.goal), items = units.filter(u => u.level <= top).flatMap(u => u.items), more = units.filter(u => u.level > top), done = items.filter(solved).length, scene = L.viz && L.viz.length ? L.viz[Math.min(L.viz.length - 1, A.ui.run && A.ui.run[id] || 0)] : null, kind = c && c.S ? 'recall' : 'learn', due = c && c.S && c.due <= A.day, next = items.find(p => !solved(p) && !(card(p) && card(p).skip));
      const mem = c && c.S ? E.recallOn(c, A.day) : 0, place = A.place(id), status = entry ? 'You did this lesson today.' : !c || !c.S ? `${L.min} minutes, then ${U.plural(items.length, 'problem')}.` : due ? 'It is time to recall this one.' : `Your memory of it is ${C.word(mem)}. The next recall is ${U.near(c.due, A.day)}.`;
      const nav = [['idea', 'Idea'], scene ? ['run', 'Dry run'] : 0, ['when', 'When to use it'], ['code', 'Code'], ['check', 'Quick check'], ['solve', 'Problems'], ['ask', 'Ask Claude']].filter(Boolean);
      return html`<section class="lesson-top night">${A.topLine({ h: '#path', t: 'Path', row: units[0].id }, { t: E.LEVELS[first].name })}<div class="lesson-text"><h1>${L.name}</h1><p class="sub">${rich(L.line)}</p><p class="status">${status}</p><div class="work-go">${entry || (c && c.S && !due) ? next ? html`<a class="btn" href="#p-${next.s}">Next problem: ${next.t}</a>` : '' : html`<button type="button" class="btn" data-do="jump" data-to="${due ? 'rate' : place ? place.k : 'idea'}">${due ? 'Recall it now' : place ? `Continue with ${place.t}` : 'Start the lesson'}</button>`}${!c || !c.S ? html`<button type="button" class="ghost-btn" data-do="known" data-kind="learn" data-id="${id}">I already know this</button>` : ''}</div></div>${C.tower(id, items, A.state, A.day)}</section>
      <nav class="jumps" aria-label="Parts of this lesson"><div>${nav.map(([k, t]) => html`<button type="button" class="pill" data-do="jump" data-to="${k}">${t}</button>`)}</div></nav>
      <div class="wrap lesson">
      <section id="s-idea" class="prose"><h2>The idea</h2>${L.idea.map((p, i) => html`<p class="${i ? '' : 'lead'}">${rich(p)}</p>`)}</section>
      ${scene ? html`<section id="s-run"><h2>Watch it run</h2>${L.viz.length > 1 ? html`<div class="pills tabs-row" role="tablist" aria-label="Dry runs">${L.viz.map((v, i) => html`<button type="button" role="tab" aria-selected="${String(v === scene)}" class="pill${v === scene ? ' on' : ''}" data-do="scene" data-id="${id}" data-i="${i}">${DR.scenes[v].title}</button>`)}</div>` : ''}<div class="run" data-keep data-run="${scene}" data-key="viz-${scene}"></div></section>` : ''}
      <section id="s-when" class="split"><div><h2>Use it when you see</h2><ul class="bul">${L.cues.map(x => html`<li>${rich(x)}</li>`)}</ul></div><div><h2>How to do it</h2><ol class="num">${L.steps.map(x => html`<li>${rich(x)}</li>`)}</ol></div></section>
      <section id="s-code"><h2>The code</h2>${A.templates(L)}</section>
      <section id="s-traps" class="split"><div><h2>What it costs</h2><dl class="costs">${L.cost.map(([a, b]) => html`<div><dt>${rich(a)}</dt><dd>${U.pow(b)}</dd></div>`)}</dl></div><div><h2>What goes wrong</h2><ul class="bul">${L.traps.map(x => html`<li>${rich(x)}</li>`)}</ul></div></section>
      <section id="s-check"><h2>Quick check</h2>${A.quiz(L)}</section>
      <section id="s-rate">${entry ? html`${A.doneLine({ kind: entry.kind, id }, entry)}${A.onward(key)}` : A.rating({ kind, id }, { ask: kind === 'learn' ? 'How clear is it now?' : 'How much of it did you have?' })}</section>
      <section id="s-solve"><div class="head-row"><h2>Problems</h2><p class="mute">${done} of ${items.length} solved</p></div>${units.filter(u => u.level <= top).map(u => html`${units.length > 1 ? html`<h3 class="round">${E.LEVELS[u.level].name}</h3>` : ''}<ul class="prows">${u.items.map(p => A.prow(p))}</ul>`)}${more.length ? html`<button type="button" class="text-btn" data-do="toggle" data-k="all-${id}">${A.ui.more['all-' + id] ? 'Hide the harder ones' : `Show ${more.reduce((n, u) => n + u.items.length, 0)} harder problems beyond your goal`}</button>${A.ui.more['all-' + id] ? more.map(u => html`<h3 class="round">${E.LEVELS[u.level].name}</h3><ul class="prows">${u.items.map(p => A.prow(p))}</ul>`) : ''}` : ''}</section>
      <section id="s-ask">${A.tutor('t:' + id)}</section>${A.turns()}</div>`;
    }
  };

  /* ---------- problem ---------- */
  /** The forgetting curve of one problem: it falls between reviews and jumps up with each one. */
  const curve = c => {
    const log = c.log || []; if (!log.length) return ''; const from = E.num(log[0].d), today = E.num(A.day), seg = []; let k = null;
    for (const l of log) { const n = E.step(k, l.g, k ? Math.max(0, E.num(l.d) - k.at) : 0); k = { S: n.S, D: n.D, at: E.num(l.d) }; if (seg.length && seg[seg.length - 1].at === k.at) seg.pop(); seg.push({ at: k.at, S: k.S, g: l.g }); }
    const end = Math.max(E.num(c.due), today + 1, from + 3), span = end - from, x = n => (n - from) * 100 / span, lo = 0.6, y = r => (1 - (Math.max(lo, r) - lo) / (1 - lo)) * 100; let d = '', a = '';
    seg.forEach((s, i) => { const stop = i + 1 < seg.length ? seg[i + 1].at : end, n = Math.max(2, Math.min(24, Math.ceil(stop - s.at))); for (let j = 0; j <= n; j++) { const t = (stop - s.at) * j / n; d += `${i || j ? 'L' : 'M'}${x(s.at + t).toFixed(2)} ${y(E.recall(t, s.S)).toFixed(2)}`; } }); a = d + `L100 100L0 100z`;
    const now = E.recallOn(c, A.day), same = U.short(E.str(from)) === U.short(A.day), tx = x(today);
    return html`<figure class="curve night"><figcaption>How well you remember it</figcaption><div class="curve-box"><svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="About ${Math.round(now * 100)} percent today, falling to about ${Math.round(E.recall(end - seg[seg.length - 1].at, seg[seg.length - 1].S) * 100)} percent when it is due"><defs><linearGradient id="cv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f7e463" stop-opacity=".45"/><stop offset="1" stop-color="#3b4fd8" stop-opacity=".1"/></linearGradient></defs><path d="M0 25H100M0 50H100M0 75H100" class="gridline"/><path d="${a}" fill="url(#cv)"/><path d="${d}" class="curve-line"/></svg><i class="now-line" style="left:${tx.toFixed(2)}%"></i><i class="now-dot" style="left:${tx.toFixed(2)}%;top:${y(now).toFixed(2)}%"></i><b class="now-text${tx > 60 ? ' flip' : ''}" style="left:${tx.toFixed(2)}%">Today ${Math.round(now * 100)}%</b><span class="tick" style="top:0">100%</span><span class="tick" style="top:50%">80%</span><span class="tick" style="top:100%">60%</span></div><div class="curve-x"><span>${same ? '' : U.short(E.str(from))}</span><span>Next review ${U.near(c.due, A.day)}</span></div></figure>`;
  };
  A.views.problem = {
    title: id => E.problem(id).t,
    draw(id) {
      const p = E.problem(id), c = card(p), L = E.lesson(p.k), key = 'p~' + id, entry = A.entryOf(key), planned = A.plan().items.find(x => E.key(x) === key), kind = entry ? entry.kind : planned ? planned.kind : c && c.S ? 'revise' : 'solve', x = { kind, id, m: E.minutes(kind, id), entry }, same = DR.problems.filter(q => q.k === p.k && q.l === p.l && q.s !== p.s), note = id in A.ui.notes ? A.ui.notes[id] : (A.state.n[id] || {}).text || '', log = (c && c.log || []).slice().reverse();
      return html`<div class="wrap problem">${A.topLine({ h: '#path', t: 'Path', row: p.k + '@' + p.l }, { h: '#t-' + p.k, t: L.name })}<div class="page-head"><h1>${p.t}</h1><div class="meta big">${U.level(p.d)}<span>LeetCode ${p.n}</span><span>${E.LEVELS[p.l].name}</span>${p.r ? html`<span>Contest rating ${Math.round(p.r)}</span>` : ''}${c && c.S ? html`<span>${A.when(c)}</span>` : c && c.skip ? html`<span>Left out of your plan</span>` : ''}</div></div>
      <div class="two"><div class="col-main"><section>${A.solvePanel(x, { full: true })}</section>
        <section id="s-ask">${A.tutor('p:' + id)}</section></div>
      <aside class="col-side problem-side">${c && c.S ? curve(c) : ''}
        <section><label class="note-label" for="note"><b>Your notes</b></label><textarea id="note" data-input="note" data-id="${id}" rows="6" placeholder="The trick, the mistake you made, the line you forgot">${note}</textarea><p class="mute small" role="status">${id in A.ui.notes ? 'Saving' : note ? 'Saved' : 'Shown again when this problem comes back.'}</p></section>
        ${log.length ? html`<section><h2 class="h3">History</h2><ul class="log">${log.map(l => html`<li><span>${U.date(l.d, { day: 'numeric', month: 'short', year: 'numeric' })}</span><b>${A.RATE.p[l.g][0]}</b><span>${l.m ? U.time(l.m) : ''}</span></li>`)}</ul></section>` : ''}
        <section class="side-links">${c && (c.S || c.skip) ? html`<button type="button" class="text-btn" data-do="forget" data-kind="solve" data-id="${id}">${c.skip ? 'Put back into the plan' : 'Treat it as new again'}</button>` : html`<button type="button" class="text-btn" data-do="known" data-kind="solve" data-id="${id}">I solved this before</button><button type="button" class="text-btn" data-do="leave" data-id="${id}">Leave it out of my plan</button>`}</section></aside></div>
      ${A.turns()}<section class="same"><h2>More on ${L.name.toLowerCase()}</h2><ul class="prows">${same.sort((a, b) => solved(a) - solved(b)).slice(0, 6).map(q => A.prow(q))}</ul><a class="quiet-link" href="#t-${p.k}">All problems and the lesson</a></section></div>`;
    }
  };

  /* ---------- actions ---------- */
  let noteTimer = 0; const saveNotes = A.saveNotes = () => { clearTimeout(noteTimer); const put = {}; for (const id in A.ui.notes) { const text = A.ui.notes[id].trim(); put['n~' + id] = text ? { text: text.slice(0, 20000) } : null; } A.ui.notes = {}; if (Object.keys(put).length) S.put(put); };
  A.inputs.note = el => { A.ui.notes[el.dataset.id] = el.value; clearTimeout(noteTimer); noteTimer = setTimeout(saveNotes, 700); };
  window.addEventListener('hashchange', saveNotes); window.addEventListener('pagehide', saveNotes); document.addEventListener('visibilitychange', () => { if (document.hidden) saveNotes(); });
  const code = id => A.ui.code[id] = A.ui.code[id] || {};
  Object.assign(A.acts, {
    jump: el => A.scrollTo('#s-' + el.dataset.to), scene: el => { (A.ui.run = A.ui.run || {})[el.dataset.id] = +el.dataset.i; A.render(); },
    tpl: el => { const u = code(el.dataset.id); u.i = +el.dataset.i; u.shown = {}; A.render(); }, gaps: el => { const u = code(el.dataset.id); u.hide = ((u.hide || 0) + 1) % 3; u.shown = {}; A.render(); }, line: el => { const u = code(el.dataset.id); (u.shown = u.shown || {})[el.dataset.j] = 1; A.render(); },
    'copy-code': el => { const L = E.lesson(el.dataset.id), t = L.code[(A.ui.code[L.id] || {}).i || 0]; U.copy(t.py).then(() => U.toast(`${t.name} is copied.`), () => U.toast('Copying is blocked here. Select the code and press Ctrl+C.')); },
    quiz: el => { const q = A.ui.quiz[el.dataset.id] = A.ui.quiz[el.dataset.id] || {}; q[el.dataset.q] = +el.dataset.k; A.render(); }, 'quiz-again': el => { delete A.ui.quiz[el.dataset.id]; A.render(); A.scrollTo('#s-check'); },
    leave: el => { const id = el.dataset.id, key = 'p~' + id, old = S.doc(key); S.put({ [key]: { skip: 1 } }); U.toast(`${E.problem(id).t} is out of your plan.`, { label: 'Undo', action: () => S.put({ [key]: old }) }); }
  });
})(globalThis.DR);
