/* Dry runs for the level 3 and 4 lessons. See scenes-1.js for how a scene is written. */
(function (DR) {
  'use strict';
  const { scene, word, join, times, ring, lay, names } = DR.sceneKit, { cells, line, graph, table, bits, ranges } = DR.views;
  const fromParent = parent => { const n = parent.map((_, i) => ({ v: i, kids: [] })); parent.forEach((p, i) => { if (p >= 0) n[p].kids.push(n[i]); }); return n[0]; };
  /** Drawing positions for the node numbers of a tree given by parent links. */
  const spots = (parent, slot, W0) => { const flat = lay(fromParent(parent)), W = Math.max(W0 || 340, flat.leaves * slot), at = []; for (const t of flat) at[t.v] = [(t.x + 0.5) * W / flat.leaves, 30 + t.d * 58]; return { at, w: W, h: 60 + Math.max(...flat.map(t => t.d)) * 58 + 16 }; };

  scene('trie', {
    title: 'Words that share their beginning', watch: 'Each step down is one letter. Words with the same start use the same path, and a ring marks where a word ends.', legend: { now: 'here', ok: 'path so far', win: 'a word ends here' },
    code: `
class Trie:
    def __init__(self):
        self.root = {}
    def insert(self, word):
        cur = self.root                      #@start
        for c in word:
            cur = cur.setdefault(c, {})      #@step
        cur['$'] = True                      #@end
    def search(self, word):
        cur = self.root                      #@look
        for c in word:
            if c not in cur:
                return False                 #@miss
            cur = cur[c]                     #@walk
        return '$' in cur                    #@ret
`,
    in: { words: ['Words to insert', 'words', ['car', 'card', 'care', 'dog'], { len: 6 }], find: ['Word to look for', 'word', 'card', { len: 7 }] }, try: [['Only a beginning', { words: ['apple', 'apt'], find: 'app' }], ['Falls off the tree', { words: ['to', 'tea'], find: 'ten' }]],
    setup: (x, py) => `trie = Trie()`, call: (x, py) => `([trie.insert(w) for w in ${py(x.words)}], trie.search(${py(x.find)}))[1]`,
    run({ words, find }, at) {
      const mk = c => ({ c, next: {}, kids: [], end: false }), all = mk('•'); for (const w of words) { let t = all; for (const c of w) { if (!t.next[c]) { t.next[c] = mk(c); t.kids.push(t.next[c]); } t = t.next[c]; } }
      const flat = lay(all), W = Math.max(340, flat.leaves * 46), H = 60 + Math.max(...flat.map(t => t.d)) * 50 + 6, live = new Set([all]); let path = [all];
      const v = (list, k, st) => [line(list === words ? 'words' : 'looking for', list, { s: i => i === k ? 'now' : i < k ? 'dim' : '' }), graph(flat.filter(t => live.has(t)).map(t => ({ id: t.id, x: (t.x + 0.5) * W / flat.leaves, y: 26 + t.d * 50, text: t.c, ring: t.end, s: t === path.at(-1) ? st || 'now' : path.includes(t) ? 'ok' : t.end ? 'win' : '' })), flat.filter(t => live.has(t)).flatMap(t => t.kids.filter(k => live.has(k)).map(k => ({ a: t.id, b: k.id, s: path.includes(k) ? 'ok' : '' }))), { w: W, h: H })];
      words.forEach((w, k) => {
        path = [all]; at('start', `Insert \`${w}\`, starting at the root.`, { word: w }, v(words, k));
        for (const c of w) { const t = path.at(-1).next[c], old = live.has(t); live.add(t); path.push(t); at('step', old ? `\`${c}\` exists already. Reuse it.` : `There is no \`${c}\` here yet. Add it.`, { word: w, c }, v(words, k)); }
        path.at(-1).end = true; at('end', `Mark the end of \`${w}\`.`, { word: w }, v(words, k));
      });
      path = [all]; at('look', `Now look for \`${find}\`, again from the root.`, { word: find }, v([find], 0));
      for (const c of find) { const t = path.at(-1).next[c]; if (!t) { at('miss', `There is no \`${c}\` from here, so the word was never inserted. The size of the dictionary did not matter.`, { word: find, c }, v([find], 0, 'bad')); return false; } path.push(t); at('walk', `Follow \`${c}\`.`, { word: find, c }, v([find], 0)); }
      const ok = words.includes(find); at('ret', ok ? `The path ends on a mark: \`${find}\` is in the trie.` : `The path exists but there is no mark. \`${find}\` is only the beginning of another word.`, { word: find }, v([find], 0, ok ? 'win' : 'bad')); return ok;
    }
  });

  scene('dsu', {
    title: 'Groups that merge', watch: 'Every group is a small tree and its root is the name of the group. Joining two groups moves one arrow.', legend: { now: 'the two roots', cmp: 'the two nodes', win: 'just joined' },
    code: `
class DSU:
    def __init__(self, n):
        self.parent = list(range(n))
        self.size = [1] * n                  #@init
    def find(self, x):
        while self.parent[x] != x:
            self.parent[x] = self.parent[self.parent[x]]    #@half
            x = self.parent[x]
        return x
    def unite(self, a, b):
        a, b = self.find(a), self.find(b)    #@roots
        if a == b:
            return False                     #@same
        if self.size[a] < self.size[b]:
            a, b = b, a                      #@swap
        self.parent[b] = a                   #@join
        self.size[a] += self.size[b]         #@size
        return True
`,
    in: { pairs: ['Pairs to join', 'edges', [[0, 1], [2, 3], [1, 3], [4, 5], [5, 3], [0, 2]], { len: 9, n: 8 }] }, try: [['A long chain', { pairs: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]] }], ['Two big groups', { pairs: [[0, 1], [2, 3], [0, 2], [4, 5], [6, 7], [4, 6], [3, 7]] }]],
    setup: (x, py) => `n = ${1 + Math.max(...x.pairs.flat())}; pairs = ${py(x.pairs)}`, call: () => '(lambda d: [d.unite(a, b) for a, b in pairs])(DSU(n))',
    run({ pairs }, at) {
      const n = 1 + Math.max(...pairs.flat()), parent = Array.from({ length: n }, (_, i) => i), size = Array(n).fill(1), res = [];
      const v = (k, s) => { const node = parent.map((_, i) => ({ v: i, kids: [] })); parent.forEach((p, i) => { if (p !== i) node[p].kids.push(node[i]); }); const flat = lay({ v: -1, kids: node.filter(t => parent[t.v] === t.v) }).filter(t => t.v >= 0), leaves = Math.max(...flat.map(t => t.x)) + 1, W = 340; return [line('pairs', pairs.map(e => e.join('-')), { s: i => i === k ? 'now' : i < k ? 'dim' : '' }), graph(flat.map(t => ({ id: t.v, x: (t.x + 0.5) * W / leaves, y: 28 + (t.d - 1) * 56, text: String(t.v), s: s && s[t.v] || '', sub: parent[t.v] === t.v ? 'size ' + size[t.v] : '' })), parent.flatMap((p, i) => p === i ? [] : [{ a: i, b: p, dir: true, s: s && s[i] === 'win' ? 'win' : '' }]), { w: W, h: 214 })]; };
      const find = (x, k) => { while (parent[x] !== x) { const up = parent[parent[x]], moved = up !== parent[x], old = parent[x]; parent[x] = up; if (moved) at('half', `On the way up, let ${x} skip ${old} and point straight at ${up}. The next search is shorter.`, { x, 'self.parent': parent }, v(k, { [x]: 'win' })); x = parent[x]; } return x; };
      at('init', 'Everybody starts alone, as the root of a group of one.', { 'self.parent': parent }, v(-1));
      pairs.forEach(([p, q], k) => {
        let a = find(p, k), b = find(q, k); const mark = { [p]: 'cmp', [q]: 'cmp', [a]: 'now', [b]: 'now' }; at('roots', a === b ? `${p} and ${q} both lead to the root ${a}.` : `${p} belongs to group ${a}, ${q} belongs to group ${b}.`, { a, b }, v(k, mark));
        if (a === b) { res.push(false); at('same', 'They are connected already. In a graph this pair would close a cycle.', { a, b }, v(k, mark)); return; }
        if (size[a] < size[b]) { [a, b] = [b, a]; at('swap', `Group ${a} is larger, so it stays on top.`, { a, b }, v(k, mark)); }
        parent[b] = a; at('join', `Hang root ${b} under root ${a}. That one arrow joins the groups.`, { a, b, 'self.parent': parent }, v(k, { [b]: 'win', [a]: 'now' })); size[a] += size[b]; at('size', `Group ${a} now has ${size[a]} members.`, { a, b, 'self.size[a]': size[a] }, v(k, { [a]: 'now' })); res.push(true);
      });
      return res;
    }
  });

  scene('dijkstra', {
    title: 'Settle the nearest place first', watch: 'No road has a negative length, so the nearest open place can never be reached more cheaply later.', ask: ['d'], legend: { now: 'being settled', ok: 'settled', cmp: 'distance just improved' },
    code: `
def dijkstra(n, edges, src):
    adj = [[] for _ in range(n)]
    for u, v, w in edges:
        adj[u].append((v, w))
    dist = [inf] * n
    dist[src] = 0
    heap = [(0, src)]                        #@init
    while heap:
        d, u = heapq.heappop(heap)           #@pop
        if d > dist[u]:
            continue                         #@old
        for v, w in adj[u]:
            if d + w < dist[v]:              #@test
                dist[v] = d + w
                heapq.heappush(heap, (dist[v], v))    #@push
    return dist                              #@ret
`,
    in: { n: ['Places', 'int', 6, { min: 1, max: 8 }], edges: ['One-way roads (from-to:length)', 'roads', [[0, 1, 7], [0, 2, 2], [2, 1, 3], [2, 3, 8], [1, 3, 1], [3, 4, 4], [2, 5, 9], [4, 5, 1]], { len: 14 }], src: ['Start', 'int', 0, { min: 0, max: 7 }] }, try: [['A place nobody reaches', { n: 4, edges: [[0, 1, 4], [1, 2, 1], [3, 0, 2]], src: 0 }], ['The detour wins', { n: 3, edges: [[0, 1, 9], [0, 2, 3], [2, 1, 4]], src: 0 }]], fn: 'dijkstra',
    fix(x) { x.n = Math.max(x.n, 1 + Math.max(...x.edges.flatMap(e => [e[0], e[1]]))); x.src = Math.min(x.src, x.n - 1); return x; },
    run({ n, edges, src }, at) {
      const adj = Array.from({ length: n }, () => []); for (const [u, v, w] of edges) adj[u].push([v, w]); const dist = Array(n).fill(Infinity), heap = [[0, src]], done = new Set(), P = ring(n, 340, 240), via = {}; dist[src] = 0; let cur = null, hot = null;
      const v = () => [graph(dist.map((d, i) => ({ id: i, x: P(i)[0], y: P(i)[1], text: String(i), sub: d === Infinity ? '?' : String(d), s: i === cur ? 'now' : i === hot ? 'cmp' : done.has(i) ? 'ok' : '' })), edges.map(e => ({ a: e[0], b: e[1], dir: true, text: String(e[2]), s: e[0] === cur && e[1] === hot ? 'win' : via[e[1]] === e[0] ? 'ok' : '' })), { h: 240 }), line('heap, nearest first', heap.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(e => `${e[1]} at ${e[0]}`), { kind: 'queue' })];
      at('init', `Start at ${src} with distance 0. Every other distance is unknown.`, { src, dist }, v());
      while (heap.length) {
        heap.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const [d, u] = heap.shift(); hot = null;
        if (d > dist[u]) { cur = null; at('old', `The heap still had an old entry for ${u} with distance ${d}. We know ${dist[u]} by now, so ignore it.`, { d, u, 'dist[u]': dist[u] }, v()); continue; }
        cur = u; done.add(u); at('pop', `${u} is the nearest open place, at distance ${d}. That is final.`, { d, u }, v());
        for (const [w, len] of adj[u]) {
          hot = w; if (d + len < dist[w]) { const old = dist[w]; dist[w] = d + len; heap.push([d + len, w]); via[w] = u; at('push', `To ${w} through ${u}: ${d} + ${len} = ${d + len}, ${old === Infinity ? 'the first way we know' : 'shorter than ' + old}. Update it.`, { d, u, v: w, w: len, dist }, v()); }
          else at('test', `To ${w} through ${u}: ${d} + ${len} = ${d + len}, not shorter than ${dist[w]}.`, { d, u, v: w, w: len }, v());
        }
      }
      cur = hot = null; const lost = dist.flatMap((d, i) => d === Infinity ? [i] : []); at('ret', `Done.${lost.length ? ` ${names(lost)} can not be reached, so the distance stays infinite.` : ' The highlighted roads are the shortest way to every place.'}`, { dist }, v()); return dist;
    }
  });

  scene('stocks', {
    title: 'Three situations, day by day', watch: 'At the end of each day you own a share, have just sold, or are free to buy. Each value comes from yesterday only.', ask: ['hold', 'sold', 'rest'], legend: { now: 'today', win: 'the answer' },
    code: `
def max_profit_cooldown(prices):
    hold, sold, rest = -inf, 0, 0            #@init
    for p in prices:
        hold, sold, rest = max(hold, rest - p), hold + p, max(rest, sold)    #@step
    return max(sold, rest, 0)                #@ret
`,
    in: { prices: ['Prices', 'ints', [1, 2, 3, 0, 2], { min: 0, max: 99, len: 8 }] }, try: [['Always falling', { prices: [9, 7, 4, 1] }], ['Two separate peaks', { prices: [2, 6, 1, 1, 7] }]], fn: 'max_profit_cooldown',
    run({ prices }, at) {
      let hold = -Infinity, sold = 0, rest = 0; const show = x => x === -Infinity ? '−∞' : x, h = [[show(hold), 0, 0]]; const v = (i, end) => table([0, 1, 2].map(k => prices.map((_, d) => h[d + 1] ? h[d + 1][k] : '')), { rows: ['own a share', 'just sold', 'free'], cols: prices.map(p => p), label: 'prices, and the best balance in each situation', s: (r, c) => c === i ? 'now' : end !== undefined && c === prices.length - 1 && r && h[c + 1][r] === end ? 'win' : '' });
      at('init', 'Before the first day you can not own a share, so that situation is impossible: minus infinity.', { hold, sold, rest }, v(-1));
      prices.forEach((p, i) => { const [a, , c] = [hold, sold, rest], b = sold; [hold, sold, rest] = [Math.max(a, c - p), a + p, Math.max(c, b)]; h.push([show(hold), show(sold), show(rest)]); at('step', `Price ${p}. Own: ${a === -Infinity ? `buy for ${c} - ${p} = ${c - p}` : `keep (${a}) or buy (${c} - ${p} = ${c - p})`}. Sell: ${a === -Infinity ? 'nothing to sell' : `${a} + ${p} = ${a + p}`}. Free: ${c} from before${b === -Infinity ? '' : `, or ${b} after yesterday's sale`}.`, { p, hold, sold, rest }, v(i)); });
      const r = Math.max(sold, rest, 0); at('ret', `The best final balance without a share is ${r}.`, { hold, sold, rest }, v(-1, r)); return r;
    }
  });

  scene('cuts', {
    title: 'The cheapest order of cuts', watch: 'Ask which cut comes first. It costs the whole piece and leaves two smaller pieces that are already solved.', ask: ['best', 'dp[i][j]'], legend: { now: 'this piece', win: 'best first cut', cmp: 'the two parts' },
    code: `
def min_cut_cost(n, cuts):
    p = sorted(cuts + [0, n])
    m = len(p)
    dp = [[0] * m for _ in range(m)]         #@init
    for length in range(2, m):
        for i in range(m - length):
            j = i + length
            best = min(dp[i][k] + dp[k][j] for k in range(i + 1, j))    #@best
            dp[i][j] = best + p[j] - p[i]    #@set
    return dp[0][m - 1]                      #@ret
`,
    in: { n: ['Stick length', 'int', 7, { min: 2, max: 40 }], cuts: ['Cut positions', 'set', [1, 3, 4, 5], { min: 1, max: 39, len: 5 }] }, try: [['One cut', { n: 10, cuts: [4] }], ['Evenly spaced', { n: 8, cuts: [2, 4, 6] }]], fn: 'min_cut_cost', fix(x) { x.cuts = x.cuts.filter(c => c < x.n); if (!x.cuts.length) x.cuts = [1]; return x; },
    run({ n, cuts }, at) {
      const p = [...cuts, 0, n].sort((a, b) => a - b), m = p.length, dp = p.map(() => Array(m).fill(0)), show = dp.map((r, i) => r.map((_, j) => j <= i ? '' : j === i + 1 ? 0 : '')), pick = {}; let cur = null, kb = null;
      const v = () => [ranges(0, n, [['stick', [[0, n, cur ? 'dim' : '', 'length ' + n]]], ['piece', cur ? kb ? [[p[cur[0]], p[kb], 'cmp', String(p[kb] - p[cur[0]])], [p[kb], p[cur[1]], 'cmp', String(p[cur[1]] - p[kb])]] : [[p[cur[0]], p[cur[1]], 'now', String(p[cur[1]] - p[cur[0]])]] : []]], { ticks: p }), table(show, { small: true, label: 'cheapest cost of the piece from row to column', rows: p, cols: p, s: (r, c) => cur && r === cur[0] && c === cur[1] ? 'now' : cur && kb && ((r === cur[0] && c === kb) || (r === kb && c === cur[1])) ? 'cmp' : '' })];
      at('init', 'Pieces between neighbouring cuts need no cutting, so they cost 0.', { p }, v());
      for (let len = 2; len < m; len++) for (let i = 0; i < m - len; i++) {
        const j = i + len, opts = []; for (let k = i + 1; k < j; k++) opts.push([dp[i][k] + dp[k][j], k]); const [best, k] = opts.reduce((a, b) => b[0] < a[0] ? b : a); cur = [i, j]; kb = null;
        at('best', `Piece ${p[i]} to ${p[j]}. ${opts.length === 1 ? `The only cut is at ${p[k]}: the two parts cost ${best}.` : `First cut at ${opts.map(o => `${p[o[1]]}: ${o[0]}`).join(', at ')}. The cheapest is ${best}.`}`, { i, j, best }, v());
        dp[i][j] = best + p[j] - p[i]; show[i][j] = dp[i][j]; pick[i + ',' + j] = k; kb = k; at('set', `Add the length of the piece, ${p[j] - p[i]}, which every first cut costs: ${dp[i][j]}.`, { i, j, best, 'dp[i][j]': dp[i][j] }, v());
      }
      cur = kb = null; const order = [], go = (i, j) => { const k = pick[i + ',' + j]; if (k === undefined) return; order.push(p[k]); go(i, k); go(k, j); }; go(0, m - 1);
      at('ret', `The whole stick costs ${dp[0][m - 1]}, for example by cutting in the order ${join(order)}.`, { p }, v()); return dp[0][m - 1];
    }
  });

  scene('robTree', {
    title: 'With me or without me', watch: 'Each node hands two numbers to its parent: the best if it is taken, and the best if it is not.', ask: ['with_me', 'without'], legend: { now: 'at this node', ok: 'both numbers known', win: 'taken in the best plan' },
    code: `
def rob_tree(val, edges):
    adj = [[] for _ in val]
    for a, b in edges:
        adj[a].append(b)
        adj[b].append(a)
    def rob_from(u, parent):
        with_me, without = val[u], 0         #@start
        for v in adj[u]:
            if v == parent:
                continue
            taken, skipped = rob_from(v, u)
            with_me += skipped
            without += max(taken, skipped)   #@child
        return with_me, without              #@ret
    return max(rob_from(0, -1))              #@end
`,
    in: { val: ['Values, level by level', 'ints', [3, 4, 5, 1, 3, 1], { min: 0, max: 50, len: 9 }] }, try: [['Rich children', { val: [1, 9, 9] }], ['Rich root', { val: [20, 3, 4, 1, 1] }]],
    call: (x, py) => `rob_tree(${py(x.val)}, ${py(x.val.map((_, i) => [(i - 1) >> 1, i]).slice(1))})`,
    run({ val }, at) {
      const n = val.length, parent = val.map((_, i) => i ? (i - 1) >> 1 : -1), kids = i => [2 * i + 1, 2 * i + 2].filter(k => k < n), P = spots(parent, 62), r = {}, s = {}, plan = new Set();
      const v = () => graph(val.map((x, i) => ({ id: i, x: P.at[i][0], y: P.at[i][1], text: String(x), sub: r[i] ? r[i][0] + ' / ' + r[i][1] : '', s: plan.size ? plan.has(i) ? 'win' : 'dim' : s[i] || '' })), parent.flatMap((p, i) => p < 0 ? [] : [{ a: p, b: i }]), { w: P.w, h: P.h, label: 'under each node: with it / without it' });
      const go = u => {
        let a = val[u], b = 0; s[u] = 'now'; if (!kids(u).length) { r[u] = [a, 0]; s[u] = 'ok'; at('ret', `Leaf ${u}: taking it gives ${a}, leaving it gives 0.`, { u, with_me: a, without: 0 }, v()); return r[u]; }
        at('start', `Node ${u} has value ${val[u]}. Ask its children first.`, { u, with_me: a, without: 0 }, v()); s[u] = 'cmp';
        for (const k of kids(u)) { const [t, q] = go(k); a += q; b += Math.max(t, q); s[u] = 'now'; at('child', `Child ${k} reports ${t} with it and ${q} without. If ${u} is taken, the child must be left: add ${q}. If not, take the better: add ${Math.max(t, q)}.`, { u, v: k, taken: t, skipped: q, with_me: a, without: b }, v()); s[u] = 'cmp'; }
        r[u] = [a, b]; s[u] = 'ok'; at('ret', `Node ${u} reports ${a} with it and ${b} without.`, { u, with_me: a, without: b }, v()); return r[u];
      };
      const [a, b] = go(0), mark = (u, free) => { const take = free && r[u][0] >= r[u][1]; if (take) plan.add(u); for (const k of kids(u)) mark(k, !take); }; mark(0, true); if (!plan.size) plan.add(-1);
      at('end', `The best total is ${Math.max(a, b)}.`, {}, v()); return Math.max(a, b);
    }
  });

  scene('nim', {
    title: 'Winning and losing piles', watch: 'A pile is winning if at least one move leaves a losing pile to the other player.', legend: { now: 'this pile', win: 'winning', dim: 'losing', cmp: 'piles you can leave' },
    code: `
def winning(max_pile, moves):
    win = [False] * (max_pile + 1)           #@init
    for pile in range(1, max_pile + 1):
        win[pile] = any(take <= pile and not win[pile - take] for take in moves)    #@set
    return win                               #@ret
`,
    in: { max_pile: ['Largest pile', 'int', 12, { min: 1, max: 16 }], moves: ['Allowed moves', 'set', [1, 2, 3], { min: 1, max: 9, len: 4 }] }, try: [['Moves 1, 3 and 4', { max_pile: 14, moves: [1, 3, 4] }], ['No move of 1', { max_pile: 10, moves: [2, 3] }]], fn: 'winning',
    run({ max_pile: N, moves }, at) {
      const win = Array(N + 1).fill(false), known = new Set([0]); const v = (p, to) => cells(win.map((_, i) => i), { idx: false, sub: win.map((w, i) => known.has(i) ? w ? 'win' : 'lose' : ''), s: i => i === p ? 'now' : to && to.includes(i) ? 'cmp' : known.has(i) ? win[i] ? 'win' : 'dim' : '' });
      at('init', 'With no stones left you can not move, so pile 0 is losing for whoever has to play.', {}, v(-1));
      for (let p = 1; p <= N; p++) { const can = moves.filter(t => t <= p), good = can.find(t => !win[p - t]); win[p] = good !== undefined; known.add(p); at('set', !can.length ? `From ${p} no move is allowed, so it is losing.` : win[p] ? `From ${p}, take ${good} and leave ${p - good}, a losing pile. So ${p} is winning.` : `From ${p} you can leave ${names(can.map(t => p - t))}. ${can.length === 1 ? 'That pile is' : 'All of those are'} winning for the other player, so ${p} is losing.`, { pile: p, 'win[pile]': win[p] }, v(p, can.map(t => p - t))); }
      const lose = win.flatMap((w, i) => w ? [] : [i]); at('ret', `Losing piles: ${join(lose)}.`, {}, v(-1)); return win;
    }
  });

  scene('pickEnds', {
    title: 'Pick from either end', watch: '`diff` is how far ahead the player to move can finish. After your move the opponent leads by the rest, so subtract it.', ask: ['diff[i]'], legend: { now: 'the numbers left', win: 'the better end' },
    code: `
def best_difference(a):
    diff = a[:]                              #@init
    n = len(a)
    for length in range(2, n + 1):
        for i in range(n - length + 1):
            diff[i] = max(a[i] - diff[i + 1],    #@set
                          a[i + length - 1] - diff[i])
    return diff[0]                           #@ret
`,
    in: { a: ['Numbers in a row', 'ints', [3, 9, 1, 2], { min: 0, max: 250, len: 6 }] }, try: [['The greedy trap', { a: [1, 5, 233, 7] }], ['Odd count', { a: [1, 5, 2] }]], fn: 'best_difference',
    run({ a }, at) {
      const n = a.length, diff = a.slice(), t = a.map((x, i) => a.map((_, j) => i === j ? x : '')); const v = (i, j, side) => [cells(a, { label: 'numbers', s: k => i === undefined ? '' : k < i || k > j ? 'dim' : side === 'l' && k === i || side === 'r' && k === j ? 'win' : 'now' }), table(t, { small: true, label: 'lead for the numbers from row to column', rows: a.map((_, k) => k), cols: a.map((_, k) => k), s: (r, c) => r === i && c === j ? 'now' : i !== undefined && ((r === i + 1 && c === j) || (r === i && c === j - 1)) ? 'cmp' : '' })];
      at('init', 'With one number left you take it, and that is your lead.', { diff }, v());
      for (let len = 2; len <= n; len++) for (let i = 0; i <= n - len; i++) { const j = i + len - 1, L = a[i] - diff[i + 1], R = a[j] - diff[i]; diff[i] = Math.max(L, R); t[i][j] = diff[i]; at('set', `Positions ${i} to ${j} are left. Take ${a[i]}, and the other player leads the rest by ${a[i] - L}: that makes ${L}. Take ${a[j]}, and they lead by ${a[j] - R}: that makes ${R}. ${L === R ? 'Both are equal.' : `The ${L > R ? 'left' : 'right'} end is better.`}`, { length: len, i, 'diff[i]': diff[i] }, v(i, j, L >= R ? 'l' : 'r')); }
      at('ret', diff[0] > 0 ? `The first player finishes ${diff[0]} ahead.` : diff[0] === 0 ? 'With best play it is a draw.' : `The first player finishes ${-diff[0]} behind, even with best play.`, { diff }, v()); return diff[0];
    }
  });

  scene('kruskal', {
    title: 'Cheapest road first', watch: 'Go through the roads from cheap to expensive. Build a road only if it joins two groups that are not connected yet.', ask: ['cost'], legend: { now: 'the road in question', ok: 'built', dim: 'not needed' },
    code: `
def spanning_cost(n, edges):
    parent = list(range(n))
    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x
    cost = used = 0                          #@init
    for a, b, w in sorted(edges, key=lambda e: e[2]):
        a, b = find(a), find(b)
        if a == b:
            continue                         #@skip
        parent[a] = b
        cost += w
        used += 1                            #@take
    return cost if used == n - 1 else -1     #@ret
`,
    in: { n: ['Places', 'int', 6, { min: 2, max: 8 }], edges: ['Possible roads (from-to:cost)', 'roads', [[0, 1, 4], [1, 2, 2], [0, 2, 3], [2, 3, 7], [3, 4, 1], [4, 5, 5], [3, 5, 6], [1, 4, 8]], { len: 14 }] }, try: [['Can not connect all', { n: 5, edges: [[0, 1, 1], [1, 2, 2], [3, 4, 1]] }], ['A triangle', { n: 3, edges: [[0, 1, 5], [1, 2, 6], [0, 2, 9]] }]], fn: 'spanning_cost',
    fix(x) { x.n = Math.max(x.n, 1 + Math.max(...x.edges.flatMap(e => [e[0], e[1]]))); return x; },
    run({ n, edges }, at) {
      const E = edges.slice().sort((a, b) => a[2] - b[2]), parent = Array.from({ length: n }, (_, i) => i), find = x => { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; } return x; }, st = E.map(() => ''), P = ring(n, 340, 240); let cost = 0, used = 0;
      const v = k => [line('roads, cheapest first', E.map(e => `${e[0]}-${e[1]}: ${e[2]}`), { s: i => i === k ? 'now' : st[i] }), graph(parent.map((_, i) => ({ id: i, x: P(i)[0], y: P(i)[1], text: String(i), s: k >= 0 && k < E.length && (E[k][0] === i || E[k][1] === i) ? 'now' : '' })), E.map((e, i) => ({ a: e[0], b: e[1], text: String(e[2]), s: i === k ? st[i] === 'dim' ? 'bad' : 'win' : st[i] })), { h: 240 })];
      at('init', 'Sort the roads by cost. Nothing is built yet.', { cost, used }, v(-1));
      E.forEach(([p, q, w], k) => { const a = find(p), b = find(q); if (a === b) { st[k] = 'dim'; at('skip', `Road ${p}-${q} costs ${w}, but ${p} and ${q} are connected already. It would only close a circle.`, { a, b, w, cost, used }, v(k)); return; } parent[a] = b; cost += w; used++; st[k] = 'ok'; at('take', `Road ${p}-${q} costs ${w} and joins two separate groups. Build it. Total: ${cost}.`, { a, b, w, cost, used }, v(k)); });
      const ok = used === n - 1; at('ret', ok ? `${times(used, 'road')} connect all ${n} places for ${cost}.` : `Only ${times(used, 'road')} could be built, but ${n} places need ${n - 1}. They can not all be connected.`, { cost, used }, v(-1)); return ok ? cost : -1;
    }
  });

  scene('kmp', {
    title: 'Never read a letter twice', watch: 'After a mismatch the pattern slides to its next possible place. The table knows how much of it still fits.', ask: ['k'], legend: { ok: 'matches so far', now: 'just compared', win: 'found', bad: 'does not fit' },
    code: `
def failure_table(p):
    fail = [0] * len(p)                      #@tinit
    k = 0
    for i in range(1, len(p)):
        while k > 0 and p[i] != p[k]:
            k = fail[k - 1]                  #@tback
        if p[i] == p[k]:
            k += 1
        fail[i] = k                          #@tset
    return fail
def find_all(text, p):
    fail, at, k = failure_table(p), [], 0    #@init
    for i, c in enumerate(text):
        while k > 0 and c != p[k]:
            k = fail[k - 1]                  #@back
        if c == p[k]:
            k += 1
        if k == len(p):                      #@step
            at.append(i - k + 1)             #@found
            k = fail[k - 1]                  #@again
    return at                                #@ret
`,
    in: { text: ['Text', 'word', 'abacabadab', { len: 14 }], p: ['Pattern', 'word', 'abad', { len: 6 }] }, try: [['Overlapping matches', { text: 'aaaaa', p: 'aaa' }], ['Not there', { text: 'abcabcab', p: 'abd' }]], fn: 'find_all',
    run({ text, p }, at) {
      const n = p.length, fail = Array(n).fill(0), known = [0]; let k = 0; const T = (i, bad) => cells(word(p), { label: 'pattern, and the length of the longest start that is also an end', idx: false, sub: fail.map((f, j) => known[j] === undefined ? '' : f), s: j => j === i ? bad ? 'bad' : 'now' : j < k ? 'ok' : '' });
      at('tinit', 'First study the pattern itself. A single letter has no shorter start that is also an end, so its number is 0.', { fail }, T(-1));
      for (let i = 1; i < n; i++) {
        while (k > 0 && p[i] !== p[k]) { const old = k; k = fail[k - 1]; at('tback', `\`${p[i]}\` does not continue a start of length ${old}. Fall back to length ${k}.`, { i, k }, T(i, true)); }
        if (p[i] === p[k]) k++; fail[i] = k; known[i] = 1; at('tset', k ? `Up to here the pattern ends with its own first ${times(k, 'letter')}: \`${p.slice(0, k)}\`.` : `No start of the pattern ends here. Write 0.`, { i, k, fail }, T(i));
      }
      const found = []; k = 0; const v = (off, i, st) => { const w = p.slice(0, text.length - off); return [cells(word(text), { label: 'text', cols: text.length, s: j => j === i ? st || 'now' : i !== undefined && j >= off && j < i ? 'ok' : '' }), off < text.length ? cells(word(w), { label: 'pattern', idx: false, off, cols: text.length, s: j => i === undefined ? '' : off + j === i ? st || 'now' : off + j < i ? st === 'win' ? 'win' : 'ok' : '' }) : null]; };
      at('init', 'Now read the text from left to right. `k` letters of the pattern match right now.', { fail, k }, v(0));
      for (let i = 0; i < text.length; i++) {
        const c = text[i]; while (k > 0 && c !== p[k]) { const old = k; k = fail[k - 1]; at('back', `\`${c}\` does not fit \`${p[old]}\`. ${k ? `The last ${times(k, 'letter')} we read still fit the start, so keep ${k === 1 ? 'it' : 'them'} and slide the pattern.` : 'Nothing we read can be the start, so slide the pattern all the way here.'}`, { i, c, k }, v(i - k, i, 'bad')); }
        const hit = c === p[k]; if (hit) k++; at('step', hit ? `\`${c}\` fits. ${times(k, 'letter')} match now.` : `\`${c}\` is not the first letter of the pattern. Move on.`, { i, c, k }, v(hit ? i - k + 1 : i, i, hit ? k === n ? 'win' : 'now' : 'bad'));
        if (k === n) { found.push(i - n + 1); at('found', `The whole pattern matches at position ${i - n + 1}.`, { i, k, at: found }, v(i - n + 1, i, 'win')); k = fail[n - 1]; at('again', k ? `Its last ${times(k, 'letter')} may start the next match, so keep ${k === 1 ? 'it' : 'them'}.` : 'No part of it can start the next match.', { i, k }, v(i - k + 1, i)); }
      }
      at('ret', found.length ? `Found at ${names(found)}. The text was read once, without going back.` : 'The pattern does not occur. The text was read once, without going back.', { at: found }, v(text.length)); return found;
    }
  });

  scene('segtree', {
    title: 'Answer a range from a few blocks', watch: 'Each node knows the maximum of the block below it. A query climbs from both ends and picks up whole blocks.', ask: ['best'], legend: { now: 'the ends l and r', win: 'blocks used', dim: 'not needed' },
    code: `
class SegTree:
    def __init__(self, a):
        self.n = n = len(a)
        self.t = [-inf] * n + a[:]           #@leaves
        for i in range(n - 1, 0, -1):
            self.t[i] = max(self.t[2 * i], self.t[2 * i + 1])    #@build
    def query(self, l, r):
        best = -inf
        l, r = l + self.n, r + self.n + 1    #@start
        while l < r:
            if l & 1:
                best = max(best, self.t[l])  #@left
                l += 1
            if r & 1:
                r -= 1
                best = max(best, self.t[r])  #@right
            l //= 2
            r //= 2                          #@up
        return best                          #@ret
`,
    in: { a: ['Exactly 8 numbers', 'ints', [5, 1, 8, 2, 9, 4, 3, 7], { min: -99, max: 99, len: 8, least: 8 }], l: ['From position', 'int', 1, { min: 0, max: 7 }], r: ['To position', 'int', 6, { min: 0, max: 7 }] }, try: [['Everything', { l: 0, r: 7 }], ['One number', { l: 3, r: 3 }]], fix(x) { while (x.a.length < 8) x.a.push(x.a.length); if (x.l > x.r) [x.l, x.r] = [x.r, x.l]; return x; },
    call: (x, py) => `(lambda s: s.query(${x.l}, ${x.r}))(SegTree(${py(x.a)}))`,
    run({ a, l: from, r: to }, at) {
      const n = 8, t = [...Array(n).fill(-Infinity), ...a], used = new Set(); let l = null, r = null, hot = null; const pos = i => { const d = Math.floor(Math.log2(i)), c = 2 ** d; return [368 * (i - c + 0.5) / c, 28 + d * 56]; };
      const v = end => graph(t.map((x, i) => i ? { id: i, x: pos(i)[0], y: pos(i)[1], text: x === -Infinity ? '' : String(x), sub: i >= n ? 'pos ' + (i - n) : '', tag: end ? '' : [i === l ? 'l' : '', r !== null && i === r - 1 ? 'r' : ''].filter(Boolean).join(', '), s: used.has(i) ? 'win' : i === hot || (!end && l !== null && (i === l || i === r - 1) && l < r) ? 'now' : end ? 'dim' : i >= n && l === null && from !== undefined && hot === null ? '' : '' } : null).filter(Boolean), t.flatMap((_, i) => i > 1 ? [{ a: i >> 1, b: i }] : []), { w: 368, h: 28 + 3 * 56 + 40 });
      at('leaves', 'The numbers themselves are the leaves, stored at positions 8 to 15.', { 'self.n': n }, v());
      for (let i = n - 1; i; i--) { t[i] = Math.max(t[2 * i], t[2 * i + 1]); hot = i; at('build', `Node ${i} covers its two children: the maximum of ${t[2 * i]} and ${t[2 * i + 1]} is ${t[i]}.`, { i, 'self.t[i]': t[i] }, v()); }
      hot = null; l = from + n; r = to + n + 1; let best = -Infinity; at('start', `Now ask for positions ${from} to ${to}. Put \`l\` on the first leaf and \`r\` just behind the last one.`, { l, r, best }, v());
      while (l < r) {
        if (l & 1) { best = Math.max(best, t[l]); used.add(l); at('left', `\`l\` is a right child, so its parent also covers a number outside the range. Use this block alone: ${t[l]}.`, { l, r, best }, v()); l++; }
        if (r & 1) { r--; best = Math.max(best, t[r]); used.add(r); at('right', `The last block on the right is a left child, so its parent reaches too far. Use this block alone: ${t[r]}.`, { l, r, best }, v()); }
        l >>= 1; r >>= 1; at('up', l < r ? 'Go up one level. Each block is now twice as long.' : 'The two ends have met, so the whole range is covered.', { l, r, best }, v());
      }
      at('ret', `The maximum is ${best}, from ${times(used.size, 'block')} instead of ${times(to - from + 1, 'number')}.`, { best }, v(true)); return best;
    }
  });

  scene('fenwick', {
    title: 'Every entry covers a power of two', watch: 'Entry `i` stores the sum of its last `i & -i` numbers. Adding climbs up, summing steps down.', ask: ['i', 's'], legend: { now: 'this entry', win: 'used for the sum', ok: 'changed' },
    code: `
class Fenwick:
    def __init__(self, n):
        self.t = [0] * (n + 1)
    def add(self, i, delta):
        i += 1                               #@astart
        while i < len(self.t):
            self.t[i] += delta               #@bump
            i += i & -i                      #@climb
    def prefix(self, i):
        s = 0                                #@pstart
        while i > 0:
            s += self.t[i]                   #@take
            i -= i & -i                      #@down
        return s                             #@ret
`,
    in: { a: ['Exactly 8 numbers', 'ints', [3, 1, 4, 1, 5, 2, 6, 5], { min: -99, max: 99, len: 8, least: 8 }], i: ['Position to change', 'int', 2, { min: 0, max: 7 }], delta: ['Amount to add', 'int', 10, { min: -99, max: 99 }], k: ['Then sum the first', 'int', 7, { min: 0, max: 8 }] }, try: [['Sum of everything', { i: 0, delta: 1, k: 8 }], ['One long climb', { i: 0, delta: 5, k: 3 }]], fix(x) { while (x.a.length < 8) x.a.push(x.a.length); return x; },
    setup: (x, py) => `f = Fenwick(8); [f.add(i, x) for i, x in enumerate(${py(x.a)})]`, call: x => `[f.add(${x.i}, ${x.delta}), f.prefix(${x.k}), f.t][1:]`,
    run({ a, i: pos, delta, k }, at) {
      const low = i => i & -i, t = Array(9).fill(0); a.forEach((x, j) => { for (let i = j + 1; i <= 8; i += low(i)) t[i] += x; }); const st = {}; let cur = null;
      const v = () => [cells(a, { label: 'numbers', s: j => cur && j >= cur - low(cur) && j < cur ? 'cmp' : '' }), ranges(0, 8, [8, 4, 2, 1].map(w => ['', Array.from({ length: 8 }, (_, j) => j + 1).filter(i => low(i) === w).map(i => [i - w, i, i === cur ? 'now' : st[i] || '', `t[${i}]\n${t[i]}`])]), { ticks: [] })];
      let i = pos + 1; at('astart', `Add ${delta} at position ${pos}. Entries count from 1, so start at entry ${i}.`, { i, delta }, v()); a[pos] += delta;
      while (i <= 8) { t[i] += delta; cur = i; at('bump', `Entry ${i} covers ${times(low(i), 'number')} and position ${pos} is among them. It becomes ${t[i]}.`, { i, delta, 'self.t[i]': t[i] }, v()); st[i] = 'ok'; const b = low(i); i += b; cur = i <= 8 ? i : null; at('climb', i <= 8 ? `Add the lowest set bit, ${b}: the next entry that covers this position is ${i}.` : `${i} is past the end, so the update is complete.`, { i, delta }, v()); }
      for (const x in st) delete st[x]; cur = null; let s = 0; i = k; at('pstart', `Now sum the first ${times(k, 'number')}.`, { i, s }, v());
      while (i > 0) { s += t[i]; cur = i; at('take', `Entry ${i} covers the last ${times(low(i), 'number')} up to here. The sum is now ${s}.`, { i, s }, v()); st[i] = 'win'; const b = low(i); i -= b; cur = null; at('down', i ? `Remove the lowest set bit, ${b}. The first ${times(i, 'number')} ${i === 1 ? 'is' : 'are'} still missing.` : 'Nothing is missing any more.', { i, s }, v()); }
      at('ret', `The first ${times(k, 'number')} sum to ${s}.`, { s }, v()); return [s, t];
    }
  });

  scene('assign', {
    title: 'A set of tasks as one number', watch: 'The bits of `mask` say which tasks are taken. How many bits are set also says who chooses next.', ask: ['person', 'nxt'], legend: { now: 'being tried', dim: 'task taken', cmp: 'the set we come from', win: 'the answer' },
    code: `
def cheapest_assignment(cost):
    n = len(cost)
    full = 1 << n
    dp = [inf] * full
    dp[0] = 0                                #@init
    for mask in range(full - 1):
        person = bin(mask).count('1')        #@who
        for task in range(n):
            if mask >> task & 1:
                continue
            nxt = mask | 1 << task
            dp[nxt] = min(dp[nxt], dp[mask] + cost[person][task])    #@try
    return dp[full - 1]                      #@ret
`,
    in: { cost: ['Costs, one row per person', 'matrix', [[4, 1, 3], [2, 0, 5], [3, 2, 2]], { min: 0, max: 99, rows: 4, cols: 4 }] }, try: [['Two people', { cost: [[1, 9], [2, 3]] }], ['The obvious pick is wrong', { cost: [[1, 2, 9], [1, 9, 9], [5, 9, 6]] }]], fn: 'cheapest_assignment',
    fix(x) { const n = Math.min(x.cost.length, x.cost[0].length); x.cost = x.cost.slice(0, n).map(r => r.slice(0, n)); return x; },
    run({ cost }, at) {
      const n = cost.length, full = 1 << n, dp = Array(full).fill(Infinity), bin = m => m.toString(2).padStart(n, '0'), tasks = m => Array.from({ length: n }, (_, t) => t).filter(t => m >> t & 1); dp[0] = 0;
      const v = (mask, person, task, nxt, end) => [table(cost, { label: 'cost of each task', rows: cost.map((_, i) => 'person ' + i), cols: cost.map((_, i) => 'task ' + i), s: (r, c) => end ? '' : r === person && c === task ? 'now' : mask !== undefined && mask >> c & 1 ? 'dim' : '' }), table([dp.map(d => d === Infinity ? '' : d)], { small: true, label: 'cheapest cost for each set of taken tasks', cols: dp.map((_, m) => bin(m)), s: (r, c) => end && c === full - 1 ? 'win' : c === nxt ? 'now' : c === mask ? 'cmp' : '' })];
      at('init', 'Nobody has a task yet, and that costs nothing.', {}, v());
      for (let mask = 0; mask < full - 1; mask++) {
        const person = tasks(mask).length; at('who', mask ? `\`${bin(mask)}\`: task${tasks(mask).length === 1 ? '' : 's'} ${names(tasks(mask))} ${tasks(mask).length === 1 ? 'is' : 'are'} taken, so ${times(person, 'person').replace('persons', 'people')} chose already. Person ${person} is next.` : 'No task is taken, so person 0 chooses first.', { mask, person }, v(mask, person));
        for (let task = 0; task < n; task++) { if (mask >> task & 1) continue; const nxt = mask | 1 << task, c = dp[mask] + cost[person][task], old = dp[nxt]; dp[nxt] = Math.min(old, c); at('try', `Give person ${person} task ${task}: ${dp[mask]} + ${cost[person][task]} = ${c}. ${old === Infinity ? `The first way to reach \`${bin(nxt)}\`.` : c < old ? `Better than ${old} for \`${bin(nxt)}\`.` : `\`${bin(nxt)}\` was reached for ${old} before, so keep that.`}`, { mask, person, task, nxt, 'dp[nxt]': dp[nxt] }, v(mask, person, task, nxt)); }
      }
      at('ret', `Everybody has a task: the cheapest total is ${dp[full - 1]}.`, { 'dp[full - 1]': dp[full - 1] }, v(undefined, -1, -1, -1, true)); return dp[full - 1];
    }
  });

  const FAMILY = [-1, 0, 0, 1, 1, 3, 5, 6, 6, 8, 9];
  scene('lifting', {
    title: 'Jumps of 1, 2, 4 and 8', watch: 'Two jumps of 4 make a jump of 8, so each row of the table comes from the row before. Any distance is a sum of such jumps.', ask: ['v'], legend: { now: 'here', ok: 'passed', win: 'the answer' },
    code: `
class Lifting:
    def __init__(self, parent):
        self.up = [parent[:]]                #@first
        while (1 << len(self.up)) < len(parent):
            last = self.up[-1]
            self.up.append([-1 if p == -1 else last[p] for p in last])    #@double
    def kth(self, v, k):
        j = 0                                #@start
        while v != -1 and k:
            if j >= len(self.up):
                return -1
            if k & 1:
                v = self.up[j][v]            #@jump
            k >>= 1
            j += 1                           #@next
        return v                             #@ret
`,
    in: { v: ['Start at node', 'int', 10, { min: 0, max: 10 }], k: ['Steps up', 'int', 6, { min: 0, max: 15 }] }, try: [['One power of two', { v: 10, k: 4 }], ['Above the root', { v: 4, k: 5 }]], call: x => `Lifting(${JSON.stringify(FAMILY)}).kth(${x.v}, ${x.k})`,
    run({ v: from, k: steps }, at) {
      const P = spots(FAMILY, 60), up = [FAMILY.slice()], been = new Set(); let v = null, col = null, row = null, end = false; const pic = () => [graph(FAMILY.map((_, i) => ({ id: i, x: P.at[i][0], y: P.at[i][1] * 0.8, text: String(i), s: i === v ? end ? 'win' : 'now' : been.has(i) ? 'ok' : '' })), FAMILY.flatMap((p, i) => p < 0 ? [] : [{ a: p, b: i }]), { w: P.w, h: P.h * 0.8 }), table(up.map(r => r.map(x => x < 0 ? '·' : x)), { small: true, label: 'where a jump lands (a dot: above the root)', rows: up.map((_, j) => 'jump ' + 2 ** j), cols: FAMILY.map((_, i) => i), s: (r, c) => r === row && (col === null || c === col) ? 'now' : '' })];
      row = 0; at('first', 'A jump of 1 is simply the parent.', {}, pic()); while (1 << up.length < FAMILY.length) { const last = up.at(-1); up.push(last.map(p => p === -1 ? -1 : last[p])); row = up.length - 1; at('double', `A jump of ${2 ** row} is two jumps of ${2 ** (row - 1)}: look up the row above twice.`, { 'len(self.up)': up.length }, pic()); }
      v = from; let k = steps, j = 0; row = null; at('start', `Go ${times(steps, 'step')} up from ${v}. In binary ${steps} is ${steps.toString(2)}, so the jumps are ${steps ? names([...steps.toString(2)].reverse().flatMap((b, i) => b === '1' ? [2 ** i] : [])) : 'none'}.`, { v, k, j }, pic());
      while (v !== -1 && k) { if (j >= up.length) return -1; if (k & 1) { been.add(v); const old = v; row = j; col = v; v = up[j][v]; at('jump', v < 0 ? `A jump of ${2 ** j} from ${old} goes above the root.` : `The last bit is 1: jump ${2 ** j}, from ${old} to ${v}.`, { v, k, j }, pic()); } k >>= 1; j++; row = null; at('next', k && v !== -1 ? `Next bit. The jumps are now ${2 ** j} long.` : 'No jumps are left.', { v, k, j }, pic()); }
      end = true; at('ret', v < 0 ? `There is no node ${steps} steps above ${from}.` : `${v} is ${times(steps, 'step')} above ${from}.`, { v, k }, pic()); return v;
    }
  });

  scene('fastPower', {
    title: 'Fast power', watch: 'Square again and again, and multiply in only the squares whose bit is set. That is about twenty steps for a million.', ask: ['result', 'n'], legend: { now: 'this bit', ok: 'multiplied in', dim: 'not needed' },
    code: `
MOD = 1_000_000_007
def mod_pow(a, n):
    result, a = 1, a % MOD                   #@init
    while n > 0:
        if n & 1:
            result = result * a % MOD        #@mul
        a = a * a % MOD
        n >>= 1                              #@square
    return result                            #@ret
`,
    in: { a: ['Base', 'int', 3, { min: 0, max: 99 }], n: ['Exponent', 'int', 13, { min: 0, max: 1000 }] }, try: [['A power of two', { a: 2, n: 16 }], ['A large exponent', { a: 7, n: 1000 }], ['Exponent 0', { a: 5, n: 0 }]], fn: 'mod_pow',
    run({ a: base, n: N }, at) {
      const M = 1000000007n, b = [...N.toString(2)].reverse(), pow = []; for (let x = BigInt(base), i = 0; i < b.length; i++) { pow.push(Number(x)); x = x * x % M; } let result = 1n, a = BigInt(base), n = N, i = 0;
      const v = () => table([b.map(Number), pow.map((x, j) => j <= i ? x : '')], { small: true, rows: [`bits of ${N}`, 'square'], cols: b.map((_, j) => 'power ' + 2 ** j), s: (r, c) => c === i ? 'now' : c < i ? b[c] === '1' ? 'ok' : 'dim' : '' });
      at('init', `${N} is ${N.toString(2)} in binary, read here from the lowest bit. Start with 1.`, { result: Number(result), a: Number(a), n }, v());
      while (n > 0) { if (n & 1) { result = result * a % M; at('mul', `This bit is 1, so multiply in ${a}. The result is now ${result}.`, { result: Number(result), a: Number(a), n }, v()); } const skip = !(n & 1); a = a * a % M; n >>= 1; i++; at('square', `${skip ? 'This bit is 0: skip the multiplication. ' : ''}${n ? 'Square and move on to the next bit.' : 'No bits are left.'}`, { result: Number(result), a: Number(a), n }, v()); }
      at('ret', `${base} to the power ${N}${N > 18 || BigInt(base) ** BigInt(N) >= M ? ', modulo 1,000,000,007,' : ''} is ${Number(result).toLocaleString('en-US')}.`, { result: Number(result) }, v()); return Number(result);
    }
  });

  scene('pascal', {
    title: 'Counting choices', watch: 'To choose `k` of `i` things, either the last thing is in or it is not. So every number is the sum of the two above it.', ask: ['i'], legend: { now: 'new row', cmp: 'the two above', win: 'their sum' },
    code: `
def pascal(n):
    row = [1]                                #@init
    for i in range(1, n + 1):
        row = [1] + [row[k - 1] + row[k] for k in range(1, i)] + [1]    #@next
    return row                               #@ret
`,
    in: { n: ['Row', 'int', 6, { min: 0, max: 9 }] }, try: [['Row 9', { n: 9 }]], fn: 'pascal',
    run({ n }, at) {
      const all = [[1]], v = (i, k) => table(Array.from({ length: all.length }, (_, r) => Array.from({ length: n + 1 }, (_, c) => all[r][c] === undefined ? '' : all[r][c])), { small: true, label: 'row i, column k: ways to choose k of i', rows: all.map((_, r) => r), cols: Array.from({ length: n + 1 }, (_, c) => c), s: (r, c) => i === undefined || all[r][c] === undefined ? '' : r === i ? c === k ? 'win' : 'now' : k && r === i - 1 && (c === k || c === k - 1) ? 'cmp' : '' });
      at('init', 'There is exactly one way to choose nothing from nothing.', { row: [1] }, v());
      for (let i = 1; i <= n; i++) { const p = all[i - 1], row = [1, ...p.slice(1).map((x, j) => p[j] + x), 1]; all.push(row); const k = i > 1 ? i >> 1 : 0; at('next', k ? `Row ${i}. For example, choosing ${k} of ${i}: ${p[k - 1]} + ${p[k]} = ${row[k]}.` : 'Row 1: choose nothing or everything, one way each.', { i, row }, v(i, k || undefined)); }
      const row = all[n]; at('ret', `Row ${n} adds up to ${row.reduce((a, b) => a + b)}, which is 2 to the power ${n}: every subset, sorted by size.`, { row }, v()); return row;
    }
  });
  void bits;
})(globalThis.DR);
