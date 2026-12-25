/* Draws the pictures of a dry run and lets the reader step, play, change the input and predict what comes next. */
(function (DR) {
  'use strict';
  const U = DR.ui, { html, raw, icon } = U, st = s => s ? ' s-' + s : '', show = v => v === null || v === undefined ? '' : v === Infinity ? '∞' : v === -Infinity ? '−∞' : v === true ? 'yes' : v === false ? 'no' : v;
  const label = (v, cls) => v.label ? html`<p class="v-label ${cls || ''}">${v.label}</p>` : '';
  /** Where a pointer label stands: over the middle of its cell, but never outside the row. */
  const over = (name, i, n) => { const half = (String(name).length * 4.3).toFixed(1); return `clamp(${half}px,${((i + 0.5) * 100 / n).toFixed(3)}%,calc(100% - ${half}px))`; };
  const D = {};

  D.cells = (v, ctx) => {
    const last = Math.max(v.v.length + v.off, v.cols, ...v.p.map(p => p[1] + 1), 1), n = last, slot = {}, rows = ctx.stack[v.key] || 0, size = n > 13 ? 'xs' : n > 9 ? 'sm' : '';
    return html`<div class="v" data-key="${v.key}">${label(v)}<div class="cells ${size}" style="--n:${n}">
      ${rows ? html`<div class="ptrs" style="height:${rows * 1.25}rem">${v.p.map(([name, i]) => { const k = slot[i] = (slot[i] || 0) + 1; return html`<span class="ptr" data-key="${name}" style="left:${over(name, i, n)};bottom:${(k - 1) * 1.2}rem">${name}</span>`; })}</div>` : ''}
      <div class="row">${Array.from({ length: v.off }, (_, i) => html`<span class="cell gap" data-key="g${i}"></span>`)}${v.v.map((x, i) => html`<span class="cell${st(v.s[i])}" data-key="c${i}"><b>${show(x)}</b>${v.sub ? html`<small>${v.sub[i]}</small>` : ''}</span>`)}${v.p.some(p => p[1] >= v.v.length + v.off) ? html`<span class="cell ghost" data-key="end"><b>end</b></span>` : ''}</div>
      ${v.idx === false ? '' : html`<div class="row idx" aria-hidden="true">${Array.from({ length: v.off }, () => html`<i></i>`)}${v.v.map((_, i) => html`<i>${i + v.idx}</i>`)}</div>`}</div></div>`;
  };
  D.bars = (v, ctx) => {
    const n = v.v.length, top = Math.max(1, ...v.v.map(x => Math.abs(x))), f = v.fill, slot = {}, rows = ctx.stack[v.key] || 0;
    return html`<div class="v" data-key="${v.key}">${label(v)}<div class="bars${n > 9 ? ' sm' : ''}" style="--n:${n}"><div class="plot">
      ${f ? html`<span class="fill" data-key="fill" style="left:${((f[3] ? f[0] : f[0] + 0.5) * 100 / n).toFixed(2)}%;right:${((f[3] ? n - 1 - f[1] : n - f[1] - 0.5) * 100 / n).toFixed(2)}%;height:${(f[2] * 100 / top).toFixed(2)}%"></span>` : ''}
      ${v.v.map((x, i) => html`<span class="bar${st(v.s[i])}" data-key="b${i}"><i style="height:${(Math.abs(x) * 100 / top).toFixed(2)}%"><b>${x}</b></i></span>`)}</div>
      <div class="row idx" aria-hidden="true">${v.v.map((_, i) => html`<i>${i}</i>`)}</div>
      ${rows ? html`<div class="ptrs under" style="height:${rows * 1.25}rem">${v.p.map(([name, i]) => { const k = slot[i] = (slot[i] || 0) + 1; return html`<span class="ptr" data-key="${name}" style="left:${over(name, i, n)};top:${(k - 1) * 1.2}rem">${name}</span>`; })}</div>` : ''}</div></div>`;
  };
  D.map = v => html`<div class="v" data-key="${v.key}">${label(v)}<div class="chips">${v.v.length ? v.v.map(([k, x]) => html`<span class="kv${k === v.hit ? ' s-win' : k === v.add ? ' s-now' : ''}" data-key="k${k}"><b>${k}</b><i aria-label="maps to">→</i>${show(x)}</span>`) : html`<span class="none">empty</span>`}</div></div>`;
  D.line = v => html`<div class="v" data-key="${v.key}">${label(v)}<div class="chips ${v.kind}">${v.kind === 'queue' && v.v.length ? html`<em>front</em>` : ''}${v.v.length ? v.v.map((x, i) => html`<span class="chip${st(v.s[i])}">${show(x)}</span>`) : html`<span class="none">empty</span>`}${v.kind === 'stack' && v.v.length ? html`<em>top</em>` : ''}</div></div>`;
  D.graph = v => {
    const at = new Map(v.nodes.map(n => [n.id, n])), both = new Set(v.edges.map(e => e.a + '>' + e.b)), f = x => Math.round(x * 10) / 10, half = n => n.wide ? Math.max(v.r, 7 + String(n.text).length * 4.1) : v.r, W = v.w;
    const edge = e => {
      const a = at.get(e.a), b = at.get(e.b); if (!a || !b) return ''; let d, mx, my;
      if (a === b) { d = `M${f(a.x + 9)} ${f(a.y - v.r + 2)}C${f(a.x + 40)} ${f(a.y - 58)} ${f(a.x - 40)} ${f(a.y - 58)} ${f(a.x - 9)} ${f(a.y - v.r)}`; mx = a.x; my = a.y - 50; }
      else {
        const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len, s = e.dir ? v.r : 0, t = e.dir ? v.r + 5 : 0, x1 = a.x + ux * s, y1 = a.y + uy * s, x2 = b.x - ux * t, y2 = b.y - uy * t; mx = (x1 + x2) / 2; my = (y1 + y2) / 2;
        const bend = both.has(e.b + '>' + e.a) ? 13 : 0; if (bend) { mx += -uy * bend; my += ux * bend; d = `M${f(x1)} ${f(y1)}Q${f(mx - uy * bend)} ${f(my + ux * bend)} ${f(x2)} ${f(y2)}`; } else d = `M${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}`;
      }
      return html`<g class="edge${st(e.s)}" data-key="e${e.a}-${e.b}"><path d="${d}" style="d:path('${d}')"${e.dir ? raw(` marker-end="url(#arrow${e.s ? '-' + e.s : ''})"`) : ''}/>${e.text ? html`<text x="${f(mx)}" y="${f(my + 4.5)}">${e.text}</text>` : ''}</g>`;
    };
    return html`<div class="v graph" data-key="${v.key}">${label(v)}<div class="scroll"><svg viewBox="0 0 ${W} ${f(v.h)}" style="min-width:${Math.min(W, 560)}px;max-width:${Math.round(W * 1.3)}px" role="img" aria-label="Diagram of this step"><g>${v.edges.map(edge)}</g><g>${v.nodes.map(n => html`<g class="node${st(n.s)}${n.ring ? ' ring' : ''}" data-key="n${n.id}" style="transform:translate(${f(n.x)}px,${f(n.y)}px)">${n.wide ? html`<rect x="${f(-half(n))}" y="${-v.r + 3}" width="${f(half(n) * 2)}" height="${v.r * 2 - 6}" rx="${v.r - 3}"/>` : html`<circle r="${v.r}"/>`}<text class="t" y="5">${n.text}</text>${n.sub ? html`<text class="sub" y="${v.r + 14}">${n.sub}</text>` : ''}${n.tag ? html`<text class="tag" y="${-v.r - 7}">${n.tag}</text>` : ''}</g>`)}</g></svg></div></div>`;
  };
  D.table = (v, ctx) => html`<div class="v" data-key="${v.key}">${label(v)}<div class="scroll"><table class="grid${v.small ? ' small' : ''}${v.tap ? ' tap' : ''}">${v.cols ? html`<thead><tr>${v.rows ? html`<td></td>` : ''}${v.cols.map(c => html`<th scope="col">${c}</th>`)}</tr></thead>` : ''}<tbody>${v.v.map((r, i) => html`<tr>${v.rows ? html`<th scope="row">${v.rows[i]}</th>` : ''}${r.map((x, j) => { const wall = v.wall && v.wall[i][j]; return html`<td class="${wall ? 'wall' : ''}${st(v.s[i][j])}">${v.tap ? html`<button type="button" data-r="tap" data-key="${v.tap}" data-at="${i},${j}" aria-label="${wall ? 'Remove the wall at' : 'Build a wall at'} row ${i}, column ${j}">${show(x)}</button>` : show(x)}</td>`; })}</tr>`)}</tbody></table></div></div>`;
  D.bits = v => html`<div class="v" data-key="bits"><div class="scroll"><table class="grid bits"><tbody>${v.rows.map(r => html`<tr class="${r.s ? 's-' + r.s : ''}"><th scope="row">${r.label} = ${r.v}</th>${[...r.v.toString(2).padStart(v.width, '0')].map(b => html`<td class="${b === '1' ? 'on' : ''}">${b}</td>`)}</tr>`)}</tbody></table></div></div>`;
  /** Bars on a common axis. A label stands inside its bar if it fits, else next to it, and it never covers a neighbour. */
  D.ranges = (v, ctx) => {
    const span = v.hi - v.lo || 1, x = a => ((a - v.lo) * 100 / span).toFixed(2), named = v.rows.some(r => r.label), lane = Math.max(140, (ctx.room || 560) - 16 - (named ? 64 : 0)), px = a => (a - v.lo) * lane / span, tall = v.rows.some(r => r.v.some(e => String(e.text).includes('\n')));
    const bar = r => { let used = 0; return r.v.map((e, k) => {
      const lines = String(e.text).split('\n'), need = Math.max(...lines.map(t => t.length)) * 7.5 + 5, from = px(e.a), to = px(e.b), next = Math.min(lane, ...r.v.filter(o => o !== e && o.a >= e.b).map(o => px(o.a))), last = Math.max(used, 0, ...r.v.filter(o => o !== e && o.b <= e.a).map(o => px(o.b)));
      const place = need <= to - from ? '' : to + 6 + need <= next ? ' out' : from - 6 - need >= last ? ' out left' : ' bare'; used = Math.max(used, place === ' out' ? to + 6 + need : to);
      return html`<span class="span${st(e.s)}${place}" data-key="s${k}" style="left:${x(e.a)}%;width:${Math.max((e.b - e.a) * 100 / span, 0.8).toFixed(2)}%"><b>${lines[0]}${lines[1] === undefined ? '' : html`<br>${lines[1]}`}</b></span>`;
    }); };
    const ticks = v.ticks || Array.from(new Set(v.rows.flatMap(r => r.v.flatMap(e => [e.a, e.b])))).sort((a, b) => a - b), size = t => String(t).length * 7.9, far = (a, b) => px(b) - px(a) >= (size(a) + size(b)) / 2 + 5, shown = [];
    ticks.forEach((t, i) => { if (i === ticks.length - 1) while (shown.length && !far(shown[shown.length - 1], t)) shown.pop(); if (!shown.length || far(shown[shown.length - 1], t)) shown.push(t); });
    return html`<div class="v ranges${named ? ' named' : ''}${tall ? ' tall' : ''}" data-key="ranges">${v.rows.map((r, i) => html`<div class="track" data-key="r${i}"><span class="name">${r.label}</span><div class="lane">${bar(r)}</div></div>`)}${shown.length ? html`<div class="track axis" aria-hidden="true"><span class="name"></span><div class="lane">${shown.map(t => html`<i style="left:${x(t)}%">${t}</i>`)}</div></div>` : ''}</div>`;
  };
  D.race = v => { const top = 13, w = l => (Math.min(l, top) * 100 / top).toFixed(2); return html`<div class="v race" data-key="race"><p class="big">n = ${v.n.toLocaleString('en-US')}</p><div class="lanes"><span class="limit" style="left:calc(4.6rem + (100% - 4.6rem - 5.6rem) * ${(v.limit / top).toFixed(4)})"><b>1 second</b></span>${v.rows.map(r => html`<div class="lane-row${r.ok ? '' : ' over'}" data-key="${r.name}"><span class="name">${U.pow(r.name)}</span><span class="tr"><i style="width:${w(Math.max(r.log, 0.12))}%"></i></span><span class="time">${r.time}</span><span class="steps">${r.steps} steps</span></div>`)}</div></div>`; };
  DR.drawViews = (views, ctx) => html`${views.map(v => D[v.t](v, ctx || { stack: {} }))}`;

  /* ---------- the player ---------- */
  const WORDS = { now: 'looking at', ok: 'done', win: 'answer', cmp: 'compared', dim: 'ruled out', bad: 'problem' }, SPEEDS = [[1700, 'Slow'], [950, 'Normal'], [420, 'Fast']];
  const scalar = x => x === null || typeof x !== 'object', py = v => typeof v === 'number' && Math.abs(v) === Infinity ? (v < 0 ? '-inf' : 'inf') : DR.python(v);
  const players = new Set();
  /** Put a dry run into an element. The element belongs to the player from then on (give it data-keep). */
  DR.mountRun = (root, id, left) => {
    if (root._run) { if (root._run.id === id) return root._run; root._run.stop(); }
    const s = DR.scenes[id], keys = Object.keys(s.in), P = { id, input: null, frames: [], i: 0, error: '', timer: 0, speed: 1, predict: false, q: null, score: [0, 0], told: '', texts: {}, open: false };
    const fix = x => s.fix ? s.fix(x) : x;
    const load = input => {
      const r = DR.play(s, fix(input)); P.input = input; P.frames = r.frames; P.i = 0; P.q = null; P.told = ''; P.stack = {}; P.used = new Set();
      for (const f of r.frames) for (const v of f.views) { if (v.p) { const c = {}; let m = 0; for (const p of v.p) m = Math.max(m, c[p[1]] = (c[p[1]] || 0) + 1); P.stack[v.key] = Math.max(P.stack[v.key] || 0, m); } const add = x => { if (typeof x === 'string' && x) P.used.add(x); }; if (Array.isArray(v.s)) v.s.flat().forEach(add); if (v.nodes) v.nodes.forEach(n => add(n.s)); if (v.t === 'ranges') v.rows.forEach(q => q.v.forEach(e => add(e.s))); if (v.t === 'bits') v.rows.forEach(q => add(q.s)); if (v.t === 'map' && v.hit !== null) add('win'); }
      for (const k of keys) P.texts[k] = DR.kinds[s.in[k][1]].show(input[k]); P.error = ''; P.fit = true;
    };
    const base = () => fix(DR.sceneInput(s));
    const read = () => { const x = {}; for (const k of keys) { const el = root.querySelector(`[data-in="${k}"]`), text = el ? el.value : P.texts[k]; P.texts[k] = text; x[k] = DR.kinds[s.in[k][1]].parse(text, s.in[k][3] || {}); } return x; };
    const quizzable = () => { const next = P.frames[P.i + 1]; if (!next || !s.ask) return null; for (const name of s.ask) if (name in next.vars && scalar(next.vars[name])) { let old; for (let k = P.i; k >= 0 && old === undefined; k--) if (name in P.frames[k].vars) old = P.frames[k].vars[name]; if (old !== next.vars[name]) { const cur = P.frames[P.i].vars, given = Object.entries(next.vars).filter(([n, v]) => n !== name && !s.ask.includes(n) && scalar(v) && cur[n] !== v); return { name, want: next.vars[name], given, line: next.line }; } } return null; };
    const stop = () => { clearTimeout(P.timer); P.timer = 0; };
    const go = i => { P.i = Math.max(0, Math.min(P.frames.length - 1, i)); P.q = null; draw(); };
    const next = () => { if (P.i >= P.frames.length - 1) return; if (P.predict && !P.q) { const q = quizzable(); if (q) { P.q = q; P.told = ''; draw(); const el = root.querySelector('[data-in="guess"]'); if (el) el.focus({ preventScroll: true }); return; } } P.told = ''; go(P.i + 1); };
    const tick = () => { P.timer = setTimeout(() => { if (!document.contains(root)) return stop(); if (P.i >= P.frames.length - 1) { stop(); draw(); return; } go(P.i + 1); if (P.i < P.frames.length - 1) tick(); else { stop(); draw(); } }, SPEEDS[P.speed][0]); };
    const answer = given => { const q = P.q; if (!q) return; const text = (given || '').trim(), norm = x => String(x).trim().replace(/^['"]|['"]$/g, '').replace(/^\+/, '').toLowerCase(), right = norm(text) === norm(py(q.want)); if (given !== null) { if (!text) return; P.score[1]++; if (right) P.score[0]++; } P.told = right ? html`<span class="told yes">${icon('check', 18)} Right, <code>${q.name}</code> is ${py(q.want)}.</span>` : html`<span class="told no">Not ${text}: <code>${q.name}</code> is ${py(q.want)}.</span>`; if (given === null) P.told = html`<span class="told"><code>${q.name}</code> is ${py(q.want)}.</span>`; const told = P.told; go(P.i + 1); P.told = told; draw(); const el = root.querySelector('[data-r="next"]'); if (el) el.focus({ preventScroll: true }); };

    const field = k => { const d = s.in[k], num = d[1] === 'int', wide = /^(edges|arrows|roads|spans|ops|matrix|floor|words|tree)$/.test(d[1]); return html`<label class="${num ? 'num' : wide ? 'wide' : ''}"><span>${d[0]}</span><input data-in="${k}" value="${P.texts[k]}" autocomplete="off" autocapitalize="off" spellcheck="false" ${num ? raw('inputmode="numeric"') : ''}></label>`; };
    const same = x => JSON.stringify(fix(JSON.parse(JSON.stringify(x)))) === JSON.stringify(P.input);
    const view = () => {
      const f = P.frames[P.i], prev = P.frames[P.i - 1], end = P.i === P.frames.length - 1, line = P.q ? P.q.line : f.line, words = Object.keys(WORDS).filter(k => P.used.has(k) && (!s.legend || s.legend[k])).map(k => [k, s.legend && s.legend[k] || WORDS[k]]), vars = Object.entries(f.vars).filter(e => scalar(e[1]));
      return html`<div class="run-head"><h3>${s.title}</h3><p>${U.rich(s.watch)}</p></div>
      ${keys.length ? html`<form class="run-in" data-r="form">${keys.map(field)}<button type="submit" class="btn small">Run it</button>${s.try ? html`<div class="tries" role="group" aria-label="Examples"><button type="button" class="pill${same(DR.sceneInput(s)) ? ' on' : ''}" data-r="try" data-i="-1">Example</button>${s.try.map((t, i) => html`<button type="button" class="pill${same({ ...DR.sceneInput(s), ...t[1] }) ? ' on' : ''}" data-r="try" data-i="${i}">${t[0]}</button>`)}</div>` : ''}${P.error ? html`<p class="err" role="alert">${P.error}</p>` : ''}</form>` : ''}
      <div class="run-body${s.code ? '' : ' solo'}"><div class="left"><div class="stage"><div class="views" style="min-height:${P.minH || 0}px">${DR.drawViews(f.views, P)}</div>${words.length > 1 ? html`<ul class="legend">${words.map(([k, w]) => html`<li><i class="s-${k}"></i>${w}</li>`)}</ul>` : ''}</div>
      <div class="say" aria-live="polite" style="min-height:${P.predict ? Math.max(P.sayH || 0, P.askH || 0) : P.sayH || 0}px">${P.q ? html`<form class="guess" data-r="guess"><p><strong>Your turn.</strong> The marked line runs next${P.q.given.length ? html`, with ${P.q.given.map(([n, v], i) => html`${i ? ', ' : ''}<code>${n}</code> = ${py(v)}`)}` : ''}. What is <code>${P.q.name}</code> after it?</p><div><input data-in="guess" aria-label="Your answer" autocomplete="off" autocapitalize="off" spellcheck="false"><button class="btn small" type="submit">Check</button><button class="btn quiet small" type="button" data-r="reveal">Show me</button></div></form>` : html`<p>${P.told ? html`${P.told} ` : ''}${U.rich(f.say)}</p>`}</div></div>
      <div class="run-bar"><button type="button" class="tool" data-r="first" aria-label="Back to the start" ${P.i ? '' : raw('disabled')}>${icon('restart')}</button><button type="button" class="tool" data-r="prev" aria-label="One step back" ${P.i ? '' : raw('disabled')}>${icon('prev')}</button><button type="button" class="tool main" data-r="play" aria-label="${P.timer ? 'Pause' : 'Play'}" ${P.predict ? raw('disabled') : ''}>${icon(P.timer ? 'pause' : 'play')}</button><button type="button" class="tool" data-r="next" aria-label="One step on" ${end ? raw('disabled') : ''}>${icon('next')}</button>
      <input class="scrub" type="range" min="0" max="${P.frames.length - 1}" value="${P.i}" data-in="scrub" aria-label="Step" style="--p:${(P.i * 100 / Math.max(1, P.frames.length - 1)).toFixed(1)}%"><span class="count">${P.i + 1} of ${P.frames.length}</span>
      ${P.predict ? '' : html`<button type="button" class="pill" data-r="speed" aria-label="Speed: ${SPEEDS[P.speed][1]}">${SPEEDS[P.speed][1]}</button>`}${s.ask ? html`<button type="button" class="pill${P.predict ? ' on' : ''}" data-r="predict" aria-pressed="${String(P.predict)}">Predict${P.predict && P.score[1] ? ` ${P.score[0]} of ${P.score[1]}` : ''}</button>` : ''}</div>
      ${s.code ? html`<div class="src">${U.code(s.code.join('\n'), i => i === line ? P.q ? 'on ask' : 'on' : '')}<dl class="vars">${vars.map(([n, v]) => html`<div data-key="${n}" class="${prev && prev.vars[n] !== v ? 'new' : ''}"><dt>${n}</dt><dd>${py(v)}</dd></div>`)}</dl></div>` : ''}</div>`;
    };
    /** Reserve the height of the tallest step and of the longest explanation, so that the buttons do not move while stepping. */
    const measure = () => {
      const box = root.querySelector('.views'); if (!box || !root.offsetWidth) return; const probe = document.createElement('div'); probe.className = 'views probe'; probe.style.width = box.clientWidth + 'px'; box.parentNode.appendChild(probe);
      const n = P.frames.length, hop = Math.max(1, Math.ceil(n / 48)); let h = 0; for (let i = 0; i < n; i += hop) { probe.innerHTML = U.flat(DR.drawViews(P.frames[i].views, P)); h = Math.max(h, Math.ceil(probe.getBoundingClientRect().height)); } probe.innerHTML = U.flat(DR.drawViews(P.frames[n - 1].views, P)); h = Math.max(h, Math.ceil(probe.getBoundingClientRect().height)); probe.remove(); P.minH = h; box.style.minHeight = h + 'px'; P.width = box.clientWidth;
      const say = root.querySelector('.say'), line = document.createElement('div'); line.className = 'say probe'; line.style.width = say.clientWidth + 'px'; say.parentNode.appendChild(line); let t = 0; const tall = markup => { line.innerHTML = U.flat(markup); return Math.ceil(line.getBoundingClientRect().height); };
      for (const f of P.frames) t = Math.max(t, tall(html`<p>${U.rich(f.say)}</p>`)); P.sayH = t; P.askH = s.ask ? t + 28 + Math.max(tall(html`<p><strong>Your turn.</strong> The marked line runs next, with <code>abcdef</code> = 12, <code>abcdef</code> = 12. What is <code>abcdef</code> after it?</p>`) + 54 - t, 0) : 0; line.remove(); say.style.minHeight = (P.predict ? Math.max(P.sayH, P.askH) : P.sayH) + 'px';
    };
    const draw = () => { U.morph(root, view()); const area = root.querySelector('.views'); if (area && area.clientWidth && area.clientWidth !== P.room) { P.room = area.clientWidth; U.morph(root, view()); } if (P.fit) { P.fit = false; measure(); } else { const box = root.querySelector('.views'); if (box && P.width && Math.abs(box.clientWidth - P.width) > 2) measure(); } };
    const run = input => { stop(); try { load(input); } catch (e) { P.error = e.message; } draw(); };
    root.addEventListener('click', e => {
      const b = e.target.closest('[data-r]'); if (!b || b.tagName === 'FORM') return; const a = b.dataset.r;
      if (a === 'next') { stop(); next(); } else if (a === 'prev') { stop(); P.told = ''; go(P.i - 1); } else if (a === 'first') { stop(); P.told = ''; go(0); }
      else if (a === 'play') { if (P.timer) stop(); else { if (P.i === P.frames.length - 1) P.i = 0; else P.i++; P.told = ''; tick(); } draw(); }
      else if (a === 'speed') { P.speed = (P.speed + 1) % 3; if (P.timer) { stop(); tick(); } draw(); } else if (a === 'predict') { stop(); P.predict = !P.predict; P.score = [0, 0]; P.q = null; P.told = ''; if (P.predict && P.i === P.frames.length - 1) P.i = 0; draw(); }
      else if (a === 'reveal') answer(null); else if (a === 'try') { const i = +b.dataset.i; run({ ...DR.sceneInput(s), ...(i < 0 ? {} : JSON.parse(JSON.stringify(s.try[i][1]))) }); }
      else if (a === 'tap') { const k = b.dataset.key, [r, c] = b.dataset.at.split(',').map(Number), g = P.input[k].slice(); if (!r && !c) return; g[r] = g[r].slice(0, c) + (g[r][c] === '#' ? '.' : '#') + g[r].slice(c + 1); run({ ...P.input, [k]: g }); }
    });
    root.addEventListener('submit', e => { e.preventDefault(); if (e.target.dataset.r === 'guess') answer(root.querySelector('[data-in="guess"]').value); else { let x; try { x = read(); } catch (err) { P.error = err.message; draw(); return; } run(x); } });
    root.addEventListener('input', e => { if (e.target.dataset.in === 'scrub') { stop(); P.told = ''; go(+e.target.value); } });
    root.addEventListener('keydown', e => { if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return; if (e.key === 'ArrowRight') { e.preventDefault(); stop(); next(); } else if (e.key === 'ArrowLeft') { e.preventDefault(); stop(); go(P.i - 1); } });
    P.stop = stop; P.redraw = draw; P.root = root; root._run = P; players.add(P); root.classList.add('run'); load(base());
    if (left) try { load(left.input); P.i = Math.max(0, Math.min(P.frames.length - 1, left.i)); } catch (e) { load(base()); }   // back at the step where it was left
    draw(); return P;
  };
  let wait = 0; if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('resize', () => { clearTimeout(wait); wait = setTimeout(() => { for (const p of players) if (document.contains(p.root)) p.redraw(); else { p.stop(); players.delete(p); } }, 150); });
})(globalThis.DR);
