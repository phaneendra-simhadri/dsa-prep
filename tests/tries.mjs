/*
 * Runs the small call of every code template (js/tries.js) in the Python pad's own runner, compares the result with the
 * one written down here, and steps through it. Also checks the plain-word explanations of Python's errors.
 *
 *   node tests/tries.mjs            (needs python on the PATH)
 */
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url)), js = path.join(here, '../js'), require = createRequire(import.meta.url);
for (const f of [...readdirSync(js).filter(f => /^lessons-\d+\.js$/.test(f)).sort(), 'judge.js', 'tries.js']) require(path.join(js, f));
const DR = globalThis.DR;
/* What comes out: the printed lines, then the value of the last line. */
const WANT = {
  'bigo/0': '(True, True)', 'arrays/0': '[5, 3, 8, 0, 0]', 'arrays/1': '6', 'hashing/0': '[1, 2]', 'hashing/1': "[['tea', 'eat'], ['tan', 'nat'], ['bat']]", 'strings/0': 'True', 'strings/1': "'1025'", 'two-pointers/0': '[2, 3]', 'two-pointers/1': '[[-2, 0, 2], [-2, 1, 1]]', 'sliding-window/0': '4', 'sliding-window/1': '2',
  'prefix-sums/0': '5', 'prefix-sums/1': '[-1, 1, 4, 5, 3]', 'sorting/0': '[1, 2, 5, 8]', 'sorting/1': '[1, 2, 5, 8]', 'binary-search/0': '1', 'binary-search/1': '4', 'stacks-queues/0': '(True, False)', 'stacks-queues/1': "'abbbabbbc'", 'linked-lists/0': '3\n2\n1\n', 'linked-lists/1': '2', 'recursion/0': '1024', 'recursion/1': '8',
  'trees/0': '3', 'trees/1': '[[1], [2, 3], [4]]', 'bst/0': '(True, False)', 'bst/1': '3', 'bits/0': '(True, 11, 8, 1, 2)', 'greedy/0': '2', 'greedy/1': '3', 'matrix/0': '[1, 2, 3, 6, 9, 8, 7, 4, 5]', 'matrix/1': '[[3, 1], [4, 2]]', 'monotonic-stack/0': '[1, 3, 2, 1, 0]', 'monotonic-stack/1': '10',
  'backtracking/1': '2', 'heaps/0': '5', 'heaps/1': '5 5\n1 3.0\n8 5\n2 3.5\n', 'intervals/0': '[[1, 6], [8, 10]]', 'intervals/1': '2', 'graphs/0': '[[0, 1, 2], [-1, -1, 3], [6, 5, 4]]', 'graphs/1': '2', 'topological-sort/0': '[0, 1, 2, 3]', 'dp-1d/0': '12', 'dp-1d/1': 'True', 'dp-grid/0': '7', 'dp-grid/1': '2',
  'knapsack/0': 'True', 'knapsack/1': '(3, 4)', 'dp-strings/0': '3', 'dp-strings/1': '4', 'math/0': '(12, [2, 3, 5, 7, 11, 13, 17, 19])', 'math/1': '([1, 2, 3, 4, 5], 5)', 'design/0': "('a', -1, 'c')", 'design/1': 'True True False\nTrue\n7', 'tries/0': '(True, False, True)', 'union-find/0': 'True True False\n2',
  'shortest-paths/0': '[0, 3, 1, 8]', 'shortest-paths/1': '9', 'dp-states/0': '3', 'dp-states/1': '7', 'dp-intervals/0': '16', 'dp-intervals/1': '167', 'dp-trees/0': '9', 'dp-trees/1': '[4, 6, 4, 6]', 'game-theory/0': '[False, True, True, True, False, True, True, True, False]', 'game-theory/1': '-2',
  'spanning-trees/0': '6', 'string-matching/0': '([0, 0, 1, 2], [0, 2])', 'string-matching/1': '3', 'range-queries/0': '(8, 6)', 'range-queries/1': '4\n9', 'dp-bitmask/0': '9', 'dp-bitmask/1': '110', 'binary-lifting/0': '(1, 1)', 'number-theory/0': '511620083\n10', 'number-theory/1': '[2, 3, 5]'
};
/* Results that may come in another form. */
const SETS = { 'bits/1': v => v.length === 8, 'backtracking/0': v => v.length === 6, 'spanning-trees/1': v => v.length === 1 && v[0].map(Number).sort().join() === '1,3' };
const bad = [], jobs = []; for (const L of DR.lessons) L.code.forEach((c, i) => { const k = L.id + '/' + i; if (!DR.tries[k]) bad.push(k + ': has no call'); else jobs.push([k, c.py + '\n\n' + DR.tries[k]]); }); for (const k in DR.tries) if (!jobs.some(j => j[0] === k)) bad.push(k + ': there is no such template');
const ERR = { 'def f():\n': 'still empty', 'if True:\nx = 1': 'ends with a colon', 'x = 1\n  y = 2': 'spaces at the start', 'for i in range(3)\n    pass': 'colon missing', 'x = (1': 'never closed', "x = 'abc": 'closing quote', 'if x = 1:\n    pass': 'write ==', 'x = = 1': 'cannot read this line', 'def f():\n    n += 1\nf()': 'first value further down', 'nope': 'Nothing has this name', '[].pop()': 'nothing left to take', '[1][3]': 'position does not exist', '{}[1]': 'not in the dictionary', 'None.val': 'is None here', 'None[0]': 'is None here', 'def f(n): return f(n)\nf(1)': 'keeps calling itself', '1 / 0': 'divide by zero', '{[1]: 2}': 'tuple first', 'def f(a): pass\nf()': 'does not fit the function', '[1]["a"]': 'whole number', 'range(1.5)': 'whole number', '1 + "a"': 'do not go together', 'a, b = 1, 2, 3': 'number of names', 'min([])': 'nothing to choose from', 'import nothing_here': 'belongs to Python' };
const py = 'import sys, json\nexec(compile(sys.argv[1] if False else json.loads(sys.stdin.readline()), "harness.py", "exec"), globals())\nfor line in sys.stdin:\n    k, code = json.loads(line); r = do_free(None, code); t = do_trace(None, code, "") if k else {}; print(json.dumps([r, len(t.get("steps", [])), t.get("err")]))';
const all = [...jobs, ...Object.keys(ERR).map(c => ['', c])], r = spawnSync('python', ['-c', py], { input: [DR.harness, ...all].map(x => JSON.stringify(x)).join('\n') + '\n', encoding: 'utf8', maxBuffer: 1 << 26 }); if (r.status) { console.log(r.stderr); process.exit(1); }
const rows = r.stdout.trim().split('\n').map(l => JSON.parse(l)), list = s => { try { return JSON.parse(s.replace(/\(/g, '[').replace(/,?\)/g, ']').replace(/'/g, '"')); } catch (e) { return null; } };
jobs.forEach(([k], i) => { const [x, steps, err] = rows[i], got = (x.out || '') + (x.value || ''); if (x.err || err) bad.push(`${k}: ${x.err || err} ${x.msg || ''}`); else if (SETS[k] ? !SETS[k](list(got)) : got !== WANT[k]) bad.push(`${k}: gives ${got}, not ${WANT[k]}`); if (steps < 2) bad.push(k + ': cannot be stepped through'); });
/* js/bench.js needs a page, so only its table of explanations is read. */
const { readFileSync } = await import('node:fs'), src = readFileSync(path.join(js, 'bench.js'), 'utf8'), SAID = new Function('return ' + /const SAID = (\[[\s\S]*?\n  \]);/.exec(src)[1])();
Object.entries(ERR).forEach(([c, w], i) => { const x = rows[jobs.length + i][0], s = `${x.err}: ${x.msg || ''}`, hit = SAID.find(([re]) => re.test(s)); if (!hit || !hit[1].includes(w)) bad.push(`${JSON.stringify(c)}: ${s} is explained by "${hit && hit[1]}"`); });
for (const b of bad) console.log(b); console.log(`${jobs.length} templates run and ${Object.keys(ERR).length} errors explained, ${bad.length} mistakes`); process.exit(bad.length ? 1 : 0);
