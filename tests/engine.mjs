/* Checks for js/engine.js.   node tests/engine.mjs */
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import assert from 'node:assert/strict';
const require = createRequire(import.meta.url), js = path.join(path.dirname(fileURLToPath(import.meta.url)), '../js');
for (const f of ['lessons-1', 'lessons-2', 'lessons-3', 'lessons-4', 'lessons-5', 'lessons-6', 'lessons-7', 'problems', 'bugs', 'engine']) require(path.join(js, f + '.js'));
const E = globalThis.DR.engine, blank = () => ({ p: {}, t: {}, d: {}, n: {} });
let n = 0; const test = (name, f) => { const t = performance.now(); f(); n++; const ms = performance.now() - t; if (ms > 400) console.log(`  slow: ${name} ${ms.toFixed(0)} ms`); };
const close = (a, b, eps = 5e-5) => assert.ok(Math.abs(a - b) <= eps, `${a} is not ${b}`);

test('dates', () => {
  assert.equal(E.add('2026-12-31', 1), '2027-01-01'); assert.equal(E.add('2028-02-28', 1), '2028-02-29');
  assert.equal(E.diff('2026-03-01', '2027-03-01'), 365); assert.equal(E.dow(E.num('2026-12-24')), 4);
  assert.equal(E.today(new Date(2026, 11, 24, 2, 59)), '2026-12-23'); assert.equal(E.today(new Date(2026, 11, 24, 3, 0)), '2026-12-24');
  for (let k = 0; k < 800; k++) { const s = E.add('2026-01-01', k), [y, m, d] = s.split('-').map(Number); assert.equal(new Date(y, m - 1, d).getDay(), E.dow(E.num(s))); }
});
test('memory model matches the published FSRS-5 test vector', () => {
  // the reference scheduler leaves stability alone on the third review, a same-day one in its review state
  let c = null; const gaps = [0, 0, 0, 1, 3, 8, 21]; [1, 3, 3, 3, 3, 3, 3].forEach((g, i) => { const next = E.step(c, g, gaps[i]); if (i === 2) next.S = c.S; c = next; });
  close(c.S, 48.4848, 1e-3); close(c.D, 7.0866, 1e-3); close(E.recall(10, 10), 0.9, 1e-12);
});
test('ratings', () => {
  assert.deepEqual(E.gaps(null, 0, {}), [1, 2, 3, 16]);
  let c = E.rate(null, 3, '2026-12-24', {}, 22.4);
  assert.equal(c.due, '2026-12-27'); assert.deepEqual(c.log, [{ d: '2026-12-24', g: 3, m: 22 }]);
  for (let k = 0; k < 400; k++) {
    const t = 1 + (k * 7) % 60, before = JSON.stringify(c), g = E.gaps(c, t, { load: ['light', 'normal', 'strong'][k % 3] });
    assert.ok(g[0] <= 2 && g[0] < g[1] && g[1] < g[2] && g[2] < g[3] || g[3] === E.MAX_GAP, g.join());
    const next = E.rate(c, 1 + (k * 5 + (k >> 2)) % 4, E.add(c.last, t), {}); assert.equal(JSON.stringify(c), before); c = next;
    assert.ok(c.S >= 0.1 && c.D >= 1 && c.D <= 10 && c.due > c.last);
  }
});
test('the path covers every problem and lesson exactly once', () => {
  const u = E.path({ goal: 4 }), all = u.flatMap(x => x.items.map(p => p.s)); assert.equal(all.length, 569); assert.equal(new Set(all).size, 569);
  assert.equal(u.filter(x => x.first).length, 42); assert.equal(new Set(u.map(x => x.id)).size, u.length);
  assert.equal(E.path({ goal: 4, essentials: true }).flatMap(x => x.items).length, 324);
  assert.ok(E.path({ goal: 3, start: 2 }).every(x => x.skip === (x.level < 2))); assert.ok(!E.path({ goal: 1, start: 2, skip: { 'arrays@1': 0 } }).find(x => x.id === 'arrays@1').skip);
});
const day0 = '2026-12-24';
test('simulation: every new item is planned once, within the time budget', () => {
  for (const goal of [1, 2, 3, 4]) for (const minutes of [[60, 60, 60, 60, 60, 60, 60], [0, 45, 45, 45, 45, 45, 180], [120, 30, 30, 30, 30, 30, 0]]) {
    const cfg = { ...E.defaults(), goal, minutes }, r = E.simulate(blank(), cfg, day0), seen = new Set(), q = E.queue(blank(), cfg);
    assert.equal(r.left, 0); assert.notEqual(r.finish, null);
    for (const d of r.days) {
      if (!d.budget) assert.equal(d.items.length, 0);
      const fresh = d.items.filter(x => x.kind === 'solve' || x.kind === 'learn');
      assert.ok(d.used <= d.budget + 10 || fresh.length <= 1, `day over budget: ${d.used} of ${d.budget}`);
      const ids = d.items.map(E.key); assert.equal(new Set(ids).size, ids.length);
      for (const x of fresh) { assert.ok(!seen.has(x.kind + x.id)); seen.add(x.kind + x.id); }
    }
    assert.equal(seen.size, q.length); assert.deepEqual([...seen], q.map(x => x.kind + x.id));
  }
});
test('backlog after a break is capped while there is new material, and nothing is lost', () => {
  const s = blank(), cfg = { ...E.defaults(), goal: 2 };
  for (const p of E.path(cfg).slice(0, 4).flatMap(u => u.items)) s.p[p.s] = E.rate(null, 3, '2026-11-01', cfg);
  s.d['2026-11-01'] = { entries: [{ id: 'two-sum', kind: 'solve', g: 3, e: 20, prev: null, at: 1 }] };
  const due = Object.keys(s.p).length, r = E.simulate(s, cfg, day0), first = r.days[0];
  const revise = d => d.items.filter(x => x.kind === 'revise').reduce((a, x) => a + x.m, 0), old = E.simulate(s, { ...cfg, auto: false }, day0).days[0];
  assert.ok(old.items.some(x => x.kind === 'learn' || x.kind === 'solve')); assert.ok(revise(old) <= 40);
  assert.ok(revise(first) > revise(old) && revise(first) <= first.budget, 'a pile gets more of the day'); assert.ok(r.days.slice(0, 12).some(d => d.items.some(x => x.kind === 'learn' || x.kind === 'solve')), 'and new things go on soon');
  const seen = new Set(r.days.slice(0, 14).flatMap(d => d.items.filter(x => x.kind === 'revise').map(x => x.id))); assert.equal([...Object.keys(s.p)].filter(k => seen.has(k)).length, due);
});
/* what the app does when something is finished */
const log = (s, cfg, day, item, g, m) => {
  const box = item.kind === 'learn' || item.kind === 'recall' ? 't' : 'p', prev = s[box][item.id] || null;
  const rec = s.d[day] || { entries: [], goal: null }, plan = E.todayPlan(s, cfg, day);
  return { ...s, [box]: { ...s[box], [item.id]: E.rate(prev, g, day, cfg, m) }, d: { ...s.d, [day]: { ...rec, goal: rec.goal || { n: plan.items.length, m: plan.minutes }, entries: rec.entries.concat({ id: item.id, kind: item.kind, g, m, e: item.m, prev }) } } };
};
test("today's list stays put while it is worked through, in any order", () => {
  let s = blank(); const cfg = { ...E.defaults(), goal: 2, minutes: Array(7).fill(150) };
  for (let k = 0; k < 25; k++) {
    const day = E.add(day0, k), ids = E.todayPlan(s, cfg, day).items.map(x => x.kind + x.id); assert.ok(ids.length);
    const order = E.todayPlan(s, cfg, day).items.slice().sort((a, b) => (a.id.length * 7 + k) % 5 - (b.id.length * 7 + k) % 5);
    order.forEach((x, i) => { s = log(s, cfg, day, x, 1 + (i + k) % 4, 10 + i); const now = E.todayPlan(s, cfg, day); assert.deepEqual(now.items.map(y => y.kind + y.id), ids); assert.equal(now.done, i + 1); });
    assert.equal(E.dayShare(s, day), 1); const base = E.dayStart(s, day); assert.deepEqual(E.dayStart(base, E.add(day, 1)), base);
  }
  assert.equal(E.streak(s, E.add(day0, 24)).now, 25); assert.equal(E.streak(s, E.add(day0, 25)).now, 25); assert.equal(E.streak(s, E.add(day0, 26)).now, 0);
  s.d[E.add(day0, 25)] = { off: true }; assert.equal(E.streak(s, E.add(day0, 26)).now, 25); assert.equal(E.streak(s, E.add(day0, 26)).best, 25);
  const r = E.readiness(s, cfg, E.add(day0, 24)); assert.ok(r.solved > 30 && r.recall > 0.5 && r.recall <= 1);
});
test('a topic and a problem with the same name stay apart', () => {
  let s = blank(); const cfg = E.defaults(); s = log(s, cfg, day0, { kind: 'learn', id: 'binary-search', m: 40 }, 3); assert.ok(s.t['binary-search'] && !s.p['binary-search']);
  s = log(s, cfg, day0, { kind: 'solve', id: 'binary-search', m: 20 }, 1); assert.equal(E.dayStart(s, day0).p['binary-search'], undefined); assert.equal(E.todayPlan(s, cfg, day0).extra.length, 2);
});
test('doing more keeps what was planned and adds to it', () => {
  const s = blank(), cfg = { ...E.defaults(), goal: 1 }, a = E.todayPlan(s, cfg, day0).items.map(x => x.id);
  s.d[day0] = { extra: 40 }; const b = E.todayPlan(s, cfg, day0).items.map(x => x.id); assert.ok(b.length > a.length); assert.ok(a.every(x => b.includes(x)));
  s.d[day0] = { off: true }; assert.equal(E.todayPlan(s, cfg, day0).items.length, 0);
});
test('forecast starts tomorrow and moves on after a missed day', () => {
  const cfg = { ...E.defaults(), goal: 1 }, s = blank(), f = E.forecast(s, cfg, day0, { minDays: 30 });
  assert.equal(E.str(f.days[0].n), '2026-12-25'); assert.ok(f.days.length >= 30);
  const done = new Set(f.today.items.map(x => x.id)); assert.ok(f.days[0].items.every(x => !(done.has(x.id) && (x.kind === 'solve' || x.kind === 'learn'))));
  const missed = E.todayPlan(s, cfg, E.add(day0, 5)); assert.deepEqual(missed.items.map(x => x.id), f.today.items.map(x => x.id));
});
test('target date: fits, or says what would make it fit', () => {
  const s = blank(), base = { ...E.defaults(), goal: 2 }, free = E.fit(s, base, day0); assert.ok(free.ok);
  const easy = E.fit(s, { ...base, target: E.str(free.finish + 30) }, day0); assert.ok(easy.ok && easy.spare >= 0);
  const tight = E.fit(s, { ...base, target: E.add(day0, 60) }, day0); assert.ok(!tight.ok && tight.left > 0 && tight.scale > 1);
  assert.equal(E.simulate(s, { ...base, target: E.add(day0, 60) }, day0, { scale: tight.scale }).left, 0);
  const plan = E.simulate(s, { ...base, target: E.add(day0, 60) }, day0, { minDays: 60 }); assert.ok(plan.days.filter(d => d.n >= E.num(day0) + 53).every(d => d.items.every(x => x.kind !== 'solve' && x.kind !== 'learn')));
  assert.ok(!E.fit(s, { ...base, target: day0 }, day0).ok);
});
test('a mock interview or a drill never ticks off a planned problem', () => {
  const s = blank(), cfg = { ...E.defaults(), goal: 1 }, plan = E.todayPlan(s, cfg, day0), p = plan.items.find(x => x.kind === 'solve');
  s.d[day0] = { entries: [{ id: p.id, kind: 'mock', ok: 12, n: 16, m: 30, at: 1 }, { id: 'bugs', kind: 'drill', ok: 3, n: 5, m: 4, at: 2 }], goal: { n: plan.items.length, m: plan.minutes } };
  const now = E.todayPlan(s, cfg, day0); assert.equal(now.done, 0); assert.deepEqual(now.extra.map(x => x.kind), ['mock', 'drill']); assert.equal(now.doneMin, 34); assert.equal(E.dayShare(s, day0), 0);
  assert.deepEqual(E.dayStart(s, day0).p, {});
});
test('finish date is the same on every page, also in the middle of a day', () => {
  const s = blank(), cfg = { ...E.defaults(), goal: 1 }, x = E.todayPlan(s, cfg, day0).items[0]; s.t[x.id] = E.rate(null, 3, day0, cfg); s.d[day0] = { entries: [{ id: x.id, kind: x.kind, g: 3, at: 1, prev: null }], goal: { n: 3, m: 60 } };
  assert.equal(E.fit(s, cfg, day0).finish, E.forecast(s, cfg, day0, { minDays: 92 }).finish);
});
test('pace follows the timer', () => {
  const s = blank(); E.path({ goal: 1 }).flatMap(u => u.items).filter(p => p.d === 1).slice(0, 8).forEach(p => { s.p[p.s] = E.rate(null, 3, day0, {}, 30); });
  assert.equal(E.pace(s), 1.5); assert.equal(E.minutes('solve', 'two-sum', 1.5), 30); assert.equal(E.pace(blank()), 1);
});
test('calendar file', () => {
  const f = E.simulate(blank(), { ...E.defaults(), goal: 1 }, day0), ics = E.ics(f.days.slice(0, 30), { time: '23:30' }, new Date(0)), lines = ics.split('\r\n');
  assert.ok(lines.every(l => Buffer.byteLength(l) <= 75), 'line too long'); assert.equal((ics.match(/BEGIN:VEVENT/g) || []).length, f.days.slice(0, 30).filter(d => d.items.length).length);
  assert.ok(ics.includes('DTSTART:20261224T233000') && ics.includes('DTEND:20261225T00') && !ics.includes('undefined')); const plain = ics.replace(/\r\n /g, ''); assert.ok(plain.includes('https://leetcode.com/problems/')); const marks = k => plain.split('\r\n').filter(l => l.startsWith(k)).map(l => l.split(':')[1]).sort().join(); assert.equal(marks('BEGIN:'), marks('END:'));
});
test('planted bugs point at real code', () => { for (const [l, c, line, col, a] of globalThis.DR.bugs) assert.equal(E.lesson(l).code[c].py.split('\n')[line].slice(col, col + a.length), a); });
/* ---------- the plan adjusts itself ---------- */
const auto = { ...E.defaults(), goal: 2, begun: day0, minutes: Array(7).fill(60) };
const work = (s, cfg, day, some = 99, g = 3) => { for (const x of E.todayPlan(s, cfg, day).items.filter(x => !x.entry).slice(0, some)) s = log(s, cfg, day, x, g, x.m); return s; };
test('a day gets shorter after several bad days and grows again with every finished one', () => {
  let s = blank(), k = 0; const now = () => E.add(day0, k), f = () => E.tempo(s, auto, now()), size = () => E.todayPlan(s, auto, now()).budget;
  assert.equal(f(), 1); for (; k < 5; k++) s = work(s, auto, now()); assert.equal(f(), 1);
  k++; assert.equal(f(), 0.9); assert.equal(size(), 60, 'one missed day changes nothing');
  k++; assert.ok(f() < 0.62); assert.equal(size(), 35); k += 6; assert.equal(f(), 0.35); assert.equal(size(), 20, 'never less than a third');
  const sizes = []; for (let i = 0; i < 6; i++, k++) { sizes.push(size()); const F = E.forecast(s, auto, now()).days[0]; s = work(s, auto, now()); assert.deepEqual(E.todayPlan(s, auto, E.add(now(), 1)).items.map(E.key).sort(), F.items.map(E.key).sort(), 'tomorrow is as announced'); }
  assert.deepEqual(sizes, [20, 30, 40, 50, 60, 60]); assert.equal(E.tempo(s, { ...auto, auto: false }, now()), 1);
});
test('somebody who always does half gets a plan that fits', () => {
  let s = blank(), full = 0; for (let k = 0; k < 40; k++) { const d = E.add(day0, k); let min = 0; for (const x of E.todayPlan(s, auto, d).items) { if (min + x.m > 36) break; min += x.m; s = log(s, auto, d, x, 3, x.m); } if (k >= 10 && E.dayShare(s, d) >= 1) full++; }
  const f = E.tempo(s, auto, E.add(day0, 40)); assert.ok(f > 0.4 && f < 0.85, String(f)); assert.ok(full >= 8, `finished days: ${full} of 30`);
});
test('days off and times chosen by hand do not count as missed, and a chosen time is taken as it is', () => {
  let s = blank(); for (let k = 0; k < 4; k++) s = work(s, auto, E.add(day0, k)); for (let k = 4; k < 12; k++) s.d[E.add(day0, k)] = k % 2 ? { entries: [], off: 1 } : { entries: [], min: 15 };
  const d = E.add(day0, 12); assert.equal(E.tempo(s, auto, d), 1); const t = work(blank(), auto, day0); t.d[E.add(day0, 9)] = { entries: [], min: 60 }; assert.ok(E.tempo(t, auto, E.add(day0, 9)) < 0.5); assert.equal(E.todayPlan(t, auto, E.add(day0, 9)).budget, 60);
  t.d[E.add(day0, 9)] = { entries: [], min: 20 }; const p = E.todayPlan(t, auto, E.add(day0, 9)); assert.ok(p.budget === 20 && p.items.length >= 1 && p.minutes <= 30);
});
test('stopping early keeps what was done and moves the rest on', () => {
  const cfg = { ...auto, minutes: Array(7).fill(120) }; let s = work(blank(), cfg, day0, 2); const all = E.todayPlan(s, cfg, day0).items; assert.ok(all.length > 3);
  s = { ...s, d: { ...s.d, [day0]: { ...s.d[day0], stop: 1 } } }; const p = E.todayPlan(s, cfg, day0); assert.equal(p.items.length, 2); assert.equal(p.done, 2); assert.equal(p.moved.length, all.length - 2); assert.ok(p.stopped);
  const next = E.forecast(s, cfg, day0).days[0].items.map(E.key); assert.ok(p.moved.some(x => next.includes(E.key(x)))); assert.ok(E.dayShare(s, day0) < 1);
});
test('"not today" moves one task to the next day and nothing gets lost', () => {
  let s = blank(); const cfg = { ...auto, minutes: Array(7).fill(90) }; for (let k = 0; k < 6; k++) s = work(s, cfg, E.add(day0, k)); const d = E.add(day0, 6), was = E.todayPlan(s, cfg, d).items;
  for (const x of was) {
    const t = { ...s, d: { ...s.d, [d]: { entries: [], not: [E.key(x)] } } }, p = E.todayPlan(t, cfg, d), f = E.forecast(t, cfg, d); assert.ok(!p.items.some(y => E.key(y) === E.key(x)), 'still there'); assert.ok(p.items.length);
    assert.ok(f.days.slice(0, 3).some(y => y.items.some(z => E.key(z) === E.key(x))), E.key(x) + ' is lost'); const seen = new Set(f.days.flatMap(y => y.items).filter(y => y.kind === 'solve').map(y => y.id)); for (const y of p.items) if (y.kind === 'solve') seen.add(y.id);
    assert.equal(seen.size, E.queue(t, cfg).filter(q => q.kind === 'solve').length, 'problems of the path');
  }
});
test('stuck in a topic: the lesson comes back first and harder problems wait', () => {
  const cfg = { ...auto, minutes: Array(7).fill(90) }; let s = blank(), k = 0; while (!E.todayPlan(s, cfg, E.add(day0, k)).items.some(x => x.kind === 'solve' && E.problem(x.id).k === 'two-pointers')) { s = work(s, cfg, E.add(day0, k)); k++; }
  let d = E.add(day0, k); while (!Object.keys(E.stuck(s, cfg, E.add(d, 1))).length) { d = E.add(day0, k++); for (const x of E.todayPlan(s, cfg, d).items) s = log(s, cfg, d, x, x.kind !== 'learn' && x.kind !== 'recall' && E.problem(x.id).k === 'two-pointers' ? 1 : 3, x.m); }
  const next = E.add(d, 1), p = E.todayPlan(s, cfg, next); assert.deepEqual(Object.keys(p.stuck), ['two-pointers']); assert.ok(p.items.some(x => x.kind === 'recall' && x.id === 'two-pointers'), 'the lesson'); assert.ok(!p.items.some(x => x.kind === 'solve' && E.problem(x.id).k === 'two-pointers' && E.problem(x.id).d > 1));
  s = work(s, cfg, next); assert.ok(!E.todayPlan(s, cfg, E.add(next, 1)).items.some(x => x.kind === 'recall' && x.id === 'two-pointers'), 'not every day'); let i = 1; for (; i < 6 && Object.keys(E.stuck(s, cfg, E.add(next, i))).length; i++) s = work(s, cfg, E.add(next, i)); assert.ok(i < 5, 'it ends when they are solved');
});
/* a student who forgets as often as the memory model says, and for whom new problems do not always work out */
const live = (cfg, seed, stop) => {
  let s = blank(), day = day0, n = 0, none = 0, r = seed * 7919 + 13; const rnd = () => (r = (r * 48271) % 2147483647) / 2147483647; for (let i = 0; i < 20; i++) rnd();
  while (E.queue(s, cfg).length && n < stop) {
    const plan = E.todayPlan(s, cfg, day), entries = []; if (!plan.items.some(x => x.kind === 'solve' || x.kind === 'learn')) none++;
    for (const x of plan.items) { const box = x.kind === 'learn' || x.kind === 'recall' ? 't' : 'p', prev = s[box][x.id] || null, g = x.kind === 'learn' ? 3 : rnd() > (x.kind === 'solve' ? [0, 0.9, 0.75, 0.65][E.problem(x.id).d] : E.recallOn(prev, day)) ? 1 : rnd() < 0.25 ? 2 : 3; s = { ...s, [box]: { ...s[box], [x.id]: E.rate(prev, g, day, cfg, x.m) } }; entries.push({ id: x.id, kind: x.kind, at: n * 100 + entries.length, prev, g, m: x.m, e: x.m }); }
    s = { ...s, d: { ...s.d, [day]: { entries } } }; day = E.add(day, 1); n++;
  }
  return { n, none, s, day };
};
test('the finish date holds for somebody who forgets and fails, and every day brings something new', () => {
  const cfg = { ...E.defaults(), goal: 1, begun: day0 }, said = E.simulate(blank(), cfg, day0).finish - E.num(day0) + 1;
  for (const seed of [1, 2, 3, 4]) { const r = live(cfg, seed, 200); assert.ok(Math.abs(r.n - said) <= 8, `${r.n} days instead of ${said}`); assert.ok(r.none <= 2, `${r.none} days without anything new`); const v = Object.values(r.s.p).map(c => E.recallOn(c, r.day)); assert.ok(v.reduce((a, b) => a + b, 0) / v.length > 0.8, 'too much is forgotten'); }
});
test('with an hour a day no day gets much too long, not even with a hard problem', () => {
  for (const goal of [1, 2, 3]) for (const m of [60, 90, 120]) { const r = E.simulate(blank(), { ...E.defaults(), goal, minutes: Array(7).fill(m), begun: day0 }, day0), worst = Math.max(...r.days.map(d => d.used - d.budget)); assert.ok(worst <= 15, `${worst} minutes too long`); assert.ok(r.days.every(d => d.items.some(x => x.kind === 'solve' || x.kind === 'learn')), 'a day without anything new'); }
});
test('what was solved well twice is only said, until it goes wrong', () => {
  const card = (...g) => g.reduce((c, x, i) => E.rate(c, x, E.add(day0, i * 9), {}), null); assert.deepEqual([card(3), card(3, 3), card(1, 3), card(2, 3, 4), card(3, 3, 1), card(3, 3, 1, 3), card(3, 2)].map(E.sayOnly), [false, true, false, true, false, true, false]); assert.equal(E.sayOnly(null), false);
  const s = blank(); s.p['two-sum'] = card(3, 3); s.p['3sum'] = card(3); const v = E.todayPlan(s, { ...auto, minutes: Array(7).fill(240) }, E.add(day0, 200)).items; assert.deepEqual(['two-sum', '3sum'].map(id => v.find(x => x.id === id).m), [4, 12]);
});
test('revisions only take over after a real break, and not for long', () => {
  const day = k => E.add(day0, k), at = (...days) => { const s = blank(); for (const k of days) s.d[day(k)] = { entries: [{ id: 'two-sum', kind: 'solve', g: 3, e: 20, prev: null, at: k }] }; return s; }, until = (s, k) => { const n = E.catchUp(s, auto, day(k)); return n ? n - E.num(day0) : 0; };
  assert.deepEqual([until(at(0, 1, 2), 3), until(at(0, 3), 4), until(at(0, 2, 4, 6), 7), until(at(0), 5), until(at(0, 5), 9), until(at(0), 30)], [0, 0, 0, 18, 18, 43]); assert.equal(E.catchUp(blank(), auto, day(30)), 0); assert.equal(E.catchUp(at(0), { ...auto, auto: false }, day(9)), 0);
});
test('the classics of every interview list belong to the interview level', () => {
  const have = new Set(E.path({ goal: 2 }).flatMap(u => u.items.map(p => p.n))), list = [1, 121, 217, 238, 53, 152, 153, 33, 15, 11, 371, 191, 338, 268, 190, 70, 322, 300, 1143, 139, 39, 198, 213, 91, 62, 55, 133, 207, 417, 200, 128, 57, 56, 435, 206, 141, 21, 23, 19, 143, 73, 54, 48, 79, 3, 424, 76, 242, 49, 20, 125, 5, 647, 104, 100, 226, 124, 102, 297, 572, 105, 98, 230, 235, 208, 211, 212, 347, 295, 42, 127, 146];
  assert.deepEqual(list.filter(n => !have.has(n)), []); const seen = new Set(); for (const u of E.path({ goal: 4 })) { if (u.first) seen.add(u.topic); assert.ok(seen.has(u.topic)); }
});
test('the note says what was missed and what it means', () => {
  let s = blank(); for (let k = 0; k < 6; k++) s = work(s, auto, E.add(day0, k)); assert.deepEqual([E.news(s, auto, E.add(day0, 6)).missed, E.news(s, auto, E.add(day0, 6)).open.length], [0, 0]);
  const plan = E.todayPlan(s, auto, E.add(day0, 6)).items, t = work(s, auto, E.add(day0, 6), 1), a = E.news(t, auto, E.add(day0, 7)); assert.deepEqual([a.missed, a.last], [0, E.add(day0, 6)]); assert.deepEqual(a.open.map(E.key), plan.slice(1).map(E.key));
  const b = E.news(t, auto, E.add(day0, 11)); assert.equal(b.missed, 4); assert.ok(b.now > b.was, `${b.now} ${b.was}`); assert.deepEqual(E.news(work(t, auto, E.add(day0, 11), 1), auto, E.add(day0, 11)), b, 'work of today does not change it');
  assert.deepEqual([E.news(blank(), auto, E.add(day0, 3)).missed, E.news(blank(), auto, E.add(day0, 3)).none], [3, true]); assert.equal(E.news(blank(), auto, day0).missed, 0);
  const many = blank(); for (const p of E.path(auto).slice(0, 5).flatMap(u => u.items)) many.p[p.s] = E.rate(null, 3, '2026-11-01', auto); const c = E.news(many, auto, day0); assert.equal(c.pile, null); many.d['2026-11-01'] = { entries: [{ id: 'two-sum', kind: 'solve', g: 3, e: 20, prev: null, at: 1 }] }; assert.ok(E.news(many, { ...auto, begun: '2026-11-01' }, day0).pile.n >= 30);
});
test('days before the first task do not make the plan lighter', () => {
  const day = E.add(day0, 6), cfg = { ...auto, begun: day0 }; assert.equal(E.tempo(blank(), cfg, day), 1); const n = E.news(blank(), cfg, day); assert.deepEqual([n.missed, n.none], [6, true]);
  const first = work(blank(), cfg, day); assert.equal(E.tempo(first, cfg, E.add(day, 1)), 1); assert.ok(E.tempo(first, cfg, E.add(day, 6)) < 0.8, 'days missed afterwards do count');
  assert.deepEqual(E.todayPlan(blank(), cfg, day).items.map(E.key), E.todayPlan(blank(), { ...cfg, begun: day }, day).items.map(E.key), 'the first day is like on the first day');
});
test('a date that is too close: the essential problems come first', () => {
  const cfg = { ...auto, target: E.add(day0, 70) }, f = E.fit(blank(), cfg, day0); assert.ok(!f.ok && f.trim); const r = E.simulate(blank(), cfg, day0, { trim: true }), v = r.days.flatMap(d => d.items).filter(x => x.kind === 'solve'), i = v.findIndex(x => !E.problem(x.id).e); assert.ok(i < 0 || v.slice(i).every(x => !E.problem(x.id).e));
  assert.ok(f.core < f.left); assert.ok(E.todayPlan(blank(), cfg, day0).items.filter(x => x.kind === 'solve').every(x => E.problem(x.id).e)); assert.equal(E.trim(blank(), { ...cfg, target: E.add(day0, 900) }, day0, 1), false);
});
test('practice session: weak things first, mixed topics, harder after success and easier after failure', () => {
  const cfg = { ...auto, goal: 2 }, day = E.add(day0, 40), learn = (s, ...t) => { for (const k of t) s.t[k] = E.rate(null, 3, E.add(day, -20), cfg); return s; }, solve = (s, id, g, ago) => { s.p[id] = E.rate(s.p[id] || null, g, E.add(day, -ago), cfg); return s; };
  const a = E.nextDrill(blank(), cfg, day, {}); assert.equal(a.kind, 'solve'); assert.equal(E.problem(a.s).d, 1); assert.ok(E.path(cfg).slice(0, 3).some(u => u.topic === E.problem(a.s).k));
  const s = learn(blank(), 'arrays', 'hashing', 'two-pointers', 'sliding-window', 'binary-search', 'stacks-queues'); solve(s, 'move-zeroes', 1, 4); solve(s, 'two-sum', 4, 3); solve(s, 'contains-duplicate', 3, 60);
  const w = E.nextDrill(s, cfg, day, {}); assert.deepEqual([w.s, w.why, w.day], ['move-zeroes', 'weak', E.add(day, -4)]); const v = []; for (let i = 0; i < 8; i++) { const x = E.nextDrill(s, cfg, day, { done: v }); assert.ok(x && !v.some(y => y.s === x.s), 'comes twice'); assert.ok(!v.length || E.problem(x.s).k !== E.problem(v.at(-1).s).k, 'same topic twice in a row'); v.push({ s: x.s, kind: x.kind, g: 3, why: x.why }); }
  assert.ok(v.some(x => x.s === 'contains-duplicate' && x.why === 'fading')); assert.ok(!v.some(x => x.s === 'two-sum'), 'still fresh'); assert.ok(v.filter(x => x.kind === 'solve').length > 3);
  const run = g => { const d = []; for (let i = 0; i < 6; i++) { const x = E.nextDrill(s, cfg, day, { done: d }); d.push({ s: x.s, kind: x.kind, g, why: x.why }); } return d; }, mean = d => { const n = d.filter(x => x.kind === 'solve'); return n.reduce((a, x) => a + E.hard(E.problem(x.s)), 0) / n.length; }; const up = run(4), down = run(1); assert.ok(mean(up) > mean(down) + 0.25, mean(up) + ' ' + mean(down));
  for (const d of [v, up]) for (let i = 2; i < d.length; i++) assert.ok(!(d[i].kind === 'revise' && d[i - 1].kind === 'revise' && d[i - 2].kind === 'revise'), 'three old ones in a row');
  assert.ok(up.some(x => x.why === 'harder')); assert.ok(down.some(x => x.why === 'easier')); down.forEach((x, i) => { if (x.why === 'easier') { const b = E.problem(down[i - 1].s); assert.equal(E.problem(x.s).k, b.k); assert.ok(E.hard(E.problem(x.s)) < E.hard(b)); } });
  assert.ok(E.nextDrill(s, cfg, day, { left: 10 }).m <= 15); assert.equal(E.nextDrill(s, cfg, day, { left: 0 }), null); const x = E.nextDrill(s, cfg, day, { not: ['move-zeroes'] }); assert.notEqual(x.s, 'move-zeroes'); s.p['move-zeroes'].skip = 1; assert.notEqual(E.nextDrill(s, cfg, day, {}).s, 'move-zeroes');
  assert.equal(E.strength(blank(), 'arrays'), 0.5); assert.ok(E.strength(s, 'arrays') < 0.5 && E.strength(s, 'hashing') > 0.5);
});
test('speed', () => { let ms = Infinity; for (let i = 0; i < 20; i++) { const t = performance.now(); E.forecast(blank(), { ...E.defaults(), goal: 4 }, day0); ms = Math.min(ms, performance.now() - t); }   /* the fastest of 20, so that a busy computer does not count */ console.log(`full level 4 forecast: ${ms.toFixed(1)} ms`); assert.ok(ms < 80); });
const show = g => { const r = E.simulate(blank(), { ...E.defaults(), goal: g }, day0); return `level ${g}: ${r.total} items, done after ${r.finish - E.num(day0) + 1} days`; };
console.log([1, 2, 3, 4].map(show).join('\n')); console.log(`${n} engine tests passed`);
