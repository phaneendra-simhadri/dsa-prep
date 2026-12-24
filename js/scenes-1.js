/*
 * Dry runs. A scene is a short Python program plus a script that walks through it and describes every step.
 *   title, watch    heading and what to look out for
 *   code            the Python shown; `#@name` at the end of a line names that line for at('name', ...)
 *   in              inputs a reader can change: { key: [label, kind, value, limits] }
 *   try             ready-made inputs, mostly edge cases: [[label, { key: value }]]
 *   ask             variables that "Predict" mode may ask about
 *   legend          words for the colours used
 *   run(x, at)      calls at(line, sentence, variables, ...pictures) for every step and returns the result
 * tests/scenes.mjs runs the Python with a tracer and checks lines, variables and results of every step.
 */
globalThis.DR = globalThis.DR || {};
(function (DR) {
  'use strict';
  DR.scenes = {};
  const copy = v => Array.isArray(v) ? v.map(copy) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, copy(x)])) : v;
  const scene = (id, o) => {
    const at = {}; if (o.code) o.code = o.code.replace(/^\n|\n\s*$/g, '').split('\n').map((l, i) => { const m = /\s*#@(\w+)$/.exec(l); if (!m) return l; at[m[1]] = i; return l.slice(0, m.index); });
    o.at = at; o.id = id; o.in = o.in || {}; DR.scenes[id] = o;
  };
  DR.sceneInput = s => Object.fromEntries(Object.entries(s.in).map(([k, d]) => [k, copy(d[2])]));
  /** Every step of a scene for one input. */
  DR.play = (s, input) => {
    const frames = []; const at = (label, say, vars, ...views) => {
      if (label && s.at[label] === undefined) throw new Error(s.id + ': no line named ' + label);
      if (frames.length >= 900) throw new Error('This input takes too many steps to show.');
      frames.push({ line: label ? s.at[label] : -1, say, vars: copy(vars || {}), views: views.flat().filter(Boolean) });
    };
    const result = s.run(copy(input), at); return { frames, result };
  };

  /* ---------- pictures ---------- */
  const marks = (s, n) => Array.from({ length: n }, (_, i) => (typeof s === 'function' ? s(i) : s && s[i]) || '');
  const ptrs = p => Object.entries(p || {}).filter(e => typeof e[1] === 'number' && e[1] >= 0);
  const V = DR.views = {
    /** A row of boxes. s: state per box, p: named pointers, off: columns to skip, cols: columns in all, idx: first index (false: none), sub: small text under each box. */
    cells: (v, o) => { o = o || {}; return { t: 'cells', label: o.label || '', v: copy([...v]), s: marks(o.s, v.length), p: ptrs(o.p), idx: o.idx === undefined ? 0 : o.idx, off: o.off || 0, cols: o.cols || 0, sub: o.sub ? [...o.sub] : null, key: o.key || o.label || 'cells' }; },
    bars: (v, o) => { o = o || {}; return { t: 'bars', label: o.label || '', v: [...v], s: marks(o.s, v.length), p: ptrs(o.p), fill: o.fill || null, key: o.key || o.label || 'bars' }; },
    map: (label, entries, o) => ({ t: 'map', label, v: (entries instanceof Map ? [...entries] : Array.isArray(entries) ? entries : Object.entries(entries)).map(e => [String(e[0]), copy(e[1])]), hit: o && o.hit !== undefined ? String(o.hit) : null, add: o && o.add !== undefined ? String(o.add) : null, key: label }),
    /** Items in a line: kind 'stack' (open on the right), 'queue' (leaves on the left) or 'list'. */
    line: (label, v, o) => ({ t: 'line', label, v: copy([...v]), s: marks(o && o.s, v.length), kind: o && o.kind || 'list', key: label }),
    graph: (nodes, edges, o) => ({ t: 'graph', nodes: nodes.map(n => Object.assign({ s: '', sub: '', tag: '' }, n)), edges: edges.map(e => Object.assign({ s: '', text: '' }, e)), w: o && o.w || 340, h: o && o.h || 200, r: o && o.r || 17, label: o && o.label || '', key: 'graph' }),
    table: (rows, o) => { o = o || {}; const f = o.s; return { t: 'table', label: o.label || '', v: rows.map(r => [...r]), s: rows.map((r, i) => r.map((_, j) => (typeof f === 'function' ? f(i, j) : f && f[i + ',' + j]) || '')), rows: o.rows || null, cols: o.cols || null, tap: o.tap || '', wall: o.wall || null, small: !!o.small, key: o.key || o.label || 'table' }; },
    bits: (rows, width) => ({ t: 'bits', rows: rows.map(r => ({ label: r[0], v: r[1], s: r[2] || '', col: r[3] === undefined ? -1 : r[3] })), width, key: 'bits' }),
    ranges: (lo, hi, rows, o) => ({ t: 'ranges', lo, hi, rows: rows.map(r => ({ label: r[0], v: r[1].map(x => ({ a: x[0], b: x[1], s: x[2] || '', text: x[3] || '' })) })), at: o && o.at !== undefined ? o.at : null, ticks: o && o.ticks || null, key: 'ranges' }),
    race: (n, rows, limit) => ({ t: 'race', n, rows, limit, key: 'race' })
  };
  const { cells, bars, map, line, graph, table, bits } = V;
  const word = s => [...s], join = v => v.length ? v.join(', ') : 'nothing', times = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
  /** LeetCode-style level order list -> { nodes: [{ id, val, l, r, d, x }], root }, laid out by inorder position. */
  const tree = DR.treeOf = list => {
    const nodes = []; if (!list.length || list[0] === null) return { nodes, root: null };
    const make = (val, d) => { const n = { id: nodes.length, val, l: null, r: null, d }; nodes.push(n); return n; }, root = make(list[0], 0), q = [root]; let i = 1;
    while (q.length && i < list.length) { const n = q.shift(); for (const side of ['l', 'r']) if (i < list.length) { const v = list[i++]; if (v !== null) { n[side] = make(v, n.d + 1); q.push(n[side]); } } }
    let k = 0; const walk = n => { if (!n) return; walk(n.l); n.x = k++; walk(n.r); }; walk(root); return { nodes, root };
  };
  const drawTree = (T, o) => {
    const n = T.nodes.length, W = Math.max(340, n * 40), gap = W / (n + 1), depth = Math.max(0, ...T.nodes.map(x => x.d));
    return graph(T.nodes.map(x => ({ id: x.id, x: gap * (x.x + 1), y: 30 + x.d * 58, text: String(x.val), s: o.s && o.s(x) || '', sub: o.sub ? o.sub(x) || '' : '', tag: o.tag ? o.tag(x) || '' : '' })), T.nodes.flatMap(x => [x.l, x.r].filter(Boolean).map(c => ({ a: x.id, b: c.id, s: o.e && o.e(x, c) || '' }))), { w: W, h: 60 + depth * 58 + 14 });
  };
  Object.assign(DR, { sceneKit: { scene, copy, word, join, times, tree, drawTree } });

  /* ---------- level 1 ---------- */
  const SPEED = 1e7, spell = x => x < 1e6 ? Math.round(x).toLocaleString('en-US') : x < 1e9 ? +(x / 1e6).toPrecision(3) + ' million' : x < 1e12 ? +(x / 1e9).toPrecision(3) + ' billion' : x < 1e15 ? +(x / 1e12).toPrecision(3) + ' trillion' : 'a ' + (Math.floor(Math.log10(x)) + 1) + '-digit number';
  const wait = s => s < 0.01 ? 'instant' : s < 1 ? s.toFixed(2) + ' s' : s < 90 ? s.toFixed(s < 10 ? 1 : 0) + ' s' : s < 5400 ? Math.round(s / 60) + ' min' : s < 172800 ? Math.round(s / 3600) + ' h' : s < 3.2e7 ? Math.round(s / 86400) + ' days' : s < 3.2e9 ? Math.round(s / 3.15e7) + ' years' : 'forever';
  scene('growth', {
    title: 'The same input, six speeds', watch: 'Step through growing inputs and see which rows cross the one second line. Python manages very roughly ten million simple steps a second.',
    run(_, at) {
      const kinds = [['log n', n => Math.log2(n)], ['n', n => n], ['n log n', n => n * Math.log2(n)], ['n^2', n => n * n], ['n^3', n => n ** 3], ['2^n', n => n * Math.log10(2)]];
      const say = { 10: 'With 10 items everything is instant, even trying all subsets.', 20: 'At 20 items `2^n` is a million steps: still fine. That is why limits like `n <= 20` hint at subsets.', 100: 'At 100 items `2^n` is hopeless forever. `n^3` is only a million steps.', 500: '`n^3` now takes 12 seconds. A limit of 500 usually wants `n^2`, or an `n^3` with very little work inside.', 3000: '`n^2` sits right at the one second line. This is about its limit in Python.', 100000: 'The classic limit of 100,000: `n^2` takes a quarter of an hour, `n log n` is comfortable. Look for sorting, a heap, a hash map or two pointers.', 1000000: 'A million items: one or a few passes over the data, nothing more.', 1000000000: 'A billion is too long even to read. Only `log n` or a formula survives, so think of binary search on the answer.' };
      for (const n of [10, 20, 100, 500, 3000, 1e5, 1e6, 1e9]) at(null, say[n], { n }, V.race(n, kinds.map(([name, f]) => { const x = f(n), big = name === '2^n' && n > 300, steps = name === '2^n' ? big ? Infinity : 2 ** n : x, log = name === '2^n' ? x : Math.log10(Math.max(1, x)); return { name, steps: big ? 'a ' + (Math.floor(x) + 1).toLocaleString('en-US') + '-digit number' : spell(Math.max(1, steps)), time: wait(big ? Infinity : steps / SPEED), log, ok: steps <= SPEED * 1.0001 }; }), 7));
    }
  });

  scene('writeIndex', {
    title: 'Move the zeroes with a write index', watch: 'Everything left of `write` is finished. `read` runs ahead and hands back what belongs there.', ask: ['write'], legend: { now: 'being read', ok: 'finished part', win: 'just placed' },
    code: `
def move_zeroes(a):
    write = 0                                #@init
    for read in range(len(a)):               #@loop
        if a[read] != 0:                     #@test
            a[write], a[read] = a[read], a[write]    #@swap
            write += 1                       #@inc
`,
    in: { a: ['Numbers', 'ints', [0, 4, 0, 7, 1, 0, 3], { len: 12 }] }, try: [['No zeroes', { a: [3, 1, 2] }], ['Only zeroes', { a: [0, 0, 0] }], ['Zeroes last', { a: [5, 6, 0, 0] }]], fn: 'move_zeroes', out: 'a',
    run({ a }, at) {
      let write = 0; const v = (read, s) => cells(a, { p: { write, read }, s: i => s && s[i] || (i < write ? 'ok' : '') });
      at('init', 'Nothing is finished yet, so the first non-zero will go to position 0.', { write }, v());
      a.forEach((_, read) => {
        if (a[read] === 0) return at('test', `\`a[${read}]\` is 0. Leave it, and leave \`write\` where it is.`, { read, write }, v(read, { [read]: 'now' }));
        at('test', `\`a[${read}]\` is ${a[read]}, not zero, so it belongs at position ${write}.`, { read, write }, v(read, { [read]: 'now' }));
        const same = read === write; [a[write], a[read]] = [a[read], a[write]];
        at('swap', same ? 'It is already in the right place: swapping it with itself changes nothing.' : `Swap positions ${write} and ${read}. The zero moves back.`, { read, write }, v(read, { [write]: 'win' }));
        write++; at('inc', `The finished part grows to ${times(write, 'number')}.`, { read, write }, v(read));
      });
      at('loop', `Done in one pass. The ${write} non-zero numbers kept their order.`, { write }, cells(a, { s: i => i < write ? 'ok' : 'dim' })); return a;
    }
  });

  scene('kadane', {
    title: 'The best block, one number at a time', watch: '`here` is the best sum of a block that ends at the current number. It either extends the old block or starts again.', ask: ['here', 'best'], legend: { now: 'current number', ok: 'current block', win: 'best block' },
    code: `
def max_sub_array(a):
    here = best = a[0]                       #@init
    for x in a[1:]:                          #@loop
        here = max(x, here + x)              #@here
        best = max(best, here)               #@best
    return best                              #@ret
`,
    in: { a: ['Numbers', 'ints', [-2, 3, -1, 4, -6, 2, 1], { len: 12 }] }, try: [['All negative', { a: [-4, -1, -3] }], ['All positive', { a: [1, 2, 3] }], ['One big dip', { a: [5, -9, 6] }]], fn: 'max_sub_array',
    run({ a }, at) {
      let here = a[0], best = a[0], from = 0, b = [0, 0]; const v = (i, win) => cells(a, { s: k => win && k >= b[0] && k <= b[1] ? 'win' : k === i ? 'now' : k >= from && k < i ? 'ok' : '' });
      at('init', `Start with the block that is just the first number, ${a[0]}.`, { here, best }, v(0));
      for (let i = 1; i < a.length; i++) {
        const x = a[i], old = here; here = Math.max(x, old + x); if (old + x < x) from = i;
        at('here', old + x < x ? `The old block sums to ${old}, which only drags ${x} down. Start a new block here.` : `Extending gives ${old} + ${x} = ${old + x}, no worse than starting again at ${x}.`, { x, here, best }, v(i));
        const better = here > best; if (better) { best = here; b = [from, i]; }
        at('best', better ? `${here} beats the best so far.` : `${here} does not beat ${best}, so the best stays.`, { x, here, best }, v(i));
      }
      from = a.length; at('ret', `The best block sums to ${best}. Every number was looked at once.`, { best }, v(-1, true)); return best;
    }
  });

  scene('twoSum', {
    title: 'Two Sum with a map', watch: 'For each number, ask the map for its partner first. Only then store the number.', ask: ['target - x'], legend: { now: 'current number', win: 'the pair', ok: 'already in the map' },
    code: `
def two_sum(a, target):
    at = {}                                  #@init
    for i, x in enumerate(a):                #@loop
        if target - x in at:                 #@test
            return [at[target - x], i]       #@ret
        at[x] = i                            #@put
    return []                                #@none
`,
    in: { a: ['Numbers', 'ints', [8, 3, 11, 5, 2, 7], { len: 10 }], target: ['Target', 'int', 9, { min: -99, max: 99 }] }, try: [['Same number twice', { a: [3, 3], target: 6 }], ['Do not use one number twice', { a: [3, 2, 4], target: 6 }], ['No pair', { a: [1, 2, 3], target: 50 }]], fn: 'two_sum',
    run({ a, target }, at) {
      const m = new Map(); at('init', 'The map will remember which position each number was at.', { target }, cells(a), map('at: number to position', m));
      for (let i = 0; i < a.length; i++) {
        const x = a[i], need = target - x, hit = m.has(need), v = s => cells(a, { p: { i }, s: k => s && s[k] || (k === i ? 'now' : k < i ? 'ok' : '') });
        at('test', hit ? `${x} needs ${need}, and the map has it at position ${m.get(need)}.` : `${x} needs ${need}. The map does not have it.`, { i, x, 'target - x': need }, v(), map('at: number to position', m, { hit: hit ? need : undefined }));
        if (hit) { const r = [m.get(need), i]; at('ret', `Return positions ${r[0]} and ${r[1]}. One pass was enough.`, { i, x }, v({ [r[0]]: 'win', [i]: 'win' }), map('at: number to position', m, { hit: need })); return r; }
        m.set(x, i); at('put', `Remember that ${x} is at position ${i}, for a later partner.`, { i, x }, v(), map('at: number to position', m, { add: x }));
      }
      at('none', 'No number found its partner.', { target }, cells(a, { s: () => 'dim' }), map('at: number to position', m)); return [];
    }
  });

  scene('anagram', {
    title: 'Same letters, different order', watch: 'The first word pays letters in, the second takes them out. Nobody may go below zero.', legend: { now: 'current letter', ok: 'counted', bad: 'one too many' },
    code: `
def is_anagram(s, t):
    if len(s) != len(t):                     #@len
        return False                         #@no
    cnt = [0] * 26                           #@init
    for c in s:
        cnt[ord(c) - ord('a')] += 1          #@add
    for c in t:
        cnt[ord(c) - ord('a')] -= 1          #@sub
        if cnt[ord(c) - ord('a')] < 0:
            return False                     #@bad
    return True                              #@yes
`,
    in: { s: ['First word', 'word', 'listen', { len: 10 }], t: ['Second word', 'word', 'silent', { len: 10 }] }, try: [['One letter off', { s: 'rat', t: 'car' }], ['Same letters, wrong counts', { s: 'aab', t: 'abb' }], ['Different lengths', { s: 'ab', t: 'abc' }]], fn: 'is_anagram',
    run({ s, t }, at) {
      const cnt = {}, v = (i, j, st) => [cells(word(s), { label: 's', idx: false, s: k => k === i ? 'now' : i > k || i === undefined ? 'ok' : '' }), cells(word(t), { label: 't', idx: false, s: k => k === j ? st || 'now' : j > k ? 'ok' : '' })];
      if (s.length !== t.length) { at('len', `${s.length} letters against ${t.length}: they can not match.`, {}, v(-1, -1)); at('no', 'Different lengths, so the answer is False.', {}, v(-1, -1)); return false; }
      at('init', 'Both words have the same length. Start with all counts at zero.', {}, v(-1, -1), map('counts', cnt));
      [...s].forEach((c, i) => { cnt[c] = (cnt[c] || 0) + 1; at('add', `Pay in \`${c}\`: its count is now ${cnt[c]}.`, { c }, v(i, -1), map('counts', cnt, { add: c })); });
      for (let j = 0; j < t.length; j++) {
        const c = t[j]; cnt[c] = (cnt[c] || 0) - 1; at('sub', `Take out \`${c}\`: its count is now ${cnt[c]}.`, { c }, v(undefined, j, cnt[c] < 0 ? 'bad' : 'now'), map('counts', cnt, { add: c }));
        if (cnt[c] < 0) { at('bad', `There is no \`${c}\` left to take. The words differ, so stop here.`, { c }, v(undefined, j, 'bad'), map('counts', cnt, { hit: c })); return false; }
      }
      at('yes', 'Same length and no count ever went negative, so every letter was used exactly once.', {}, v(undefined, t.length), map('counts', cnt)); return true;
    }
  });

  scene('twoPointer', {
    title: 'Close in from both ends', watch: 'Each step rules out one number for good, because the row is sorted.', ask: ['total', 'l', 'r'], legend: { now: 'the two ends', win: 'the pair', dim: 'ruled out' },
    code: `
def pair_in_sorted(a, target):
    l, r = 0, len(a) - 1                     #@init
    while l < r:                             #@loop
        total = a[l] + a[r]                  #@sum
        if total == target:
            return [l, r]                    #@ret
        if total < target:
            l += 1                           #@left
        else:
            r -= 1                           #@right
    return []                                #@none
`,
    in: { a: ['Sorted numbers', 'sorted', [1, 3, 4, 6, 8, 11, 15], { len: 12 }], target: ['Target', 'int', 14, { min: -99, max: 199 }] }, try: [['No pair', { a: [1, 2, 5, 9], target: 12 }], ['The two ends', { a: [1, 4, 6, 9], target: 10 }]], fn: 'pair_in_sorted',
    run({ a, target }, at) {
      let l = 0, r = a.length - 1; const v = s => cells(a, { p: { l, r }, s: i => i < l || i > r ? 'dim' : i === l || i === r ? s || 'now' : '' });
      at('init', 'Put one finger on the smallest number and one on the largest.', { l, r }, v());
      while (l < r) {
        const total = a[l] + a[r]; at('sum', `${a[l]} + ${a[r]} = ${total}. The target is ${target}.`, { l, r, total }, v());
        if (total === target) { at('ret', `That is it: positions ${l} and ${r}.`, { l, r }, v('win')); return [l, r]; }
        if (total < target) { const x = a[l++]; at('left', `Too small. ${x} was already paired with the largest number left, so ${x} can go.`, { l, r, total }, v()); }
        else { const x = a[r--]; at('right', `Too big. ${x} was already paired with the smallest number left, so ${x} can go.`, { l, r, total }, v()); }
      }
      at('none', 'The fingers met. Every number was ruled out, so there is no pair.', { l, r }, v('dim')); return [];
    }
  });

  scene('water', {
    title: 'Container with most water', watch: 'The lower wall limits the water. Keeping it while the box gets narrower can never help, so drop it.', ask: ['best'], legend: { now: 'the two walls', win: 'best so far', dim: 'ruled out' },
    code: `
def max_area(h):
    l, r = 0, len(h) - 1                     #@init
    best = 0
    while l < r:
        best = max(best, (r - l) * min(h[l], h[r]))    #@area
        if h[l] < h[r]:
            l += 1                           #@left
        else:
            r -= 1                           #@right
    return best                              #@ret
`,
    in: { h: ['Wall heights', 'ints', [1, 8, 6, 2, 5, 4, 8, 3, 7], { min: 0, max: 20, len: 12, least: 2 }] }, try: [['Two equal towers', { h: [9, 1, 1, 9] }], ['A staircase', { h: [1, 2, 3, 4, 5, 6] }]], fn: 'max_area',
    run({ h }, at) {
      let l = 0, r = h.length - 1, best = 0, b = [0, 0]; const v = (fill, win) => bars(h, { p: win ? {} : { l, r }, fill, s: i => win ? i === b[0] || i === b[1] ? 'win' : 'dim' : i < l || i > r ? 'dim' : i === l || i === r ? 'now' : '' });
      at('init', 'Start as wide as possible.', { l, r }, v());
      while (l < r) {
        const low = Math.min(h[l], h[r]), area = (r - l) * low, better = area > best; if (better) { best = area; b = [l, r]; }
        at('area', `Width ${r - l} times the lower wall ${low} is ${area}. ${better ? 'A new best.' : 'Not better than ' + best + '.'}`, { l, r, best }, v([l, r, low]));
        if (h[l] < h[r]) { l++; at('left', 'The left wall is lower. Every narrower box that keeps it holds less, so move on from it.', { l, r, best }, v()); }
        else { r--; at('right', h[l] === h[r + 1] ? 'Both walls are equally high. Either one can go, because the other can not raise the water alone.' : 'The right wall is lower. Every narrower box that keeps it holds less, so move on from it.', { l, r, best }, v()); }
      }
      at('ret', `The best box holds ${best}.`, { best }, v([b[0], b[1], Math.min(h[b[0]], h[b[1]])], true)); return best;
    }
  });

  scene('window', {
    title: 'A window that never repeats a letter', watch: 'The right edge takes letters in. The left edge moves only when the window breaks the rule.', ask: ['left', 'best'], legend: { ok: 'in the window', now: 'just taken in', bad: 'appears twice', dim: 'left behind' },
    code: `
def longest_unique(s):
    cnt = Counter()
    left = best = 0                          #@init
    for right, c in enumerate(s):
        cnt[c] += 1                          #@take
        while cnt[c] > 1:
            cnt[s[left]] -= 1
            left += 1                        #@drop
        best = max(best, right - left + 1)   #@best
    return best                              #@ret
`,
    in: { s: ['Letters', 'word', 'pwwkew', { len: 14 }] }, try: [['All the same', { s: 'bbbb' }], ['A far repeat', { s: 'abcdaef' }]], fn: 'longest_unique',
    run({ s }, at) {
      const cnt = {}; let left = 0, best = 0, b = [0, -1]; const live = () => Object.entries(cnt).filter(e => e[1]);
      const v = (right, bad, win) => [cells(word(s), { p: win ? {} : { left, right }, s: i => win ? i >= b[0] && i <= b[1] ? 'win' : 'dim' : i < left ? 'dim' : i > right || right === undefined ? '' : bad && s[i] === bad ? 'bad' : i === right ? 'now' : 'ok' }), win ? null : map('letters in the window', live(), { hit: bad })];
      at('init', 'The window starts empty.', { left, best }, v());
      [...s].forEach((c, right) => {
        cnt[c] = (cnt[c] || 0) + 1; at('take', cnt[c] > 1 ? `Take in \`${c}\`. Now it is in the window twice, which breaks the rule.` : `Take in \`${c}\`. Every letter is still unique.`, { right, c, left, best }, v(right, cnt[c] > 1 ? c : undefined));
        while (cnt[c] > 1) { const out = s[left]; cnt[out]--; left++; at('drop', `Drop \`${out}\` on the left. ${cnt[c] > 1 ? 'Still two `' + c + '`, keep going.' : 'The window is valid again.'}`, { right, c, left, best }, v(right, cnt[c] > 1 ? c : undefined)); }
        const len = right - left + 1, better = len > best; if (better) { best = len; b = [left, right]; }
        at('best', better ? `The window has ${times(len, 'letter')}: a new best.` : `The window has ${times(len, 'letter')}. The best stays ${best}.`, { right, left, best }, v(right));
      });
      at('ret', `The longest stretch without a repeat has ${times(best, 'letter')}. Each edge only ever moved right, so this is linear.`, { best }, v(undefined, undefined, true)); return best;
    }
  });

  scene('prefixMap', {
    title: 'Count the blocks that sum to k', watch: 'A block sums to `k` when the running total now is exactly `k` more than a running total from earlier.', ask: ['prefix', 'count'], legend: { now: 'current number', win: 'a block that sums to k' },
    code: `
def subarray_sum(a, k):
    seen = {0: 1}                            #@init
    prefix = count = 0
    for x in a:
        prefix += x                          #@add
        count += seen.get(prefix - k, 0)     #@count
        seen[prefix] = seen.get(prefix, 0) + 1    #@put
    return count                             #@ret
`,
    in: { a: ['Numbers', 'ints', [3, 4, -2, 2, 5, 2], { len: 10 }], k: ['k', 'int', 7, { min: -99, max: 99 }] }, try: [['Zeroes count too', { a: [0, 0, 5], k: 0 }], ['Negative numbers', { a: [1, -1, 1, -1], k: 0 }]], fn: 'subarray_sum',
    run({ a, k }, at) {
      const seen = new Map([[0, 1]]), where = new Map([[0, [0]]]); let prefix = 0, count = 0; const v = (i, from) => cells(a, { s: j => from !== undefined && j >= from && j <= i ? 'win' : j === i ? 'now' : '' }), M = o => map('seen: running total to how often', seen, o);
      at('init', 'Before any number the running total is 0. Write that down once: blocks may start at the very beginning.', { k }, v(-1), M());
      a.forEach((x, i) => {
        prefix += x; at('add', `The running total becomes ${prefix}.`, { x, prefix, count }, v(i), M());
        const need = prefix - k, n = seen.get(need) || 0; count += n; const from = n ? where.get(need).at(-1) : undefined;
        at('count', n ? `${prefix} - ${k} = ${need} was seen ${n === 1 ? 'once' : n + ' times'}, so ${n === 1 ? 'one block ends' : n + ' blocks end'} here.` : `${prefix} - ${k} = ${need} was never a running total, so no block ends here.`, { x, prefix, 'prefix - k': need, count }, v(i, from), M({ hit: n ? need : undefined }));
        seen.set(prefix, (seen.get(prefix) || 0) + 1); where.set(prefix, [...(where.get(prefix) || []), i + 1]);
        at('put', `Write down the total ${prefix} for later.`, { prefix, count }, v(i), M({ add: prefix }));
      });
      at('ret', `${count === 1 ? '1 block sums' : count + ' blocks sum'} to ${k}, found in one pass.`, { count }, v(-1), M()); return count;
    }
  });

  scene('sort', {
    title: 'Merge sort', watch: 'Two sorted piles become one by always taking the smaller front card.', ask: ['mid'], legend: { ok: 'the part being sorted', now: 'smaller front, taken', cmp: 'the other front' },
    code: `
def merge_sort(a):
    if len(a) <= 1:
        return a                             #@base
    mid = len(a) // 2                        #@mid
    left, right = merge_sort(a[:mid]), merge_sort(a[mid:])    #@halves
    out = []
    i = j = 0                                #@start
    while i < len(left) and j < len(right):
        if left[i] <= right[j]:
            out.append(left[i])              #@fromleft
            i += 1
        else:
            out.append(right[j])             #@fromright
            j += 1
    return out + left[i:] + right[j:]        #@ret
`,
    in: { a: ['Numbers', 'ints', [6, 2, 9, 4, 1, 7], { len: 8 }] }, try: [['Already sorted', { a: [1, 2, 3, 4] }], ['Backwards', { a: [5, 4, 3, 2, 1] }], ['Equal numbers', { a: [2, 1, 2, 1] }]], fn: 'merge_sort',
    run({ a }, at) {
      const full = a.slice(); const whole = (l, n) => cells(full, { label: 'whole list', idx: false, s: i => i >= l && i < l + n ? 'ok' : 'dim' });
      const go = (b, l) => {
        if (b.length <= 1) return b;
        const mid = b.length >> 1; at('mid', `Split ${b.length} numbers into ${mid} and ${b.length - mid}, and sort each half first.`, { a: b, mid }, whole(l, b.length));
        const left = go(b.slice(0, mid), l), right = go(b.slice(mid), l + mid), out = []; let i = 0, j = 0;
        const v = side => [whole(l, b.length), cells(left, { label: 'left', idx: false, s: k => k < i ? 'dim' : k === i ? side === 'l' ? 'now' : side ? 'cmp' : '' : '' }), cells(right, { label: 'right', idx: false, s: k => k < j ? 'dim' : k === j ? side === 'r' ? 'now' : side ? 'cmp' : '' : '' }), cells(out, { label: 'out', idx: false, cols: b.length, s: k => k === out.length - 1 && side ? 'now' : 'ok' })];
        at('start', `Both halves are sorted: ${join(left)} and ${join(right)}. Merge them.`, { i, j }, v());
        while (i < left.length && j < right.length) {
          if (left[i] <= right[j]) { out.push(left[i]); at('fromleft', `${left[i]} is ${left[i] === right[j] ? 'equal, and the left one goes first to keep the sort stable' : 'smaller than ' + right[j]}. Take it.`, { i, j, out }, v('l')); i++; }
          else { out.push(right[j]); at('fromright', `${right[j]} is smaller than ${left[i]}. Take it.`, { i, j, out }, v('r')); j++; }
        }
        const res = out.concat(left.slice(i), right.slice(j)); res.forEach((x, k) => { full[l + k] = x; });
        at('ret', `One half is empty, so the rest of the other (${join(left.slice(i).concat(right.slice(j)))}) can follow as it is.`, { i, j, out }, whole(l, b.length)); return res;
      };
      if (a.length <= 1) at('base', 'A list with one number is already sorted.', { a }, whole(0, a.length)); return go(a, 0);
    }
  });

  scene('bsearch', {
    title: 'Find the first yes', watch: 'The question is "is this number at least the target?". Answers read no, no, yes, yes. Halve the unknown part until one place is left.', ask: ['mid', 'lo', 'hi'], legend: { now: 'the middle', dim: 'decided', win: 'the answer' },
    code: `
def lower_bound(a, target):
    lo, hi = 0, len(a)                       #@init
    while lo < hi:
        mid = (lo + hi) // 2                 #@mid
        if a[mid] >= target:
            hi = mid                         #@yes
        else:
            lo = mid + 1                     #@no
    return lo                                #@ret
`,
    in: { a: ['Sorted numbers', 'sorted', [2, 3, 5, 5, 8, 12, 15, 21], { len: 14 }], target: ['Target', 'int', 5, { min: -99, max: 99 }] }, try: [['Not in the list', { a: [1, 4, 9], target: 6 }], ['Bigger than all', { a: [1, 4, 9], target: 10 }], ['Smaller than all', { a: [1, 4, 9], target: 0 }]], fn: 'lower_bound',
    run({ a, target }, at) {
      let lo = 0, hi = a.length; const v = (mid, end) => cells(a, { p: end ? { answer: lo } : { lo, mid, hi }, s: i => end ? i === lo ? 'win' : 'dim' : i === mid ? 'now' : i < lo || i >= hi ? 'dim' : '' });
      at('init', `The answer is somewhere from 0 to ${a.length}. ${a.length} itself means "no number is big enough".`, { lo, hi }, v());
      while (lo < hi) {
        const mid = (lo + hi) >> 1; at('mid', `Look at position ${mid}, in the middle of ${lo} and ${hi}: it holds ${a[mid]}.`, { lo, hi, mid }, v(mid));
        if (a[mid] >= target) { hi = mid; at('yes', `${a[mid]} is at least ${target}: yes. This could be the first yes, so keep it as \`hi\` and drop everything to its right.`, { lo, hi, mid }, v()); }
        else { lo = mid + 1; at('no', `${a[mid]} is less than ${target}: no. The first yes must be further right.`, { lo, hi, mid }, v()); }
      }
      at('ret', lo === a.length ? `Everything is smaller than ${target}, so the answer is ${lo}, one past the end.` : `One place is left: position ${lo}, holding ${a[lo]}${a[lo] === target ? '.' : `, where ${target} would be inserted.`}`, { lo, hi }, v(-1, true)); return lo;
    }
  });

  scene('answerSearch', {
    title: 'Binary search on the answer', watch: 'There is no sorted list here, only speeds. Slow speeds fail, fast speeds work, and the switch happens once.', ask: ['speed', 'hours'], legend: { now: 'speed being tested', ok: 'known to work', dim: 'known to fail', win: 'the answer' },
    code: `
def min_speed(piles, h):
    lo, hi = 1, max(piles)                   #@init
    while lo < hi:
        speed = (lo + hi) // 2               #@mid
        hours = sum((p + speed - 1) // speed for p in piles)    #@hours
        if hours <= h:
            hi = speed                       #@yes
        else:
            lo = speed + 1                   #@no
    return lo                                #@ret
`,
    in: { piles: ['Banana piles', 'ints', [3, 6, 7, 11], { min: 1, max: 16, len: 6 }], h: ['Hours', 'int', 8, { min: 1, max: 99 }] }, try: [['Barely enough hours', { piles: [3, 6, 7, 11], h: 4 }], ['Plenty of time', { piles: [3, 6, 7, 11], h: 27 }]], fn: 'min_speed',
    fix(x) { x.h = Math.max(x.h, x.piles.length); return x; },
    run({ piles, h }, at) {
      let lo = 1, hi = Math.max(...piles), work = hi; const top = hi, v = (speed, end) => cells(Array.from({ length: top }, (_, i) => i + 1), { label: 'speeds', idx: false, p: end ? {} : { lo: lo - 1, speed: speed ? speed - 1 : null, hi: hi - 1 }, s: i => end ? i === lo - 1 ? 'win' : i < lo ? 'dim' : 'ok' : i + 1 === speed ? 'now' : i + 1 < lo ? 'dim' : i + 1 >= work ? 'ok' : '' });
      const eat = speed => table([piles, piles.map(p => speed ? Math.ceil(p / speed) : '')], { label: 'piles', rows: ['bananas', 'hours'], small: true });
      at('init', `Eating ${top} an hour finishes any pile in one hour, so the answer is from 1 to ${top}.`, { lo, hi }, v(), eat());
      while (lo < hi) {
        const speed = (lo + hi) >> 1, hours = piles.reduce((t, p) => t + Math.ceil(p / speed), 0);
        at('mid', `Test the middle speed, ${speed}.`, { lo, hi, speed }, v(speed), eat()); at('hours', `At ${speed} an hour it takes ${piles.map(p => Math.ceil(p / speed)).join(' + ')} = ${hours} hours. ${h} are allowed.`, { lo, hi, speed, hours }, v(speed), eat(speed));
        if (hours <= h) { hi = work = speed; at('yes', 'Fast enough. A slower speed might be too, so look left and keep this one.', { lo, hi, speed, hours }, v(), eat(speed)); }
        else { lo = speed + 1; at('no', 'Too slow, and every slower speed is too. Look right.', { lo, hi, speed, hours }, v(), eat(speed)); }
      }
      at('ret', `${lo} is the slowest speed that still works.`, { lo, hi }, v(null, true), eat(lo)); return lo;
    }
  });

  scene('brackets', {
    title: 'Matching brackets', watch: 'The stack holds the closers we are waiting for. The most recent one must come first.', legend: { now: 'current character', ok: 'matched so far', bad: 'the problem' },
    code: `
def valid_brackets(s):
    closer = {'(': ')', '[': ']', '{': '}'}
    need = []                                #@init
    for c in s:                              #@loop
        if c in closer:
            need.append(closer[c])           #@push
        elif not need or need.pop() != c:    #@pop
            return False                     #@bad
    return not need                          #@ret
`,
    in: { s: ['Brackets', 'brackets', '{[()]}()', { len: 14 }] }, try: [['Crossed', { s: '([)]' }], ['Never closed', { s: '(()' }], ['Closed too early', { s: ')(' }]], fn: 'valid_brackets',
    run({ s }, at) {
      const need = [], close = { '(': ')', '[': ']', '{': '}' }, v = (i, st) => [cells(word(s), { idx: false, s: k => k === i ? st || 'now' : k < i ? 'ok' : '' }), line('need: closers we wait for', need, { kind: 'stack', s: k => k === need.length - 1 ? 'cmp' : '' })];
      at('init', 'Nothing is open yet.', { need }, v(-1));
      for (let i = 0; i < s.length; i++) {
        const c = s[i]; if (close[c]) { need.push(close[c]); at('push', `\`${c}\` opens. From now on the next closer has to be \`${close[c]}\`.`, { c, need }, v(i)); continue; }
        if (!need.length) { at('bad', `\`${c}\` closes something, but nothing is open.`, { c }, v(i, 'bad')); return false; }
        const top = need.pop(); if (top !== c) { at('bad', `We were waiting for \`${top}\` but got \`${c}\`. The pairs cross.`, { c }, v(i, 'bad')); return false; }
        at('pop', `\`${c}\` is exactly the closer on top. That pair is done.`, { c, need }, v(i));
      }
      at('ret', need.length ? `The text is over but ${times(need.length, 'closer')} never came. Not valid.` : 'Everything that was opened got closed. Valid.', { need }, v(s.length)); return !need.length;
    }
  });

  scene('reverseList', {
    title: 'Turn the arrows around', watch: 'Save the next node before you flip the arrow, or the rest of the list is lost.', ask: ['prev', 'head', 'nxt'], legend: { now: 'the node being flipped', ok: 'already reversed' },
    code: `
def reverse_list(head):
    prev = None                              #@init
    while head:                              #@loop
        nxt = head.next                      #@save
        head.next = prev                     #@flip
        prev = head
        head = nxt                           #@step
    return prev                              #@ret
`,
    in: { head: ['Node values', 'list', [1, 2, 3, 4], { len: 7 }] }, try: [['One node', { head: [7] }], ['Empty list', { head: [] }]], fn: 'reverse_list',
    run({ head: v }, at) {
      const n = v.length, next = v.map((_, i) => i + 1 < n ? i + 1 : null), W = Math.max(340, (n + 1) * 62), x = i => 34 + (i + 0.5) * (W - 68) / Math.max(1, n), val = i => i === null || i === undefined ? null : v[i]; let prev = null, head = n ? 0 : null, nxt;
      const draw = () => { const tags = {}; for (const [name, i] of [['prev', prev], ['head', head], ['nxt', nxt]]) if (i !== null && i !== undefined) (tags[i] = tags[i] || []).push(name); return graph(v.map((t, i) => ({ id: i, x: x(i), y: 62, text: String(t), tag: (tags[i] || []).join(', '), s: i === head ? 'now' : next[i] === null || next[i] < i ? prev !== null && i <= prev ? 'ok' : '' : '' })), next.flatMap((b, i) => b === null ? [] : [{ a: i, b, dir: true, s: b < i ? 'ok' : '' }]), { w: W, h: 104 }); };
      at('init', n ? 'The new list is empty so far: `prev` is None.' : 'The list is empty, so there is nothing to turn.', { prev: null, head: val(head) }, draw());
      while (head !== null) {
        nxt = next[head]; at('save', nxt === null ? 'Save what comes next: None. This is the last node.' : `Save the next node, ${v[nxt]}. The arrow to it is about to disappear.`, { prev: val(prev), head: val(head), nxt: val(nxt) }, draw());
        next[head] = prev; at('flip', prev === null ? `Point ${v[head]} at None. It will be the new tail.` : `Point ${v[head]} back at ${v[prev]}.`, { prev: val(prev), head: val(head), nxt: val(nxt) }, draw());
        prev = head; head = nxt; nxt = undefined; at('step', head === null ? 'Step forward. `head` is None, so the loop ends.' : 'Step forward: `prev` and `head` each move one node on.', { prev: val(prev), head: val(head) }, draw());
      }
      at('ret', prev === null ? 'Return None.' : `Return \`prev\`: the old tail ${v[prev]} is the new head.`, { prev: val(prev) }, draw()); return v.slice().reverse();
    }
  });

  scene('cycle', {
    title: 'Fast and slow', watch: 'Inside the loop the fast one gains one node per step, so they must meet. A second race finds where the loop begins.', ask: ['slow', 'fast'], legend: { now: 'slow', cmp: 'fast', win: 'both, or the answer' },
    code: `
def cycle_start(head):
    slow = fast = head                       #@init
    while fast and fast.next:                #@loop
        slow = slow.next
        fast = fast.next.next                #@move
        if slow is fast:
            slow = head                      #@reset
            while slow is not fast:
                slow = slow.next
                fast = fast.next             #@walk
            return slow                      #@ret
    return None                              #@none
`,
    in: { tail: ['Nodes before the loop', 'int', 3, { min: 0, max: 6 }], loop: ['Nodes in the loop', 'int', 5, { min: 0, max: 8 }] }, try: [['No loop', { tail: 5, loop: 0 }], ['Loop from the start', { tail: 0, loop: 4 }]], fn: 'cycle_start', build: 'cycle',
    run({ tail, loop }, at) {
      const n = tail + loop, next = i => i + 1 < n ? i + 1 : loop ? tail : null, R = loop > 1 ? Math.max(30, loop * 11) : 0, W = Math.max(340, tail * 46 + 2 * R + 80), cx = W - R - 36, cy = Math.max(60, R + 42);
      const pos = i => i < tail ? [cx - R - 46 * (tail - i), cy] : loop <= 1 ? [cx, cy] : [cx - R * Math.cos((i - tail) / loop * 2 * Math.PI), cy - R * Math.sin((i - tail) / loop * 2 * Math.PI)];
      const v = (slow, fast, ans) => graph(Array.from({ length: n }, (_, i) => ({ id: i, x: pos(i)[0], y: pos(i)[1], text: String(i + 1), tag: ans ? '' : [i === slow ? 'slow' : '', i === fast ? 'fast' : ''].filter(Boolean).join(', '), s: ans ? i === slow ? 'win' : '' : i === slow && i === fast ? 'win' : i === slow ? 'now' : i === fast ? 'cmp' : '' })), Array.from({ length: n }, (_, i) => next(i) === null ? null : { a: i, b: next(i), dir: true }).filter(Boolean), { w: W, h: 2 * cy });
      if (!n) { at('init', 'The list is empty.', { slow: null, fast: null }); at('none', 'No nodes, no loop.', {}); return null; }
      let slow = 0, fast = 0; const V2 = () => ({ slow: slow === null ? null : slow + 1, fast: fast === null ? null : fast + 1 }); at('init', 'Both start at the head.', V2(), v(slow, fast));
      while (fast !== null && next(fast) !== null) {
        slow = next(slow); fast = next(next(fast)); at('move', slow === fast ? `They meet at node ${slow + 1}. So there is a loop.` : fast === null ? 'Fast fell off the end.' : `Slow goes one step to ${slow + 1}, fast goes two to ${fast + 1}.`, V2(), v(slow, fast));
        if (slow === fast) {
          slow = 0; at('reset', `The head is exactly as far from the start of the loop as the meeting point is${loop > 1 ? ', give or take full laps' : ''}. So send slow back to the head and walk both one step at a time.`, V2(), v(slow, fast));
          while (slow !== fast) { slow = next(slow); fast = next(fast); at('walk', slow === fast ? 'They meet again, and this time at the start of the loop.' : 'One step each.', V2(), v(slow, fast)); }
          at('ret', `The loop starts at node ${slow + 1}.`, { slow: slow + 1 }, v(slow, fast, true)); return slow + 1;
        }
      }
      at('none', 'Fast ran out of nodes, so the list ends: there is no loop.', V2(), v(slow, fast)); return null;
    }
  });

  scene('fib', {
    title: 'Recursion that remembers', watch: 'Without the cache every grey branch would be worked out again. With it, each value is computed once.', ask: ['n'], legend: { now: 'running', ok: 'computed', win: 'answered from the cache' },
    code: `
@lru_cache(maxsize=None)
def fib(n):                                  #@call
    if n <= 1:
        return n                             #@base
    return fib(n - 1) + fib(n - 2)           #@ret
`,
    in: { n: ['n', 'int', 6, { min: 0, max: 9 }] }, try: [['A base case', { n: 1 }], ['Bigger', { n: 9 }]], fn: 'fib',
    run({ n }, at) {
      const nodes = [], edges = [], memo = {}, cost = []; for (let i = 0; i <= n; i++) cost[i] = i < 2 ? 1 : 1 + cost[i - 1] + cost[i - 2];
      const plan = (k, d, kids) => ({ k, d, kids }), seen = new Set(), build = (k, d) => { if (k < 2 || seen.has(k)) { seen.add(k); return plan(k, d, []); } const l = build(k - 1, d + 1); seen.add(k); return plan(k, d, [l, build(k - 2, d + 1)]); }, root = build(n, 0);
      let leaf = 0; const flat = [], lay = t => { t.id = flat.length; flat.push(t); if (!t.kids.length) t.x = leaf++; else { t.kids.forEach(lay); t.x = (t.kids[0].x + t.kids.at(-1).x) / 2; } }; lay(root);
      const W = Math.max(340, leaf * 58 + 30), H = Math.max(...flat.map(t => t.d)) * 48 + 78, X = t => (t.x + 0.5) * W / leaf, state = {}, sub = {};
      const v = () => graph(flat.filter(t => state[t.id]).map(t => ({ id: t.id, x: X(t), y: 24 + t.d * 48, text: 'fib ' + t.k, wide: true, s: state[t.id], sub: sub[t.id] || '' })), flat.flatMap(t => t.kids.filter(c => state[c.id]).map(c => ({ a: t.id, b: c.id }))), { w: W, h: H });
      const go = t => {
        state[t.id] = 'now'; at('call', `\`fib(${t.k})\` is called for the first time.`, { n: t.k }, v());
        if (t.k < 2) { memo[t.k] = t.k; state[t.id] = 'ok'; sub[t.id] = '= ' + t.k; at('base', `Base case: \`fib(${t.k})\` is ${t.k}.`, { n: t.k }, v()); return t.k; }
        const parts = t.kids.map(c => { if (memo[c.k] !== undefined) { state[c.id] = 'win'; sub[c.id] = '= ' + memo[c.k]; at('ret', `\`fib(${c.k})\` is in the cache: ${memo[c.k]}.${cost[c.k] > 1 ? ` That saves ${cost[c.k]} calls.` : ''}`, { n: t.k }, v()); return memo[c.k]; } return go(c); });
        const r = parts[0] + parts[1]; memo[t.k] = r; state[t.id] = 'ok'; sub[t.id] = '= ' + r; at('ret', `\`fib(${t.k})\` = ${parts[0]} + ${parts[1]} = ${r}. Remember it.`, { n: t.k }, v()); return r;
      };
      const r = go(root); if (n > 1) at('ret', `The answer is ${r}. Only ${n + 1} real calls ran instead of ${cost[n]}.`, { n }, v()); return r;
    }
  });

  scene('traversal', {
    title: 'One walk, three orders', watch: 'The walk is always the same. The orders differ only in when a node is written down: before, between or after its children.', ask: ['node'], legend: { now: 'at this node', ok: 'finished', cmp: 'waiting for its children' },
    code: `
def walk(node):                              #@call
    if not node:
        return
    pre.append(node.val)                     #@pre
    walk(node.left)
    ino.append(node.val)                     #@ino
    walk(node.right)
    post.append(node.val)                    #@post
`,
    in: { node: ['Tree, level by level', 'tree', [4, 2, 6, 1, 3, null, 7], { len: 15 }] }, try: [['A search tree', { node: [5, 3, 8, 2, 4, 7, 9] }], ['Leaning left', { node: [3, 2, null, 1] }]], fn: 'walk', out: '[pre, ino, post]', setup: 'pre, ino, post = [], [], []',
    run({ node }, at) {
      const T = tree(node), pre = [], ino = [], post = [], s = {}; const v = () => [drawTree(T, { s: x => s[x.id] }), line('before its children (preorder)', pre), line('between them (inorder)', ino), line('after them (postorder)', post)];
      const go = x => { if (!x) return; s[x.id] = 'now'; pre.push(x.val); at('pre', `Arrive at ${x.val}. Preorder writes it down straight away.`, { node: x.val, pre }, v()); s[x.id] = 'cmp'; go(x.l); s[x.id] = 'now'; ino.push(x.val); at('ino', `${x.l ? 'Everything on the left is done' : 'There is nothing on the left'}. Inorder writes ${x.val} down now.`, { node: x.val, ino }, v()); s[x.id] = 'cmp'; go(x.r); s[x.id] = 'ok'; post.push(x.val); at('post', `Both sides of ${x.val} are done. Postorder writes it down last.`, { node: x.val, post }, v()); };
      if (!T.root) at('call', 'The tree is empty, so there is nothing to visit.', {}); go(T.root); return [pre, ino, post];
    }
  });

  scene('diameter', {
    title: 'Return one thing, record another', watch: 'Each node tells its parent its height. On the way it checks the longest path that bends at itself.', ask: ['l', 'r', 'best'], legend: { now: 'at this node', ok: 'height known', win: 'the longest path' },
    code: `
def diameter(root):
    best = 0
    def height(node):
        nonlocal best
        if not node:
            return 0
        l, r = height(node.left), height(node.right)    #@both
        best = max(best, l + r)              #@best
        return 1 + max(l, r)                 #@ret
    height(root)
    return best                              #@end
`,
    in: { root: ['Tree, level by level', 'tree', [1, 2, 3, 4, 5, null, null, 6, null, null, 7], { len: 15 }] }, try: [['The path avoids the root', { root: [1, 2, null, 3, 4, 5, null, null, 6] }], ['A single chain', { root: [1, 2, null, 3, null, 4] }]], fn: 'diameter',
    run({ root }, at) {
      const T = tree(root), h = {}, s = {}; let best = 0, top = null; const path = new Set();
      const v = () => drawTree(T, { s: x => path.has(x.id) ? 'win' : s[x.id], sub: x => h[x.id] ? 'height ' + h[x.id] : '', e: (a, b) => path.has(a.id) && path.has(b.id) ? 'win' : '' });
      const go = x => {
        if (!x) return 0; const l = go(x.l), r = go(x.r); s[x.id] = 'now'; at('both', `Node ${x.val}: ${l} level${l === 1 ? '' : 's'} on the left, ${r} on the right.`, { 'node.val': x.val, l, r, best }, v());
        const better = l + r > best; if (better) { best = l + r; top = x; } at('best', better ? `The path bending at ${x.val} has ${l} + ${r} = ${l + r} edges: the longest so far.` : `The path bending at ${x.val} has ${l + r} edge${l + r === 1 ? '' : 's'}, no better than ${best}.`, { 'node.val': x.val, l, r, best }, v());
        h[x.id] = 1 + Math.max(l, r); s[x.id] = 'ok'; at('ret', `Tell the parent only the height: 1 + ${Math.max(l, r)} = ${h[x.id]}.`, { 'node.val': x.val, l, r }, v()); return h[x.id];
      };
      go(T.root); const down = x => { if (!x) return; path.add(x.id); down((x.l && h[x.l.id] || 0) >= (x.r && h[x.r.id] || 0) ? x.l : x.r); }; if (top) { path.add(top.id); down(top.l); down(top.r); }
      at('end', `The longest path has ${best} edges${top && top !== T.root ? ', and it does not even touch the root' : ''}.`, { best }, v()); return best;
    }
  });

  scene('bst', {
    title: 'Every node has a range', watch: 'Comparing a node only with its parent is not enough. Each step down narrows the range that is still allowed.', ask: ['low', 'high'], legend: { now: 'being checked', ok: 'inside its range', bad: 'outside its range' },
    code: `
def is_bst(node, low=-inf, high=inf):        #@call
    if not node:
        return True
    if not low < node.val < high:            #@test
        return False                         #@bad
    return (is_bst(node.left, low, node.val)
        and is_bst(node.right, node.val, high))    #@ret
`,
    in: { node: ['Tree, level by level', 'tree', [8, 4, 12, 2, 6, 10, 14], { len: 15 }] }, try: [['Hidden mistake', { node: [8, 4, 12, 2, 9, 10, 14] }], ['Equal values', { node: [5, 5] }]], fn: 'is_bst',
    run({ node }, at) {
      const T = tree(node), s = {}, sub = {}, show = x => x === Infinity ? 'any' : x === -Infinity ? 'any' : x, v = () => drawTree(T, { s: x => s[x.id], sub: x => sub[x.id] });
      const rule = (lo, hi) => lo === -Infinity && hi === Infinity ? 'may be anything' : lo === -Infinity ? `must be below ${hi}` : hi === Infinity ? `must be above ${lo}` : `must be between ${lo} and ${hi}`;
      const go = (x, low, high) => {
        if (!x) return true; s[x.id] = 'now'; sub[x.id] = low === -Infinity && high === Infinity ? 'any' : low === -Infinity ? 'below ' + high : high === Infinity ? 'above ' + low : low + ' to ' + high; const ok = low < x.val && x.val < high;
        at('test', `${x.val} ${rule(low, high)}. ${ok ? 'It is.' : 'It is not.'}`, { 'node.val': x.val, low, high }, v()); void show;
        if (!ok) { s[x.id] = 'bad'; at('bad', `${x.val} may look fine next to its parent, but it breaks a promise made higher up. Not a search tree.`, { 'node.val': x.val, low, high }, v()); return false; } s[x.id] = 'ok';
        return go(x.l, low, x.val) && go(x.r, x.val, high);
      };
      const r = go(T.root, -Infinity, Infinity); if (r) at('ret', 'Every node is inside its range, so this is a search tree.', {}, v()); return r;
    }
  });

  scene('xor', {
    title: 'Pairs cancel out', watch: '`^` gives 1 where two bits differ. A number meeting itself becomes 0, whatever happened in between.', ask: ['x'], legend: { now: 'bits that flip', ok: 'result' },
    code: `
def single_number(a):
    x = 0                                    #@init
    for v in a:
        x ^= v                               #@xor
    return x                                 #@ret
`,
    in: { a: ['Numbers, all but one twice', 'ints', [6, 3, 9, 3, 6], { min: 0, max: 63, len: 11 }] }, try: [['Three in a mix', { a: [5, 5, 12] }], ['Only one number', { a: [7] }]], fn: 'single_number',
    run({ a }, at) {
      const w = Math.max(4, ...a.map(v => v.toString(2).length)); let x = 0; at('init', 'Start with 0: all bits off.', { x }, cells(a), bits([['x', 0, 'ok']], w));
      a.forEach((v, i) => { const old = x; x ^= v; at('xor', `Flip the bits of ${v} in ${old}. The result is ${x}.${a.slice(0, i).includes(v) ? ` This is the second ${v}, so it takes the first one back out.` : ''}`, { v, x }, cells(a, { s: k => k === i ? 'now' : k < i ? 'dim' : '' }), bits([['x', old], ['v', v, 'now'], ['x ^ v', x, 'ok']], w)); });
      at('ret', `Every pair cancelled. What is left is ${x}.`, { x }, cells(a, { s: k => a[k] === x ? 'win' : 'dim' }), bits([['x', x, 'ok']], w)); return x;
    }
  });

  scene('jump', {
    title: 'Jump in waves', watch: 'With one more jump you can reach everything up to `far`. Count a jump only when the current wave is used up.', ask: ['far', 'jumps', 'edge'], legend: { now: 'standing here', ok: 'reachable with the jumps so far', cmp: 'reachable with one more' },
    code: `
def min_jumps(a):
    jumps = edge = far = 0                   #@init
    for i in range(len(a) - 1):
        far = max(far, i + a[i])             #@far
        if i == edge:
            jumps += 1
            edge = far                       #@jump
    return jumps                             #@ret
`,
    in: { a: ['Longest jump from each place', 'ints', [2, 3, 1, 1, 4, 1, 1], { min: 0, max: 9, len: 12 }] }, try: [['One big leap', { a: [6, 1, 1, 1, 1, 1] }], ['Single steps', { a: [1, 1, 1, 1] }]], fn: 'min_jumps',
    fix(x) { let far = 0; for (let i = 0; i < x.a.length - 1; i++) { far = Math.max(far, i + x.a[i]); if (far <= i) { x.a[i] = 1; far = i + 1; } } return x; },
    run({ a }, at) {
      let jumps = 0, edge = 0, far = 0; const n = a.length, v = i => cells(a, { p: { edge: Math.min(edge, n - 1), far: Math.min(far, n - 1) }, s: k => k === i ? 'now' : k <= edge ? 'ok' : k <= far ? 'cmp' : '' });
      at('init', 'Zero jumps reach only the start.', { jumps, edge, far }, v(0));
      for (let i = 0; i < n - 1; i++) {
        const old = far; far = Math.max(far, i + a[i]); at('far', `From position ${i} you can jump to ${i + a[i]}. ${far > old ? 'That is the furthest yet.' : 'That is not further than ' + far + '.'}`, { i, jumps, edge, far }, v(i));
        if (i === edge) { jumps++; edge = far; at('jump', `This was the last place reachable with ${times(jumps - 1, 'jump')}. Jump number ${jumps} reaches up to ${far}${far >= n - 1 ? ', which covers the end' : ''}.`, { i, jumps, edge, far }, v(i)); }
      }
      at('ret', n === 1 ? 'You already stand on the end.' : `${times(jumps, 'jump')} ${jumps === 1 ? 'is' : 'are'} enough.`, { jumps }, v(n - 1)); return jumps;
    }
  });

  scene('spiral', {
    title: 'Walk the shrinking frame', watch: 'Four walls mark what is left. Walk along one, then move that wall inwards.', ask: ['top', 'right', 'bottom', 'left'], legend: { now: 'current cell', ok: 'visited' },
    code: `
def spiral(g):
    out = []
    top, bottom, left, right = 0, len(g) - 1, 0, len(g[0]) - 1    #@init
    while top <= bottom and left <= right:
        for c in range(left, right + 1):
            out.append(g[top][c])            #@go1
        top += 1                             #@w1
        for r in range(top, bottom + 1):
            out.append(g[r][right])          #@go2
        right -= 1                           #@w2
        if top <= bottom:
            for c in range(right, left - 1, -1):
                out.append(g[bottom][c])     #@go3
            bottom -= 1                      #@w3
        if left <= right:
            for r in range(bottom, top - 1, -1):
                out.append(g[r][left])       #@go4
            left += 1                        #@w4
    return out                               #@ret
`,
    in: { m: ['Rows', 'int', 3, { min: 1, max: 5 }], n: ['Columns', 'int', 4, { min: 1, max: 7 }] }, try: [['One row', { m: 1, n: 5 }], ['One column', { m: 4, n: 1 }], ['Square', { m: 4, n: 4 }]], fn: 'spiral', build: 'numbered',
    run({ m, n }, at) {
      const g = Array.from({ length: m }, (_, r) => Array.from({ length: n }, (_, c) => r * n + c + 1)), out = [], seen = {}; let top = 0, bottom = m - 1, left = 0, right = n - 1, cur;
      const v = () => [table(g, { s: (r, c) => cur === r + ',' + c ? 'now' : seen[r + ',' + c] ? 'ok' : '' }), line('out', out)], W = () => ({ top, bottom, left, right });
      const take = (r, c, name, way) => { out.push(g[r][c]); cur = r + ',' + c; seen[cur] = 1; at(name, `Going ${way}: write down ${g[r][c]}.`, W(), v()); };
      at('init', 'The walls start at the outside.', W(), v());
      while (top <= bottom && left <= right) {
        for (let c = left; c <= right; c++) take(top, c, 'go1', 'right'); top++; at('w1', 'The top row is used up. Move the top wall down.', W(), v());
        for (let r = top; r <= bottom; r++) take(r, right, 'go2', 'down'); right--; at('w2', 'Move the right wall in.', W(), v());
        if (top <= bottom) { for (let c = right; c >= left; c--) take(bottom, c, 'go3', 'left'); bottom--; at('w3', 'Move the bottom wall up.', W(), v()); }
        if (left <= right) { for (let r = bottom; r >= top; r--) take(r, left, 'go4', 'up'); left++; at('w4', 'Move the left wall in.', W(), v()); }
      }
      cur = ''; at('ret', 'The walls have crossed, so every cell was visited exactly once.', W(), v()); return out;
    }
  });
})(globalThis.DR);
