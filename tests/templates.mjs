/*
 * Runs every code template of the lessons and compares each result
 * with a simple brute-force answer computed here.
 *
 *   node tests/templates.mjs            (needs python on the PATH)
 */
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { execFile } from 'node:child_process';
import { mkdtempSync, writeFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
for (const f of readdirSync(path.join(here, '../js')).filter(f => /^lessons-\d+\.js$/.test(f)).sort())
  require(path.join(here, '../js', f));
const lessons = new Map(globalThis.DR.lessons.map(l => [l.id, l]));

/* ---------- random inputs (seeded, so failures can be repeated) ---------- */
let seed = 20261224;
const rnd = () => { let t = seed = seed + 0x6D2B79F5 | 0; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const arr = (n, a, b) => Array.from({ length: n }, () => ri(a, b));
const word = (n, letters = 'abc') => Array.from({ length: n }, () => letters[ri(0, letters.length - 1)]).join('');
const asc = (x, y) => x - y;
const sum = a => a.reduce((s, x) => s + x, 0);
const grid = (m, n, a, b) => Array.from({ length: m }, () => arr(n, a, b));
const subsetsOf = a => Array.from({ length: 1 << a.length }, (_, m) => a.filter((_, i) => m >> i & 1));
const perms = a => a.length < 2 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map(p => [x, ...p]));
const edgesOf = (n, m, w) => Array.from({ length: m }, () => { const a = ri(0, n - 1); let b = ri(0, n - 1); if (a === b) b = (b + 1) % n; return w ? [a, b, ri(1, w)] : [a, b]; });
const treeEdges = n => Array.from({ length: n - 1 }, (_, i) => [ri(0, i), i + 1]);
const adjOf = (n, edges) => { const g = Array.from({ length: n }, () => []); for (const [a, b] of edges) { g[a].push(b); g[b].push(a); } return g; };
const bfs = (n, edges, s) => { const g = adjOf(n, edges), d = Array(n).fill(-1); d[s] = 0; const q = [s]; for (const u of q) for (const v of g[u]) if (d[v] < 0) { d[v] = d[u] + 1; q.push(v); } return d; };
const groupsOf = (n, edges) => { const seen = new Set(); let c = 0; for (let u = 0; u < n; u++) if (!seen.has(u)) { c++; bfs(n, edges, u).forEach((d, v) => d >= 0 && seen.add(v)); } return c; };

/* ---------- plain functions: [lesson, function, python name, types, returns, make, oracle or check] ---------- */
const F = [];
const fn = (lesson, name, py, types, ret, make, want, opt = {}) => F.push({ lesson, name, py, types, ret, make, want, ...opt });
const times = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const pick = a => a[ri(0, a.length - 1)];
const pairExists = (a, t) => a.some((x, i) => a.some((y, j) => i < j && x + y === t));

const pairCases = () => times(16, i => { const a = arr(ri(2, 8), -9, 9); return [a, i % 2 ? ri(-9, 9) : pick(a) + pick(a)]; }).concat([[[3, 1], 6], [[4, 5], 8]]);
fn('bigo', 'hasPairSlow', 'has_pair_slow', ['vi', 'i'], 'b', pairCases, pairExists);
fn('bigo', 'hasPairFast', 'has_pair_fast', ['vi', 'i'], 'b', pairCases, pairExists);
fn('arrays', 'moveZeroes', 'move_zeroes', ['vi'], 'in', () => times(10, () => [arr(ri(1, 9), 0, 3)]), a => [...a.filter(x => x), ...a.filter(x => !x)]);
fn('arrays', 'maxSubArray', 'max_sub_array', ['vi'], 'i', () => times(12, () => [arr(ri(1, 9), -9, 9)]), a => Math.max(...a.flatMap((_, i) => a.slice(i).map((_, j) => sum(a.slice(i, i + j + 1))))));
fn('hashing', 'twoSum', 'two_sum', ['vi', 'i'], 'vi', pairCases, (a, t) => r => pairExists(a, t) ? r.length === 2 && r[0] < r[1] && a[r[0]] + a[r[1]] === t : r.length === 0);
fn('hashing', 'groupAnagrams', 'group_anagrams', ['vs'], 'deep', () => times(6, () => [times(ri(1, 9), () => word(ri(1, 3)))]), w => { const m = {}; for (const x of w) (m[[...x].sort().join('')] ||= []).push(x); return Object.values(m); });
fn('strings', 'isAnagram', 'is_anagram', ['s', 's'], 'b', () => [['ab', 'abb'], ['abb', 'ab'], ...times(12, i => { const s = word(4); return [s, i % 2 ? [...s].reverse().join('') : word(4)]; })], (s, t) => [...s].sort().join() === [...t].sort().join());
fn('strings', 'addStrings', 'add_strings', ['s', 's'], 's', () => times(10, () => [String(ri(0, 99999)), String(ri(0, 999))]), (a, b) => String(+a + +b));
fn('two-pointers', 'pairInSorted', 'pair_in_sorted', ['vi', 'i'], 'vi', () => pairCases().map(([a, t]) => [a.sort(asc), t]), (a, t) => r => pairExists(a, t) ? r.length === 2 && r[0] < r[1] && a[r[0]] + a[r[1]] === t : r.length === 0);
fn('two-pointers', 'threeSum', 'three_sum', ['vi'], 'deep', () => [[[0, 0, 0, 0]], [[-1, 0, 1, 2, -1, -4]], ...times(8, () => [arr(ri(1, 9), -5, 5)])], a => { const s = new Set(); a.forEach((x, i) => a.forEach((y, j) => a.forEach((z, k) => i < j && j < k && x + y + z === 0 && s.add([x, y, z].sort(asc).join())))); return [...s].map(t => t.split(',').map(Number)); });
fn('sliding-window', 'longestUnique', 'longest_unique', ['s'], 'i', () => [[''], ...times(10, () => [word(ri(1, 12), 'abcdef')])], s => Math.max(0, ...[...s].flatMap((_, i) => times(s.length - i, k => new Set(s.slice(i, i + k + 1)).size === k + 1 ? k + 1 : 0))));
fn('sliding-window', 'shortestWithSum', 'shortest_with_sum', ['i', 'vi'], 'i', () => [[6, [1, 2, 3]], [7, [7]], ...times(12, () => [ri(1, 30), arr(ri(1, 9), 1, 9)])], (t, a) => { const l = a.flatMap((_, i) => times(a.length - i, k => sum(a.slice(i, i + k + 1)) >= t ? k + 1 : 99)); const m = Math.min(...l); return m === 99 ? 0 : m; });
fn('prefix-sums', 'subarraySum', 'subarray_sum', ['vi', 'i'], 'i', () => times(10, () => [arr(ri(1, 9), -3, 3), ri(-4, 4)]), (a, k) => a.flatMap((_, i) => times(a.length - i, l => sum(a.slice(i, i + l + 1)))).filter(x => x === k).length);
fn('prefix-sums', 'applyUpdates', 'apply_updates', ['i', 'vvi'], 'vi', () => times(8, () => { const n = ri(1, 7); return [n, times(ri(1, 5), () => { const l = ri(0, n - 1); return [l, ri(l, n - 1), ri(-5, 5)]; })]; }), (n, u) => { const a = Array(n).fill(0); for (const [l, r, x] of u) for (let i = l; i <= r; i++) a[i] += x; return a; });
const sortCases = () => [[[5]], ...times(8, () => [arr(ri(2, 12), -9, 9)])].map(([a]) => [a, 0, a.length - 1]);
fn('sorting', 'mergeSort', 'merge_sort', ['vi', 'i', 'i'], 'in', sortCases, a => [...a].sort(asc), { pyCall: 'merge_sort(a0)', pyRet: true });
fn('sorting', 'quickSort', 'quick_sort', ['vi', 'i', 'i'], 'in', sortCases, a => [...a].sort(asc));
fn('binary-search', 'lowerBound', 'lower_bound', ['vi', 'i'], 'i', () => times(16, i => { const a = arr(ri(1, 9), 0, 12).sort(asc); return [a, i % 2 ? pick(a) : ri(-1, 13)]; }), (a, t) => a.filter(x => x < t).length);
fn('binary-search', 'minSpeed', 'min_speed', ['vi', 'i'], 'i', () => times(8, () => { const p = arr(ri(1, 5), 1, 20); return [p, p.length + ri(0, 12)]; }), (p, h) => { let k = 1; while (sum(p.map(x => Math.ceil(x / k))) > h) k++; return k; });
fn('stacks-queues', 'validBrackets', 'valid_brackets', ['s'], 'b', () => [['()[]{}'], ['([{}])'], ['(]'], ['(('], [')'], ['([)]'], ...times(8, () => [word(ri(1, 4) * 2, '()[]')])], s => { for (let p; p !== s;) { p = s; s = s.replace(/\(\)|\[\]|\{\}/, ''); } return s === ''; });
fn('stacks-queues', 'decode', 'decode', ['s'], 's', () => [['3[a]2[bc]'], ['3[a2[c]]'], ['2[abc]3[cd]ef'], ['12[z]'], ['abc'], ['2[3[x]y]z']], s => { while (/\d/.test(s)) s = s.replace(/(\d+)\[([a-z]*)\]/, (_, n, t) => t.repeat(+n)); return s; });
fn('bits', 'testBit', 'test_bit', ['i', 'i'], 'b', () => times(6, () => [ri(0, 255), ri(0, 8)]), (x, i) => !!(x >> i & 1));
fn('bits', 'setBit', 'set_bit', ['i', 'i'], 'i', () => times(6, () => [ri(0, 255), ri(0, 8)]), (x, i) => x | 1 << i);
fn('bits', 'clearBit', 'clear_bit', ['i', 'i'], 'i', () => times(6, () => [ri(0, 255), ri(0, 8)]), (x, i) => x & ~(1 << i));
fn('bits', 'toggleBit', 'toggle_bit', ['i', 'i'], 'i', () => times(6, () => [ri(0, 255), ri(0, 8)]), (x, i) => x ^ 1 << i);
fn('bits', 'singleNumber', 'single_number', ['vi'], 'i', () => times(6, () => { const a = arr(ri(1, 4), 1, 50); return [[...a, ...a, 77].sort(() => rnd() - .5)]; }), () => 77);
fn('bits', 'countBits', 'count_bits', ['i'], 'i', () => times(8, () => [ri(0, 100000)]), n => n.toString(2).replace(/0/g, '').length);
fn('bits', 'allSubsets', 'all_subsets', ['vi'], 'deep', () => [[[1, 2, 3]], [[4, 9]], [[7]]], subsetsOf);
fn('greedy', 'minJumps', 'min_jumps', ['vi'], 'i', () => times(10, () => [arr(ri(1, 9), 1, 4)]), a => { const d = [0]; for (let i = 1; i < a.length; i++) d[i] = Math.min(...a.slice(0, i).map((x, j) => j + x >= i ? d[j] + 1 : 99)); return d[a.length - 1]; });
fn('greedy', 'startStation', 'start_station', ['vi', 'vi'], 'i', () => [[[1, 2, 3, 4, 5], [3, 4, 5, 1, 2]], [[2, 3, 4], [3, 4, 3]], ...times(8, () => { const n = ri(1, 6); return [arr(n, 1, 7), arr(n, 1, 6)]; })], (g, c) => r => { const n = g.length, ok = s => { let t = 0; for (let k = 0; k < n; k++) if ((t += g[(s + k) % n] - c[(s + k) % n]) < 0) return false; return true; }; return r === -1 ? !g.some((_, s) => ok(s)) : ok(r); });
fn('matrix', 'spiral', 'spiral', ['vvi'], 'vi', () => [[1, 1], [1, 4], [4, 1], [3, 3], [3, 4], [4, 3], [2, 5], [3, 2], [2, 2], [5, 3], [4, 2]].map(([m, n]) => [times(m, r => times(n, c => r * n + c))]), g => { g = g.map(r => [...r]); const o = []; while (g.length) { o.push(...g.shift()); g = g.length ? g[0].map((_, c) => g.map(r => r[c])).reverse() : []; } return o; });
fn('matrix', 'rotateGrid', 'rotate_grid', ['vvi'], 'in', () => [1, 2, 3, 4].map(n => [grid(n, n, 0, 9)]), g => g[0].map((_, c) => g.map(r => r[c]).reverse()));
fn('monotonic-stack', 'daysUntilWarmer', 'days_until_warmer', ['vi'], 'vi', () => times(10, () => [arr(ri(1, 10), 30, 40)]), t => t.map((x, i) => { const j = t.findIndex((y, k) => k > i && y > x); return j < 0 ? 0 : j - i; }));
fn('monotonic-stack', 'largestRectangle', 'largest_rectangle', ['vi'], 'i', () => times(12, () => [arr(ri(1, 9), 0, 7)]), h => Math.max(...h.flatMap((_, i) => times(h.length - i, k => Math.min(...h.slice(i, i + k + 1)) * (k + 1)))));
fn('backtracking', 'subsets', 'subsets', ['vi'], 'deep', () => [[[1, 2, 2]], [[1, 2, 3]], [[4, 4, 4, 1]], [[0]]], a => [...new Set(subsetsOf([...a].sort(asc)).map(s => s.join()))].map(s => s ? s.split(',').map(Number) : []));
fn('backtracking', 'countQueens', 'count_queens', ['i'], 'i', () => [[1], [2], [3], [4], [5], [6], [7]], n => [0, 1, 0, 0, 2, 10, 4, 40][n]);
fn('heaps', 'kthLargest', 'kth_largest', ['vi', 'i'], 'i', () => times(10, () => { const a = arr(ri(1, 9), -9, 9); return [a, ri(1, a.length)]; }), (a, k) => [...a].sort(asc)[a.length - k]);
const ivs = () => times(10, () => [times(ri(1, 7), () => { const s = ri(0, 15); return [s, s + ri(1, 6)]; })]);
fn('intervals', 'mergeAll', 'merge_all', ['vvi'], 'vvi', ivs, v => { const o = []; for (const [s, e] of [...v].sort((p, q) => p[0] - q[0])) o.length && s <= o[o.length - 1][1] ? o[o.length - 1][1] = Math.max(o[o.length - 1][1], e) : o.push([s, e]); return o; });
fn('intervals', 'roomsNeeded', 'rooms_needed', ['vvi'], 'i', ivs, v => Math.max(...times(22, t => v.filter(([s, e]) => s <= t && t < e).length)));
fn('graphs', 'distances', 'distances', ['vvi', 'i', 'i'], 'vvi', () => times(8, () => { const m = ri(1, 5), n = ri(1, 5), g = grid(m, n, 0, 2).map(r => r.map(x => x === 2 ? 1 : 0)); const r = ri(0, m - 1), c = ri(0, n - 1); g[r][c] = 0; return [g, r, c]; }), (g, r, c) => { const d = g.map(x => x.map(() => -1)); d[r][c] = 0; for (let ch = true; ch;) { ch = false; g.forEach((row, i) => row.forEach((w, j) => { if (w) return; for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) if (d[a]?.[b] >= 0 && (d[i][j] < 0 || d[i][j] > d[a][b] + 1)) { d[i][j] = d[a][b] + 1; ch = true; } })); } return d; });
fn('graphs', 'countGroups', 'count_groups', ['i', 'vvi'], 'i', () => times(8, () => { const n = ri(2, 8); return [n, edgesOf(n, ri(1, 8))]; }), groupsOf);
fn('topological-sort', 'topoOrder', 'topo_order', ['i', 'vvi'], 'vi', () => times(12, i => { const n = ri(2, 7); return [n, edgesOf(n, ri(1, 7)).map(([a, b]) => i % 3 && a > b ? [b, a] : [a, b])]; }), (n, e) => r => { const pos = new Map(r.map((u, i) => [u, i])); if (r.length === n) return pos.size === n && e.every(([a, b]) => pos.get(a) < pos.get(b)); let left = [...Array(n).keys()]; for (let p = -1; p !== left.length;) { p = left.length; left = left.filter(v => e.some(([a, b]) => b === v && left.includes(a))); } return r.length === 0 && left.length > 0; });
fn('dp-1d', 'rob', 'rob', ['vi'], 'i', () => times(10, () => [arr(ri(1, 9), 0, 20)]), a => Math.max(...times(1 << a.length, m => m & m << 1 ? 0 : sum(a.filter((_, i) => m >> i & 1)))));
fn('dp-1d', 'wordBreak', 'word_break', ['s', 'ls'], 'b', () => times(40, () => [word(ri(1, 8), 'ab'), [...new Set(times(ri(1, 3), () => word(ri(1, 4), 'ab')))]]), (s, w) => { const go = t => t === '' || w.some(x => t.startsWith(x) && go(t.slice(x.length))); return go(s); });
fn('dp-grid', 'minPathSum', 'min_path_sum', ['vvi'], 'i', () => times(8, () => [grid(ri(1, 4), ri(1, 4), 0, 9)]), g => { const go = (r, c) => r < 0 || c < 0 ? Infinity : g[r][c] + (r || c ? Math.min(go(r - 1, c), go(r, c - 1)) : 0); return go(g.length - 1, g[0].length - 1); });
fn('dp-grid', 'largestSquare', 'largest_square', ['vvi'], 'i', () => times(24, () => [grid(ri(2, 5), ri(2, 5), 0, 5).map(r => r.map(x => x ? 1 : 0))]), g => { let best = 0; g.forEach((row, r) => row.forEach((_, c) => { for (let k = 1; k <= 5; k++) if (times(k * k, i => g[r + (i / k | 0)]?.[c + i % k]).every(x => x === 1)) best = Math.max(best, k); })); return best; });
fn('knapsack', 'subsetSum', 'subset_sum', ['vi', 'i'], 'b', () => times(12, () => [arr(ri(1, 6), 1, 9), ri(1, 25)]), (a, t) => subsetsOf(a).some(s => sum(s) === t));
const coins = () => times(10, () => [[...new Set(arr(ri(1, 3), 1, 7))], ri(0, 15)]);
const waysTo = (c, t) => t === 0 ? [0] : !c.length || t < 0 ? [] : [...waysTo(c, t - c[0]).map(n => n + 1), ...waysTo(c.slice(1), t)];
fn('knapsack', 'fewestCoins', 'fewest_coins', ['vi', 'i'], 'i', coins, (c, t) => { const w = waysTo(c, t); return w.length ? Math.min(...w) : -1; });
fn('knapsack', 'countWays', 'count_ways', ['vi', 'i'], 'i', coins, (c, t) => waysTo(c, t).length);
fn('dp-strings', 'lcs', 'lcs', ['s', 's'], 'i', () => times(10, () => [word(ri(1, 7)), word(ri(1, 7))]), (a, b) => Math.max(...subsetsOf([...a]).map(s => { let i = 0; for (const c of b) if (c === s[i]) i++; return i === s.length ? s.length : 0; })));
fn('dp-strings', 'lengthOfLIS', 'length_of_lis', ['vi'], 'i', () => times(10, () => [arr(ri(1, 9), 0, 9)]), a => Math.max(...subsetsOf(a).map(s => s.every((x, i) => !i || s[i - 1] < x) ? s.length : 0)));
fn('math', 'gcdOf', 'gcd_of', ['l', 'l'], 'l', () => times(8, () => [ri(1, 400), ri(1, 400)]), (a, b) => { let g = Math.min(a, b); while (a % g || b % g) g--; return g; });
fn('math', 'sieve', 'sieve', ['i'], 'vb', () => [[1], [2], [10], [50], [97]], n => times(n + 1, x => x > 1 && !times(x, d => d > 1 && x % d === 0).some(Boolean)));
fn('math', 'shuffleAll', 'shuffle_all', ['vi'], 'in', () => [[[1, 2, 3, 4, 5]], [[7]], [[3, 3, 1]]], a => r => r.length === a.length && [...r].sort(asc).join() === [...a].sort(asc).join());
const relax = (n, e, s, rounds) => { let d = Array(n).fill(Infinity); d[s] = 0; for (let i = 0; i < rounds; i++) { const x = [...d]; for (const [a, b, w] of e) x[b] = Math.min(x[b], d[a] + w); d = x; } return d.map(x => x === Infinity ? -1 : x); };
fn('shortest-paths', 'dijkstra', 'dijkstra', ['i', 'vvi', 'i'], 'inf', () => times(10, () => { const n = ri(2, 7); return [n, edgesOf(n, ri(2, 14), 9), ri(0, n - 1)]; }), (n, e, s) => relax(n, e, s, n));
fn('shortest-paths', 'cheapest', 'cheapest', ['i', 'vvi', 'i', 'i', 'i'], 'i', () => times(10, () => { const n = ri(3, 6); return [n, edgesOf(n, ri(3, 12), 9), 0, n - 1, ri(1, 4)]; }), (n, e, s, t, k) => relax(n, e, s, k)[t]);
fn('dp-states', 'maxProfitCooldown', 'max_profit_cooldown', ['vi'], 'i', () => [[[1, 2, 3, 0, 2]], ...times(10, () => [arr(ri(1, 8), 1, 9)])], p => { const go = (i, held) => i >= p.length ? 0 : Math.max(go(i + 1, held), held === null ? go(i + 1, p[i]) : p[i] - held + go(i + 2, null)); return go(0, null); });
fn('dp-states', 'maxProfitK', 'max_profit_k', ['i', 'vi'], 'i', () => times(10, () => [ri(1, 3), arr(ri(1, 8), 1, 9)]), (k, p) => { const go = (i, held, left) => i >= p.length ? 0 : Math.max(go(i + 1, held, left), held === null ? (left ? go(i + 1, p[i], left - 1) : 0) : p[i] - held + go(i, null, left)); const memo = go(0, null, k); return memo; });
fn('dp-intervals', 'minCutCost', 'min_cut_cost', ['i', 'vi'], 'i', () => [[7, [1, 3, 4, 5]], ...times(6, () => { const n = ri(6, 12); return [n, [...new Set(arr(ri(1, 5), 1, n - 1))]]; })], (n, c) => Math.min(...perms(c).map(p => { const pts = [0, n]; let cost = 0; for (const x of p) { const lo = Math.max(...pts.filter(y => y < x)), hi = Math.min(...pts.filter(y => y > x)); cost += hi - lo; pts.push(x); } return cost; })));
fn('dp-intervals', 'maxCoins', 'max_coins', ['vi'], 'i', () => [[[3, 1, 5, 8]], ...times(6, () => [arr(ri(1, 6), 0, 9)])], a => Math.max(...perms(a.map((_, i) => i)).map(p => { const left = a.map((_, i) => i); let s = 0; for (const i of p) { const k = left.indexOf(i); s += (k ? a[left[k - 1]] : 1) * a[i] * (k + 1 < left.length ? a[left[k + 1]] : 1); left.splice(k, 1); } return s; })));
fn('dp-trees', 'robTree', 'rob_tree', ['vi', 'vvi'], 'i', () => times(8, () => { const n = ri(1, 8); return [arr(n, 0, 15), treeEdges(n)]; }), (v, e) => Math.max(...times(1 << v.length, m => e.some(([a, b]) => m >> a & m >> b & 1) ? 0 : sum(v.filter((_, i) => m >> i & 1)))));
fn('dp-trees', 'sumOfDistances', 'sum_of_distances', ['i', 'vvi'], 'vi', () => times(8, () => { const n = ri(1, 9); return [n, treeEdges(n)]; }), (n, e) => times(n, s => sum(bfs(n, e, s))));
fn('game-theory', 'winning', 'winning', ['i', 'vi'], 'vb', () => [[12, [1, 2, 3]], [15, [1, 4, 9]], [10, [2, 3]]], (n, mv) => { const w = p => mv.some(t => t <= p && !w(p - t)); return times(n + 1, w); });
fn('game-theory', 'bestDifference', 'best_difference', ['vi'], 'i', () => times(8, () => [arr(ri(1, 8), 1, 20)]), a => { const go = (l, r) => l > r ? 0 : Math.max(a[l] - go(l + 1, r), a[r] - go(l, r - 1)); return go(0, a.length - 1); });
fn('spanning-trees', 'spanningCost', 'spanning_cost', ['i', 'vvi'], 'i', () => times(10, () => { const n = ri(2, 5); return [n, edgesOf(n, ri(2, 8), 9)]; }), (n, e) => { const c = subsetsOf(e).filter(s => s.length === n - 1 && groupsOf(n, s) === 1).map(s => sum(s.map(x => x[2]))); return c.length ? Math.min(...c) : -1; });
fn('string-matching', 'failureTable', 'failure_table', ['s'], 'vi', () => [['abcabcab'], ['aaaa'], ...times(8, () => [word(ri(1, 9), 'ab')])], p => times(p.length, i => { const t = p.slice(0, i + 1); let k = i; while (k && !t.endsWith(t.slice(0, k))) k--; return k; }));
fn('string-matching', 'findAll', 'find_all', ['s', 's'], 'vi', () => [['aaaaa', 'aa'], ...times(10, () => [word(ri(4, 14), 'ab'), word(ri(1, 3), 'ab')])], (t, p) => times(t.length, i => i).filter(i => t.startsWith(p, i)));
fn('string-matching', 'repeatedBlock', 'repeated_block', ['s', 'i'], 'i', () => times(12, () => { const s = word(ri(3, 12), 'abc'); return [s, ri(1, 4)]; }), (s, k) => r => { const first = times(Math.max(0, s.length - k + 1), i => i).find(i => s.indexOf(s.slice(i, i + k)) < i); return r === (first ?? -1); });
fn('dp-bitmask', 'cheapestAssignment', 'cheapest_assignment', ['vvi'], 'i', () => times(6, () => { const n = ri(1, 5); return [grid(n, n, 1, 20)]; }), c => Math.min(...perms(c.map((_, i) => i)).map(p => sum(p.map((t, i) => c[i][t])))));
fn('number-theory', 'modPow', 'mod_pow', ['l', 'l'], 'l', () => [[2, 10], [2, 1000000005], [3, 0], [123456789, 987654321], [7, 13]], (a, n) => { let r = 1n, b = BigInt(a); for (let e = BigInt(n); e; e >>= 1n) { if (e & 1n) r = r * b % 1000000007n; b = b * b % 1000000007n; } return Number(r); });
fn('number-theory', 'smallestFactor', 'smallest_factor', ['i'], 'vi', () => [[1], [25], [30], [49], [60]], n => times(n + 1, x => { for (let d = 2; d <= x; d++) if (x % d === 0) return d; return x; }));

/* ---------- classes and pointer structures: hand-written drivers that print JSON ---------- */
const lists = times(6, i => arr(i, 0, 9));
const loops = [[5, 2], [4, 0], [3, -1], [1, 0], [6, 5], [2, -1]];                       // length, index the tail points to
const heapTree = () => { const t = [ri(0, 9)]; for (let i = 1; i < 15; i++) t[i] = t[(i - 1) >> 1] !== null && rnd() < .7 ? ri(0, 9) : null; return t; };
const trees = times(8, heapTree);
const bstOf = vals => { const t = Array(63).fill(null); for (const v of vals) { let i = 0; while (i < 63 && t[i] !== null && t[i] !== v) i = 2 * i + (v < t[i] ? 1 : 2); if (i < 63) t[i] = v; } return t; };
const bsts = [...times(5, () => bstOf(arr(ri(1, 8), 0, 40))), [10, 5, 15, null, null, 6, 20], [2, 1, 3], [1, 1], [1, null, 1], [5, 3, 8, 1, 6]];
const kid = (t, i) => i < t.length && t[i] !== null && t[i] !== undefined;
const heightOf = (t, i) => kid(t, i) ? 1 + Math.max(heightOf(t, 2 * i + 1), heightOf(t, 2 * i + 2)) : 0;
const inorder = (t, i = 0) => kid(t, i) ? [...inorder(t, 2 * i + 1), t[i], ...inorder(t, 2 * i + 2)] : [];
const stream = arr(20, -20, 20);
const lruOps = times(60, () => rnd() < .5 ? [0, ri(1, 5), 0] : [1, ri(1, 5), ri(10, 99)]);
const setOps = times(40, () => [ri(0, 1), ri(1, 6)]);
const words = [...new Set(times(8, () => word(ri(1, 4), 'ab')))], probes = times(14, () => word(ri(1, 4), 'ab'));
const unions = times(9, () => [ri(0, 7), ri(0, 7)]);
const bridgeGraphs = times(6, () => { const n = ri(2, 7); return [n, edgesOf(n, ri(1, 8))]; });
bridgeGraphs.push([2, [[0, 1], [0, 1]]]);
const base = arr(15, 1, 20), rangeOps = times(40, () => { const l = ri(0, 14); return rnd() < .4 ? [0, l, ri(1, 30)] : [1, l, ri(l, 14)]; });
const limits = [1, 9, 10, 11, 20, 100, 135, 987, 1000, 4321];
const parents = [-1, ...times(14, i => rnd() < .6 ? i : ri(0, i))];
const liftQ = [...times(30, () => [ri(0, 14), ri(0, 14)]), [14, 14], [13, 1]];
const highQ = [[14, 16], [14, 31], [14, 15], [0, 1]];
const chooseQ = [[5, 5], [5, 0], [3, 4], [4, -1], ...times(12, () => { const n = ri(0, 30); return [n, ri(0, n)]; })];

const J = JSON.stringify;
const pj = a => J(a).replace(/null/g, 'None').replace(/true/g, 'True').replace(/false/g, 'False');

const C = {
  'linked-lists': {
    want: [lists.map(a => [...a].reverse()), loops.map(([, at]) => at)],
    py: `r1 = []
for a in ${pj(lists)}:
    head = None
    for x in reversed(a): head = ListNode(x, head)
    n, o = reverse_list(head), []
    while n: o.append(n.val); n = n.next
    r1.append(o)
r2 = []
for size, at in ${pj(loops)}:
    v = [ListNode(i) for i in range(size)]
    for i in range(size - 1): v[i].next = v[i + 1]
    if at >= 0: v[-1].next = v[at]
    s = cycle_start(v[0])
    r2.append(s.val if s else -1)
out(r1); out(r2)`
  },
  recursion: {
    want: [[1024, 0.25, 1, 27, 0.5], [0, 1, 1, 2, 3, 5, 8, 13, 21, 34, 55], 102334155],
    py: `out([power(2, 10), power(2, -2), power(5, 0), power(3, 3), power(2, -1)]); out([fib(n) for n in range(11)]); out(fib(40))`
  },
  trees: {
    want: [trees.map(t => Math.max(...t.map((_, i) => kid(t, i) ? heightOf(t, 2 * i + 1) + heightOf(t, 2 * i + 2) : 0))), [...trees.map(t => times(4, d => t.slice(2 ** d - 1, 2 ** (d + 1) - 1).filter(x => x !== null)).filter(r => r.length)), []]],
    py: `r1, r2 = [], []
for t in ${pj(trees)}:
    r = grow(TreeNode, t, 0)
    r1.append(diameter(r)); r2.append(levels(r))
r2.append(levels(None)); out(r1); out(r2)`
  },
  bst: {
    want: [bsts.map(t => { const v = inorder(t); return v.every((x, i) => !i || v[i - 1] < x); }), bsts.map(t => inorder(t))],
    py: `r1, r2 = [], []
count = lambda n: 1 + count(n.left) + count(n.right) if n else 0
for t in ${pj(bsts)}:
    r = grow(Node, t, 0)
    r1.append(is_bst(r)); r2.append([kth_smallest(r, k) for k in range(1, count(r) + 1)])
out(r1); out(r2)`
  },
  heaps: {
    want: [stream.map((_, i) => { const s = stream.slice(0, i + 1).sort(asc), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; })],
    py: `m, r = MedianFinder(), []
for x in ${pj(stream)}: m.add(x); r.append(m.median())
out(r)`
  },
  design: {
    want: [(() => { const m = new Map(), o = []; for (const [t, k, v] of lruOps) { if (!t) { if (m.has(k)) { const x = m.get(k); m.delete(k); m.set(k, x); o.push(x); } else o.push(-1); } else { m.delete(k); m.set(k, v); if (m.size > 3) m.delete(m.keys().next().value); } } return o; })(),
      (() => { const s = new Set(), o = []; for (const [t, x] of setOps) { o.push(t ? !s.has(x) : s.has(x)); t ? s.add(x) : s.delete(x); } return o; })(), true],
    py: `c, r = LRUCache(3), []
for t, k, v in ${pj(lruOps)}:
    if t: c.put(k, v)
    else: r.append(c.get(k))
out(r)
s = RandomSet()
out([s.insert(x) if t else s.remove(x) for t, x in ${pj(setOps)}])
s.insert(42); s.insert(43); out({42, 43} <= {s.get_random() for _ in range(200)})`
  },
  tries: {
    want: [probes.map(p => words.includes(p)), probes.map(p => words.some(w => w.startsWith(p)))],
    py: `t = Trie()
for w in ${J(words)}: t.insert(w)
out([t.search(p) for p in ${J(probes)}]); out([t.starts_with(p) for p in ${J(probes)}])`
  },
  'union-find': {
    want: [unions.map(([a, b], i) => bfs(8, unions.slice(0, i), a)[b] < 0 && a !== b), groupsOf(8, unions), times(64, k => bfs(8, unions, k >> 3)[k & 7] >= 0)],
    py: `d = DSU(8)
out([d.unite(a, b) for a, b in ${pj(unions)}]); out(d.groups); out([d.find(k >> 3) == d.find(k & 7) for k in range(64)])`
  },
  'spanning-trees': {
    want: [bridgeGraphs.map(([n, e]) => e.filter((_, i) => groupsOf(n, e.filter((_, j) => j !== i)) > groupsOf(n, e)).map(x => [...x].sort(asc)).sort((p, q) => p[0] - q[0] || p[1] - q[1]))],
    fix: r => [r[0].map(g => g.map(x => [...x].sort(asc)).sort((p, q) => p[0] - q[0] || p[1] - q[1]))],
    py: `out([bridges(n, e) for n, e in ${pj(bridgeGraphs)}])`
  },
  'range-queries': {
    want: [(() => { const a = [...base], o = []; for (const [t, x, y] of rangeOps) t ? o.push(sum(a.slice(x, y + 1))) : a[x] = y; return o; })(), (() => { const a = [...base], o = []; for (const [t, x, y] of rangeOps) t ? o.push(Math.max(...a.slice(x, y + 1))) : a[x] = y; return o; })()],
    py: `a = ${pj(base)}
f, s, r1, r2 = Fenwick(15), SegTree(a), [], []
for i, x in enumerate(a): f.add(i, x)
for t, x, y in ${pj(rangeOps)}:
    if t: r1.append(f.range(x, y)); r2.append(s.query(x, y))
    else: f.add(x, y - a[x]); a[x] = y; s.set(x, y)
out(r1); out(r2)`
  },
  'dp-bitmask': {
    want: [limits.map(n => times(n, i => String(i + 1)).filter(s => new Set(s).size === s.length).length)],
    py: `out([distinct_digits(n) for n in ${J(limits)}])`
  },
  'binary-lifting': {
    want: (() => { const up = v => v < 0 ? [] : [v, ...up(parents[v])]; return [[...liftQ, ...highQ].map(([v, k]) => up(v)[k] ?? -1), liftQ.map(([a, b]) => up(a).find(x => up(b).includes(x)))]; })(),
    py: `t = Lifting(${J(parents)})
out([t.kth(v, k) for v, k in ${J([...liftQ, ...highQ])}]); out([t.lca(a, b) for a, b in ${J(liftQ)}])`
  },
  'number-theory': {
    want: (() => { const c = (n, k) => k < 0 || k > n ? 0n : k === 0 ? 1n : c(n - 1, k - 1) * BigInt(n) / BigInt(k); return [chooseQ.map(([n, k]) => Number(c(n, k) % 1000000007n)), times(39, i => { const x = i + 2; return times(x + 1, d => d).filter(d => d > 1 && x % d === 0 && !times(d, e => e > 1 && d % e === 0).some(Boolean)); })]; })(),
    py: `b, spf = Binomial(30), smallest_factor(40)
out([b.choose(n, k) for n, k in ${J(chooseQ)}]); out([prime_factors(x, spf) for x in range(2, 41)])`
  }
};

/* ---------- turn the tables into one Python program ---------- */
const cases = [];           // {lesson, name, args, ret, want}
const bodies = new Map([...lessons.keys()].map(id => [id, []]));
for (const f of F) for (const args of f.make()) {
  const id = cases.length, names = args.map((_, i) => `a${i}`);
  cases.push({ lesson: f.lesson, name: f.py, args: J(args), ret: f.ret, want: f.want(...structuredClone(args)) });
  const call = f.pyCall ?? `${f.py}(${names})`;
  bodies.get(f.lesson).push(`ID(${id})\n${args.map((x, i) => `a${i} = ${pj(x)}`).join('\n')}\n${f.pyRet || f.ret !== 'in' ? `out(${call})` : `${call}; out(a0)`}`);
}
for (const [lesson, c] of Object.entries(C)) {
  bodies.get(lesson).push(`ID(${cases.length})\n${c.py}`);
  cases.push({ lesson, name: 'classes', args: '', multi: true, fix: c.fix, want: c.want });
}
const pyHead = `import json, math
def clean(x):
    if isinstance(x, float): return -1 if math.isinf(x) else x
    if isinstance(x, (list, tuple)): return [clean(y) for y in x]
    return x
def ID(i): print('#%d' % i)
def out(x): print(json.dumps(clean(x)))
def grow(cls, t, i):
    if i >= len(t) or t[i] is None: return None
    return cls(t[i], grow(cls, t, 2 * i + 1), grow(cls, t, 2 * i + 2))
def run(templates, tests):
    env = dict(ID=ID, out=out, grow=grow)
    for t in templates: exec(t, env)
    exec(tests, env)
`;
const program = pyHead + [...lessons].map(([id, l]) => `run(${J(l.code.map(c => c.py))}, ${J(bodies.get(id).join('\n'))})`).join('\n');

/* ---------- run and compare ---------- */
const dir = mkdtempSync(path.join(tmpdir(), 'skyline-templates-'));
writeFileSync(path.join(dir, 'templates_check.py'), program);
const { stdout, stderr } = await new Promise(ok => execFile('python', ['-X', 'utf8', 'templates_check.py'], { cwd: dir, maxBuffer: 1 << 26, timeout: 110000 }, (err, stdout, stderr) => ok({ stdout, stderr: stderr || (err ? String(err) : '') })));
rmSync(dir, { recursive: true, force: true });

const deep = x => x.map(r => Array.isArray(r) ? [...r].sort((p, q) => p < q ? -1 : p > q ? 1 : 0) : r).sort((p, q) => J(p) < J(q) ? -1 : 1);
const got = new Map(); let cur;
for (const line of stdout.split(/\r?\n/)) { if (/^#\d+$/.test(line)) got.set(cur = +line.slice(1), []); else if (line) got.get(cur)?.push(JSON.parse(line)); }
const bad = [];
cases.forEach((c, i) => {
  let r = got.get(i), pass = false;
  if (r?.length) {
    if (c.multi) { if (c.fix) r = c.fix(r); pass = J(r) === J(c.want); }
    else { r = r[0]; pass = typeof c.want === 'function' ? c.want(r) : c.ret === 'deep' ? J(deep(r)) === J(deep(c.want)) : J(r) === J(c.want); }
  }
  if (!pass) bad.push(`${c.lesson}: ${c.name}${c.args}\n   got  ${J(r)}\n   want ${typeof c.want === 'function' ? '(checked by rule)' : J(c.want)}`);
});
const covered = new Set(cases.map(c => c.lesson)), ids = [...lessons.keys()];
const templates = ids.reduce((n, id) => n + lessons.get(id).code.length, 0);
console.log(`${lessons.size} lessons, ${templates} templates: ${cases.length - bad.length} of ${cases.length} checks passed`);
const missing = ids.filter(id => !covered.has(id));
if (missing.length) console.log('lessons without a check:', missing.join(' '));
if (stderr) console.log(stderr.slice(0, 3000));
if (bad.length) console.log('\n' + bad.slice(0, 25).join('\n'));
process.exitCode = bad.length || missing.length || stderr ? 1 : 0;
