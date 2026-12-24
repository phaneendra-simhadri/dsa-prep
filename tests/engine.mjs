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
  const due = Object.keys(s.p).length, r = E.simulate(s, cfg, day0), first = r.days[0];
  assert.ok(first.items.some(x => x.kind === 'learn' || x.kind === 'solve')); assert.ok(first.items.filter(x => x.kind === 'revise').reduce((a, x) => a + x.m, 0) <= 40);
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
test('speed', () => { let ms = Infinity; for (let i = 0; i < 20; i++) { const t = performance.now(); E.forecast(blank(), { ...E.defaults(), goal: 4 }, day0); ms = Math.min(ms, performance.now() - t); }   /* the fastest of 20, so that a busy computer does not count */ console.log(`full level 4 forecast: ${ms.toFixed(1)} ms`); assert.ok(ms < 80); });
const show = g => { const r = E.simulate(blank(), { ...E.defaults(), goal: g }, day0); return `level ${g}: ${r.total} items, done after ${r.finish - E.num(day0) + 1} days`; };
console.log([1, 2, 3, 4].map(show).join('\n')); console.log(`${n} engine tests passed`);
