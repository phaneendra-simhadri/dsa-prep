/*
 * The study engine: dates, the memory model, the path and the daily plan.
 * Pure functions on plain data, no page access, so tests/engine.mjs can run all of it in Node.
 *
 * State:  { cfg, p: {slug: card}, t: {topic: card}, d: {'YYYY-MM-DD': day}, n: {slug: note} }
 * Card:   { S, D, last, due, reps, lapses, first, log: [{d, g, m}] }   S stability in days, D difficulty 1-10
 * Day:    { entries: [{id, kind, g, m, e, prev, at}], goal: {n, m}, off, min, extra }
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
    { name: 'Interview ready', what: 'Graphs, heaps, backtracking and dynamic programming. The level most software interviews ask for.' },
    { name: 'Top product companies', what: 'Harder variations and advanced topics, for the most selective interviews.' },
    { name: 'Contest level', what: 'Segment trees, bitmask DP and number theory, for competitive programming.' }
  ];
  E.ORDER = [null,
    'bigo arrays hashing strings two-pointers sliding-window prefix-sums sorting binary-search stacks-queues linked-lists recursion trees bst bits greedy',
    'arrays matrix two-pointers sliding-window hashing strings prefix-sums binary-search monotonic-stack stacks-queues linked-lists backtracking trees bst heaps greedy intervals graphs topological-sort dp-1d dp-grid knapsack dp-strings bits math sorting recursion design',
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
  const NEW = [0, 20, 35, 55], AGAIN = [0, 8, 12, 18];
  E.pace = state => {
    const r = [];
    for (const s in state.p) { const p = E.problem(s), first = state.p[s].log && state.p[s].log[0]; if (p && first && first.m >= 2) r.push(first.m / NEW[p.d]); }
    if (r.length < 5) return 1;
    r.sort((a, b) => a - b); return clamp(r[r.length >> 1], 0.6, 1.6);
  };
  E.minutes = (kind, id, pace) => {
    if (kind === 'learn') return E.lesson(id).min;
    if (kind === 'recall') return 5;
    const d = E.problem(id).d; return kind === 'solve' ? Math.round(NEW[d] * (pace || 1) / 5) * 5 : AGAIN[d];
  };

  /* ---------- the daily plan ---------- */
  E.defaults = () => ({ goal: 2, start: 1, minutes: [90, 60, 60, 60, 60, 60, 90], target: null, sprint: 7, essentials: false, load: 'normal', skip: {}, time: '19:00', begun: null });
  const budgetOn = (state, cfg, n) => {
    const day = state.d[E.str(n)];
    if (day && day.off) return 0;
    const base = day && day.min != null ? day.min : cfg.minutes[E.dow(n)];
    return base + (day && day.extra || 0);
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
  /** Day by day from `from`, assuming revisions go well. Day `from` itself is planned from the same rules. */
  E.simulate = (state, cfg, from, opts = {}) => {
    const { keep, share } = load(cfg), pace = opts.pace || E.pace(state), scale = opts.scale || 1;
    const start = E.num(from), maxDays = opts.maxDays || 1100, minDays = opts.minDays || 1;
    const stopNew = cfg.target ? E.num(cfg.target) - (cfg.sprint || 0) : Infinity;
    const queue = E.queue(state, cfg, pace), buckets = new Map(), days = [], unitEnd = {}, levelEnd = {};
    let backlog = [], qi = 0, finish = queue.length ? null : start - 1;
    const later = (c, n) => { const b = buckets.get(n); b ? b.push(c) : buckets.set(n, [c]); };
    const enter = (kind, id, card) => { const due = E.num(card.due), c = { kind, id, S: card.S, D: card.D, last: E.num(card.last), due, m: E.minutes(kind, id) }; due <= start ? backlog.push(c) : later(c, due); };
    for (const s in state.p) if (state.p[s].due && !state.p[s].skip && E.problem(s)) enter('revise', s, state.p[s]);
    for (const t in state.t) if (state.t[t].due && E.lesson(t)) enter('recall', t, state.t[t]);
    for (let n = start; n - start < maxDays; n++) {
      if (buckets.has(n)) { backlog = backlog.concat(buckets.get(n)); buckets.delete(n); }
      let budget = budgetOn(state, cfg, n); if (scale !== 1) budget = Math.round(budget * scale);
      const items = [], open = n < stopNew && qi < queue.length; let used = 0;
      if (budget > 0) {
        if (backlog.length > 1) { for (const c of backlog) c.age = (n - c.last) / c.S; backlog.sort((a, b) => b.age - a.age || a.due - b.due); }   // most faded first
        const cap = open ? budget * share : budget + 5, rest = [];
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
        if (qi === queue.length && finish === null) finish = n;
      }
      days.push({ n, budget, used, items: items.map(c => ({ kind: c.kind, id: c.id, m: c.m, unit: c.unit })) });
      for (const c of items) {                                         // assume it went well, and book the next review
        const card = c.kind === 'solve' || c.kind === 'learn' ? E.step(null, 3, 0) : E.step(c, 3, n - c.last), due = n + Math.max(2, rawGap(card.S, keep));
        const kind = c.kind === 'solve' ? 'revise' : c.kind === 'learn' ? 'recall' : c.kind;
        later({ kind, id: c.id, S: card.S, D: card.D, last: n, due, m: E.minutes(kind, c.id) }, due);
      }
      if (n - start + 1 >= minDays && (qi === queue.length || n >= stopNew)) break;
    }
    return { days, finish, left: queue.length - qi, total: queue.length, unitEnd, levelEnd, pace };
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
    const base = E.dayStart(state, day), sim = E.simulate(base, cfg, day, { maxDays: 1, minDays: 1, pace: E.pace(base) });
    const rec = state.d[day] || {}, last = new Map(); for (const e of rec.entries || []) last.set(E.key(e), e);
    const items = sim.days[0].items.map((x, i) => ({ kind: x.kind, id: x.id, m: x.m, unit: x.unit, i, entry: last.get(E.key(x)) || null }));
    items.sort((a, b) => RANK[a.kind] - RANK[b.kind] || a.i - b.i);
    const planned = new Set(items.map(E.key)), extra = [...last.values()].filter(e => !planned.has(E.key(e)));
    const doneMin = (rec.entries || []).reduce((s, e) => s + (e.m || e.e || 0), 0);
    return { day, items, extra, off: !!rec.off, budget: sim.days[0].budget, minutes: sim.days[0].used, done: items.filter(x => x.entry).length, doneMin, left: items.filter(x => !x.entry).reduce((s, x) => s + x.m, 0) };
  };
  /** From tomorrow on, starting from the state after today's work (what is still open today counts as done). */
  E.forecast = (state, cfg, day, opts) => {
    const today = E.todayPlan(state, cfg, day), p = Object.assign({}, state.p), t = Object.assign({}, state.t);
    for (const x of today.items) if (!x.entry) { const box = x.kind === 'learn' || x.kind === 'recall' ? t : p; box[x.id] = E.rate(box[x.id], 3, day, cfg); }
    return Object.assign(E.simulate(Object.assign({}, state, { p, t }), cfg, E.add(day, 1), opts), { today });
  };

  /** Does the goal fit before the target date? If not, what would make it fit? */
  E.fit = (state, cfg, day) => {
    const last = E.num(day), run = (c, scale) => E.forecast(state, c, day, { scale, pace: E.pace(state) });   // the same view of today as the calendar
    const free = Object.assign({}, cfg, { target: null }), plain = run(free, 1);
    const out = { finish: plain.finish, total: plain.total, ok: true, left: 0 };
    if (!cfg.target) return out;
    const stop = E.num(cfg.target) - (cfg.sprint || 0);
    out.ok = plain.finish !== null && plain.finish < stop; out.spare = plain.finish === null ? -Infinity : stop - 1 - plain.finish;
    if (out.ok) return out;
    out.left = run(cfg, 1).left;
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
