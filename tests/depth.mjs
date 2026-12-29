/*
 * Checks the way to each idea (js/depth-*.js) and the "write it from memory" drills (js/drills.js):
 * every lesson has every part, the slow code gives the result that is written down and agrees with the lesson's own code
 * on random inputs, the drills still fit the lessons, and an empty outline can be run.
 *
 *   node tests/depth.mjs            (needs python on the PATH)
 */
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url)), js = path.join(here, '../js'), require = createRequire(import.meta.url);
for (const f of [...readdirSync(js).filter(f => /^(lessons|depth)-\d+\.js$/.test(f)).sort(), 'judge.js', 'drills.js', 'outline.js']) require(path.join(js, f));
const DR = globalThis.DR, bad = [], say = t => bad.push(t), jobs = [];

/* ---------- the texts ---------- */
const TEXT = ['ask', 'py', 'run', 'out', 'cost', 'fast', 'waste', 'turn', 'why'];
for (const L of DR.lessons) {
  const D = DR.depth[L.id]; if (!D) { say(L.id + ': has no way to the idea'); continue; }
  for (const k of TEXT) if (typeof D[k] !== 'string' || !D[k].trim()) say(`${L.id}: ${k} is missing`);
  if (!Array.isArray(D.talk) || D.talk.length !== 3 || D.talk.some(q => q.length !== 2 || !/[?.]$/.test(q[0]) || q[1].length < 60)) say(L.id + ': needs three questions with answers');
  for (const s of [D.ask, D.waste, D.turn, D.why, ...D.talk.flat()]) {
    if ((s.match(/`/g) || []).length % 2) say(`${L.id}: a backtick is open in "${s.slice(0, 50)}"`);
    if (/"|—| - (?!\d|1|w)/.test(s.replace(/`[^`]*`/g, ''))) say(`${L.id}: look at the marks in "${s.slice(0, 50)}"`);
    if (s.length > 560) say(`${L.id}: ${s.length} letters in "${s.slice(0, 50)}"`);
  }
  if (D.py.split('\n').some(l => l.length > 88)) say(L.id + ': a line of code is too long');
  jobs.push([L.id, D.py + '\n\n\n' + D.run, D.out]);
}
for (const id in DR.depth) if (!DR.lessons.some(l => l.id === id)) say(id + ': there is no such lesson');

/* ---------- the drills ---------- */
const outlines = [];
for (const L of DR.lessons) L.code.forEach((c, i) => {
  const k = L.id + '/' + i, v = DR.drills[k]; if (!v || v.length < 2) return say(k + ': has too few calls');
  for (const [call, out] of v) jobs.push([k, c.py + '\n\n' + call, out]);
  const o = DR.outline(c.py, v.map(x => x[0]).join('\n')); outlines.push([k, o]); if (!/^(def|class) /m.test(o) || !/^\s*pass$/m.test(o)) say(k + ': the outline is empty');
  if (o.split('\n').filter(l => l.trim()).length > c.py.split('\n').filter(l => l.trim()).length * 1.5 + 4) say(k + ': the outline is longer than the code');
});
for (const k in DR.drills) if (!jobs.some(j => j[0] === k)) say(k + ': there is no such template');

/* ---------- running it ---------- */
const py = 'import sys, json\nexec(compile(json.loads(sys.stdin.readline()), "harness.py", "exec"), globals())\nfor line in sys.stdin: print(json.dumps(do_free(None, json.loads(line))))';
const start = (code, input) => { const r = spawnSync('python', ['-c', code], { input, encoding: 'utf8', maxBuffer: 1 << 26 }); if (r.status) { console.log(r.stderr); process.exit(1); } return r.stdout.trim().split('\n'); };
const all = [...jobs.map(j => j[1]), ...outlines.map(o => o[1])], rows = start(py, [DR.harness, ...all].map(x => JSON.stringify(x)).join('\n') + '\n').map(l => JSON.parse(l));
jobs.forEach(([k, , want], i) => { const x = rows[i], got = (x.out || '') + (x.value || (x.out ? '' : 'None')); if (x.err || got !== want) say(`${k}: gives ${x.err || got} ${x.msg || ''}, not ${want}`); });
outlines.forEach(([k], i) => { const x = rows[jobs.length + i]; if (x.err) say(`${k}: the outline stops with ${x.err} ${x.msg || ''}`); });
const compare = start('import sys, json\nexec(compile(json.loads(sys.stdin.readline()), "harness.py", "exec"), globals())\nexec(compile(json.loads(sys.stdin.readline()), "depth.py", "exec"), globals())', [DR.harness, readFileSync(path.join(here, 'depth.py'), 'utf8'), DR.lessons.filter(L => DR.depth[L.id]).map(L => [L.id, DR.depth[L.id].py, L.code.map(c => c.py).join('\n\n')])].map(x => JSON.stringify(x)).join('\n') + '\n');
compare.slice(0, -1).forEach(say);
for (const b of bad) console.log(b); console.log(`${Object.keys(DR.depth).length} ways to an idea, ${Object.keys(DR.drills).length} drills with ${jobs.length - Object.keys(DR.depth).length} calls, ${bad.length} mistakes`); process.exit(bad.length ? 1 : 0);
