/*
 * Checks the problems that can be solved inside Skyline, with the same Python code that runs in the browser:
 *   - every example is right for the solution, and the solution agrees with a second, simpler one on random inputs
 *   - the speed check finishes quickly for the solution
 *   - the code the editor starts with can be read by Python and does not pass
 *
 *   node tests/judge.mjs            (needs python on the PATH)
 *   node tests/judge.mjs two-sum    (only these problems)
 */
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { execFile } from 'node:child_process';
import { mkdtempSync, writeFileSync, readdirSync, readFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir, cpus } from 'node:os';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url)), js = path.join(here, '../js'), require = createRequire(import.meta.url);
globalThis.window = globalThis;
for (const f of ['problems.js', 'judge.js', ...readdirSync(js).filter(f => /^judge-\d+\.js$/.test(f)).sort()]) require(path.join(js, f));
const DR = globalThis.DR, only = process.argv.slice(2), known = new Map(DR.problems.map(p => [p.s, p])), bad = [];
const jobs = [...DR.judges.values()].filter(x => !only.length || only.includes(x.s)).map(x => ({ slug: x.s, spec: DR.spec(x), starter: DR.starter(x) + (x.klass ? '' : 'pass') }));
for (const x of DR.judges.values()) {
  if (!known.has(x.s)) bad.push(`${x.s}: there is no such problem`);
  if (!x.text || x.examples.length < 2 || !x.gen && !x.fixed) bad.push(`${x.s}: something is missing`);
}
const open = DR.problems.filter(p => p.l < 3 && !DR.judges.has(p.s)).map(p => p.s);

const run = String.raw`
import sys, json, time
here = sys.argv[1]
exec(compile(open(here + '/harness.py', encoding='utf-8').read(), 'harness.py', 'exec'), globals())
second = dict(KIT)
exec(compile(open(here + '/second.py', encoding='utf-8').read(), 'second.py', 'exec'), second)
rows = []
for job in json.load(open(sys.argv[2], encoding='utf-8')):
    spec, name, bad, checked = job['spec'], job['slug'], [], 0
    try:
        good = space(spec['solution'], spec, 'good.py')
        for t, w in spec['examples']:
            args, want = read(t, spec), ast.literal_eval(w); row = judge_one(good, good, spec, args, want)
            if not row['ok']: bad.append('example ' + t[:80] + ' gives ' + str(row.get('got', row.get('msg'))) + ', not ' + w[:80])
        key = name.replace('-', '_'); other = second.get(key + '_') or second.get('_' + key if key[0].isdigit() else key); worst = 0; kinds = set()
        for k in range(150):
            args = make(spec, k); t0 = time.perf_counter(); want = call(good, spec, args); worst = max(worst, time.perf_counter() - t0); kinds.add(repr(want))
            row = judge_one(good, good, spec, args)
            if not row['ok']: bad.append('own answer refused for ' + row['args'] + ': ' + str(row.get('got', row.get('msg')))); break
            if other:
                exp = other(*copy.deepcopy(args)); checked += exp is not NotImplemented
                if exp is NotImplemented: continue                  # too large to try everything
                if exp is None and spec['ret'].startswith('Optional['): exp = []
                if not alike(spec, want, plain(exp), args, good): bad.append('for ' + show(spec, args) + ' the solution says ' + repr(want)[:120] + ', the second one ' + repr(exp)[:120]); break
        if len(kinds) < 2: bad.append('all random inputs have the same answer')
        if worst > 0.25: bad.append('a small input takes %.2f s' % worst)
        big = None
        if spec['big']:
            args = large(spec); t0 = time.perf_counter(); want = call(good, spec, args); big = time.perf_counter() - t0
            if big > 1: bad.append('the big input takes %.2f s' % big)
            if not alike(spec, want, want, args, good): bad.append('own answer refused for the big input')
        r = do_check(spec, spec['solution'], 40)
        if 'big' not in r and spec['big'] or 'fail' in r or 'stop' in r: bad.append('the check refuses the solution: ' + json.dumps(r)[:300])
        r = do_check(spec, job['starter'], 25)
        if 'stop' in r: bad.append('the starting code cannot be read: ' + json.dumps(r)[:200] + job['starter'])
        elif 'fail' not in r: bad.append('the starting code passes')
        elif r['fail'].get('err') not in (None, 'NameError', 'TypeError', 'AttributeError'): bad.append('the starting code fails with ' + r['fail']['err'])
        r = do_trace(spec, spec['solution'], spec['examples'][0][0], 400)
        if not r.get('steps') or 'err' in r: bad.append('no steps: ' + json.dumps(r)[:200])
    except Exception as e: bad.append(type(e).__name__ + ': ' + str(e)[:300])
    rows.append([name, bad, checked if checked > 40 else 0, big if 'big' in dir() else None])
print(json.dumps(rows))
`;
const dir = mkdtempSync(path.join(tmpdir(), 'judge-')), rows = [], n = Math.min(12, Math.max(2, cpus().length - 4), Math.max(1, jobs.length));
writeFileSync(path.join(dir, 'harness.py'), DR.harness); writeFileSync(path.join(dir, 'run.py'), run); writeFileSync(path.join(dir, 'second.py'), existsSync(path.join(here, 'judge.py')) ? readFileSync(path.join(here, 'judge.py')) : '');
await Promise.all(Array.from({ length: n }, (_, i) => new Promise(done => {
  const file = path.join(dir, `jobs-${i}.json`); writeFileSync(file, JSON.stringify(jobs.filter((x, k) => k % n === i)));
  execFile('python', ['-X', 'utf8', path.join(dir, 'run.py'), dir, file], { maxBuffer: 1 << 26, timeout: 110000 }, (e, out, err) => { try { rows.push(...JSON.parse(out)); } catch (x) { bad.push('python stopped: ' + (err || String(e)).slice(-600)); } done(); });
})));
rmSync(dir, { recursive: true, force: true });
for (const [name, list] of rows) for (const b of list) bad.push(`${name}: ${b}`);
for (const b of bad) console.log('  ' + b);
const alone = rows.filter(r => !r[2]).map(r => r[0]), slow = rows.filter(r => r[3] > 0.4).map(r => `${r[0]} ${r[3].toFixed(2)} s`);
if (slow.length) console.log('slowest big inputs: ' + slow.join(', '));
if (!only.length && open.length) console.log(`${open.length} problems of levels 1 and 2 have no tests yet`);
if (alone.length) console.log(`no second solution: ${alone.join(' ')}`);
console.log(`${rows.length} problems checked, ${bad.length} mistakes`);
process.exit(bad.length ? 1 : 0);
