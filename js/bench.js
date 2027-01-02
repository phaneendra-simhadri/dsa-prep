/*
 * The bench: write Python for a problem inside Skyline, run it on the examples, check it on many inputs, and step through it.
 * js/judge.js knows the problems and checks the answers, js/python.js runs the code, js/editor.js is the text field.
 */
(function (DR) {
  'use strict';
  const E = DR.engine, S = DR.store, U = DR.ui, A = DR.app, J = DR.judges, { html, raw, icon, rich } = U;
  const FREE = 'class Solution:\n    def solve(self, nums):\n        return nums\n\n\n# The value of the last line is shown below.\nSolution().solve([1, 2, 3])\n';
  const live = {}, traces = {}, editors = {};                              // what is running, the recorded steps, and the open editors
  const big = n => n.toLocaleString('en-US'), sec = ms => ms < 10 ? 'less than 0.01 s' : (ms / 1000).toFixed(ms < 995 ? 2 : 1) + ' s';
  const bench = A.benchOf = id => { const all = A.ui.bench = A.ui.bench || {}; return all[id] = all[id] || { tab: 'tests', pick: 0, own: '', fails: 0 }; };
  A.desk = () => innerWidth >= 768;                                        // there is no bench on phones
  A.tested = id => J.has(id);

  /* ---------- the code of a problem ---------- */
  const doc = id => S.doc('c~' + id), begin = id => J.has(id) ? DR.starter(J.get(id)) : id === 'pad' ? '' : FREE, codes = () => A.ui.codes = A.ui.codes || {};
  /** A revision starts with an empty function: the point is to write it again. The old solution stays one click away. */
  const again = id => { const d = doc(id); return !!(d && d.done !== undefined && d.text === d.done && d.ok !== A.day && d.on !== A.day && !A.entryOf('p~' + id) && A.kindOf(id) === 'revise'); };
  const works = A.passed = id => { const d = doc(id); return !!d && d.ok === A.day; };   // all tests passed today
  const text = A.codeOf = id => { const d = doc(id); return id in codes() ? codes()[id] : !d || again(id) ? begin(id) : d.text; };
  A.touched = id => { const t = text(id); return !!t.trim() && t.trim() !== begin(id).trim(); };
  let timer = 0;
  const save = A.saveCode = () => {
    clearTimeout(timer); const put = {}; for (const id in codes()) { const d = doc(id), t = codes()[id]; if (!d ? t === begin(id) : d.text === t && (d.done !== t || d.ok === A.day || d.on === A.day)) continue;
      put['c~' + id] = !d || d.done === undefined ? t === begin(id) ? null : { text: t } : t === d.done ? { text: t, done: t, ok: d.ok, on: A.day } : { text: t, done: d.done, ok: d.ok }; }   // `on`: the old solution was written once more
    A.ui.codes = {}; if (Object.keys(put).length) S.put(put, 'draft');
  };
  for (const n of ['hashchange', 'pagehide']) window.addEventListener(n, () => save()); document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
  const typed = (id, v) => {
    codes()[id] = v; clearTimeout(timer); timer = setTimeout(save, 900); const m = A.mock();
    if (E.problem(id) && A.timer.id !== id && !A.entryOf('p~' + id) && !(m && m.s === id && !m.saved)) { A.clock('start', id); A.render(); }      // the stopwatch starts with the first letter
  };
  DR.mountEditor = el => {
    const id = el.dataset.editor; if (el._ed) return; const x = J.get(id);
    editors[id] = DR.editor(el, { text: text(id), label: x || E.problem(id) ? 'Your Python code for ' + E.problem(id).t : 'Your Python code', input: v => typed(id, v), run: () => go(id, x ? 'run' : 'free'), check: () => go(id, x ? 'check' : 'free'), focus: () => DR.py.warm() });
  };
  const ed = id => editors[id] && editors[id].area.isConnected ? editors[id] : null;
  /** Puts other code into the editor. Returns a function that brings the old one back. */
  const setCode = A.setCode = (id, code) => { const old = text(id); codes()[id] = code; save(); if (ed(id)) ed(id).set(code); delete traces[id]; return () => { codes()[id] = old; save(); if (ed(id)) ed(id).set(old); A.render(); }; };

  /* ---------- running ---------- */
  const mark = id => { const e = ed(id), t = traces[id], b = bench(id); if (!e) return; const on = b.tab === 'steps' && t && t.r.steps && t.code === text(id); e.mark('at', on ? t.r.steps[t.i] && t.r.steps[t.i].line : 0); };
  const go = async (id, what, input) => {
    if (live[id]) return; const b = bench(id), x = J.get(id), code = text(id), l = live[id] = { what }; if (ed(id)) ed(id).mark('bad', 0);
    b.tab = what === 'trace' ? 'steps' : 'tests'; b.res = null; A.render();
    const own = b.own.split('\n').map(s => s.trim()).filter(Boolean).slice(0, 8), args = { run: [code, own], check: [code], free: [code], trace: [code, input || ''] }[what];
    const r = await DR.py.ask({ do: what, spec: x ? DR.spec(x) : null, args }, at => { if (at.big && !l.big) { l.big = at.big; A.render(); } });
    delete live[id]; if (r.stopped) { A.render(); return; } let line = 0;
    if (what === 'trace') { traces[id] = { code, input, r, i: 0 }; if (r.stop) line = r.stop.line; }
    else {
      b.res = { what, r }; b.pick = r.rows ? Math.max(0, r.rows.findIndex(y => !y.ok)) : 0; const bad = r.stop || r.fail || (r.rows ? r.rows.find(y => y.err) : r); line = bad && bad.line;
      if (what === 'check') { const ok = passed(r); if (ok) { const now = text(id); delete codes()[id]; S.put({ ['c~' + id]: { text: now, done: code, ok: A.day } }, 'draft'); } else if (!r.stop && !r.down) b.fails++; const m = A.mock(); if (m && m.s === id && !m.end) A.mockCode(ok, !r.stop && (r.n || 0) > 0); }
    }
    A.render(); if (line && ed(id)) ed(id).mark('bad', line);
  };
  const slow = r => r.big && r.big.ms > 1500 + 10 * r.big.good, passed = r => !!r.n && !r.fail && !slow(r) && !r.late;
  DR.py.watch(() => { if (Object.keys(live).length && A.ready) A.render(); });

  /* ---------- what went wrong, in plain words ---------- */
  const SAID = [
    [/^IndentationError.*expected an indented block after (function|class) def/, 'The function is still empty. Write its code below the first line, four spaces further in.'],
    [/^IndentationError.*expected an indented block/, 'The line above ends with a colon, so the next one has to start four spaces further in.'],
    [/^(IndentationError|TabError)/, 'The spaces at the start of this line do not fit the lines around it.'],
    [/^SyntaxError.*expected ':'/, 'There is a colon missing at the end of this line.'],
    [/^SyntaxError.*was never closed/, 'A bracket is opened here and never closed.'],
    [/^SyntaxError.*(invalid syntax\. Maybe you meant '=='|cannot assign)/, 'To compare two values, write == and not =.'],
    [/^SyntaxError.*unterminated string/, 'A text starts here, but its closing quote is missing.'],
    [/^SyntaxError/, 'Python cannot read this line. Look at it and at the one above: brackets, colons and quotes.'],
    [/^(NameError.*There is no|AttributeError.*'Solution')/, 'Keep the names that were in the editor at the beginning, or press “Start over”.'],
    [/^UnboundLocalError/, 'This name gets its first value further down, or only inside an if. Give it one at the top.'],
    [/^NameError/, 'Nothing has this name yet. Is it spelled the same everywhere? Does it need self. in front?'],
    [/^IndexError.*pop from (an )?empty/, 'There is nothing left to take. Check that it is not empty first.'],
    [/^IndexError/, 'This position does not exist. Look at the first and the last index, and at an empty input.'],
    [/^KeyError/, 'This key is not in the dictionary. Check with “in” first, or use get or a defaultdict.'],
    [/^(AttributeError|TypeError).*NoneType/, 'Something is None here: the end of a list, an empty child, or a function without a return. Check for it before you use it.'],
    [/^RecursionError/, 'The function keeps calling itself. Is there a case that stops it, and does every call come closer to it?'],
    [/^ZeroDivisionError/, 'You divide by zero. Which input makes this value 0?'],
    [/^TypeError.*unhashable/, 'A list cannot be put into a set or used as a key. Turn it into a tuple first.'],
    [/^TypeError.*positional argument/, 'The number of values in the call does not fit the function. Is self the first parameter?'],
    [/^TypeError.*(indices must be integers|cannot be interpreted as an integer)/, 'A whole number is needed here. Did you use / where // is needed, or loop over values instead of positions?'],
    [/^TypeError/, 'These two kinds of values do not go together. Print them just before this line to see what they are.'],
    [/^ValueError.*unpack/, 'The number of names on the left does not fit the number of values on the right.'],
    [/^ValueError.*(min|max)\(\)/, 'There is nothing to choose from here. Check for an empty list first, or give min and max a default.'],
    [/^ValueError.*loop/, 'One of the last links still points back. Set it to None.'],
    [/^ImportError|^ModuleNotFoundError/, 'Only what belongs to Python itself can be imported here.']
  ];
  DR.explain = r => { const s = `${r.err}: ${r.msg || ''}`, hit = SAID.find(([re]) => re.test(s)); return hit ? hit[1] : ''; };
  const trouble = r => html`<p class="crash"><b>${r.err}</b>${r.line ? ` in line ${r.line}` : ''}${r.msg ? `: ${r.msg}` : ''}</p>${DR.explain(r) ? html`<p>${DR.explain(r)}</p>` : ''}`;
  const field = (t, v, cls) => html`<div class="${cls || ''}"><dt>${t}</dt><dd><code>${v}</code></dd></div>`;
  /** One input with the answer that came out and the one that should have. */
  const one = (id, y, more) => html`<dl class="case">${field('Input', y.args || 'nothing')}${y.bad ? '' : html`${'got' in y ? field('Your answer', y.got, y.ok ? '' : 'off') : ''}${y.want !== undefined ? field('Right answer', y.want) : ''}`}${y.out ? html`<div><dt>Printed</dt><dd><pre>${y.out}</pre></dd></div>` : ''}</dl>
    ${y.bad ? html`<p>${y.bad}</p>` : ''}${y.err ? trouble(y) : ''}${y.none ? html`<p>Your function gave back None. Is a <code>return</code> missing on this way through the code?</p>` : y.real ? html`<p>The answer should be a whole number. Use <code>//</code> instead of <code>/</code>.</p>` : ''}
    ${y.raw && !y.bad ? html`<div class="case-go"><button type="button" class="ghost-btn" data-do="code-steps" data-id="${id}" data-in="${y.raw}">${icon('next', 16)}Step through it</button>${more || ''}</div>` : ''}`;

  /* ---------- the answer after a run ---------- */
  const say = (tone, title, ...body) => html`<div class="verdict ${tone}" role="status"><h3>${icon(tone === 'ok' ? 'check' : 'x', 20)}${title}</h3>${body}</div>`;
  /** The honest answer to "How did it go?", from what happened on the bench. */
  A.suggest = id => {
    const b = bench(id), p = E.problem(id); if (!p || (!works(id) && !b.peek)) return null; const m = A.spent(id), need = E.minutes(A.kindOf(id) === 'revise' ? 'revise' : 'solve', id, 1), hints = A.ui.hints[id] || 0;
    return b.peek ? [1, 'You opened the solution before your code worked'] : hints > 1 ? [2, 'You read the approach'] : b.fails > 3 ? [2, `It took ${b.fails + 1} attempts`] : m > need * 1.8 ? [2, 'It took a lot of time'] : !hints && b.fails < 2 && m && m <= need * 0.6 ? [4, 'Fast, and without a hint'] : [3, hints ? 'One small hint is fine' : 'On your own'];
  };
  A.rated = id => { const b = bench(id); b.fails = 0; b.peek = false; };
  const afterPass = (id, mock) => {
    const p = E.problem(id), entry = A.entryOf('p~' + id), s = A.suggest(id), m = A.spent(id), out = html`<a class="ghost-btn" href="${E.url(id)}" target="_blank" rel="noopener" data-do="code-out" data-id="${id}">Copy it and open LeetCode${icon('out', 16)}</a>`;
    if (mock) return html`<div class="case-go">${out}</div>`;
    return html`${entry ? A.onward('p~' + id) : s ? html`<div class="save-row"><button type="button" class="btn" data-do="rate" data-kind="${A.kindOf(id)}" data-id="${id}" data-g="${s[0]}">Save as “${A.RATE.p[s[0]][0]}”${m ? `, ${m} min` : ''}</button><p>${s[1]}. <button type="button" class="text-btn" data-do="to-rate">Choose another answer</button></p></div>` : ''}
      <div class="case-go"><button type="button" class="ghost-btn" data-do="to-explain">Explain it like in an interview</button><button type="button" class="ghost-btn" data-do="code-tab" data-id="${id}" data-tab="solution">Compare with a good solution</button>${out}</div>`;
  };
  const answer = (id, res, mock) => {
    const { what, r } = res, b = bench(id), x = J.get(id);
    if (r.down) return say('bad', 'Python did not start', html`<p>The app loads Python from the internet the first time. Check the connection, then press the button again. Your code is saved.</p>`);
    if (r.stop) return say('bad', r.stop.err === 'SyntaxError' || r.stop.err === 'IndentationError' ? 'Python cannot read this yet' : 'It stops before the first input', trouble(r.stop));
    if (r.deep) return say('bad', 'Too many calls inside each other', html`<p>The function calls itself so often that the browser runs out of room. Is there a case that stops it? If it is meant to go this deep, use a loop.</p>${r.deep.case ? html`<dl class="case">${field('Input', r.deep.case)}</dl>` : ''}`);
    if (r.late) return r.late.big ? say('bad', 'Too slow', html`<p>All small inputs are right. But with n = ${big(r.late.big)} it did not finish in time, while a good solution needs ${sec(r.late.good)}.</p><p>${r.late.big >= 5000 ? `Two loops inside each other make ${big(r.late.big * r.late.big)} steps here. Which work is done again and again?` : 'Which work is done again and again? Can you remember its result?'}</p>`) : say('bad', 'It does not finish', html`<p>${what === 'free' ? 'It ran for ten seconds and was stopped.' : 'On this input it ran for several seconds and was stopped.'} Most likely a loop never ends: does something in it change every time?</p>${r.late.case ? html`<dl class="case">${field('Input', r.late.case)}</dl>` : ''}`);
    if (what === 'free') return r.err ? html`${say('bad', 'It stopped with an error', trouble(r))}${r.out ? html`<dl class="case"><div><dt>Printed</dt><dd><pre>${r.out}</pre></dd></div></dl>` : ''}` : html`<dl class="case" role="status">${r.out ? html`<div><dt>Printed</dt><dd><pre>${r.out}</pre></dd></div>` : ''}${'value' in r ? field('Last line', r.value) : ''}${!r.out && !('value' in r) ? html`<div><dt>Done</dt><dd>It ran without an error and printed nothing. Use <code>print()</code>, or write a value on the last line.</dd></div>` : ''}</dl><p class="faint">${sec(r.ms)}</p>`;
    if (what === 'run') {
      const y = r.rows[b.pick] || r.rows[0], ok = r.rows.filter(z => z.ok).length, all = ok === r.rows.length, name = (z, i) => z.own ? 'Yours ' + (r.rows.slice(0, i + 1).filter(q => q.own).length) : 'Example ' + (i + 1);
      return html`<div class="cases" role="group" aria-label="Inputs">${r.rows.map((z, i) => html`<button type="button" class="case-tab${z === y ? ' on' : ''}${z.ok ? '' : ' off'}" data-do="code-pick" data-id="${id}" data-i="${i}" aria-pressed="${String(z === y)}">${icon(z.ok ? 'check' : 'x', 15)}${name(z, i)}</button>`)}</div><p class="sr" role="status">${ok} of ${r.rows.length} right</p>${one(id, y)}${all ? html`<p class="faint">Everything here is right. Now press Check.</p>` : ''}`;
    }
    if (r.fail) { const y = r.fail, lots = r.big ? `with n = ${big(r.big.n)}` : r.example ? 'on an example' : `on input ${r.n} of the check`; return html`${say('bad', y.err ? 'It crashes' : 'Not right yet', html`<p>${y.err ? `It stops ${lots}.` : `The answer is wrong ${lots}.`}${!r.example && !r.big ? ' This is the smallest input I found that shows it.' : ''}</p>`)}${one(id, y, !r.example && y.raw ? html`<button type="button" class="ghost-btn" data-do="code-keep" data-id="${id}" data-in="${y.raw}">Keep this input</button>` : '')}`; }
    if (slow(r)) return say('bad', 'Right, but too slow', html`<p>All answers are right. With n = ${big(r.big.n)} it takes ${sec(r.big.ms)}, while a good solution needs ${sec(r.big.good)}. LeetCode would stop it.</p><p>Which work is done again and again?</p>`);
    return html`${say('ok', 'All tests passed', html`<p>${big(r.n)} inputs${r.big ? `, and one with n = ${big(r.big.n)} in ${sec(r.big.ms)}` : ''}.</p>`)}${afterPass(id, mock)}`;
  };

  /* ---------- the parts below the editor ---------- */
  const keys = () => A.mac ? ['⌘ \'', '⌘ Enter'] : ['Ctrl \'', 'Ctrl Enter'];
  const PARTS = {
    tests(id, b, o) {
      const l = live[id]; if (l && l.what !== 'trace') return html`<div class="busy" role="status"><span class="thinking" aria-hidden="true"><i></i><i></i><i></i></span><p>${DR.py.state === 'loading' || DR.py.state === 'off' ? 'Starting Python. The first time takes a few seconds.' : l.big ? `All small inputs are right. Now one with n = ${big(l.big)}.` : l.what === 'check' ? 'Checking' : 'Running'}</p><button type="button" class="ghost-btn" data-do="code-stop">Stop</button></div>`;
      if (b.res) return answer(id, b.res, o.mock); const x = J.get(id), [k1, k2] = keys();
      return html`<dl class="how-to">${x ? html`<div><dt>Run <kbd>${k1}</kbd></dt><dd>tries the examples and your own inputs.</dd></div><div><dt>Check <kbd>${k2}</kbd></dt><dd>tries about 120 more inputs${x.big ? ' and one very large one' : ''}, like submitting.</dd></div>` : html`<div><dt>Run <kbd>${k2}</kbd></dt><dd>shows what your code prints, and the value of its last line.</dd></div>`}</dl>${x || id === 'pad' ? '' : html`<p class="faint">There are no tests in the app for this problem. Write and try it here, then submit it on LeetCode.</p>`}`;
    },
    own: (id, b) => html`<label class="own"><span>One input per line, written like this: <code>${J.get(id).examples[0][0]}</code></span><textarea data-input="own" data-id="${id}" rows="4" spellcheck="false" placeholder="${J.get(id).examples.map(e => e[0]).join('\n')}">${b.own}</textarea></label><p class="faint">Run tries these too and shows the right answer for each. Think of the smallest input, equal values, and values below zero.</p>`,
    steps(id, b) {
      const t = traces[id], x = J.get(id), l = live[id]; if (l) return html`<div class="busy" role="status"><span class="thinking" aria-hidden="true"><i></i><i></i><i></i></span><p>${DR.py.state === 'busy' || DR.py.state === 'ready' ? 'Recording every step' : 'Starting Python. The first time takes a few seconds.'}</p></div>`;
      const input = b.stepIn !== undefined ? b.stepIn : x ? x.examples[0][0] : '', ask = html`<div class="step-in">${x ? html`<label><span>Input</span><input type="text" data-input="step-in" data-id="${id}" value="${input}" spellcheck="false" autocomplete="off"></label>` : ''}<button type="button" class="ghost-btn" data-do="code-steps" data-id="${id}">${t ? 'Start again' : 'Start'}</button></div>`;
      if (!t) return html`${ask}<p class="faint">Goes through your own code line by line and shows every variable. The quickest way to find out why an answer is wrong.</p>`;
      const r = t.r; if (r.stop) return html`${ask}${say('bad', 'It stops before the first step', trouble(r.stop))}`; if (r.late || r.deep || r.down || !r.steps) return html`${ask}<p>These steps could not be recorded.</p>`;
      if (t.code !== text(id)) return html`${ask}<p class="faint">You changed the code, so these steps are out of date. Start again.</p>`;
      const n = r.steps.length, i = Math.min(t.i, n - 1), s = r.steps[i], old = r.steps.slice(0, i).reverse().find(y => y.d === s.d && y.fn === s.fn), end = i === n - 1, out = r.out.slice(0, end ? undefined : s.o), was = old ? old.v : {};
      return html`${ask}<div class="stepper" data-steps="${id}"><div class="step-bar"><button type="button" class="tool" data-do="code-step" data-id="${id}" data-by="-1" aria-label="One step back" ${i ? '' : raw('disabled')}>${icon('prev')}</button><input type="range" min="0" max="${n - 1}" value="${i}" data-input="step-at" data-id="${id}" aria-label="Step"><button type="button" class="tool" data-do="code-step" data-id="${id}" data-by="1" aria-label="One step on" ${end ? raw('disabled') : ''}>${icon('next')}</button><span>${i + 1} of ${n}</span></div>
        <p class="step-say">${'ret' in s ? html`<b>${s.fn === '<module>' ? 'End' : s.fn}</b>${s.fn === '<module>' ? '' : html` gives back <code>${s.ret}</code>`}` : html`Next: line <b>${s.line}</b>${s.fn === '<module>' ? '' : html` in <b>${s.fn}</b>`}${s.d > 1 ? `, ${s.d} calls deep` : ''}`}</p>
        <dl class="vars-now">${Object.entries(s.v).filter(([k]) => k !== 'self').map(([k, v]) => html`<div class="${was[k] !== v ? 'new' : ''}" data-key="v-${k}"><dt>${k}</dt><dd><code>${v}</code></dd></div>`)}</dl>
        ${out ? html`<dl class="case"><div><dt>Printed</dt><dd><pre>${out}</pre></dd></div></dl>` : ''}${end ? r.err ? trouble(r) : r.cut ? html`<p class="faint">Only the first ${r.cut} steps are recorded. Use a smaller input.</p>` : 'got' in r ? html`<p>The answer is <code>${r.got}</code>.</p>` : '' : ''}</div>`;
    },
    solution(id, b) {
      const x = J.get(id), p = E.problem(id), d = doc(id), mine = d && d.done !== undefined && d.done !== text(id) ? html`<details class="mine"><summary>Your solution from ${U.near(d.ok, A.day).replace(/^on /, '')}</summary>${U.code(d.done)}<button type="button" class="ghost-btn" data-do="code-mine" data-id="${id}">Put it into the editor</button></details>` : '', free = works(id) || A.entryOf('p~' + id);
      return html`${mine}${b.shown ? html`<p>${rich(p.a)}</p>${U.code(x.solution)}<p>Time ${U.cost(p.c[0])}, extra space ${U.cost(p.c[1])}.</p><div class="case-go"><button type="button" class="ghost-btn" data-do="code-hide" data-id="${id}">Hide it</button></div>` : html`<p>${free ? 'You have your own answer now. Read this one for what it does differently.' : 'Hints first: they are on the left. If you open the solution now, the honest answer is “Not solved”. The app then brings the problem back soon, and that is fine.'}</p><div class="case-go"><button type="button" class="ghost-btn" data-do="code-show" data-id="${id}">Show a good solution</button></div>`}`;
    }
  };
  /** The editor with everything around it. `o.mock` is for interviews: no solution and no rating. */
  A.bench = (id, o) => {
    o = o || {}; const b = bench(id), x = J.get(id), tabs = [['tests', x ? 'Result' : 'Output'], x ? ['own', 'Your input'] : 0, ['steps', 'Step through'], x && !o.mock ? ['solution', 'Solution'] : 0].filter(Boolean), tab = tabs.some(t => t[0] === b.tab) ? b.tab : 'tests', busy = !!live[id], [k1, k2] = keys(), old = !(id in codes()) && again(id);
    return html`<section class="bench night" aria-label="${id === 'pad' ? 'Python pad' : 'Solve it here'}" data-key="bench-${id}"><div class="bench-bar"><b>Python</b><button type="button" class="tool" data-do="code-reset" data-id="${id}" aria-label="Start over" data-tip="Start over">${icon('restart', 18)}</button><button type="button" class="tool" data-do="code-copy" data-id="${id}" aria-label="Copy the code" data-tip="Copy the code">${icon('copy', 18)}</button><span class="grow"></span>${x ? html`<button type="button" class="ghost-btn" data-do="code-run" data-id="${id}" data-tip="Tries the examples|${k1}" ${busy ? raw('disabled') : ''}>${icon('play', 16)}Run</button><button type="button" class="btn small" data-do="code-check" data-id="${id}" data-tip="Tries many more inputs|${k2}" ${busy ? raw('disabled') : ''}>Check</button>` : html`<button type="button" class="btn small" data-do="code-free" data-id="${id}" data-tip="Runs your code|${k2}" ${busy ? raw('disabled') : ''}>${icon('play', 16)}Run</button>`}</div>
      ${old ? html`<p class="bench-note" data-key="note">Write it again from memory. Your solution from ${U.near(doc(id).ok, A.day).replace(/^on /, '')} is under “Solution”.</p>` : ''}<div class="ed" data-keep data-editor="${id}" data-key="ed-${id}"></div>
      <div class="bench-out"><div class="bench-tabs" role="tablist" aria-label="Below the editor">${tabs.map(([k, t]) => html`<button type="button" role="tab" id="bt-${k}" aria-selected="${String(k === tab)}" aria-controls="bench-part" class="${k === tab ? 'on' : ''}" data-do="code-tab" data-id="${id}" data-tab="${k}">${t}</button>`)}</div><div class="bench-part" id="bench-part" role="tabpanel" aria-labelledby="bt-${tab}" data-part="${tab}">${PARTS[tab](id, b, o)}</div></div></section>`;
  };

  /* ---------- the problem in words ---------- */
  /** Splits `[1, 2], 9` at the commas between the arguments. */
  const args = DR.splitArgs = s => { const out = []; let depth = 0, quote = '', cur = ''; for (const c of s) { if (quote) { if (c === quote) quote = ''; } else if (c === '"' || c === "'") quote = c; else if ('([{'.includes(c)) depth++; else if (')]}'.includes(c)) depth--; if (c === ',' && !depth && !quote) { out.push(cur.trim()); cur = ''; } else cur += c; } if (cur.trim()) out.push(cur.trim()); return out; };
  const calls = (x, [a, w]) => { const read = s => JSON.parse(s.replace(/\bNone\b/g, 'null').replace(/\bTrue\b/g, 'true').replace(/\bFalse\b/g, 'false').replace(/'/g, '"')); const show = v => v === null ? 'None' : v === true ? 'True' : v === false ? 'False' : Array.isArray(v) ? '[' + v.map(show).join(', ') + ']' : JSON.stringify(v); try { const [f, p] = args(a).map(read), r = read(w); return html`<ul class="calls">${f.map((n, i) => html`<li><code>${n}(${p[i].map(show).join(', ')})</code>${r[i] === null ? '' : html`<code>${show(r[i])}</code>`}</li>`)}</ul>`; } catch (e) { return html`<code>${a}</code><code>${w}</code>`; } };
  A.statement = id => {
    const x = J.get(id), sig = x.sig + ' ' + (x.call || ''), note = [/TreeNode|\btree\(/.test(sig) ? 'A tree is written level by level, with None for a missing child.' : '', /ListNode/.test(sig) ? '[1, 2, 3] stands for the linked list 1 → 2 → 3.' : '', x.big ? `The largest test has n = ${big(x.big[0])}.` : ''].filter(Boolean).join(' ');
    return html`<div class="statement"><p>${rich(x.text)}</p>${x.klass && !x.params.length ? html`<h3>Example</h3>${calls(x, x.examples[0])}` : html`<h3>${x.examples.length > 1 ? 'Examples' : 'Example'}</h3><ul class="examples">${x.examples.map(([a, w]) => { const v = args(a); return html`<li><code>${v.length === x.params.length ? v.map((s, i) => x.params[i][0] + ' = ' + s).join(', ') : a}</code><code>${w}</code></li>`; })}</ul>`}${note ? html`<p class="mute">${note}</p>` : ''}</div>`;
  };

  /* ---------- what the buttons do ---------- */
  const step = (id, i) => { const t = traces[id]; if (!t || !t.r.steps) return; t.i = Math.max(0, Math.min(t.r.steps.length - 1, i)); A.render(); };
  Object.assign(A.acts, {
    'code-run': el => go(el.dataset.id, 'run'), 'code-check': el => go(el.dataset.id, 'check'), 'code-free': el => go(el.dataset.id, 'free'), 'code-stop': () => DR.py.stop(),
    'code-tab': el => { bench(el.dataset.id).tab = el.dataset.tab; A.render(); }, 'code-pick': el => { bench(el.dataset.id).pick = +el.dataset.i; A.render(); },
    'code-steps': el => { const id = el.dataset.id, b = bench(id), x = J.get(id); if (el.dataset.in !== undefined) b.stepIn = el.dataset.in; go(id, 'trace', b.stepIn !== undefined ? b.stepIn : x ? x.examples[0][0] : ''); },
    'code-step': el => step(el.dataset.id, traces[el.dataset.id].i + +el.dataset.by),
    'code-keep': el => { const b = bench(el.dataset.id), v = b.own.split('\n').filter(s => s.trim()); if (!v.includes(el.dataset.in)) v.push(el.dataset.in); b.own = v.join('\n'); b.tab = 'own'; A.render(); },
    'code-reset': el => { const id = el.dataset.id; if (!A.touched(id)) return U.toast('There is nothing of yours in the editor yet.'); const back = setCode(id, begin(id)); bench(id).res = null; A.render(); U.toast('The editor is empty again.', { label: 'Undo', action: back }); },
    'code-copy': el => U.copy(text(el.dataset.id)).then(() => U.toast('Your code is copied.'), () => U.toast('Copying is blocked here. Select the code and press Ctrl+C.')),
    'code-out': el => { U.copy(text(el.dataset.id)).then(() => U.toast('Your code is copied. Paste it there and submit.'), () => {}); },
    'code-mine': el => { const id = el.dataset.id, back = setCode(id, doc(id).done); A.render(); U.toast('Your old solution is in the editor.', { label: 'Undo', action: back }); },
    'code-show': el => { const id = el.dataset.id, b = bench(id); b.shown = true; if (!works(id) && !A.entryOf('p~' + id)) b.peek = true; A.render(); }, 'code-hide': el => { bench(el.dataset.id).shown = false; A.render(); },
    'to-rate': () => { const el = document.querySelector('.rate'); if (!el) return; el.scrollIntoView({ behavior: U.reduced() ? 'auto' : 'smooth', block: 'center' }); el.classList.remove('came'); void el.offsetWidth; el.classList.add('came'); }
  });
  A.inputs.own = el => { bench(el.dataset.id).own = el.value; }; A.inputs['step-in'] = el => { bench(el.dataset.id).stepIn = el.value; }; A.inputs['step-at'] = el => step(el.dataset.id, +el.value);
  document.addEventListener('keydown', e => {
    if (e.target.dataset && e.target.dataset.input === 'step-in' && e.key === 'Enter') { e.preventDefault(); A.acts['code-steps'](e.target); return; }
    const s = e.target.closest && e.target.closest('[data-steps]'); if (s && e.target.type !== 'range' && (e.key === 'ArrowRight' || e.key === 'ArrowLeft') && !e.altKey && !e.ctrlKey && !e.metaKey) { e.preventDefault(); step(s.dataset.steps, traces[s.dataset.steps].i + (e.key === 'ArrowRight' ? 1 : -1)); return; }
    const t = e.target.closest && e.target.closest('.bench-tabs'); if (t && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { e.preventDefault(); const v = [...t.children], n = v[(v.indexOf(e.target) + (e.key === 'ArrowRight' ? 1 : -1) + v.length) % v.length]; n.click(); n.focus(); }
  });
  /** After every drawing: open the editors on the page and mark the line that is being stepped through. */
  A.benches = root => { for (const el of root.querySelectorAll('[data-editor]')) { DR.mountEditor(el); mark(el.dataset.editor); } };
  /** What Claude needs to know about the code on the bench. */
  A.benchBrief = id => { if (!A.touched(id)) return ''; const b = bench(id), r = b.res && b.res.r, y = r && (r.fail || (r.rows || []).find(z => !z.ok)); return `\n\nTheir current code in the app's editor:\n\`\`\`python\n${text(id).slice(0, 6000)}\n\`\`\`\n${!r ? 'They have not run it yet.' : r.stop ? `Result: ${r.stop.err} ${r.stop.msg || ''}` : r.late ? r.late.big ? 'Result: right on small inputs, too slow on a large one.' : 'Result: it does not finish.' : y ? `Result: wrong for ${y.args}. It gave ${y.got || y.err + ' ' + y.msg}, right is ${y.want}.` : 'Result: all tests passed.'}`; };
})(globalThis.DR);
