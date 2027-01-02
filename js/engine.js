/*
 * The study engine: dates, the memory model, the path and the daily plan.
 * Pure functions on plain data, no page access, so tests/engine.mjs can run all of it in Node.
 *
 * State:  { cfg, p: {slug: card}, t: {topic: card}, d: {'YYYY-MM-DD': day}, n: {slug: note} }
 * Card:   { S, D, last, due, reps, lapses, first, log: [{d, g, m}] }   S stability in days, D difficulty 1-10
 * Day:    { entries: [{id, kind, g, m, e, prev, at}], goal: {n, m}, off, min, extra, stop, not: [keys] }
 */
(function (DR) {
  'use strict';
  const E = DR.engine = {};

  /* ---------- dates: 'YYYY-MM-DD' outside, whole day numbers inside ---------- */
  const pad = n => (n < 10 ? '0' : '') + n;
  const numCache = new Map();
  E.num = s => {
    let n = numCache.get(s);
    if (n === undefined) { const [y, m, d] = s.split('-'); n = Date.UTC(+y, m - 1, +d) / 864e5; numCache.set(s, n); }
    return n;
  };
  E.str = n => { const d = new Date(n * 864e5); return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()); };
  E.add = (s, k) => E.str(E.num(s) + k);
  E.diff = (a, b) => E.num(b) - E.num(a);
  E.dow = n => ((n + 4) % 7 + 7) % 7;                                   // 0 = Sunday
  E.ROLL = 3;                                                          // a study day ends at 3 in the morning
  E.today = (now = new Date()) => {
    const d = new Date(now.getTime());
    if (d.getHours() < E.ROLL) d.setDate(d.getDate() - 1);
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  };

  /* ---------- memory model: FSRS-5 with its published default weights ---------- */
  const W = [0.40255, 1.18385, 3.173, 15.69105, 7.1949, 0.5345, 1.4604, 0.0046, 1.54575, 0.1192, 1.01925, 1.9395, 0.11, 0.29605, 2.2698, 0.2315, 2.9898, 0.51655, 0.6621];
  const FACTOR = 19 / 81, DECAY = -0.5, clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
  const initD = g => W[4] - Math.exp(W[5] * (g - 1)) + 1;
  /** Chance of still being able to solve it after `t` days. */
  E.recall = (t, S) => Math.pow(1 + FACTOR * Math.max(0, t) / S, DECAY);
  /** One review. `t` is the number of days since the last one. Ratings: 1 couldn't, 2 needed help, 3 solved, 4 easy. */
  E.step = (card, g, t) => {
    if (!card || !card.S) return { S: Math.max(0.1, W[g - 1]), D: clamp(initD(g), 1, 10) };
    const { S, D } = card, R = E.recall(t, S);
    let s;
    if (t < 1) s = S * Math.exp(W[17] * (g - 3 + W[18]));
    else if (g === 1) s = Math.min(S, W[11] * Math.pow(D, -W[12]) * (Math.pow(S + 1, W[13]) - 1) * Math.exp(W[14] * (1 - R)));
    else s = S * (1 + Math.exp(W[8]) * (11 - D) * Math.pow(S, -W[9]) * (Math.exp(W[10] * (1 - R)) - 1) * (g === 2 ? W[15] : 1) * (g === 4 ? W[16] : 1));
    const drift = D - W[6] * (g - 3) * (10 - D) / 9;
    return { S: Math.max(0.1, s), D: clamp(W[7] * initD(4) + (1 - W[7]) * drift, 1, 10) };
  };
  E.MAX_GAP = 180;
  E.LOADS = { light: { keep: 0.85, share: 0.4 }, normal: { keep: 0.9, share: 0.5 }, strong: { keep: 0.93, share: 0.6 } };
  const load = cfg => E.LOADS[cfg && cfg.load] || E.LOADS.normal;
  const rawGap = (S, keep) => clamp(Math.round(S / FACTOR * (Math.pow(keep, 1 / DECAY) - 1)), 1, E.MAX_GAP);
  /** Days until the next review for each of the four ratings, always rising from left to right. */
  E.gaps = (card, t, cfg) => {
    const out = []; let low = 0;
    for (let g = 1; g <= 4; g++) { low = Math.min(E.MAX_GAP, Math.max(rawGap(E.step(card, g, t).S, load(cfg).keep), g === 1 ? 1 : low + 1)); out.push(low); }
    out[0] = Math.min(out[0], 2);                                      // a failed problem always comes back soon
    return out;
  };
  /** Apply a rating on a day. Returns a new card, the old one is untouched. */
  E.rate = (card, g, day, cfg, minutes) => {
    const old = card || {}, t = old.last ? Math.max(0, E.diff(old.last, day)) : 0, next = E.step(old, g, t);
    const entry = { d: day, g }; if (minutes) entry.m = Math.round(minutes);
    return Object.assign({}, old, {
      S: +next.S.toFixed(4), D: +next.D.toFixed(4), last: day, due: E.add(day, E.gaps(old, t, cfg)[g - 1]),
      reps: (old.reps || 0) + 1, lapses: (old.lapses || 0) + (g === 1 && old.S ? 1 : 0),
      first: old.first || day, log: (old.log || []).concat(entry).slice(-40)
    });
  };
  E.recallOn = (card, day) => card && card.S ? E.recall(E.diff(card.last, day), card.S) : 0;

  /* ---------- the path ---------- */
  E.LEVELS = [null,
    { name: 'Foundations', what: 'Every core data structure and pattern, from zero. Enough for online tests and first interviews.' },
    { name: 'Interview ready', what: 'Graphs, heaps, backtracking, tries and dynamic programming, with the classics that every interview list has. The level most software interviews ask for.' },
    { name: 'Top product companies', what: 'Harder variations and advanced topics, for the most selective interviews.' },
    { name: 'Contest level', what: 'Segment trees, bitmask DP and number theory, for competitive programming.' }
  ];
  E.ORDER = [null,
    'bigo arrays hashing strings two-pointers sliding-window prefix-sums sorting binary-search stacks-queues linked-lists recursion trees bst bits greedy',
    'arrays matrix two-pointers sliding-window hashing strings prefix-sums binary-search monotonic-stack stacks-queues linked-lists backtracking trees bst heaps tries greedy intervals graphs topological-sort dp-1d dp-grid knapsack dp-strings bits math sorting recursion design',
    'sliding-window monotonic-stack tries union-find binary-search heaps shortest-paths graphs topological-sort dp-states dp-1d dp-grid knapsack dp-strings dp-intervals dp-trees trees bst backtracking greedy intervals stacks-queues linked-lists arrays prefix-sums two-pointers sorting strings spanning-trees string-matching game-theory math design bits matrix recursion',
    'range-queries dp-bitmask binary-lifting number-theory graphs shortest-paths union-find spanning-trees topological-sort tries string-matching dp-1d dp-grid knapsack dp-strings dp-states dp-intervals dp-trees heaps monotonic-stack intervals sliding-window prefix-sums binary-search stacks-queues backtracking greedy bits trees design game-theory'
  ].map(x => x && x.split(' '));

  let units;                                                           // [{id, topic, level, round, first, items}]
  E.allUnits = () => {
    if (units) return units;
    const by = new Map(); for (const p of DR.problems) { const k = p.k + '@' + p.l; by.has(k) ? by.get(k).push(p) : by.set(k, [p]); }
    const seen = new Map(); units = [];
    for (let level = 1; level <= 4; level++) for (const topic of E.ORDER[level]) {
      const id = topic + '@' + level, items = by.get(id); if (!items) continue;
      const round = (seen.get(topic) || 0) + 1; seen.set(topic, round);
      units.push({ id, topic, level, round, first: round === 1, items });
    }
    return units;
  };
  E.skipped = (unit, cfg) => { const own = cfg.skip && cfg.skip[unit.id]; return own === undefined || own === null ? unit.level < (cfg.start || 1) : !!own; };
  /** Units up to the goal, with the problems that count for this plan. */
  E.path = cfg => E.allUnits().filter(u => u.level <= cfg.goal).map(u => ({ id: u.id, topic: u.topic, level: u.level, round: u.round, first: u.first, skip: E.skipped(u, cfg), items: cfg.essentials ? u.items.filter(p => p.e) : u.items }));
  const lessonMap = new Map();
  E.lesson = id => { if (!lessonMap.size) for (const l of DR.lessons) lessonMap.set(l.id, l); return lessonMap.get(id); };
  const problemMap = new Map();
  E.problem = slug => { if (!problemMap.size) for (const p of DR.problems) problemMap.set(p.s, p); return problemMap.get(slug); };

  /* ---------- time estimates, adjusted to how long this person really takes ---------- */
  const NEW = [0, 20, 35, 55], AGAIN = [0, 8, 12, 18], SAY = [0, 4, 6, 9];
  /** Solved well at least twice, and the last time too: from now on a revision is saying the plan, not writing the code again. */
  E.sayOnly = card => { const l = card && card.log || []; return l.length > 1 && l[l.length - 1].g > 2 && l.filter(e => e.g > 2).length > 1; };
  E.pace = state => {
    const r = [];
    for (const s in state.p) { const p = E.problem(s), first = state.p[s].log && state.p[s].log[0]; if (p && first && first.m >= 2) r.push(first.m / NEW[p.d]); }
    if (r.length < 5) return 1;
    r.sort((a, b) => a - b); return clamp(r[r.length >> 1], 0.6, 1.6);
  };
  E.minutes = (kind, id, pace, say) => {
    if (kind === 'learn') return E.lesson(id).min;
    if (kind === 'recall') return 5;
    const d = E.problem(id).d; return kind === 'solve' ? Math.round(NEW[d] * (pace || 1) / 5) * 5 : (say ? SAY : AGAIN)[d];
  };

  /* ---------- the daily plan ---------- */
  E.defaults = () => ({ goal: 2, start: 1, minutes: [90, 60, 60, 60, 60, 60, 90], target: null, sprint: 7, essentials: false, auto: true, load: 'normal', skip: {}, time: '19:00', begun: null });
  /** Minutes for one day. `ease` makes a day shorter, unless its time was chosen by hand. */
  const budgetOn = (state, cfg, n, ease) => {
    const day = state.d[E.str(n)];
    if (day && day.off) return 0;
    const own = day && day.min != null, base = own ? day.min : cfg.minutes[E.dow(n)];
    return (own || !(ease < FULL) || base <= 15 ? base : Math.max(15, Math.round(base * ease / 5) * 5)) + (day && day.extra || 0);
  };

  /* ---------- the plan adjusts to what really gets done ---------- */
  const LOW = 0.35, FULL = 0.9, GROW = 0.15;
  const given = r => (r && r.entries || []).reduce((s, e) => s + Math.max(e.e || 0, e.m || 0), 0);
  /** The study days before `day`, oldest first: how much time was meant and how much was given. */
  E.past = (state, cfg, day, back = 28) => {
    const end = E.num(day), used = Object.keys(state.d).filter(k => (state.d[k].entries || []).length && k < day).sort()[0], from = [cfg.begun, used].filter(k => k && k < day).sort()[0], out = [];
    if (!from) return out;
    for (let n = Math.max(E.num(from), end - back); n < end; n++) {
      const key = E.str(n), r = state.d[key], own = !!(r && r.min != null), meant = r && r.off ? 0 : own ? r.min : cfg.minutes[E.dow(n)], did = given(r);
      out.push({ day: key, meant, did, own, off: !!(r && r.off), any: !!(r && r.entries && r.entries.length), full: did > 0 && !(r && r.stop) && E.dayShare(state, key) >= 1 });
    }
    return out;
  };
  /** After a break of four or more study days, revisions get most of the time for up to two weeks. Returns the last day of that, or 0. */
  E.catchUp = (state, cfg, day) => {
    let run = 0, until = 0; if (!cfg.auto || !Object.keys(state.d).some(k => k < day && (state.d[k].entries || []).length)) return 0;
    for (const d of E.past(state, cfg, day)) { if (d.any) run = 0; else if (d.meant && ++run >= BREAK) until = E.num(d.day) + 14; }
    return until;
  };
  /** The share of the study time that fits right now. One bad day changes little, several in a row a lot, and every finished day brings some of it back. */
  E.tempo = (state, cfg, day) => {
    let f = 1, bad = false; const first = cfg.auto && Object.keys(state.d).filter(k => (state.d[k].entries || []).length && k < day).sort()[0]; if (!first) return f;
    for (const d of E.past(state, cfg, day)) {
      if (d.day < first) continue;                                     // whoever has not started yet has not fallen behind
      if (!d.meant || d.own) continue;                                 // days off and days with a time chosen by hand say nothing
      if (d.full || d.did >= FULL * d.meant) { f = Math.min(1, f + GROW); bad = false; }
      else { const w = bad ? 0.35 : 0.1; f = Math.max(LOW, f * (1 - w) + w * Math.min(1, d.did / d.meant)); bad = true; }
    }
    return Math.round(f * 1000) / 1000;
  };
  /** Topics where at least two problems did not work out lately and are still open: { topic: day of the last one }. */
  E.stuck = (state, cfg, day) => {
    const n = {}, out = {}; if (!cfg.auto) return out;
    for (const s in state.p) {
      const c = state.p[s], l = c.log && c.log[c.log.length - 1], p = l && l.g === 1 && !c.skip && E.problem(s); if (!p || l.d >= day || E.diff(l.d, day) > 14) continue;
      const v = n[p.k] = n[p.k] || { n: 0, d: l.d }; v.n++; if (l.d > v.d) v.d = l.d;
    }
    for (const k in n) if (n[k].n > 1) out[k] = n[k].d;
    return out;
  };
  /** Harder new problems of a stuck topic wait a little, and its easier ones come first. */
  const slower = (queue, stuck) => {
    if (!Object.keys(stuck).length) return queue;
    const head = queue.slice(0, 14), held = head.filter(q => q.kind === 'solve' && stuck[E.problem(q.id).k] && E.problem(q.id).d > 1).sort((a, b) => E.problem(a.id).d - E.problem(b.id).d), go = head.filter(q => !held.includes(q));
    return go.slice(0, 4).concat(held, go.slice(4), queue.slice(14));
  };
  /** Everything not started yet, in path order. */
  E.queue = (state, cfg, pace) => {
    const q = [];
    for (const u of E.path(cfg)) {
      if (u.skip) continue;
      if (u.first && !(state.t[u.topic] && state.t[u.topic].first)) q.push({ kind: 'learn', id: u.topic, unit: u.id, m: E.minutes('learn', u.topic) });
      for (const p of u.items) { const c = state.p[p.s]; if (!c || !(c.first || c.skip)) q.push({ kind: 'solve', id: p.s, unit: u.id, m: E.minutes('solve', p.s, pace) }); }
    }
    return q;
  };
  /** Day by day from `from`, with as many mistakes as the memory model and MISS expect. Day `from` itself is planned from the same rules. */
  E.simulate = (state, cfg, from, opts = {}) => {
    const { keep, share } = load(cfg), pace = opts.pace || E.pace(state), scale = opts.scale || 1, stuck = opts.stuck || {}, not = new Set(opts.not || []); let ease = opts.ease || 1, heap = E.catchUp(state, cfg, from), slips = 0; const firsts = [0, 0, 0, 0];
    const start = E.num(from), maxDays = opts.maxDays || 1100, minDays = opts.minDays || 1;
    const stopNew = cfg.target ? E.num(cfg.target) - (cfg.sprint || 0) : Infinity;
    let queue = slower(E.queue(state, cfg, pace), stuck); if (opts.trim) queue = queue.filter(q => q.kind === 'learn' || E.problem(q.id).e).concat(queue.filter(q => q.kind !== 'learn' && !E.problem(q.id).e));
    const later1 = not.size ? queue.filter(q => not.has(E.key(q))) : []; if (later1.length) queue = queue.filter(q => !later1.includes(q));   // "not today"
    const buckets = new Map(), days = [], unitEnd = {}, levelEnd = {};
    let backlog = [], qi = 0, finish = queue.length + later1.length ? null : start - 1;
    const later = (c, n) => { const b = buckets.get(n); b ? b.push(c) : buckets.set(n, [c]); };
    const enter = (kind, id, card) => { const due = E.num(card.due), c = { kind, id, S: card.S, D: card.D, last: E.num(card.last), due, good: (card.log || []).filter(e => e.g > 2).length, m: E.minutes(kind, id, 0, E.sayOnly(card)) }; if (kind === 'recall' && stuck[id] && card.last <= stuck[id]) c.now = 1; due <= start || c.now ? backlog.push(c) : later(c, due); };
    for (const s in state.p) if (state.p[s].due && !state.p[s].skip && E.problem(s)) enter('revise', s, state.p[s]);
    for (const t in state.t) if (state.t[t].due && E.lesson(t)) enter('recall', t, state.t[t]);
    for (let n = start; n - start < maxDays; n++) {
      if (buckets.has(n)) { backlog = backlog.concat(buckets.get(n)); buckets.delete(n); }
      let budget = budgetOn(state, cfg, n, ease), wait = []; if (scale !== 1) budget = Math.round(budget * scale); if (budget > 0) ease = Math.min(1, ease + GROW);
      if (n === start && not.size) { wait = backlog.filter(c => not.has(E.key(c))); backlog = backlog.filter(c => !wait.includes(c)); }
      if (n === start + 1 && later1.length) queue.splice(qi, 0, ...later1);
      const items = [], open = n < stopNew && qi < queue.length; let used = 0;
      if (budget > 0) {
        if (backlog.length > 1) { for (const c of backlog) c.age = c.now ? 1e9 : (n - c.last) / c.S; backlog.sort((a, b) => b.age - a.age || a.due - b.due); }   // most faded first
        if (heap && (n > heap || backlog.reduce((s, c) => s + c.m, 0) <= PILE * budget * share)) heap = 0;
        const most = budget * (heap ? Math.max(share, 0.75) : share), cap = open ? Math.min(most, Math.max(budget / 4, budget + 10 - queue[qi].m)) : budget + 5, rest = [];   // after a break revisions get most of the day. A long new problem gets the room it needs
        for (const c of backlog) (items.length === 0 || used + c.m <= cap) ? (items.push(c), used += c.m) : rest.push(c);
        backlog = rest;
        let fresh = 0;
        while (n < stopNew && qi < queue.length) {
          const q = queue[qi];
          if (!(used + q.m <= budget + 10 || (fresh === 0 && used <= budget / 2))) break;
          items.push(q); used += q.m; fresh++; qi++;
          unitEnd[q.unit] = n; levelEnd[+q.unit.split('@')[1]] = n;
        }
        if (backlog.length) backlog = backlog.filter(c => used + c.m <= budget ? (items.push(c), used += c.m, false) : true);
        if (qi === queue.length && finish === null && !(n === start && later1.length)) finish = n;
      }
      if (wait.length) backlog = backlog.concat(wait);
      days.push({ n, budget, used, items: items.map(c => ({ kind: c.kind, id: c.id, m: c.m, unit: c.unit })) });
      for (const c of items) {                                         // book the next review. Some things go wrong, as often as the memory model and experience say
        const fresh = c.kind === 'solve' || c.kind === 'learn', d = c.kind === 'solve' ? E.problem(c.id).d : 0; let bad = false;
        if (fresh) { firsts[d] += MISS[d]; if (firsts[d] >= 1) { firsts[d]--; bad = true; } } else { slips += 1 - E.recall(n - c.last, c.S); if (slips >= 1) { slips--; bad = true; } }
        const card = E.step(fresh ? null : c, bad ? 1 : 3, fresh ? 0 : n - c.last), due = n + (bad ? 1 : Math.max(2, rawGap(card.S, keep))), good = (c.good || 0) + !bad;
        const kind = c.kind === 'solve' ? 'revise' : c.kind === 'learn' ? 'recall' : c.kind;
        later({ kind, id: c.id, S: card.S, D: card.D, last: n, due, good, m: E.minutes(kind, c.id, 0, good > 1 && !bad) }, due);
      }
      if (n - start + 1 >= minDays && (qi === queue.length && (n > start || !later1.length) || n >= stopNew)) break;
    }
    return { days, finish, left: queue.length - qi, total: queue.length, unitEnd, levelEnd, pace, rest: queue.slice(qi) };
  };
  const BREAK = 4, MISS = [0, 0.1, 0.25, 0.35];                        // MISS: how often a new problem does not work out at first, by difficulty
  const PILE = 4;                                                      // days of revision that count as a pile
  /** With a target date that not everything fits before, the essential problems come first. */
  let known = null;
  E.trim = (state, cfg, day, ease) => {
    if (!cfg.auto || !cfg.target || cfg.essentials) return false;
    if (known && known.p === state.p && known.t === state.t && known.cfg === cfg && known.day === day && known.ease === ease) return known.is;
    const is = E.simulate(state, cfg, day, { ease }).left > 0; known = { p: state.p, t: state.t, cfg, day, ease, is }; return is;
  };

  /** The state as it was when the day began, so today's plan does not move while you work through it. */
  E.dayStart = (state, day) => {
    const rec = state.d[day]; if (!rec || !rec.entries || !rec.entries.length) return state;
    const p = Object.assign({}, state.p), t = Object.assign({}, state.t);
    for (let i = rec.entries.length - 1; i >= 0; i--) {
      const e = rec.entries[i], box = e.kind === 'learn' || e.kind === 'recall' ? t : e.kind === 'solve' || e.kind === 'revise' ? p : null;
      if (box) { if (e.prev) box[e.id] = e.prev; else delete box[e.id]; }
    }
    return Object.assign({}, state, { p, t });
  };
  /** The document a task belongs to. The type matters: 'binary-search' is both a topic and a LeetCode problem. Drills and mock interviews have none. */
  E.key = x => (x.kind === 'learn' || x.kind === 'recall' ? 't~' : x.kind === 'drill' || x.kind === 'mock' ? 'x~' + x.kind + '~' : 'p~') + x.id;
  const RANK = { revise: 0, recall: 0, learn: 1, solve: 2 };
  /** Today's list: planned items with what is done, plus anything done beyond the plan. */
  E.todayPlan = (state, cfg, day) => {
    const rec = state.d[day] || {}, base = E.dayStart(state, day), ease = E.tempo(state, cfg, day), stuck = E.stuck(base, cfg, day), sim = E.simulate(base, cfg, day, { maxDays: 1, minDays: 1, pace: E.pace(base), ease, stuck, not: rec.not, trim: E.trim(base, cfg, day, ease) });
    const last = new Map(); for (const e of rec.entries || []) last.set(E.key(e), e);
    let items = sim.days[0].items.map((x, i) => ({ kind: x.kind, id: x.id, m: x.m, unit: x.unit, i, entry: last.get(E.key(x)) || null }));
    items.sort((a, b) => RANK[a.kind] - RANK[b.kind] || a.i - b.i);
    const moved = rec.stop ? items.filter(x => !x.entry) : []; if (rec.stop) items = items.filter(x => x.entry);   // stopped for today: the rest moves on
    const planned = new Set(items.map(E.key)), extra = [...last.values()].filter(e => !planned.has(E.key(e)));
    const doneMin = (rec.entries || []).reduce((s, e) => s + (e.m || e.e || 0), 0);
    return { day, items, extra, moved, stopped: !!rec.stop, ease, stuck, off: !!rec.off, budget: sim.days[0].budget, minutes: sim.days[0].used, done: items.filter(x => x.entry).length, doneMin, left: items.filter(x => !x.entry).reduce((s, x) => s + x.m, 0) };
  };
  /** From tomorrow on, starting from the state after today's work (what is still open today counts as done). */
  E.forecast = (state, cfg, day, opts) => {
    const today = E.todayPlan(state, cfg, day), p = Object.assign({}, state.p), t = Object.assign({}, state.t);
    for (const x of today.items) if (!x.entry) { const box = x.kind === 'learn' || x.kind === 'recall' ? t : p; box[x.id] = E.rate(box[x.id], 3, day, cfg); }
    const next = Object.assign({}, state, { p, t }), from = E.add(day, 1), ease = today.stopped ? today.ease : Math.min(1, today.ease + GROW);
    return Object.assign(E.simulate(next, cfg, from, Object.assign({ ease, stuck: E.stuck(next, cfg, from), trim: E.trim(next, cfg, from, ease) }, opts)), { today });
  };
  /**
   * What has changed since the last study day, for the note on the Today page:
   *   missed   study days in a row without any work        open   what was left over on the last study day
   *   was, now the day everything is finished, before and after   pile   minutes of revision that have piled up, and for how many days
   */
  E.news = (state, cfg, day) => {
    const base = E.dayStart(state, day), past = E.past(base, cfg, day), out = { missed: 0, open: [], last: null, was: null, now: null, pile: null }; if (!past.length) return out;
    let i = past.length - 1; while (i >= 0 && !past[i].any) { if (past[i].meant) out.missed++; i--; }
    const last = i >= 0 ? past[i].day : past[0].day, plan = E.todayPlan(base, cfg, last); out.last = last; out.none = i < 0;
    if (E.diff(last, day) <= 28) { out.open = plan.items.filter(x => !x.entry).concat(plan.moved); if (out.missed || out.open.length) { const f = c => E.simulate(c.s, cfg, c.d, { ease: 1 }).finish; out.was = E.forecast(base, cfg, last, { ease: 1 }).finish; out.now = f({ s: base, d: day }); } }
    let due = 0, n = 0; for (const s in base.p) { const c = base.p[s]; if (c.due && c.due <= day && !c.skip && E.problem(s)) { due += E.minutes('revise', s, 0, E.sayOnly(c)); n++; } } for (const t in base.t) if (base.t[t].due && base.t[t].due <= day && E.lesson(t)) { due += 5; n++; }
    const time = budgetOn(state, cfg, E.num(day), E.tempo(state, cfg, day)), part = Math.max(load(cfg).share, 0.75); const end = E.catchUp(base, cfg, day); if (end >= E.num(day) && time && due > PILE * time * load(cfg).share) out.pile = { n, days: Math.min(Math.ceil(due / (time * part)), end - E.num(day) + 1) };
    return out;
  };

  /** Does the goal fit before the target date? If not, what would make it fit? */
  E.fit = (state, cfg, day) => {
    const last = E.num(day), run = (c, scale) => E.forecast(state, c, day, { scale, pace: E.pace(state) });   // the same view of today as the calendar
    const free = Object.assign({}, cfg, { target: null }), plain = run(free, 1);
    const out = { finish: plain.finish, total: plain.total, ok: true, left: 0, trim: false };
    if (!cfg.target) return out;
    const stop = E.num(cfg.target) - (cfg.sprint || 0);
    out.ok = plain.finish !== null && plain.finish < stop; out.spare = plain.finish === null ? -Infinity : stop - 1 - plain.finish;
    if (out.ok) return out;
    const real = run(cfg, 1); out.left = real.left; out.trim = !!cfg.auto && !cfg.essentials; out.core = real.rest.filter(q => q.kind === 'learn' || E.problem(q.id).e).length;   // how many essential ones do not fit either
    if (stop > last) {
      let lo = 1, hi = 8; const works = s => run(cfg, s).left === 0;
      if (works(hi)) { for (let i = 0; i < 7; i++) { const mid = (lo + hi) / 2; works(mid) ? hi = mid : lo = mid; } out.scale = Math.ceil(hi * 20) / 20; }
      if (!cfg.essentials) out.essentialsLeft = run(Object.assign({}, cfg, { essentials: true }), 1).left;
      for (let g = cfg.goal - 1; g >= (cfg.start || 1); g--) if (run(Object.assign({}, cfg, { goal: g }), 1).left === 0) { out.goal = g; break; }
    }
    return out;
  };

  /* ---------- numbers for the progress page ---------- */
  E.streak = (state, day) => {
    const busy = n => { const r = state.d[E.str(n)]; return r && r.entries && r.entries.length > 0; }, off = n => { const r = state.d[E.str(n)]; return !!(r && r.off); };
    let n = E.num(day), run = 0; if (!busy(n)) n--;
    for (; busy(n) || off(n); n--) if (busy(n)) run++;
    let best = 0, cur = 0, prev = null;
    for (const k of Object.keys(state.d).sort()) { const m = E.num(k); if (prev !== null && m !== prev + 1) cur = 0; if (busy(m)) cur++; else if (!off(m)) cur = 0; best = Math.max(best, cur); prev = m; }
    return { now: run, best: Math.max(best, run) };
  };
  E.dayShare = (state, key) => { const r = state.d[key]; if (!r || !r.entries || !r.entries.length) return 0; const n = new Set(r.entries.map(E.key).filter(k => k[0] !== 'x')).size, goal = r.goal ? r.goal.n : n; return goal ? Math.min(1, n / goal) : 1; };
  E.topicStats = (state, cfg, day) => {
    const out = new Map();
    for (const u of E.path(cfg)) {
      const s = out.get(u.topic) || { topic: u.topic, total: 0, solved: 0, recall: 0, due: 0, tries: 0, clean: 0, minutes: 0, skip: true, items: [] };
      if (!u.skip) s.skip = false;
      for (const p of u.items) {
        const c = state.p[p.s]; s.total++; s.items.push(p); if (!c || !c.S) continue;
        s.solved++; s.recall += E.recallOn(c, day); if (c.due <= day) s.due++;
        for (const l of c.log || []) { s.tries++; if (l.g >= 3) s.clean++; s.minutes += l.m || 0; }
      }
      out.set(u.topic, s);
    }
    return out;
  };
  /* ---------- practice sessions: one fitting problem after the other ---------- */
  /** How hard a problem really is, from about 1 (easy) to 3 and more (hard). The contest rating says it better than the three words. */
  E.hard = p => p.r ? clamp((p.r - 900) / 400, 0.7, 3.8) : p.d;
  /** How safe somebody is in a topic, from 0 to 1: the last answers, newer ones counting more. Without any answer it is 0.5. */
  E.strength = (state, topic) => {
    const v = []; for (const s in state.p) { const c = state.p[s], p = c.log && c.log.length && E.problem(s); if (p && p.k === topic) for (const l of c.log.slice(-3)) v.push(l); }
    let sum = 0.5, n = 1, w = 1; for (const l of v.sort((a, b) => a.d < b.d ? 1 : a.d > b.d ? -1 : 0).slice(0, 10)) { sum += w * (l.g - 1) / 3; n += w; w *= 0.85; } return sum / n;
  };
  /**
   * The next problem of a session. o: { done: [{ s, g }], left: minutes, not: [slugs], tested(slug) }
   * Weak and fading problems come back first, mixed with new ones that are a step harder after a success and a step easier after a failure.
   * The same topic does not come twice in a row, except for an easier problem after one that failed.
   * Returns { s, kind, m, why, day, r, from }, where why is one of: weak, fading, easier, harder, weakest, new; or null.
   */
  E.nextDrill = (state, cfg, day, o) => {
    const done = o.done || [], used = new Set(done.map(x => x.s).concat(o.not || [])), last = done[done.length - 1], lastP = last && E.problem(last.s), failed = last && last.g === 1, pace = E.pace(state), left = o.left === undefined ? 60 : o.left;
    const units = E.path(cfg).filter(u => !u.skip), learned = new Set(Object.keys(state.t).filter(t => state.t[t].S)); if (!learned.size) for (const u of units.slice(0, 3)) learned.add(u.topic);
    const seen = {}; for (const x of done) { const k = E.problem(x.s).k; seen[k] = (seen[k] || 0) + 1; }
    const power = {}, strong = t => power[t] === undefined ? power[t] = E.strength(state, t) : power[t], weakest = [...learned].filter(t => t !== 'bigo').sort((a, b) => strong(a) - strong(b))[0];
    const good = []; for (const s in state.p) { const c = state.p[s], l = c.log && c.log[c.log.length - 1], p = l && l.g > 2 && E.problem(s); if (p) good.push(E.hard(p)); } good.sort((a, b) => b - a);
    let aim = good.length > 2 ? good.slice(0, Math.max(3, good.length >> 2)).reduce((a, b, i, v) => a + b / v.length, 0) : 1; for (const x of done) aim += [0, -0.5, -0.15, 0.25, 0.45][x.g]; aim = clamp(aim, 0.8, cfg.goal + 0.8);
    let best = null, order = 0;
    for (const u of units) if (learned.has(u.topic)) for (const p of u.items) {
      const c = state.p[p.s], old = c && c.S, kind = old ? 'revise' : 'solve', m = E.minutes(kind, p.s, pace); order++; if (used.has(p.s) || c && c.skip || m > left + 5 || old && c.last >= day) continue;
      const l = old && c.log[c.log.length - 1], r = old ? E.recallOn(c, day) : 0, hard = E.hard(p), h = {}; let score;
      if (old && l.g < 3) { h.why = 'weak'; h.day = l.d; score = 4.2 - 0.4 * (l.g - 1) + (1 - r); }
      else if (old) { if (r > 0.93) continue; h.why = 'fading'; h.r = r; score = 1.6 + (1 - r) * 5; }
      else {
        score = 2.6 - Math.abs(hard - aim) * 1.3 + (1 - strong(u.topic)) * 1.2; h.why = u.topic === weakest && strong(u.topic) < 0.5 ? 'weakest' : 'new';
        if (last && last.g > 2 && hard > E.hard(lastP) + 0.2 && u.topic !== lastP.k) h.why = 'harder';
        if (failed && u.topic === lastP.k && hard < E.hard(lastP) - 0.15) { h.why = 'easier'; score += 3.2; }
      }
      if (lastP && u.topic === lastP.k && h.why !== 'easier') score -= 1.6; score -= 0.45 * (seen[u.topic] || 0) + order * 0.0004; if (o.tested && o.tested(p.s)) score += 0.5;
      if (last && last.kind === kind) score -= done.length > 1 && done[done.length - 2].kind === kind ? 3 : 0.4;   // at most two old or two new ones in a row
      if (!best || score > best.score) best = Object.assign(h, { s: p.s, kind, m, score, from: lastP ? lastP.s : null });
    }
    return best;
  };

  /** How many problems of the goal you could probably solve today. */
  E.readiness = (state, cfg, day) => {
    let total = 0, sum = 0, solved = 0;
    for (const u of E.path(cfg)) if (!u.skip) for (const p of u.items) { total++; const c = state.p[p.s]; if (c && c.S) { solved++; sum += E.recallOn(c, day); } }
    return { total, solved, sum, share: total ? sum / total : 0, recall: solved ? sum / solved : 0 };
  };

  /* ---------- calendar file ---------- */
  const esc = s => String(s).replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1');
  const fold = line => {                                               // at most 75 octets per line
    const out = []; let cur = '', size = 0;
    for (const ch of line) { const b = ch.codePointAt(0) < 128 ? 1 : ch.codePointAt(0) < 2048 ? 2 : ch.codePointAt(0) < 65536 ? 3 : 4; if (size + b > (out.length ? 74 : 75)) { out.push(cur); cur = ''; size = 0; } cur += ch; size += b; }
    out.push(cur); return out.join('\r\n ');
  };
  E.dayTitle = items => {
    const n = k => items.filter(x => k.includes(x.kind)).length, learn = items.filter(x => x.kind === 'learn').map(x => E.lesson(x.id).name), parts = [];
    if (learn.length) parts.push('Learn ' + learn.join(', '));
    if (n(['solve'])) parts.push(n(['solve']) + ' to solve');
    if (n(['revise', 'recall'])) parts.push(n(['revise', 'recall']) + ' to revise');
    return parts.join(' · ');
  };
  E.url = slug => 'https://leetcode.com/problems/' + slug + '/';
  E.ics = (days, cfg, stamp = new Date()) => {
    const [hh, mm] = (cfg.time || '19:00').split(':').map(Number), utc = stamp.toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
    const at = (n, minutes) => { const d = n + Math.floor(minutes / 1440), m = (minutes % 1440 + 1440) % 1440; return E.str(d).replace(/-/g, '') + 'T' + pad(Math.floor(m / 60)) + pad(m % 60) + '00'; };
    const out = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Skyline//DSA prep//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:DSA prep'];
    for (const d of days) {
      if (!d.items.length) continue;
      const text = d.items.map(x => x.kind === 'learn' ? 'Learn: ' + E.lesson(x.id).name : x.kind === 'recall' ? 'Recall: ' + E.lesson(x.id).name : (x.kind === 'solve' ? 'Solve: ' : 'Revise: ') + E.problem(x.id).t + '\n' + E.url(x.id)).join('\n');
      out.push('BEGIN:VEVENT', 'UID:' + E.str(d.n) + '@skyline-dsa', 'DTSTAMP:' + utc, 'DTSTART:' + at(d.n, hh * 60 + mm), 'DTEND:' + at(d.n, hh * 60 + mm + Math.max(15, d.used)),
        'SUMMARY:' + esc('DSA: ' + E.dayTitle(d.items)), 'DESCRIPTION:' + esc(text), 'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:-PT10M', 'DESCRIPTION:' + esc('DSA in 10 minutes'), 'END:VALARM', 'END:VEVENT');
    }
    out.push('END:VCALENDAR'); return out.map(fold).join('\r\n') + '\r\n';
  };
})(globalThis.DR = globalThis.DR || {});
