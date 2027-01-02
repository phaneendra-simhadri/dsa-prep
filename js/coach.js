/*
 * What a coach adds to reading and solving: find the idea yourself, write the code from memory, answer out loud,
 * think about the cost before typing, explain the solution afterwards, and a small routine for the week.
 * The texts are in js/depth-*.js, the calls that check the code in js/drills.js. All of this is for laptops (A.desk).
 */
(function (DR) {
  'use strict';
  const E = DR.engine, S = DR.store, U = DR.ui, C = DR.city, A = DR.app, J = DR.judges, { html, raw, icon, rich } = U;
  const ui = k => A.ui[k] = A.ui[k] || {}, known = () => C.order().filter(t => A.state.t[t] && A.state.t[t].S);
  /** Every drill and mock interview, the newest first. */
  const extras = () => A.memo('extras', () => Object.keys(A.state.d).sort().reverse().flatMap(day => (A.state.d[day].entries || []).filter(e => e.kind === 'drill' || e.kind === 'mock').map(e => Object.assign({ day }, e)).reverse()));
  A.extras = (kind, id) => extras().filter(e => e.kind === kind && (!id || e.id === id));
  const WRITE = 'write:', part = k => { const [t, i] = k.split('/'), L = E.lesson(t); return L && L.code[i] ? { L, i: +i, c: L.code[i] } : null; };
  A.extraName = e => { if (e.kind === 'mock') return 'Mock interview'; const w = e.id.startsWith(WRITE) && part(e.id.slice(WRITE.length)); return w ? `${w.c.name}, from memory` : { bugs: 'Find the bug', questions: 'Questions out loud' }[e.id] || 'Which pattern?'; };

  /* ---------- find it yourself: the slow way first ---------- */
  /** `n` says how much is open: the question, the slow way, what is wrong with it, the better idea. */
  A.findIt = (id, n, title) => {
    const D = DR.depth[id]; return html`<h2>${title || 'Find it yourself'}</h2><p class="lead">${rich(D.ask)}</p>${n ? '' : html`<p class="mute">Take a minute. How would you do it by hand, and how would you tell a computer to do that?</p>`}
      ${n ? html`<div class="find"><div class="find-code"><h3>What most people write first ${n > 1 ? html`<span class="cost-tag">${U.pow(D.cost)}</span>` : ''}</h3>${U.code(D.py)}</div><div class="find-say">${n > 1 ? html`<div data-key="waste"><h3>What it does again and again</h3><p>${rich(D.waste)}</p></div>` : html`<p class="mute">It is correct. Read it and say what it costs, and which work it repeats.</p>`}${n > 2 ? html`<div data-key="turn"><h3>The way out <span class="cost-tag good">${U.pow(D.fast)}</span></h3><p>${rich(D.turn)}</p></div>` : ''}</div></div>` : ''}`;
  };
  A.FIND = ['Show a first solution', 'What is slow about it?', 'Show the better idea'];
  A.whyIt = id => html`<h2>Why it is correct</h2><p>${rich(DR.depth[id].why)}</p>`;

  /* ---------- write it from memory ---------- */
  const box = k => ui('write')[k] = ui('write')[k] || {}, begin = k => { const p = part(k); return DR.outline(p.c.py, DR.drills[k].map(x => x[0]).join('\n')); }, text = k => box(k).text === undefined ? begin(k) : box(k).text;
  let live = null, editors = {};
  /** The templates that were written from memory, with the last day. */
  A.wrote = () => A.memo('wrote', () => { const m = {}; for (const e of extras()) if (e.kind === 'drill' && e.ok && e.id.startsWith(WRITE)) { const k = e.id.slice(WRITE.length); if (!m[k]) m[k] = e.day; } return m; });
  /** What to write next: the first template that was not written yet. The comparison in the Big-O lesson comes last. */
  A.toWrite = (all, wrote) => { const v = all.filter(k => !wrote[k]); return v.find(k => !k.startsWith('bigo/')) || v[0]; };
  const plain = s => s.replace(/(\d)\.0\b/g, '$1').replace(/\(/g, '[').replace(/,?\)/g, ']');
  const pen = k => editors[k] && editors[k].area.isConnected ? editors[k] : null;
  const check = async k => {
    if (live) return; const b = box(k), code = text(k), calls = DR.drills[k], rows = []; live = k; b.res = null; if (pen(k)) pen(k).mark('bad', 0); A.render(); let res = { rows, code };
    for (const [call, want] of calls) {
      const r = await DR.py.ask({ do: 'free', spec: null, args: [code.trimEnd() + '\n\n\n' + call] }); if (r.stopped) { live = null; A.render(); return; }
      if (r.down) { res = { down: true }; break; }
      const got = r.err ? '' : r.value || 'None', row = { ok: !r.err && !r.late && !r.deep && plain(got) === plain(want), got, err: r.err, msg: r.msg, late: !!(r.late || r.deep), line: r.line && r.line <= code.trimEnd().split('\n').length ? r.line : 0 }; rows.push(row);
      if (row.late || (r.err && /^(Syntax|Indentation|Tab)Error$/.test(r.err))) break;
    }
    live = null; b.res = res; const bad = rows.find(r => !r.ok), all = rows.length === calls.length && !bad;
    if (all) { res.all = true; res.again = !!(b.peek || b.looked); if (!res.again && A.wrote()[k] !== A.day) { const m = b.at ? Math.min(40, Math.max(1, Math.round((Date.now() - b.at) / 60000))) : 1; A.logExtra('drill', WRITE + k, { ok: 1, n: 1, m }); } delete b.at; }
    A.render(); if (bad && bad.line && pen(k)) pen(k).mark('bad', bad.line); inSight(k);
  };
  /** The verdict stands under the editor: bring it above the bar at the bottom, but keep the code in view. */
  const inSight = k => {
    const ed = document.querySelector(`[data-write="${k}"]`), out = ed && ed.parentNode.querySelector('.pen-out'), bar = document.querySelector('.step-go'); if (!out) return;
    const r = out.getBoundingClientRect(), over = Math.min(r.bottom, r.top + 260) - (bar ? bar.getBoundingClientRect().top : innerHeight) + 12; if (over > 0) scrollBy({ top: over, behavior: U.reduced() ? 'auto' : 'smooth' });
  };
  const outcome = (k, b, next) => {
    if (live === k) return html`<div class="busy" role="status"><span class="thinking" aria-hidden="true"><i></i><i></i><i></i></span><p>${DR.py.state === 'loading' || DR.py.state === 'off' ? 'Starting Python. The first time takes a few seconds.' : 'Checking'}</p><button type="button" class="ghost-btn" data-do="write-stop">Stop</button></div>`;
    const r = b.res, calls = DR.drills[k]; if (!r) return html`<p class="faint">Check runs ${calls.length} calls of your code. The results they should give are next to the editor.</p>`;
    if (r.down) return html`<div class="verdict bad" role="status"><h3>${icon('x', 20)}Python did not start</h3><p>The app loads Python from the internet the first time. Check the connection, then try again. Your code is still here.</p></div>`;
    if (r.all) return html`<div class="verdict ok" role="status"><h3>${icon('check', 20)}${r.again ? 'It works' : 'Right, and from memory'}</h3><p>${r.again ? 'You looked at the code on the way. Start over and write it once more without looking, then it counts.' : 'If you can write it here, you can write it on a whiteboard.'}</p></div>${r.again ? html`<div class="case-go"><button type="button" class="ghost-btn" data-do="write-again" data-k="${k}">Start over</button></div>` : next !== null ? html`<div class="case-go"><button type="button" class="ghost-btn" data-do="write-pick" data-id="${k.split('/')[0]}" data-i="${next}">Next: ${part(k.split('/')[0] + '/' + next).c.name}</button></div>` : ''}`;
    const i = r.rows.findIndex(x => !x.ok), x = r.rows[i], [call, want] = calls[i], why = x.err ? DR.explain(x) : '';
    return html`<div class="verdict bad" role="status"><h3>${icon('x', 20)}${x.err ? x.line ? `It stops in line ${x.line}` : 'It stops with an error' : x.late ? 'It does not finish' : 'Not right yet'}</h3></div><dl class="case"><div><dt>Call</dt><dd><pre>${call}</pre></dd></div>${x.err ? html`<div class="off"><dt>${x.err}</dt><dd><code>${x.msg || ''}</code></dd></div>` : x.late ? '' : html`<div class="off"><dt>Your result</dt><dd><code>${x.got}</code></dd></div>`}<div><dt>Right result</dt><dd><code>${want}</code></dd></div></dl>${why ? html`<p>${why}</p>` : x.late ? html`<p>It ran for several seconds and was stopped. Does something in the loop change every time?</p>` : x.got === 'None' && want !== 'None' ? html`<p>It gave back None. Is a <code>return</code> missing?</p>` : ''}`;
  };
  A.scribe = L => {
    const n = L.code.length, done = A.wrote(), i = Math.min(ui('writing')[L.id] || 0, n - 1), k = L.id + '/' + i, b = box(k), c = L.code[i], r = b.res && b.res.rows ? b.res.rows : [], rest = L.code.map((_, j) => j).filter(j => j !== i && !done[L.id + '/' + j]);
    return html`<h2>Write it yourself</h2><p class="scribe-note">Reading code feels like knowing it. Writing it shows whether you do. Fill in the outline without looking, then check it.</p>
      ${n > 1 ? html`<div class="pills tabs-row" role="tablist" aria-label="Templates">${L.code.map((t, j) => html`<button type="button" role="tab" aria-selected="${String(j === i)}" class="pill${j === i ? ' on' : ''}" data-do="write-pick" data-id="${L.id}" data-i="${j}">${done[L.id + '/' + j] ? icon('check', 16) : ''}${t.name}</button>`)}</div>` : ''}
      <div class="scribe"><section class="pen night" aria-label="Write ${c.name} from memory" data-key="pen-${k}"><div class="bench-bar"><b>${c.name}</b><button type="button" class="tool" data-do="write-again" data-k="${k}" aria-label="Start over" data-tip="Start over">${icon('restart', 18)}</button><span class="grow"></span><button type="button" class="btn small" data-do="write-check" data-k="${k}" data-tip="Runs the calls|${A.mac ? '⌘ Enter' : 'Ctrl Enter'}" ${live ? raw('disabled') : ''}>Check</button></div>
        <div class="ed" data-keep data-write="${k}" data-key="ed-${k}"></div><div class="pen-out">${outcome(k, b, rest.length ? rest[0] : null)}</div></section>
        <div class="scribe-side"><h3>What it does</h3><p>${rich(c.note)}</p><h3>What it should give</h3><ul class="wants">${DR.drills[k].map(([call, want], j) => html`<li class="${r[j] ? r[j].ok ? 'ok' : 'off' : ''}"><pre>${call}</pre><p>${r[j] ? icon(r[j].ok ? 'check' : 'x', 16) : ''}<code>${want}</code></p></li>`)}</ul>${b.peek ? html`<h3>The code of the lesson</h3>${U.code(c.py)}<button type="button" class="text-btn" data-do="write-hide" data-k="${k}">Hide it</button>` : html`<button type="button" class="text-btn" data-do="write-peek" data-k="${k}">I am stuck, show me the code</button>`}${done[k] ? html`<p class="mute">Last written from memory ${U.near(done[k], A.day)}.</p>` : ''}</div></div>`;
  };
  const benches = A.benches;
  A.benches = root => {
    benches(root);
    for (const el of root.querySelectorAll('[data-write]')) { if (el._ed) continue; const k = el.dataset.write; editors[k] = DR.editor(el, { text: text(k), label: `${part(k).c.name}, from memory`, input: v => { const b = box(k); b.text = v; b.at = b.at || Date.now(); }, run: () => check(k), check: () => check(k), focus: () => DR.py.warm() }); }
  };
  DR.py.watch(() => { if (live && A.ready) A.render(); });
  const restart = k => { const old = box(k); if (old.text === undefined || old.text === begin(k)) U.toast('There is nothing of yours in the editor yet.'); ui('write')[k] = {}; if (pen(k)) pen(k).set(begin(k)); A.render(); if (old.text !== undefined && old.text !== begin(k)) U.toast('The outline is empty again.', { label: 'Undo', action: () => { ui('write')[k] = old; if (pen(k)) pen(k).set(old.text); A.render(); } }); };

  /* ---------- questions out loud ---------- */
  /* What was answered how well is one small document, so that it is saved wherever the notes are: { 'topic/question': 1 | 2 | 3 } */
  const NOTE = 'n~talk', GRADES = [null, 'Missed it', 'Partly', 'Had it'];
  A.said = () => A.memo('said', () => { let v = null; try { v = JSON.parse((S.doc(NOTE) || {}).text || '{}'); } catch (e) { /* start anew */ } const out = {}; if (v && typeof v === 'object') for (const k in v) { const [t, i] = k.split('/'); if (DR.depth[t] && DR.depth[t].talk[i] && GRADES[v[k]]) out[k] = v[k]; } return out; });
  A.say = (k, g) => S.put({ [NOTE]: { text: JSON.stringify(Object.assign({}, A.said(), { [k]: g })) } });
  A.grades = (k, act) => html`<div class="grades" role="group" aria-label="How was your answer?">${GRADES.map((t, g) => t && html`<button type="button" class="pill${A.said()[k] === g ? ' on' : ''}" data-do="${act}" data-k="${k}" data-g="${g}">${t}</button>`)}</div>`;
  const card = k => { const [t, i] = k.split('/'), [q, a] = DR.depth[t].talk[i], open = ui('talk')[k], g = A.said()[k]; return html`<li data-key="talk-${k}"><h3>${rich(q)}</h3>${open ? html`<p>${rich(a)}</p>${A.grades(k, 'talk-grade')}` : html`<div class="talk-go"><button type="button" class="pill" data-do="talk-open" data-k="${k}">Show a good answer</button>${g ? html`<span class="mute">Last time: ${GRADES[g].toLowerCase()}</span>` : ''}</div>`}</li>`; };
  A.talk = (id, only) => html`<ol class="talk">${DR.depth[id].talk.map((_, i) => only === undefined || only === i ? card(id + '/' + i) : '')}</ol>`;
  /** The question of a topic that needs practice most. */
  const weakest = t => { const v = A.said(); return [0, 1, 2].map(i => [v[t + '/' + i] || 1.5, i]).sort((a, b) => a[0] - b[0])[0][1]; };

  /* A round of questions, the way js/view-practice.js does it with patterns and bugs. */
  A.questionRound = topics => {
    const said = A.said(), used = {}, out = []; for (const k of topics.flatMap(t => DR.depth[t].talk.map((_, i) => t + '/' + i)).map(k => [(said[k] || 1.5) + Math.random() * 1.2, k]).sort((a, b) => a[0] - b[0]).map(x => x[1])) { const t = k.split('/')[0]; if ((used[t] || 0) >= Math.max(1, Math.ceil(6 / topics.length))) continue; used[t] = (used[t] || 0) + 1; out.push({ k, open: false, g: 0, right: false }); if (out.length === 6) break; }
    return out;
  };
  A.drawQuestion = (q, last) => {
    const [t, i] = q.k.split('/'), [ask, a] = DR.depth[t].talk[i];
    return html`<h1 class="ask">${rich(ask)}</h1><p class="mute">${E.lesson(t).name}. Answer in two or three sentences, out loud, as if somebody sat across from you.</p>
      <div class="after" role="status">${q.open ? html`<h2 class="h3">A good answer</h2><p>${rich(a)}</p><p class="mute">Compare the ideas, not the words. How was yours?</p><div class="grades">${GRADES.map((g, n) => g && html`<button type="button" class="btn quiet" data-do="say-grade" data-g="${n}">${g}</button>`)}</div>` : html`<button type="button" class="btn" data-do="say-open">Show a good answer</button>`}</div>`;
  };

  /* ---------- a problem: before and after typing ---------- */
  const PLANS = 'skyline.plans', plans = () => { if (!A.ui.plans) { let v = null; try { v = JSON.parse(localStorage.getItem(PLANS)); } catch (e) { /* no storage */ } A.ui.plans = v && typeof v === 'object' ? v : {}; } return A.ui.plans; };
  const many = n => n >= 1e15 ? 'more steps than any computer can do' : n >= 1e12 ? `${Math.round(n / 1e12).toLocaleString('en-US')} trillion steps` : n >= 1e9 ? `${+(n / 1e9).toPrecision(2)} billion steps` : n >= 1e6 ? `${+(n / 1e6).toPrecision(2)} million steps` : `${Math.round(n).toLocaleString('en-US')} steps`;
  const long = n => { const s = n / 1e7; return s < 0.1 ? 'done at once' : s < 90 ? `about ${s < 1 ? s.toFixed(1) : Math.round(s)} s` : s < 5400 ? `about ${Math.round(s / 60)} min` : s < 129600 ? `about ${Math.round(s / 3600)} hours` : s < 3e8 ? `about ${Math.round(s / 86400).toLocaleString('en-US')} days` : ''; };
  const log = n => Math.max(1, Math.log2(n)), COST = { '2^n': n => 2 ** n, 'n^3': n => n ** 3, 'n^2': n => n * n, 'n log n': n => n * log(n), n: n => n, 'sqrt n': Math.sqrt, 'log n': log, 1: () => 1 };
  const steps = n => (n < 1e8 ? ['2^n', 'n^3', 'n^2', 'n log n', 'n'] : ['n^2', 'n log n', 'n', 'sqrt n', 'log n']).map(c => [c, COST[c](n)]), line = ([c, k]) => html`<b>${U.cost(c)}</b>: ${many(k)}${long(k) ? ', ' + long(k) : ''}`;
  /** How fast must it be? The size of the largest test answers that before any idea does. */
  A.think = id => {
    const x = J.get(id), p = E.problem(id); if (!x || A.passed(id) || A.entryOf('p~' + id)) return ''; const n = x.big ? x.big[0] : 0, v = n ? steps(n) : [], i = v.findIndex(s => s[1] <= 2e7), said = ui('think')[id], f = COST[p.c[0]], sure = i >= 0 && f && f(n) <= v[i][1] * 1.01;   // only where n is the size that counts
    return html`<section class="think" data-key="think"><h3>Before you type</h3>${sure ? html`<p>The largest test has n = ${n.toLocaleString('en-US')}, and Python manages about ten million steps in a second. Which is the slowest cost that still works?</p><div class="pills" role="group" aria-label="Cost">${v.map(([c], k) => html`<button type="button" class="pill${said !== undefined ? k === i ? ' on' : k === said ? ' off' : '' : ''}" data-do="think" data-id="${id}" data-i="${k}" ${said !== undefined ? raw('disabled') : ''}><span>${U.cost(c)}</span></button>`)}</div>
      ${said !== undefined ? html`<p role="status">${said === i ? 'Right. ' : ''}${line(v[i])}.${i ? html` One step slower would be ${line(v[i - 1])}.` : ' Even trying everything would work here.'}</p>` : ''}` : ''}
      <label class="plan-line"><span>Your plan in one sentence</span><input type="text" data-input="plan-line" data-id="${id}" value="${plans()[id] || ''}" maxlength="240" autocomplete="off" placeholder="Walk once and remember …"></label></section>`;
  };
  /* Answers to choose from. Where the cost has other names than these, the app only shows it. */
  const LADDER = ['1', 'log n', 'n', 'n log n', 'n^2', 'n^3', '2^n'], NEAR = { mn: ['m + n', 'mn', 'mn log mn', '(mn)^2'], nm: ['n + m', 'nm', 'nm log m', 'n^2 m'], 'n + m': ['n', 'n + m', 'n log m', 'nm'], 'n log k': ['n', 'n log k', 'n log n', 'nk'], 'n log m': ['n', 'n log m', 'nm', 'n^2'], 'e log n': ['n + e', 'e log n', 'n^2 log n', 'n e'], 'n 2^n': ['n^2', 'n^3', 'n 2^n', 'n n!'] }, SPACE = { mn: ['1', 'n', 'mn', '(mn)^2'], k: ['1', 'k', 'n', 'n^2'], 'n 2^n': ['n', 'n^2', 'n^3', 'n 2^n'] };
  const choices = (c, more) => { if (more[c]) return more[c]; const i = LADDER.indexOf(c); if (i < 0) return null; const a = Math.max(0, Math.min(LADDER.length - 4, i - 2)); return LADDER.slice(a, a + 4); };
  A.costChoices = p => [choices(p.c[0], NEAR), choices(p.c[1], SPACE)];
  A.explain = id => {
    const p = E.problem(id), plan = plans()[id], V = A.costChoices(p), said = ui('costs')[id] || {}, i = weakest(p.k), row = (t, k) => html`<div class="cost-row" role="group" aria-label="${t}"><span>${t}</span><div class="pills">${V[k].map((c, j) => html`<button type="button" class="pill${said[k] !== undefined ? c === p.c[k] ? ' on' : j === said[k] ? ' off' : '' : ''}" data-do="cost-say" data-id="${id}" data-k="${k}" data-j="${j}" ${said[k] !== undefined ? raw('disabled') : ''}><span>${U.cost(c)}</span></button>`)}</div></div>`, asked = V[0] && V[1], all = !asked || (said[0] !== undefined && said[1] !== undefined);
    return html`<section class="explain" id="s-explain" data-key="explain"><h2>Explain it</h2><p class="mute">Your code works. In an interview the talking starts now.</p>
      ${asked ? html`<h3>What does a good solution cost?</h3>${row('Time', 0)}${row('Extra space', 1)}` : ''}${all ? html`<p role="status">${asked ? '' : html`A good solution takes ${U.cost(p.c[0])} time and ${U.cost(p.c[1])} extra space. `}${plan ? '' : html`${rich(p.a)} `}Is yours the same?</p>` : ''}
      ${plan && all ? html`<dl class="plans"><div><dt>Your plan was</dt><dd>${plan}</dd></div><div><dt>The usual way</dt><dd>${rich(p.a)}</dd></div></dl>` : ''}
      <h3>And then they ask</h3>${A.talk(p.k, i)}</section>`;
  };

  /* ---------- the week ---------- */
  /** What belongs into every week next to the daily tasks: [what, done, link, why]. Nothing here moves the plan. */
  A.week = () => {
    const v = known(), monday = E.str(E.num(A.day) - (E.dow(E.num(A.day)) + 6) % 7), did = f => extras().some(e => e.day >= monday && f(e)), wrote = A.wrote(), all = v.flatMap(t => E.lesson(t).code.map((_, i) => t + '/' + i)), solved = Object.values(A.state.p).filter(c => c.S).length;
    if (v.length < 2) return []; const next = A.toWrite(all, wrote) || all.slice().sort((a, b) => wrote[a] < wrote[b] ? -1 : 1)[0], p = part(next);
    return [{ k: 'patterns', t: 'Which pattern?', d: 'Name it from one sentence, 4 min', h: '#patterns', done: did(e => e.id === 'patterns') }, { k: 'questions', t: 'Questions out loud', d: 'Six short answers, 8 min', h: '#questions', done: did(e => e.id === 'questions') }, { k: 'write', t: 'Write one from memory', d: p.c.name, h: '#t-' + p.L.id, write: next, done: did(e => e.id.startsWith(WRITE)) }, ...(solved >= 10 ? [{ k: 'mock', t: 'Mock interview', d: 'Against the clock, 45 min', h: '#ready', done: did(e => e.kind === 'mock') }] : [])];
  };
  A.weekLink = x => x.write ? html`href="${x.h}" data-do="write-open" data-k="${x.write}"` : html`href="${x.h}"`;
  A.weekCard = () => {
    const v = A.desk() ? A.week() : []; if (!v.length) return ''; const left = v.filter(x => !x.done).length;
    return html`<section class="weekly"><h2>This week</h2><p class="mute">${left ? 'Do these on any day. They train what solving alone does not.' : 'All done. They come back on Monday.'}</p><ul>${v.map(x => html`<li class="${x.done ? 'done' : ''}" data-key="wk-${x.k}"><a ${A.weekLink(x)}><i>${x.done ? icon('check', 16) : ''}</i><span><b>${x.t}</b><span>${x.done ? 'Done this week' : x.d}</span></span></a></li>`)}</ul></section>`;
  };

  Object.assign(A.acts, {
    'write-check': el => check(el.dataset.k), 'write-stop': () => DR.py.stop(), 'write-again': el => restart(el.dataset.k),
    'write-pick': el => { ui('writing')[el.dataset.id] = +el.dataset.i; A.render(); },
    'write-peek': el => { box(el.dataset.k).peek = true; A.render(); }, 'write-hide': el => { const b = box(el.dataset.k); b.peek = false; b.looked = text(el.dataset.k) !== begin(el.dataset.k); A.render(); },
    'write-open': el => { const [t, i] = el.dataset.k.split('/'); ui('writing')[t] = +i; A.jump = { arg: t, to: '#s-write' }; },
    'talk-open': el => { ui('talk')[el.dataset.k] = 1; A.render(); const b = el.isConnected ? null : document.querySelector(`[data-do=talk-grade][data-k="${el.dataset.k}"]`); if (b) b.focus({ preventScroll: true }); }, 'talk-grade': el => { A.say(el.dataset.k, +el.dataset.g); },
    think: el => { ui('think')[el.dataset.id] = +el.dataset.i; A.render(); },
    'cost-say': el => { const v = ui('costs')[el.dataset.id] = ui('costs')[el.dataset.id] || {}; v[el.dataset.k] = +el.dataset.j; A.render(); },
    'to-explain': () => { const el = document.getElementById('s-explain'); if (el) el.scrollIntoView({ behavior: U.reduced() ? 'auto' : 'smooth', block: 'start' }); }
  });
  A.inputs['plan-line'] = el => { const v = plans(); if (el.value.trim()) v[el.dataset.id] = el.value.slice(0, 240); else delete v[el.dataset.id]; const keys = Object.keys(v); for (const k of keys.slice(0, Math.max(0, keys.length - 60))) delete v[k]; try { localStorage.setItem(PLANS, JSON.stringify(v)); } catch (e) { /* no storage */ } };
})(globalThis.DR);
