/* Search from anywhere: Ctrl K or /. Finds lessons by any usual name, code templates, dry runs and problems, and forgives typos. */
(function (DR) {
  'use strict';
  const E = DR.engine, U = DR.ui, C = DR.city, A = DR.app, { html, icon } = U;
  /** Other names for what a lesson covers. */
  const ALSO = {
    bigo: 'big o, complexity, time complexity, space complexity, runtime, constraints', arrays: 'maximum subarray, max subarray, in place', hashing: 'hash table, hash set, hashmap, dictionary, dict, set, counter, frequency count',
    strings: 'anagram, palindrome, substring', 'two-pointers': '3sum, three sum, opposite ends', 'sliding-window': 'window, longest substring', 'prefix-sums': 'prefix sum, cumulative sum, range sum, difference array',
    sorting: 'mergesort, quick sort, quickselect, counting sort, sort key, comparator', 'binary-search': 'bisect, bisect_left, upper bound, binary search on the answer, search space', 'stacks-queues': 'deque, parentheses, lifo, fifo, queue', 'linked-lists': 'tortoise and hare, floyd cycle detection, slow and fast pointers, reverse a list',
    recursion: 'memoization, memoisation, memo, call stack, divide and conquer', trees: 'dfs, bfs, preorder, inorder, postorder, level order, traversal, diameter, lowest common ancestor, lca', bst: 'bst, inorder, search tree', bits: 'xor, bitwise, bit mask, binary numbers',
    greedy: 'jump game, exchange argument', matrix: 'matrix, 2d array, grid, spiral, rotate image', 'monotonic-stack': 'monotone stack, monotonic queue, next greater, histogram, stock span', backtracking: 'permutations, combinations, subsets, sudoku, dfs, brute force',
    heaps: 'priority queue, heapq, top k, k largest, k closest, median', intervals: 'line sweep, sweep line, meeting rooms, overlapping intervals', graphs: 'bfs, dfs, breadth first search, depth first search, flood fill, islands, connected components, multi source bfs, bipartite',
    'topological-sort': 'toposort, kahn, dag, dependencies, course schedule', 'dp-1d': 'dp, dynamic programming, memoization, tabulation, house robber, climbing stairs', 'dp-grid': 'dp, 2d dp, unique paths, maximal square', knapsack: 'dp, subset sum, coin change, partition',
    'dp-strings': 'dp, lcs, lis, edit distance, levenshtein', math: 'gcd, lcm, sieve, primes, prime numbers, reservoir sampling, shuffle', design: 'lru, lfu, oop, class design', tries: 'prefix tree, autocomplete, word search', 'union-find': 'dsu, disjoint set union, disjoint sets, connected components',
    'shortest-paths': 'dijkstra, bellman ford, floyd warshall, 0-1 bfs, weighted graph', 'dp-states': 'dp, state machine, buy and sell stock, stocks', 'dp-intervals': 'dp, interval dp, matrix chain, burst balloons', 'dp-trees': 'dp, tree dp, rerooting', 'game-theory': 'game theory, minimax, nim, stone game',
    'spanning-trees': 'mst, minimum spanning tree, kruskal, prim, bridges, critical connections, articulation points', 'string-matching': 'kmp, rabin karp, rolling hash, substring search, failure function', 'range-queries': 'segment tree, fenwick, bit, binary indexed tree, range sum, range minimum',
    'dp-bitmask': 'dp, bitmask dp, digit dp, subset dp, travelling salesman, tsp', 'binary-lifting': 'lca, lowest common ancestor, kth ancestor, sparse table', 'number-theory': 'modular inverse, mod, binomial coefficients, ncr, combinatorics, fast exponentiation, factorisation'
  };
  let box = null, at = 0, found = [], guess = '', list, vocab;
  const entries = () => list = list || [
    ...[['today', 'Today', 'What to do now'], ['calendar', 'Calendar', 'What you did, and what is coming'], ['path', 'Path', `All ${DR.lessons.length} topics in order`], ['practice', 'Practice', 'Sessions, patterns, bugs, mock interview'], ...(A.desk() ? [['ready', 'Interview', 'How ready you are, and how it goes']] : []), ['problems', 'Problems', `All ${DR.problems.length}, with filters and your notes`], ['progress', 'Progress', 'What you know, and what is fading'], ['reference', 'Reference', 'Limits, Python costs, snippets'], ['plan', 'Plan', 'Goal, time, days off, backup']].map(([k, t, sub]) => ({ t, sub, to: k, icon: k, w: 3 })),
    ...[['patterns', 'Which pattern?', 'Practice, eight questions', 'quiz, drill, recognise, recognize'], ['bugs', 'Find the bug', 'Practice, five templates with a mistake', 'quiz, drill, debug'], ['interview', 'Mock interview', 'Practice, against the clock', 'timer, timed, exam'], ...(A.desk() ? [['questions', 'Questions out loud', 'Practice, six questions interviewers ask', 'follow up, explain, oral, talk'], ['pad', 'Python pad', 'Write and run any Python', 'editor, compiler, console, playground, run code, scratch']] : [])].map(([k, t, sub, also]) => ({ t, sub, to: k, icon: 'practice', w: 2, also: also.split(', ') })),
    ...C.order().flatMap(id => {
      const L = E.lesson(id), to = 't-' + id;
      return [{ t: L.name, sub: 'Lesson', to, icon: 'reference', w: 2, also: ALSO[id].split(', '), text: [L.line, ...L.idea, ...L.cues, ...L.steps, ...L.traps, ...L.code.map(c => c.note + ' ' + c.py), ...(A.desk() ? [DR.depth[id].waste, DR.depth[id].turn, DR.depth[id].why, ...DR.depth[id].talk.flat()] : [])].join(' ').toLowerCase() },
        ...L.code.map((c, i) => ({ t: c.name, sub: 'Code in ' + L.name, to, part: 'code', i, icon: 'code', w: 1.5 })), ...(L.viz || []).map((v, i) => ({ t: DR.scenes[v].title, sub: 'Dry run in ' + L.name, to, part: 'run', i, icon: 'play', w: 1 }))];
    }),
    ...E.allUnits().flatMap(u => u.items).map(p => ({ t: p.t, sub: `${p.n}, ${E.lesson(p.k).name}, ${U.DIFF[p.d]}`, to: 'p-' + p.s, p, w: 0, n: String(p.n), text: p.g.toLowerCase() }))
  ].map(x => Object.assign(x, { low: x.t.toLowerCase() }));
  /** Does a word of the text start with q? "heap" is not in "cheapest". */
  const starts = (text, q) => { for (let i = text.indexOf(q); i >= 0; i = text.indexOf(q, i + 1)) if (i === 0 || /[^a-z0-9]/.test(text[i - 1])) return true; return false; };
  const score = (x, q, words) => {
    if (x.n === q) return 100; if (x.low === q) return 90; const i = x.low.indexOf(q), long = x.low.length / 20; if (i === 0) return 60 + x.w * 5 - long;
    if (x.also && x.also.includes(q)) return 56; if (i > 0 && starts(x.low, q)) return 40 + x.w * 5 - long; if (x.also && x.also.some(a => a.startsWith(q) || a.includes(' ' + q))) return 38; if (i > 0 && q.length > 4) return 20 + x.w;
    if (words.length > 1) { const all = x.low + ' ' + (x.also || []).join(' '); if (words.every(w => all.includes(w))) return 15 + x.w; } return q.length > 3 && x.text && starts(x.text, q) ? 5 + x.w : 0;
  };
  const find = q => { const words = q.split(/\s+/); return entries().map(x => [score(x, q, words), x]).filter(x => x[0] > 0).sort((a, b) => b[0] - a[0]).slice(0, 12).map(([s, x]) => s < 10 ? Object.assign({}, x, { sub: x.p ? x.p.g : `Lesson, mentions "${q}"` }) : x); };
  /** How many typos lie between two words; two swapped letters count as one. */
  const typos = (a, b) => {
    if (Math.abs(a.length - b.length) > 2) return 9; let old = null, up = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) { const row = [i]; for (let j = 1; j <= b.length; j++) { row[j] = Math.min(up[j] + 1, row[j - 1] + 1, up[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], old[j - 2] + 1); } old = up; up = row; }
    return up[b.length];
  };
  const repair = q => {
    vocab = vocab || new Set(entries().flatMap(x => (x.low + ' ' + (x.also || []).join(' ')).split(/[^a-z0-9]+/)).filter(w => w.length > 2));
    return q.split(/\s+/).map(w => { if (w.length < 4 || vocab.has(w)) return w; let best = w, least = w.length > 5 ? 2.6 : 1.6; for (const v of vocab) { const k = typos(w, v) + (v[0] === w[0] ? 0 : 0.5); if (k < least) { least = k; best = v; } } return best; }).join(' ');
  };
  const search = text => {
    const q = text.trim().toLowerCase().replace(/\s+/g, ' '); guess = '';
    if (!q) {   // nothing typed yet: what is left for today, what was open lately, and the pages
      const about = (h, sub) => { const r = A.parse(h), p = r.name === 'problem' ? E.problem(r.arg) : null; return { t: A.titleOf(h), sub, to: h.slice(1), p, icon: 'reference' }; }, open = A.route.arg, left = A.plan().items.filter(x => !x.entry && x.id !== open).slice(0, 4).map(x => about(A.href(x), `${A.KIND[x.kind]}, ${U.time(x.m)}`));
      const lately = A.recent().filter(h => h.slice(3) !== open && !left.some(x => '#' + x.to === h)).slice(0, 5).map(h => about(h, h[1] === 't' ? 'Lesson' : E.lesson(E.problem(h.slice(3)).k).name)), group = (name, v) => v.map((x, i) => i ? x : Object.assign({}, x, { head: name }));
      return group('Left for today', left).concat(group('Opened lately', lately), group('Pages', entries().filter(x => x.w === 3).concat(matchMedia('(hover:hover) and (pointer:fine)').matches ? { t: 'Keys', sub: 'Every shortcut', act: 'keys', icon: 'code' } : [])));
    }
    const v = find(q); if (v.length) return v; const better = repair(q); if (better === q) return v; const w = find(better); if (w.length) guess = better; return w;
  };
  A.search = text => ({ found: search(text), guess });
  const draw = () => {
    const input = box.querySelector('input'), rows = box.querySelector('.hits');
    U.morph(rows, found.length ? html`${guess ? html`<li class="no-hit" role="presentation" data-key="guess"><div>Showing results for <b>${guess}</b></div></li>` : ''}${found.map((x, i) => { const c = x.p && A.state.p[x.p.s]; return html`${x.head ? html`<li class="hit-head" role="presentation" data-key="h-${x.head}">${x.head}</li>` : ''}<li role="option" id="hit-${i}" aria-selected="${String(i === at)}" class="${i === at ? 'on' : ''}" data-hit="${i}">${x.p ? A.pane(c && c.S ? C.glow(E.recallOn(c, A.day)) : null) : icon(x.icon, 20)}<span><b>${x.t}</b><small>${x.sub}</small></span></li>`; })}` : html`<li class="no-hit">Nothing found. Try a topic, a technique, a problem name or its LeetCode number.</li>`);
    input.setAttribute('aria-activedescendant', found.length ? 'hit-' + at : ''); const on = rows.querySelector('.on'); if (on) on.scrollIntoView({ block: 'nearest' });
  };
  const close = A.shut = () => { const host = document.getElementById('overlay'), old = host.querySelector('dialog'); box = null; if (old) { old.close(); host.replaceChildren(); } };   // the search, or the list of keys
  const open = i => {
    const x = found[i]; if (!x) return; close(); if (x.act) { A.acts[x.act](); return; } const id = x.to.slice(2);
    if (x.part === 'run') (A.ui.run = A.ui.run || {})[id] = x.i; if (x.part === 'code') A.ui.code[id] = { i: x.i }; if (x.part) A.jump = { arg: id, to: '#s-' + x.part }; A.go(x.to, true);
  };
  A.acts.palette = () => {
    if (box) return; const host = document.getElementById('overlay');
    U.morph(host, html`<dialog class="palette" aria-label="Search"><div class="pal-top">${icon('search')}<input type="text" role="combobox" aria-expanded="true" aria-controls="hits" aria-label="Search" placeholder="Topic, technique, problem or number" autocomplete="off" autocapitalize="off" spellcheck="false"><button type="button" class="tool" aria-label="Close" data-close>${icon('x', 18)}</button></div><ul class="hits" id="hits" role="listbox" aria-label="Results"></ul><p class="pal-foot" aria-hidden="true"><span><kbd>↑</kbd><kbd>↓</kbd>choose</span><span><kbd>Enter</kbd>open</span><span><kbd>Esc</kbd>close</span></p></dialog>`);
    box = host.firstElementChild; at = 0; found = search(''); const input = box.querySelector('input');
    box.addEventListener('cancel', e => { e.preventDefault(); close(); });
    box.addEventListener('click', e => { if (e.target === box || e.target.closest('[data-close]')) return close(); const li = e.target.closest('[data-hit]'); if (li) open(+li.dataset.hit); });
    box.addEventListener('pointermove', e => { const li = e.target.closest('[data-hit]'); if (li && +li.dataset.hit !== at) { at = +li.dataset.hit; draw(); } });
    input.addEventListener('input', () => { at = 0; found = search(input.value); draw(); });
    box.addEventListener('keydown', e => { if (e.key === 'ArrowDown') { e.preventDefault(); at = (at + 1) % Math.max(1, found.length); draw(); } else if (e.key === 'ArrowUp') { e.preventDefault(); at = (at - 1 + found.length) % Math.max(1, found.length); draw(); } else if (e.key === 'Enter' && e.target === input) { e.preventDefault(); open(at); } });
    box.showModal(); draw(); input.focus();
  };
})(globalThis.DR);
