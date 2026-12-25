/*
 * The night city. Every topic is a building and every problem is one of its windows. Solving a problem lights its window,
 * and the light cools down as the memory of it fades. The moon fills up with today's progress.
 */
(function (DR) {
  'use strict';
  const E = DR.engine, { html, raw, esc } = DR.ui, C = DR.city = {};

  /* ---------- light: how well a solved problem is remembered ---------- */
  const STOPS = [[0x3b, 0x4f, 0xd8], [0x4f, 0xc1, 0xc6], [0xf7, 0xe4, 0x63]], STEPS = 7;
  const hex = c => '#' + c.map(x => Math.round(x).toString(16).padStart(2, '0')).join('');
  const mix = t => { const k = t < 0.5 ? 0 : 1, f = t < 0.5 ? t * 2 : t * 2 - 1; return hex(STOPS[k].map((a, i) => a + (STOPS[k + 1][i] - a) * f)); };
  C.SCALE = Array.from({ length: STEPS }, (_, i) => mix(i / (STEPS - 1)));
  /** 0 (almost forgotten) to 6 (fresh). */
  C.step = r => Math.round(Math.min(1, Math.max(0, (r - 0.55) / 0.42)) * (STEPS - 1));
  C.glow = r => C.SCALE[C.step(r)];
  C.word = r => r >= 0.93 ? 'fresh' : r >= 0.85 ? 'still good' : r >= 0.7 ? 'fading' : 'almost forgotten';

  /* ---------- the moon ---------- */
  /** The lit part of a moon of radius r, f from 0 to 1. */
  C.phase = (f, r) => { f = Math.min(1, Math.max(0, f)); if (f >= 0.995) return `M0 ${-r}A${r} ${r} 0 0 1 0 ${r}A${r} ${r} 0 0 1 0 ${-r}Z`; if (f <= 0.005) return ''; const x = +(r * Math.abs(1 - 2 * f)).toFixed(2); return `M0 ${-r}A${r} ${r} 0 0 1 0 ${r}A${x} ${r} 0 0 ${f < 0.5 ? 0 : 1} 0 ${-r}Z`; };
  C.moon = (f, size, title) => html`<svg class="moon" viewBox="-12 -12 24 24" width="${size}" height="${size}" ${title ? html`role="img" aria-label="${title}"` : raw('aria-hidden="true"')}><circle r="10" class="dark"/><path d="${C.phase(f, 10)}" class="lit"/></svg>`;

  /* ---------- buildings ---------- */
  const rnd = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }, r1 = x => Math.round(x * 10) / 10;
  let order; C.order = () => order = order || [...new Set(E.allUnits().map(u => u.topic))];
  const roof = (kind, x, y, w) => {
    const m = r1(x + w / 2);
    if (kind === 1) return `M${r1(x)} ${y}h${w}v2h${-w}zM${m} ${y}v-19h1.600v19z`;
    if (kind === 2) return `M${r1(x)} ${y}L${r1(x + w)} ${y - 13}V${y}z`;
    if (kind === 3) return `M${r1(x + w * 0.18)} ${y}a${r1(w * 0.32)} ${r1(Math.min(15, w * 0.3))} 0 0 1 ${r1(w * 0.64)} 0z`;
    if (kind === 4) return `M${r1(x + w * 0.2)} ${y}v-8h${r1(w * 0.6)}v8zM${r1(x + w * 0.36)} ${y - 8}v-7h${r1(w * 0.28)}v7z`;
    if (kind === 5) return `M${r1(x + w * 0.6)} ${y}v-6h1.500v-6h${r1(w * 0.2)}v6h1.500v6z`;
    return `M${r1(x - 1.5)} ${y}v-3.500h${r1(w + 3)}v3.500z`;
  };
  const WW = 8, WH = 10, PX = 13, PY = 16;
  /** Windows of one building as a few paths: dark ones together, lit ones by brightness. */
  const windows = (items, st, day, x, y, cols, fresh) => {
    const by = {}; let one = '';
    items.forEach((p, i) => { const c = st.p[p.s], px = r1(x + 7.5 + (i % cols) * PX), py = r1(y + 9 + Math.floor(i / cols) * PY); if (c && c.S && p.s === fresh) { one = `<rect class="fresh" x="${px}" y="${py}" width="${WW}" height="${WH}" fill="${C.glow(1)}"/>`; return; } const k = c && c.S ? C.step(E.recallOn(c, day)) : 'off'; by[k] = (by[k] || '') + `M${px} ${py}h${WW}v${WH}h-${WW}z`; });
    return Object.entries(by).map(([k, d]) => k === 'off' ? `<path class="off" d="${d}"/>` : `<path d="${d}" fill="${C.SCALE[k]}"/>`).join('') + one;
  };
  /** The same windows, all lit: the city as it will be. Most of them fresh, a few on their way to the next revision. */
  const lights = (b, x, y, how, wait) => {
    const by = {}; b.s.items.forEach((p, i) => { const z = rnd(b.i * 31 + i * 7 + 3), k = z < 0.06 ? 1 : z < 0.15 ? 3 : z < 0.4 ? 5 : 6; by[k] = (by[k] || '') + `M${r1(x + 7.5 + (i % b.cols) * PX)} ${r1(y + 9 + Math.floor(i / b.cols) * PY)}h${WW}v${WH}h-${WW}z`; });
    return `<g class="lights ${how}" style="animation-delay:${wait}ms"><path d="M${x} ${y}h${b.w}v1.800h${-b.w}z" fill="${C.SCALE[6]}"/>${Object.entries(by).map(([k, d]) => `<path d="${d}" fill="${C.SCALE[k]}"/>`).join('')}</g>`;
  };
  /**
   * The whole skyline as SVG, at least `w` wide. `show` puts all lights 'on' for a preview, or lets them go 'out' once. Topics of the plan are lit buildings in path order, later levels stand in the haze.
   * Returns { svg, width, at, flag } where `at` maps a topic to the middle of its building, and `flag` is the top of the flag on the current one.
   */
  C.draw = (st, cfg, day, o) => {
    const H = o.h || 250, sea = o.sea === undefined ? 34 : o.sea, base = H - sea, stats = E.topicStats(st, cfg, day), all = C.order(), at = {}, list = [];
    all.forEach((t, i) => { const s = stats.get(t); if (!s || !s.items.length) return; const front = i % 2 === 0, n = s.items.length, cols = Math.max(3, Math.min(front ? 7 : 5, Math.ceil(Math.sqrt(n * (front ? 1.7 : 0.95))))), rows = Math.ceil(n / cols); list.push({ t, i, s, front, cols, rows, w: cols * PX + 10 }); });
    const F = list.filter(b => b.front), B = list.filter(b => !b.front); for (const b of F) b.h = Math.max(b.rows * PY + 13, 40) + Math.round(rnd(b.i) * 12); const low = Math.max(56, ...F.map(b => b.h)); for (const b of B) b.h = low + 5 + b.rows * PY + 10 + Math.round(rnd(b.i) * 16);
    const sum = v => v.reduce((a, b) => a + b.w, 0), tight = Math.max(sum(F) + F.length * 5, sum(B) + B.length * 9) + 20, roomy = Math.max(sum(F) + F.length * 17, sum(B) + B.length * 26) + 30, later = all.length - list.length;
    const zone = later ? Math.min(roomy, Math.max(tight, o.w * (1 - Math.min(0.55, later * 0.02)))) : Math.max(tight, o.w), W = Math.ceil(Math.max(o.w, zone + (later ? Math.min(later, 12) * 22 : 0)));
    const place = (v, pad) => { const gap = (zone - pad * 2 - sum(v)) / Math.max(1, v.length); let x = pad + gap / 2; for (const b of v) { b.x = r1(x); x += b.w + gap; } }; place(F, 6); place(B, 14);
    const far = []; for (let x = -10, i = 0; x < W; i++) { const w = 22 + rnd(i + 90) * 34, h = 46 + rnd(i + 40) * 74; far.push(`M${r1(x)} ${base}v${r1(-h)}h${r1(w)}V${base}z`); x += w * (0.8 + rnd(i + 7) * 0.5); }
    const haze = []; if (W > zone) for (let x = zone + 2, i = 0; x < W + 20; i++) { const w = 38 + rnd(i + 200) * 30, h = 62 + rnd(i + 260) * 128, y = base - h; haze.push(`M${r1(x)} ${base}V${r1(y)}h${r1(w)}V${base}z` + roof(Math.floor(rnd(i + 300) * 6), x, r1(y), r1(w))); x += w * (0.72 + rnd(i + 330) * 0.42); }
    const building = b => {
      const y = base - b.h, x = b.x, s = b.s, here = b.t === o.here, L = E.lesson(b.t), card = st.t[b.t], learnt = card && card.S, mem = s.solved ? s.recall / s.solved : 0; at[b.t] = x + b.w / 2;
      return `<g class="b${b.front ? ' front' : ''}${here ? ' here' : ''}" data-topic="${b.t}" data-tip="${esc(L.name)}|${o.show === 'on' ? DR.ui.plural(s.total, 'problem') : `${s.solved} of ${s.total} solved${s.solved ? ', ' + C.word(mem) : ''}${learnt ? '' : '|Lesson not done yet'}`}"><path class="body" d="M${x} ${base}V${y}h${b.w}V${base}z${roof(b.i % 6, x, y, b.w)}"/><path class="edge" d="M${r1(x + b.w - 1.5)} ${y + 1}h1.500V${base}h-1.500z"/>${learnt ? `<path class="lamp" d="M${x} ${y}h${b.w}v1.800h${-b.w}z" fill="${C.glow(E.recallOn(card, day))}"/>` : ''}${windows(s.items, st, day, x, y, b.cols, o.fresh)}${o.show ? lights(b, x, y, o.show, Math.round(150 + x * 850 / W + rnd(b.i + 500) * 280)) : ''}</g>`;
    };
    const here = list.find(b => b.t === o.here), id = o.id || 'city'; let flag = H;
    const beacon = here ? (() => { const x = r1(here.x + here.w / 2), top = base - here.h - (here.i % 6 === 1 ? 21 : 17), name = E.lesson(here.t).name, k = o.k || 1; flag = top - 13 - 25 * k; const half = (name.length * 3.9 + 16) * k, cx = Math.min(W - half - 4, Math.max(half + 4, x)); return `<g class="beacon"><path d="M${x} ${top + 4}V${top - 14}"/><circle cx="${x}" cy="${top + 4}" r="${r1(3.5 * k)}"/><rect x="${r1(cx - half)}" y="${r1(top - 13 - 25 * k)}" width="${r1(half * 2)}" height="${r1(25 * k)}" rx="${r1(12.5 * k)}"/><text x="${r1(cx)}" y="${r1(top - 13 - 7.8 * k)}" style="font-size:${r1(14 * k)}px">${esc(name)}</text></g>`; })() : '';
    const solved = [...stats.values()].reduce((a, s) => a + s.solved, 0), total = [...stats.values()].reduce((a, s) => a + s.total, 0);
    const svg = `<svg class="city" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img"${o.show === 'on' ? ` data-key="goal-${cfg.goal}"` : ''} aria-label="${o.show === 'on' ? `Your city with all ${total} problems of this level solved: every window is lit.` : `Your city: ${solved} of ${total} windows are lit, one for each solved problem.`}"><defs><linearGradient id="${id}-f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><mask id="${id}-m" maskUnits="userSpaceOnUse" x="0" y="${base}" width="${W}" height="${sea}"><rect x="0" y="${base}" width="${W}" height="${sea}" fill="url(#${id}-f)"/></mask></defs><path class="far" d="${far.join('')}"/><path class="haze" d="${haze.join('')}"/><g id="${id}-g">${B.map(building).join('')}${F.map(building).join('')}</g>${sea ? `<rect class="sea" x="-20" y="${base}" width="${W + 40}" height="${sea}"/><g mask="url(#${id}-m)" class="mirror" aria-hidden="true"><use href="#${id}-g" transform="translate(0 ${r1(base * 1.3)}) scale(1 -.3)"/></g><path class="shore" d="M-20 ${base}h${W + 40}"/>` : ''}${beacon}</svg>`;
    return { svg: raw(svg.replace(/(\.\d)00\b/g, '$1')), width: W, at, flag };
  };

  /** Stars and the big moon, drawn behind the city and fixed while the city scrolls. */
  C.sky = (share, full, title) => {
    const stars = Array.from({ length: 64 }, (_, i) => `<circle cx="${r1(rnd(i + 1) * 100)}%" cy="${r1(rnd(i + 70) * 62)}%" r="${r1(0.5 + rnd(i + 140) * 0.9)}" ${i % 5 === 0 ? `class="tw" style="animation-delay:${r1(rnd(i) * 6)}s"` : ''} opacity="${r1(0.3 + rnd(i + 9) * 0.6)}"/>`).join('');
    return raw(`<svg class="sky" aria-hidden="true"><g fill="#dfe6ff">${stars}</g></svg><svg class="big-moon${full ? ' full' : ''}" viewBox="-60 -60 120 120" ${title === '' ? 'aria-hidden="true"' : `role="img" aria-label="Today is ${Math.round(share * 100)} percent done"`}><defs><radialGradient id="halo"><stop offset=".55" stop-color="#cdd8ff" stop-opacity="${r1(0.12 + share * 0.3)}"/><stop offset="1" stop-color="#cdd8ff" stop-opacity="0"/></radialGradient></defs><circle r="58" fill="url(#halo)"/><circle r="33" class="dark"/><path d="${C.phase(share, 33)}" class="lit"/><g class="marks" clip-path="url(#moon-clip)"><clipPath id="moon-clip"><path d="${C.phase(share, 33) || 'M0 0'}"/></clipPath><circle cx="9" cy="-11" r="6.500"/><circle cx="17" cy="8" r="4"/><circle cx="3" cy="14" r="5"/><circle cx="-13" cy="-3" r="5.500"/><circle cx="-8" cy="17" r="3"/></g></svg>`.replace(/(\.\d)00\b/g, '$1'));
  };

  /** One topic as a large building whose windows are links to its problems. */
  C.tower = (topic, items, st, day) => {
    const n = items.length; if (!n) return ''; const cols = n <= 6 ? 3 : n <= 12 ? 4 : n <= 20 ? 5 : 6, rows = Math.ceil(n / cols), ww = 24, wh = 28, px = 36, py = 40, w = cols * px + 20, h = rows * py + 24, card = st.t[topic], i = C.order().indexOf(topic), W = w + 40, H = h + 52, x = 20, y = 28;
    const cell = (p, k) => { const c = st.p[p.s], lit = c && c.S, r = lit ? E.recallOn(c, day) : 0; return `<a href="#p-${p.s}" data-tip="${esc(p.t)}|${DR.ui.DIFF[p.d]}${lit ? ', ' + C.word(r) : ', not solved yet'}" aria-label="${esc(p.t)}, ${lit ? 'solved' : 'not solved yet'}"><rect x="${x + 16 + (k % cols) * px}" y="${y + 16 + Math.floor(k / cols) * py}" width="${ww}" height="${wh}" rx="2" ${lit ? `fill="${C.glow(r)}" class="lit"` : 'class="off"'}/></a>`; };
    return raw(`<svg class="tower" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="group" aria-label="One window for each problem"><path class="body" d="M${x} ${y + h}V${y}h${w}v${h}z${roof(i % 6, x, y, w)}"/><path class="edge" d="M${x + w - 2} ${y}h2v${h}h-2z"/>${card && card.S ? `<path d="M${x} ${y}h${w}v3h${-w}z" fill="${C.glow(E.recallOn(card, day))}"/>` : ''}${items.map(cell).join('')}<path class="shore" d="M0 ${y + h}h${W}"/></svg>`.replace(/(\.\d)00\b/g, '$1'));
  };
  /** One unit of the path as a small building, standing on a common ground line. */
  C.block = (items, st, day, topic) => { const n = items.length, cols = n <= 4 ? 2 : n <= 9 ? 3 : 4, rows = Math.ceil(n / cols), w = cols * 11 + 9, h = rows * 13 + 9, x = r1((64 - w) / 2), y = 76 - h; return raw(`<svg class="block" viewBox="0 0 64 78" width="64" height="78" aria-hidden="true"><path class="body" d="M${x} 76V${y}h${w}v${h}z${h < 60 ? roof(C.order().indexOf(topic) % 6, x, y, w) : ''}"/>${items.map((p, i) => { const c = st.p[p.s], k = c && c.S; return `<rect x="${r1(x + 6.5 + (i % cols) * 11)}" y="${y + 7 + Math.floor(i / cols) * 13}" width="7" height="9" ${k ? `fill="${C.glow(E.recallOn(c, day))}"` : 'class="off"'}/>`; }).join('')}<path class="shore" d="M0 76.5h64"/></svg>`.replace(/(\.\d)00\b/g, '$1')); };
  /** A small building for messages, with one window just lit. */
  C.mini = (topic, st, day, slug) => { const items = DR.problems.filter(p => p.k === topic && (p.s === slug || p.l <= (st.cfg ? st.cfg.goal : 4))), k = Math.max(0, items.findIndex(p => p.s === slug)), from = Math.max(0, Math.min(items.length - 9, k - 4)), v = items.slice(from, from + 9); return raw(`<svg class="mini" viewBox="0 0 40 46" width="40" height="46" aria-hidden="true"><path class="body" d="M3 46V6h34v40z"/>${v.map((p, i) => { const c = st.p[p.s], lit = c && c.S; return `<rect x="${8 + (i % 3) * 9}" y="${11 + Math.floor(i / 3) * 11}" width="6" height="7.500" ${lit ? `fill="${C.glow(E.recallOn(c, day))}"` : 'class="off"'}${p.s === slug ? ' data-new="1"' : ''}/>`; }).join('')}</svg>`.replace(/(\.\d)00\b/g, '$1')); };
  /** A row of little windows, one per problem. */
  C.strip = (items, st, day) => html`<span class="strip" aria-hidden="true">${items.map(p => { const c = st.p[p.s]; return raw(c && c.S ? `<i style="background:${C.glow(E.recallOn(c, day))}"></i>` : c && c.skip ? '<i class="skip"></i>' : '<i></i>'); })}</span>`;
  C.legend = () => html`<div class="glow-key"><span>Almost forgotten</span><i style="background:linear-gradient(90deg,${C.SCALE.join(',')})"></i><span>Fresh</span></div>`;
})(globalThis.DR);
