/*
 * Checks every dry run against real Python.   node tests/scenes.mjs [scene ...]
 * Each scene is played for its default input, its ready-made inputs and random ones. The Python code on the screen is then
 * run with a tracer, and every step must point at a line that really ran, in that order, with exactly the variables shown.
 * The final result must be the same too.
 */
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { readdirSync } from 'node:fs';
import path from 'node:path';
const here = path.dirname(fileURLToPath(import.meta.url)), files = readdirSync(path.join(here, '../js')).filter(f => /^scenes-\d+\.js$/.test(f)).map(f => f.slice(0, -3));
const D = createRequire(import.meta.url)('./load.cjs')(['kinds', ...files]);
const PY = String.raw`
import sys, json, heapq, random, bisect
from bisect import bisect_left
from collections import deque, Counter, defaultdict, OrderedDict
from functools import lru_cache
from math import inf
class ListNode:
    def __init__(self, val, next=None): self.val, self.next = val, next
class TreeNode:
    def __init__(self, val, left=None, right=None): self.val, self.left, self.right = val, left, right
def linked(v):
    head = None
    for x in reversed(v): head = ListNode(x, head)
    return head
def cycle(tail, loop):
    n = [ListNode(i + 1) for i in range(tail + loop)]
    for a, b in zip(n, n[1:]): a.next = b
    if loop: n[-1].next = n[tail]
    return n[0] if n else None
def tree(v):
    if not v or v[0] is None: return None
    root = TreeNode(v[0]); q = deque([root]); i = 1
    while q and i < len(v):
        n = q.popleft()
        for side in ('left', 'right'):
            if i < len(v):
                if v[i] is not None: c = TreeNode(v[i]); setattr(n, side, c); q.append(c)
                i += 1
    return root
def plain(v, top=False):
    if isinstance(v, float): return 'inf' if v == inf else '-inf' if v == -inf else v
    if isinstance(v, (bool, int, str)) or v is None: return v
    if isinstance(v, ListNode) and top:
        out = []
        while v and len(out) < 99: out.append(v.val); v = v.next
        return out
    if hasattr(v, 'val'): return v.val
    if isinstance(v, dict): return {str(plain(k)): plain(x) for k, x in v.items()}
    if isinstance(v, (set, frozenset)): return sorted(plain(x) for x in v)
    if isinstance(v, (list, tuple, deque)): return [plain(x) for x in v]
    return '<' + type(v).__name__ + '>'
base = dict(globals())
def run(case):
    g = dict(base); src = '\n'.join(case['code']); exec(compile(src, '<scene>', 'exec'), g)
    names = {n: compile(n, '<name>', 'eval') for f in case['frames'] for n in f['vars']}
    events, pending = [], {}
    def snap(frame):
        d, loc = {}, frame.f_locals
        for n, c in names.items():
            try: d[n] = plain(eval(c, g, loc))
            except Exception: pass
        return d
    defs = [i + 1 for i, l in enumerate(case['code']) if l.lstrip().startswith('def ')]
    def tracer(frame, event, arg):
        if frame.f_code.co_filename != '<scene>': return None
        k = id(frame)
        if event == 'call':
            up = frame.f_back
            while up and up.f_code.co_filename != '<scene>': up = up.f_back
            if up and id(up) in pending: events.append(list(pending[id(up)]))    # the line that makes the call, as it was before
            first = frame.f_code.co_firstlineno; events.append([next((d for d in defs if d >= first), first), snap(frame)]); return tracer
        now = snap(frame)
        if k in pending: events.append([pending.pop(k)[0], now])                 # a line counts once it has finished
        if event == 'line': pending[k] = [frame.f_lineno, now]
        elif event == 'return': events.append([frame.f_lineno, now])
        return tracer
    exec(case['setup'], g); sys.settrace(tracer)
    try: got = eval(case['call'], g)
    finally: sys.settrace(None)
    if case['out']: got = eval(case['out'], g)
    want, got = case['result'], plain(got, case['kind'] == 'list')
    if case['kind'] == 'list' and got is None: got = []
    if json.dumps(want) != json.dumps(got): return f"result: scene {json.dumps(want)[:200]}, Python {json.dumps(got)[:200]}"
    at = 0
    for i, f in enumerate(case['frames']):
        k = at
        while k < len(events) and not (events[k][0] == f['line'] + 1 and all(n in events[k][1] and events[k][1][n] == v for n, v in f['vars'].items())): k += 1
        if k == len(events):
            near = [e for e in events[at:] if e[0] == f['line'] + 1][:3]
            return f"step {i + 1} of {len(case['frames'])} at line {f['line'] + 1} ({case['code'][f['line']].strip()}): shows {json.dumps(f['vars'])}; Python next has {json.dumps([e[1] for e in near])[:400]}. Says: {f['say'][:120]}"
        at = k
    return None
sys.setrecursionlimit(5000); cases = json.load(sys.stdin); print(json.dumps([run(c) for c in cases]))
`;
let seed = 11; const rng = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const only = process.argv.slice(2), scenes = Object.values(D.scenes).filter(s => !only.length || only.includes(s.id)), cases = [], problems = [], size = {};
const infs = v => v === Infinity ? 'inf' : v === -Infinity ? '-inf' : v === undefined ? null : Array.isArray(v) ? v.map(infs) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, infs(x)])) : v;
for (const s of scenes) {
  const base = D.sceneInput(s), list = [base, ...(s.try || []).map(t => ({ ...base, ...t[1] }))], keys = Object.keys(s.in), fix = x => s.fix ? s.fix(x) : x;
  for (const x of list) for (const k of keys) { const d = s.in[k], K = D.kinds[d[1]]; try { const back = K.parse(K.show(x[k]), d[3] || {}); if (JSON.stringify(back) !== JSON.stringify(x[k])) problems.push(`${s.id}: ${k} changes from ${JSON.stringify(x[k])} to ${JSON.stringify(back)} when typed`); } catch (e) { problems.push(`${s.id}: its own input is refused: ${e.message}`); } }
  if (keys.length) for (let i = 0; i < 40; i++) list.push(Object.fromEntries(keys.map(k => [k, D.kinds[s.in[k][1]].rand(rng, s.in[k][3] || {})])));
  list.forEach((raw, i) => {
    const x = fix(JSON.parse(JSON.stringify(raw))); let r; try { r = D.play(s, x); } catch (e) { problems.push(`${s.id} ${JSON.stringify(x)}: ${e.stack.split('\n').slice(0, 2).join(' ')}`); return; }
    if (!i) size[s.id] = r.frames.length; const text = JSON.stringify(r.frames); if (/undefined|NaN|\[object/.test(text)) problems.push(`${s.id} ${JSON.stringify(x)}: a step shows ${/undefined|NaN|\[object/.exec(text)[0]}: ${r.frames.find(f => /undefined|NaN|\[object/.test(JSON.stringify(f))).say}`);
    for (const f of r.frames) { if (!f.views.length && keys.length && i === 0) problems.push(`${s.id}: a step without a picture: ${f.say}`); if ((f.say.match(/`/g) || []).length % 2) problems.push(`${s.id}: odd number of backticks: ${f.say}`); }
    for (const a of s.ask || []) if (i === 0 && !r.frames.some(f => a in f.vars)) problems.push(`${s.id}: asks about ${a}, which is never shown`);
    if (s.code) { const args = keys.map(k => (D.kinds[s.in[k][1]].py)(x[k])); cases.push({ id: s.id, x, code: s.code, setup: s.setup ? typeof s.setup === 'function' ? s.setup(x, D.python) : s.setup : s.out && !/[[(.]/.test(s.out) ? `${s.out} = ${args[0]}` : 'pass', call: s.call ? s.call(x, D.python) : `${s.fn}(${s.build === 'cycle' ? `cycle(${args.join(', ')})` : s.build === 'numbered' ? `[[r * ${x.n} + c + 1 for c in range(${x.n})] for r in range(${x.m})]` : s.out && !/[[(.]/.test(s.out) ? [s.out, ...args.slice(1)].join(', ') : args.join(', ')})`, out: s.out || '', kind: keys.length ? s.in[keys[0]][1] : '', result: infs(r.result === undefined ? null : r.result), frames: r.frames.filter(f => f.line >= 0).map(f => ({ line: f.line, vars: infs(f.vars), say: f.say })) }); }
  });
}
/* Four Python processes at the same time keep this quick. */
const parts = [[], [], [], []]; cases.forEach((c, i) => parts[i % 4].push(c));
const answers = await Promise.all(parts.map(part => new Promise((ok, no) => { const p = spawn('python', ['-I', '-c', PY]); let o = '', e = ''; p.stdout.on('data', d => o += d); p.stderr.on('data', d => e += d); p.on('close', c => c ? no(new Error(e.slice(-1500))) : ok(JSON.parse(o))); p.stdin.end(JSON.stringify(part)); })));
const told = {}; answers.forEach((a, p) => a.forEach((msg, i) => { const c = parts[p][i]; if (msg && (told[c.id] = (told[c.id] || 0) + 1) <= 2) problems.push(`${c.id} ${JSON.stringify(c.x)}\n    ${msg}`); }));
const wanted = new Set(D.lessons.flatMap(l => l.viz)); if (!only.length) for (const w of wanted) if (!D.scenes[w]) problems.push('missing scene ' + w); for (const s of scenes) if (!wanted.has(s.id)) problems.push('no lesson uses scene ' + s.id);
for (const p of problems) console.log('- ' + p); for (const k in told) if (told[k] > 2) console.log(`  (${k}: ${told[k]} failing inputs)`);
console.log(`${scenes.length} scenes, ${cases.length} traced runs, ${cases.reduce((t, c) => t + c.frames.length, 0)} steps compared with Python, ${problems.length} problems. Steps for the default inputs: ${Object.entries(size).map(e => e.join(' ')).join(', ')}`); process.exitCode = problems.length ? 1 : 0;
