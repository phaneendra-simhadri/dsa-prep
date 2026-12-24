/* Dry runs for the level 2 lessons. See scenes-1.js for how a scene is written. */
(function (DR) {
  'use strict';
  const { scene, word, join, times, tree, drawTree } = DR.sceneKit, { cells, bars, map, line, graph, table, bits, ranges } = DR.views;
  void tree; void drawTree; void map; void bits;
  /** Nodes 0..n-1 on an ellipse. */
  const ring = DR.sceneKit.ring = (n, W, H) => i => { const t = -Math.PI / 2 + 2 * Math.PI * i / n; return n === 1 ? [W / 2, H / 2] : [W / 2 + (W / 2 - 32) * Math.cos(t), H / 2 + (H / 2 - 34) * Math.sin(t)]; };
  /** Give every node of a nested { kids } tree an x (leaf slots) and list them. */
  const lay = DR.sceneKit.lay = root => { const flat = []; let leaf = 0; const go = (t, d) => { t.id = flat.length; t.d = d; flat.push(t); if (!t.kids.length) t.x = leaf++; else { t.kids.forEach(k => go(k, d + 1)); t.x = (t.kids[0].x + t.kids.at(-1).x) / 2; } }; go(root, 0); flat.leaves = leaf; return flat; };
  const names = v => v.length === 1 ? String(v[0]) : v.slice(0, -1).join(', ') + ' and ' + v.at(-1);
  DR.sceneKit.names = names;

  scene('temperatures', {
    title: 'Days until it gets warmer', watch: 'The stack holds the days still waiting for a warmer one. A warm day answers all the colder ones on top at once.', ask: ['j'], legend: { now: 'today', cmp: 'still waiting', ok: 'answered' },
    code: `
def days_until_warmer(t):
    ans = [0] * len(t)                       #@init
    waiting = []
    for i, x in enumerate(t):
        while waiting and t[waiting[-1]] < x:
            j = waiting.pop()
            ans[j] = i - j                   #@pop
        waiting.append(i)                    #@push
    return ans                               #@ret
`,
    in: { t: ['Temperatures', 'ints', [22, 24, 20, 19, 23, 27, 25], { min: 0, max: 40, len: 11 }] }, try: [['Always colder', { t: [30, 28, 25, 20] }], ['Always warmer', { t: [10, 12, 14] }], ['Equal days', { t: [20, 20, 21] }]], fn: 'days_until_warmer',
    run({ t }, at) {
      const ans = t.map(() => 0), wait = [], done = new Set(); const v = i => [bars(t, { s: k => k === i ? 'now' : wait.includes(k) ? 'cmp' : done.has(k) ? 'ok' : '' }), line('waiting (day: temperature)', wait.map(k => k + ': ' + t[k]), { kind: 'stack', s: k => k === wait.length - 1 ? 'cmp' : '' }), cells(ans.map((a, k) => done.has(k) ? a : i > t.length ? 0 : ''), { label: 'ans', s: k => done.has(k) ? 'ok' : '' })];
      at('init', 'No day has an answer yet.', { ans }, v(-1));
      t.forEach((x, i) => {
        while (wait.length && t[wait.at(-1)] < x) { const j = wait.pop(); ans[j] = i - j; done.add(j); at('pop', `Day ${i} (${x}) is warmer than day ${j} (${t[j]}). Day ${j} waited ${times(i - j, 'day')}.`, { i, x, j, waiting: wait }, v(i)); }
        const top = wait.at(-1); wait.push(i); at('push', top === undefined ? `Nobody else is waiting. Day ${i} starts to wait.` : `${x} is not warmer than ${t[top]}, so day ${i} goes on top of the stack.`, { i, x, waiting: wait }, v(i));
      });
      at('ret', wait.length ? `${wait.length === 1 ? 'Day ' + wait[0] + ' never sees' : 'Days ' + names(wait) + ' never see'} a warmer day, so ${wait.length === 1 ? 'it keeps' : 'they keep'} 0. Every day was pushed and popped at most once.` : 'Every day found its answer.', { ans }, v(99)); return ans;
    }
  });

  scene('histogram', {
    title: 'Largest rectangle', watch: 'A bar can stretch until a lower bar stops it. When a lower bar arrives, the taller ones on the stack are finished.', ask: ['height', 'left', 'best'], legend: { now: 'current bar', cmp: 'still stretching', win: 'the best rectangle' },
    code: `
def largest_rectangle(h):
    h = h + [0]                              #@init
    stack = []
    best = 0
    for i, now in enumerate(h):
        while stack and h[stack[-1]] >= now:
            height = h[stack.pop()]
            left = stack[-1] if stack else -1
            best = max(best, height * (i - left - 1))    #@best
        stack.append(i)                      #@push
    return best                              #@ret
`,
    in: { h: ['Bar heights', 'ints', [2, 1, 5, 6, 2, 3], { min: 0, max: 12, len: 10 }] }, try: [['Rising', { h: [1, 2, 3, 4, 5] }], ['All equal', { h: [3, 3, 3, 3] }], ['Falling', { h: [5, 4, 2, 1] }]], fn: 'largest_rectangle',
    run({ h: a }, at) {
      const h = a.concat(0), stack = []; let best = 0, b = null; const v = (i, fill, end) => [bars(h, { fill, s: k => end ? b && k >= b[0] && k <= b[1] ? 'win' : 'dim' : k === i ? 'now' : stack.includes(k) ? 'cmp' : k > i ? '' : 'dim' }), end ? null : line('stack (bar: height)', stack.map(k => k + ': ' + h[k]), { kind: 'stack' })];
      at('init', 'Add a bar of height 0 at the end. It will force every remaining bar off the stack.', { h }, v(-1));
      h.forEach((now, i) => {
        while (stack.length && h[stack.at(-1)] >= now) {
          const height = h[stack.pop()], left = stack.length ? stack.at(-1) : -1, area = height * (i - left - 1), better = area > best; if (better) { best = area; b = [left + 1, i - 1, height, 'full']; }
          at('best', `Bar ${i} (${now}) stops a bar of height ${height}. It reaches from ${left + 1} to ${i - 1}: ${height} times ${i - left - 1} is ${area}.${better ? ' A new best.' : ''}`, { i, now, height, left, best }, v(i, [left + 1, i - 1, height, 'full']));
        }
        stack.push(i); at('push', i === h.length - 1 ? 'Only the helper bar is left.' : `Bar ${i} may stretch further to the right, so it waits on the stack.`, { i, now, best, stack }, v(i));
      });
      at('ret', `The largest rectangle has area ${best}.`, { best }, v(-1, b, true)); return best;
    }
  });

  scene('subsets', {
    title: 'Every subset, once', watch: 'Going down adds a number, coming back takes it away again. Each place in the tree is one subset.', ask: ['start'], legend: { now: 'here', cmp: 'the current path', ok: 'written down' },
    code: `
def subsets(a):
    a = sorted(a)
    out, path = [], []
    def dfs(start):
        out.append(path[:])                  #@take
        for i in range(start, len(a)):
            if i > start and a[i] == a[i - 1]:
                continue                     #@skip
            path.append(a[i])                #@choose
            dfs(i + 1)
            path.pop()                       #@undo
    dfs(0)
    return out                               #@ret
`,
    in: { a: ['Numbers', 'ints', [1, 2, 3], { min: 0, max: 99, len: 4 }] }, try: [['With a repeat', { a: [1, 2, 2] }], ['Four numbers', { a: [1, 2, 3, 4] }]], fn: 'subsets',
    run({ a }, at) {
      a.sort((x, y) => x - y); const build = (start, label) => { const kids = []; for (let i = start; i < a.length; i++) if (i === start || a[i] !== a[i - 1]) kids.push(Object.assign(build(i + 1, label.concat(a[i])), { i })); return { label, start, kids }; };
      const root = build(0, []), flat = lay(root), W = Math.max(340, flat.leaves * 50), out = [], path = [], s = {}, H = 44 + a.length * 54 + 14;
      const v = () => [graph(flat.map(t => ({ id: t.id, x: (t.x + 0.5) * W / flat.leaves, y: 26 + t.d * 54, text: t.label.length ? t.label.join(' ') : '{ }', wide: true, s: s[t.id] || 'dim' })), flat.flatMap(t => t.kids.map(k => ({ a: t.id, b: k.id, s: s[k.id] ? '' : 'dim' }))), { w: W, h: H }), line('path', path, { kind: 'stack' }), line('out', out.map(x => '{' + x.join(' ') + '}'))];
      const go = t => {
        s[t.id] = 'now'; out.push(path.slice()); at('take', path.length ? `Write down {${path.join(', ')}}.` : 'The empty set is a subset too. Write it down first.', { start: t.start, path }, v()); let k = 0;
        for (let i = t.start; i < a.length; i++) {
          if (i > t.start && a[i] === a[i - 1]) { at('skip', `Another ${a[i]} at the same depth would repeat the branch we just did. Skip it.`, { start: t.start, i, path }, v()); continue; }
          const kid = t.kids[k++]; path.push(a[i]); s[t.id] = 'cmp'; at('choose', `Choose ${a[i]} and go one level down.`, { start: t.start, i, path }, v()); go(kid); path.pop(); s[kid.id] = 'ok'; s[t.id] = 'now'; at('undo', `Take ${a[i]} back out, so that the path is as it was before.`, { start: t.start, i, path }, v());
        }
      };
      go(root); s[0] = 'ok'; at('ret', `${out.length} subsets, each written down exactly once.`, { out }, v()); return out;
    }
  });

  scene('queens', {
    title: 'N-Queens', watch: 'One queen per row. When a row has no safe square, go back up and move the queen before it.', ask: ['c'], legend: { win: 'queen', bad: 'attacked', now: 'safe square in this row' },
    code: `
def count_queens(n):
    col, d1, d2 = set(), set(), set()
    def place(r):
        if r == n:
            return 1                         #@full
        ways = 0                             #@row
        for c in range(n):
            if c in col or r + c in d1 or r - c in d2:
                continue
            col.add(c); d1.add(r + c); d2.add(r - c)    #@add
            ways += place(r + 1)
            col.remove(c); d1.remove(r + c); d2.remove(r - c)    #@undo
        return ways                          #@ret
    return place(0)                          #@end
`,
    in: { n: ['Board size', 'int', 4, { min: 1, max: 5 }] }, try: [['No solution', { n: 3 }], ['Five queens', { n: 5 }]], fn: 'count_queens',
    run({ n }, at) {
      const q = [], hit = (r, c) => q.some((qc, qr) => qc === c || qr + qc === r + c || qr - qc === r - c); let found = 0;
      const v = row => [table(Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => q[r] === c ? '♛' : r === row && hit(r, c) ? '×' : '')), { s: (r, c) => q[r] === c ? 'win' : r === row ? hit(r, c) ? 'bad' : 'now' : '', rows: Array.from({ length: n }, (_, i) => i), cols: Array.from({ length: n }, (_, i) => i) }), line('solutions found', [found])];
      const place = r => {
        if (r === n) { found++; at('full', `All ${n} rows have a queen and none attacks another. That is solution number ${found}.`, { r }, v(-1)); return 1; }
        const free = Array.from({ length: n }, (_, c) => c).filter(c => !hit(r, c)); let ways = 0;
        at('row', free.length === n ? `Row ${r}: every column is safe.` : free.length ? `Row ${r}: column${free.length === 1 ? '' : 's'} ${names(free)} ${free.length === 1 ? 'is' : 'are'} safe, the rest are attacked.` : `Row ${r}: every column is attacked. This can not work, so go back.`, { r }, v(r));
        for (const c of free) { q[r] = c; at('add', `Put a queen on row ${r}, column ${c}, and mark its column and both diagonals.`, { r, c }, v(-1)); ways += place(r + 1); q.length = r; at('undo', `Take the queen off row ${r}, column ${c} again and try the next column.`, { r, c, ways }, v(r)); }
        return ways;
      };
      const w = place(0); at('end', w ? `The ${n} by ${n} board has ${times(w, 'solution')}.` : `The ${n} by ${n} board has no solution.`, { n }, v(-1)); return w;
    }
  });

  scene('heap', {
    title: 'Keep only the k largest', watch: 'The smallest of the kept numbers sits at the root. It is the first to go when something bigger arrives.', ask: ['x'], legend: { now: 'moving', win: 'smallest, at the root' },
    code: `
def kth_largest(a, k):
    heap = []                                #@init
    for x in a:
        heapq.heappush(heap, x)              #@push
        if len(heap) > k:
            heapq.heappop(heap)              #@pop
    return heap[0]                           #@ret
`,
    in: { a: ['Numbers', 'ints', [5, 2, 9, 1, 7, 6, 3], { len: 10 }], k: ['k', 'int', 3, { min: 1, max: 7 }] }, try: [['k is 1: the largest', { a: [4, 8, 2, 6], k: 1 }], ['Repeated numbers', { a: [3, 3, 5, 5, 4], k: 2 }]], fn: 'kth_largest', fix(x) { x.k = Math.min(x.k, x.a.length); return x; },
    run({ a, k }, at) {
      const heap = []; let ids = 0; const H = 44 + Math.floor(Math.log2(k + 1)) * 54 + 20, vals = () => heap.map(e => e.v), swap = (i, j) => { [heap[i], heap[j]] = [heap[j], heap[i]]; };
      const v = (i, move) => { const spot = p => { const d = Math.floor(Math.log2(p + 1)), first = 2 ** d - 1; return [340 * (p - first + 0.5) / 2 ** d, 26 + d * 54]; }; return [cells(a, { label: 'numbers', s: j => j === i ? 'now' : j < i ? 'dim' : '' }), graph(heap.map((e, p) => ({ id: e.id, x: spot(p)[0], y: spot(p)[1], text: String(e.v), s: e === move ? 'now' : p === 0 ? 'win' : '' })), heap.slice(1).map((e, p) => ({ a: heap[p >> 1].id, b: e.id })), { h: H }), cells(vals(), { label: 'the same heap as a list', s: p => heap[p] === move ? 'now' : p === 0 ? 'win' : '' })]; };
      at('init', `The heap will hold the ${k} largest numbers seen so far.`, { k }, v(-1));
      a.forEach((x, i) => {
        const e = { id: ids++, v: x }; heap.push(e); let p = heap.length - 1; const ups = [];
        if (p === 0) at('push', `Push ${x}. It is alone, so it is the root.`, { x, heap: vals() }, v(i, e));
        else if (heap[(p - 1) >> 1].v <= x) at('push', `Push ${x} at the end. Its parent ${heap[(p - 1) >> 1].v} is not larger, so it stays.`, { x, heap: vals() }, v(i, e));
        else { at('push', `Push ${x} at the end. Its parent ${heap[(p - 1) >> 1].v} is larger, so it has to rise.`, { x }, v(i, e)); while (p && heap[p].v < heap[(p - 1) >> 1].v) { const q = (p - 1) >> 1; ups.push(heap[q].v); swap(p, q); p = q; const more = p && heap[p].v < heap[(p - 1) >> 1].v; at('push', `Swap ${x} with its parent ${ups.at(-1)}.${more ? '' : p ? ' Now the parent is small enough.' : ' It is the new root.'}`, more ? { x } : { x, heap: vals() }, v(i, e)); } }
        if (heap.length > k) {
          const out = heap[0], last = heap.pop(); if (heap.length) heap[0] = last; p = 0; const child = () => { let c = 2 * p + 1; if (c >= heap.length) return -1; if (c + 1 < heap.length && !(heap[c].v < heap[c + 1].v)) c++; return heap[c].v < heap[p].v ? c : -1; };
          let c = heap.length ? child() : -1; at('pop', `${heap.length + 1} numbers are one too many. Remove the smallest, ${out.v}${heap.length && last !== out ? `, and let the last number ${last.v} take its place` : ''}.`, c < 0 ? { x, heap: vals() } : { x }, v(i, last));
          while (c >= 0) { const up = heap[c].v; swap(p, c); p = c; c = child(); at('pop', `${last.v} is larger than its smaller child ${up}. Swap them.`, c < 0 ? { x, heap: vals() } : { x }, v(i, last)); }
        }
      });
      at('ret', `The root is the smallest of the ${k} largest, so number ${k} from the top is ${heap[0].v}.`, { heap: vals() }, v(a.length)); return heap[0].v;
    }
  });

  scene('mergeIntervals', {
    title: 'Merge overlapping ranges', watch: 'After sorting by start, a range can only touch the last block, never an earlier one.', legend: { now: 'current range', ok: 'merged block', win: 'just changed' },
    code: `
def merge_all(v):
    out = []                                 #@init
    for start, end in sorted(v):
        if out and start <= out[-1][1]:
            out[-1][1] = max(out[-1][1], end)    #@extend
        else:
            out.append([start, end])         #@new
    return out                               #@ret
`,
    in: { v: ['Ranges', 'spans', [[8, 10], [1, 3], [2, 6], [15, 18], [9, 12]], { max: 24, len: 8 }] }, try: [['Touching ends', { v: [[1, 4], [4, 5]] }], ['One inside another', { v: [[1, 10], [3, 5], [6, 7]] }], ['No overlap', { v: [[1, 2], [4, 5], [7, 8]] }]], fn: 'merge_all',
    run({ v: a }, at) {
      a.sort((x, y) => x[0] - y[0] || x[1] - y[1]); const out = [], lo = a[0][0], hi = Math.max(...a.map(x => x[1])), pic = (i, hot) => ranges(lo, Math.max(hi, lo + 1), [...a.map((x, k) => ['', [[x[0], x[1], k === i ? 'now' : k < i ? 'dim' : '', x[0] + '–' + x[1]]]]), ['merged', out.map((x, k) => [x[0], x[1], hot && k === out.length - 1 ? 'win' : 'ok', x[0] + '–' + x[1]])]]);
      at('init', 'Sort the ranges by where they start.', {}, pic(-1));
      a.forEach(([start, end], i) => {
        const last = out.at(-1); if (last && start <= last[1]) { const old = last[1]; last[1] = Math.max(old, end); at('extend', `${start} is not after the last block's end ${old}, so they overlap. ${end > old ? `The block now ends at ${end}.` : `The block already reaches ${old}.`}`, { start, end, out }, pic(i, true)); }
        else { out.push([start, end]); at('new', last ? `${start} is after ${last[1]}: a gap. Start a new block.` : 'The first range opens the first block.', { start, end, out }, pic(i, true)); }
      });
      at('ret', `${times(a.length, 'range')} became ${times(out.length, 'block')}.`, { out }, pic(a.length)); return out;
    }
  });

  scene('gridBfs', {
    title: 'Distances spread like a wave', watch: 'The queue holds the edge of the wave. Nearer cells always leave it first, so the first distance a cell gets is the shortest. Click cells to build walls.', ask: ['dist[r][c]'], legend: { now: 'taken from the queue', cmp: 'in the queue', ok: 'done' },
    code: `
def distances(grid):
    m, n = len(grid), len(grid[0])
    dist = [[-1] * n for _ in range(m)]
    dist[0][0] = 0
    q = deque([(0, 0)])                      #@init
    while q:
        r, c = q.popleft()                   #@pop
        for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
            if (0 <= nr < m and 0 <= nc < n
                    and grid[nr][nc] == '.' and dist[nr][nc] == -1):
                dist[nr][nc] = dist[r][c] + 1
                q.append((nr, nc))           #@add
    return dist                              #@ret
`,
    in: { grid: ['Map (. free, # wall)', 'floor', ['..#...', '.##.#.', '......', '.#.##.'], { rows: 6, cols: 9 }] }, try: [['Open floor', { grid: ['.....', '.....', '.....'] }], ['A cell that is walled in', { grid: ['..#.', '..##', '....'] }]], fn: 'distances', fix(x) { x.grid[0] = '.' + x.grid[0].slice(1); return x; },
    run({ grid: g }, at) {
      const m = g.length, n = g[0].length, dist = g.map(r => [...r].map(() => -1)), q = [[0, 0]]; dist[0][0] = 0; let now = null;
      const v = () => [table(dist.map(r => r.map(x => x < 0 ? '' : x)), { tap: 'grid', wall: g.map(r => [...r].map(c => c === '#')), s: (r, c) => now && now[0] === r && now[1] === c ? 'now' : q.some(e => e[0] === r && e[1] === c) ? 'cmp' : dist[r][c] >= 0 ? 'ok' : '' }), line('queue', q.map(e => e.join(',')), { kind: 'queue' })];
      at('init', 'The start has distance 0 and is the only cell in the queue.', { q }, v());
      while (q.length) {
        const [r, c] = now = q.shift(), fresh = []; for (const [a, b] of [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]]) if (a >= 0 && b >= 0 && a < m && b < n && g[a][b] === '.' && dist[a][b] < 0) fresh.push([a, b]);
        at('pop', `Take (${r}, ${c}) from the front. Its distance is ${dist[r][c]}.${fresh.length ? '' : ' Every neighbour is a wall or already has a distance.'}`, { r, c, 'dist[r][c]': dist[r][c], q }, v());
        if (fresh.length) { for (const [a, b] of fresh) { dist[a][b] = dist[r][c] + 1; q.push([a, b]); } at('add', `${fresh.length === 1 ? 'One new neighbour gets' : fresh.length + ' new neighbours get'} distance ${dist[r][c] + 1} and ${fresh.length === 1 ? 'joins' : 'join'} the back of the queue. They are marked right away, so nobody is added twice.`, { r, c, 'dist[r][c]': dist[r][c], q }, v()); }
      }
      now = null; const lost = g.reduce((t, row, r) => t + [...row].filter((x, c) => x === '.' && dist[r][c] < 0).length, 0); at('ret', lost ? `The queue is empty. ${lost === 1 ? 'One free cell was' : lost + ' free cells were'} never reached and ${lost === 1 ? 'keeps' : 'keep'} -1.` : 'The queue is empty: every free cell has its shortest distance.', { q }, v()); return dist;
    }
  });

  scene('graphDfs', {
    title: 'Count the connected groups', watch: 'Every new start is a new group. The walk from there marks the whole group, so it is never counted again.', ask: ['groups'], legend: { now: 'at this node', cmp: 'waiting on the call stack', ok: 'finished' },
    code: `
def count_groups(n, edges):
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
        adj[v].append(u)
    seen = [False] * n                       #@init
    def visit(u):
        seen[u] = True                       #@see
        for v in adj[u]:                     #@back
            if not seen[v]:
                visit(v)
    groups = 0
    for u in range(n):
        if not seen[u]:
            groups += 1                      #@new
            visit(u)
    return groups                            #@ret
`,
    in: { n: ['Nodes', 'int', 8, { min: 1, max: 8 }], edges: ['Connections', 'edges', [[0, 1], [1, 2], [2, 0], [3, 4], [5, 6], [6, 7]], { len: 12, least: 0 }] }, try: [['No connections', { n: 4, edges: [] }], ['All connected', { n: 5, edges: [[0, 1], [1, 2], [2, 3], [3, 4]] }]], fn: 'count_groups', fix(x) { x.n = Math.max(x.n, 1 + Math.max(...x.edges.flat())); return x; },
    run({ n, edges }, at) {
      const adj = Array.from({ length: n }, () => []); for (const [u, v] of edges) { adj[u].push(v); adj[v].push(u); } const seen = Array(n).fill(false), stack = [], P = ring(n, 340, 230); let groups = 0;
      const v = () => [graph(seen.map((x, i) => ({ id: i, x: P(i)[0], y: P(i)[1], text: String(i), s: stack.at(-1) === i ? 'now' : stack.includes(i) ? 'cmp' : x ? 'ok' : '' })), edges.map(e => ({ a: e[0], b: e[1], s: stack.includes(e[0]) && stack.includes(e[1]) && Math.abs(stack.indexOf(e[0]) - stack.indexOf(e[1])) === 1 ? 'ok' : '' })), { h: 230 }), line('call stack', stack.map(u => `visit(${u})`), { kind: 'stack' })];
      const visit = u => { seen[u] = true; stack.push(u); at('see', `Mark ${u} as seen.${adj[u].length ? ` Its neighbours are ${names(adj[u])}.` : ' It has no neighbours.'}`, { u, seen }, v()); for (const w of adj[u]) if (!seen[w]) visit(w); stack.pop(); at('back', `Every neighbour of ${u} is seen. ${stack.length ? `Go back to ${stack.at(-1)}.` : 'The whole group is done.'}`, { u }, v()); };
      at('init', 'Nobody has been seen yet.', { seen }, v());
      for (let u = 0; u < n; u++) if (!seen[u]) { groups++; at('new', `${u} was not reached from any earlier start, so it opens group number ${groups}.`, { u, groups }, v()); visit(u); }
      at('ret', `${times(groups, 'group')}. Each node and each connection was looked at once or twice.`, { groups }, v()); return groups;
    }
  });

  scene('kahn', {
    title: 'What can be done now?', watch: 'Each node counts what it still waits for. At zero it is ready.', ask: ['waiting[v]'], legend: { now: 'being done', cmp: 'ready', ok: 'done' },
    code: `
def topo_order(n, edges):
    adj = [[] for _ in range(n)]
    waiting = [0] * n
    for a, b in edges:
        adj[a].append(b)
        waiting[b] += 1
    ready = deque(u for u in range(n) if waiting[u] == 0)
    order = []                               #@init
    while ready:
        u = ready.popleft()
        order.append(u)                      #@take
        for v in adj[u]:
            waiting[v] -= 1                  #@less
            if waiting[v] == 0:
                ready.append(v)              #@ready
    return order if len(order) == n else []  #@ret
`,
    in: { n: ['Nodes', 'int', 6, { min: 1, max: 8 }], edges: ['Arrows (0>2 means 0 before 2)', 'arrows', [[0, 2], [1, 2], [1, 3], [2, 4], [3, 4], [4, 5]], { len: 12 }] }, try: [['A cycle', { n: 4, edges: [[0, 1], [1, 2], [2, 1], [2, 3]] }], ['Two separate chains', { n: 6, edges: [[0, 1], [1, 2], [3, 4], [4, 5]] }]], fn: 'topo_order', fix(x) { x.n = Math.max(x.n, 1 + Math.max(...x.edges.flat())); return x; },
    run({ n, edges }, at) {
      const adj = Array.from({ length: n }, () => []), waiting = Array(n).fill(0); for (const [a, b] of edges) { adj[a].push(b); waiting[b]++; }
      const deg = waiting.slice(), layer = Array(n).fill(-1), q = []; deg.forEach((d, i) => { if (!d) { layer[i] = 0; q.push(i); } }); for (const u of q) for (const w of adj[u]) { layer[w] = Math.max(layer[w], layer[u] + 1); if (!--deg[w]) q.push(w); } let extra = Math.max(...layer) + 1; layer.forEach((l, i) => { if (deg[i] > 0) layer[i] = extra++; });
      const cols = Math.max(...layer) + 1, count = Array(cols).fill(0), place = layer.map(l => count[l]++), W = 340, H = 210, P = i => [34 + (cols === 1 ? 0.5 : layer[i] / (cols - 1)) * (W - 68), H * (place[i] + 0.5) / count[layer[i]] + (count[layer[i]] === 1 && layer[i] % 2 ? 26 : 0) - 4];
      const ready = waiting.flatMap((d, i) => d ? [] : [i]), order = []; let cur = null, hot = null;
      const v = () => [graph(waiting.map((d, i) => ({ id: i, x: P(i)[0], y: P(i)[1], text: String(i), sub: order.includes(i) ? 'done' : 'waits for ' + d, s: i === cur ? 'now' : order.includes(i) ? 'ok' : ready.includes(i) ? 'cmp' : '' })), edges.map(e => ({ a: e[0], b: e[1], dir: true, s: order.includes(e[0]) ? e[0] === cur && e[1] === hot ? 'win' : 'dim' : '' })), { h: H }), line('ready', ready, { kind: 'queue' }), line('order', order)];
      at('init', ready.length ? `${names(ready)} ${ready.length === 1 ? 'waits' : 'wait'} for nothing, so ${ready.length === 1 ? 'it is' : 'they are'} ready.` : 'Everything waits for something, so nothing can start.', { waiting, order }, v());
      while (ready.length) {
        cur = ready.shift(); hot = null; order.push(cur); at('take', `Do ${cur}.${adj[cur].length ? ` It was holding up ${names(adj[cur])}.` : ' Nothing was waiting for it.'}`, { u: cur, order }, v());
        for (const w of adj[cur]) { hot = w; waiting[w]--; at('less', `${w} now waits for ${waiting[w]}.`, { u: cur, v: w, 'waiting[v]': waiting[w] }, v()); if (!waiting[w]) { ready.push(w); at('ready', `Nothing holds ${w} up any more. It is ready.`, { u: cur, v: w }, v()); } }
      }
      cur = null; const ok = order.length === n; at('ret', ok ? 'Everything is done, and every arrow points forward in this order.' : `Only ${order.length} of ${n} could be done. The rest wait for each other in a circle, so there is no order.`, { order }, v()); return ok ? order : [];
    }
  });

  scene('robber', {
    title: 'Take it or leave it', watch: 'Two numbers are enough: the best without this house, and the best that still allows taking it.', ask: ['one', 'two'], legend: { now: 'this house', win: 'houses taken' },
    code: `
def rob(a):
    two = one = 0                            #@init
    for x in a:
        two, one = one, max(one, two + x)    #@step
    return one                               #@ret
`,
    in: { a: ['Money in each house', 'ints', [2, 7, 9, 3, 1, 8], { min: 0, max: 99, len: 10 }] }, try: [['Two rich neighbours', { a: [5, 50, 49, 5] }], ['One house', { a: [4] }]], fn: 'rob',
    run({ a }, at) {
      const best = [0]; let two = 0, one = 0; const v = (i, pick) => [cells(a, { label: 'houses', s: k => pick ? pick.has(k) ? 'win' : 'dim' : k === i ? 'now' : '' }), cells(a.map((_, k) => best[k + 1] === undefined ? '' : best[k + 1]), { label: 'best up to here', idx: false, s: k => pick ? '' : k === i ? 'now' : k === i - 1 || k === i - 2 ? 'cmp' : '' })];
      at('init', 'With no houses the best is 0.', { two, one }, v(-1));
      a.forEach((x, i) => { const take = two + x, skip = one; [two, one] = [one, Math.max(one, two + x)]; best.push(one); at('step', `House ${i} has ${x}. Leave it: ${skip}. Take it, on top of the best that stops two houses back: ${take - x} + ${x} = ${take}. ${take > skip ? 'Take it.' : take === skip ? 'Both are equal.' : 'Leave it.'}`, { x, two, one }, v(i)); });
      const pick = new Set(); for (let i = a.length; i > 0;) if (best[i] === best[i - 1]) i--; else { pick.add(i - 1); i -= 2; } at('ret', `The best haul is ${one}.`, { one }, v(a.length, pick)); return one;
    }
  });

  scene('pathSum', {
    title: 'The cheapest way through a grid', watch: 'Each cell can only be entered from above or from the left. Take the cheaper one.', ask: ['row[c]'], legend: { now: 'this cell', cmp: 'where you can come from', win: 'the cheapest path' },
    code: `
def min_path_sum(g):
    n = len(g[0])
    row = [0] + [inf] * (n - 1)              #@init
    for cells in g:
        row[0] += cells[0]                   #@first
        for c in range(1, n):
            row[c] = min(row[c], row[c - 1]) + cells[c]    #@cell
    return row[-1]                           #@ret
`,
    in: { g: ['Costs, row by row', 'matrix', [[1, 3, 1, 2], [1, 5, 1, 4], [4, 2, 1, 1]], { min: 0, max: 99, rows: 5, cols: 6 }] }, try: [['One row', { g: [[1, 2, 3]] }], ['A detour pays', { g: [[1, 9, 1], [1, 9, 1], [1, 1, 1]] }]], fn: 'min_path_sum',
    run({ g }, at) {
      const m = g.length, n = g[0].length, best = g.map(r => r.map(() => '')), row = [0, ...Array(n - 1).fill(Infinity)], path = new Set(); let cur = null, from = [];
      const v = () => [table(g, { label: 'cost of each cell', s: (r, c) => path.has(r + ',' + c) ? 'win' : cur && r === cur[0] && c === cur[1] ? 'now' : '' }), table(best, { label: 'cheapest total to get here', s: (r, c) => path.has(r + ',' + c) ? 'win' : cur && r === cur[0] && c === cur[1] ? 'now' : from.some(f => f[0] === r && f[1] === c) ? 'cmp' : '' })];
      at('init', '`row` holds the cheapest totals of the row above. Before the first row only the first column can be entered.', { row }, v());
      g.forEach((line, r) => line.forEach((x, c) => {
        if (!c) { row[0] += x; best[r][0] = row[0]; cur = [r, 0]; from = r ? [[r - 1, 0]] : []; at('first', r ? `The first column can only be entered from above: ${row[0] - x} + ${x} = ${row[0]}.` : `The start costs ${x}.`, { row }, v()); return; }
        const up = row[c], left = row[c - 1]; row[c] = Math.min(up, left) + x; best[r][c] = row[c]; cur = [r, c]; from = r ? [[r - 1, c], [r, c - 1]] : [[r, c - 1]];
        at('cell', r ? `From above ${up}, from the left ${left}. The cheaper ${Math.min(up, left)} plus ${x} is ${row[c]}.` : `In the first row there is only the left: ${left} + ${x} = ${row[c]}.`, { c, row, 'row[c]': row[c] }, v());
      }));
      cur = null; from = []; for (let r = m - 1, c = n - 1; ;) { path.add(r + ',' + c); if (!r && !c) break; if (!r || (c && best[r][c - 1] < best[r - 1][c])) c--; else r--; }
      at('ret', `The cheapest path costs ${row[n - 1]}. Walking back from the corner to the cheaper neighbour shows it.`, { row }, v()); return row[n - 1];
    }
  });

  scene('subsetSum', {
    title: 'Which sums can be made?', watch: 'Going from right to left, `can[s - w]` still belongs to the items before this one. So each item is used at most once.', ask: ['s - w'], legend: { ok: 'can be made', now: 'just became possible', cmp: 'where it came from', win: 'the target' },
    code: `
def subset_sum(items, target):
    can = [True] + [False] * target          #@init
    for w in items:                          #@item
        for s in range(target, w - 1, -1):
            can[s] = can[s] or can[s - w]    #@set
    return can[target]                       #@ret
`,
    in: { items: ['Items', 'ints', [3, 5, 6, 8], { min: 1, max: 15, len: 6 }], target: ['Target', 'int', 14, { min: 1, max: 16 }] }, try: [['Not possible', { items: [4, 6, 10], target: 9 }], ['Same item twice?', { items: [3], target: 6 }]], fn: 'subset_sum',
    run({ items, target }, at) {
      const can = [true, ...Array(target).fill(false)]; const v = (k, s, from) => [cells(items, { label: 'items', idx: false, s: i => i === k ? 'now' : i < k ? 'dim' : '' }), cells(can.map((_, i) => i), { label: 'sums that can be made', idx: false, p: { target }, s: i => i === s ? 'now' : i === from ? 'cmp' : can[i] ? i === target ? 'win' : 'ok' : '' })];
      at('init', 'With no items only the sum 0 can be made.', { target }, v(-1));
      items.forEach((w, k) => {
        if (w > target) { at('item', `${w} is bigger than the target. It can not help.`, { w }, v(k)); return; }
        at('item', `Item ${w}: every sum that can be made may grow by ${w}. Go from ${target} down to ${w}.`, { w }, v(k));
        for (let s = target; s >= w; s--) if (!can[s] && can[s - w]) { can[s] = true; at('set', `${s - w} could be made without this item, so ${s - w} + ${w} = ${s} can be made now.`, { w, s, 's - w': s - w }, v(k, s, s - w)); }
      });
      at('ret', can[target] ? `Yes, ${target} can be made.` : `No, ${target} can not be made from these items.`, { 'can[target]': can[target] }, v(items.length)); return can[target];
    }
  });

  scene('lcs', {
    title: 'Longest common subsequence', watch: 'Equal letters extend the diagonal. Otherwise drop the last letter of one word and keep the better result.', ask: ['dp[i][j]'], legend: { now: 'this cell', cmp: 'cells it is built from', win: 'letters both words share' },
    code: `
def lcs(a, b):
    n, m = len(a), len(b)
    dp = [[0] * (m + 1) for _ in range(n + 1)]    #@init
    for i in range(1, n + 1):
        for j in range(1, m + 1):
            if a[i - 1] == b[j - 1]:
                dp[i][j] = dp[i - 1][j - 1] + 1    #@same
            else:
                dp[i][j] = max(dp[i - 1][j], dp[i][j - 1])    #@diff
    return dp[n][m]                          #@ret
`,
    in: { a: ['First word', 'word', 'sunday', { len: 7 }], b: ['Second word', 'word', 'monday', { len: 7 }] }, try: [['Nothing in common', { a: 'abc', b: 'xyz' }], ['Same letters, other order', { a: 'abc', b: 'cba' }]], fn: 'lcs',
    run({ a, b }, at) {
      const n = a.length, m = b.length, dp = Array.from({ length: n + 1 }, () => Array(m + 1).fill(0)), full = dp.map((r, i) => r.map((_, j) => i && j ? '' : 0)), win = new Set(); let cur = null, from = [];
      const v = () => table(full, { rows: ['', ...a], cols: ['', ...b], s: (r, c) => win.has(r + ',' + c) ? 'win' : cur && cur[0] === r && cur[1] === c ? 'now' : from.some(f => f[0] === r && f[1] === c) ? 'cmp' : '' });
      at('init', 'An empty word has nothing in common with anything, so the first row and column are 0.', {}, v());
      for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) {
        const x = a[i - 1], y = b[j - 1], same = x === y; dp[i][j] = same ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1]); full[i][j] = dp[i][j]; cur = [i, j]; from = same ? [[i - 1, j - 1]] : [[i - 1, j], [i, j - 1]];
        at(same ? 'same' : 'diff', same ? `Both end in \`${x}\`. Pair them up: ${dp[i - 1][j - 1]} + 1 = ${dp[i][j]}.` : `\`${x}\` and \`${y}\` differ. Drop one of them: the better of ${dp[i - 1][j]} and ${dp[i][j - 1]} is ${dp[i][j]}.`, { i, j, 'dp[i][j]': dp[i][j] }, v());
      }
      cur = null; from = []; let w = ''; for (let i = n, j = m; i && j;) if (a[i - 1] === b[j - 1]) { win.add(i + ',' + j); w = a[i - 1] + w; i--; j--; } else if (dp[i - 1][j] >= dp[i][j - 1]) i--; else j--;
      at('ret', w ? `The longest common subsequence has ${times(w.length, 'letter')}, for example \`${w}\`.` : 'The words share no letter.', { 'dp[n][m]': dp[n][m] }, v()); return dp[n][m];
    }
  });

  scene('sieve', {
    title: 'Cross out the multiples', watch: 'Start crossing at `p * p`: smaller multiples of `p` have a smaller factor, so they are gone already.', ask: ['p'], legend: { now: 'the prime p', bad: 'crossed out now', dim: 'not prime', win: 'prime' },
    code: `
def sieve(n):
    prime = [False, False] + [True] * (n - 1)    #@init
    p = 2
    while p * p <= n:
        if prime[p]:                         #@test
            for k in range(p * p, n + 1, p):
                prime[k] = False             #@cross
        p += 1
    return prime                             #@ret
`,
    in: { n: ['Up to', 'int', 50, { min: 2, max: 80 }] }, try: [['Up to 30', { n: 30 }], ['Up to 80', { n: 80 }]], fn: 'sieve',
    run({ n }, at) {
      const prime = [false, false, ...Array(n - 1).fill(true)], grid = []; for (let i = 0; i <= n; i += 10) grid.push(Array.from({ length: 10 }, (_, j) => i + j <= n && i + j > 1 ? i + j : '')); let cut = new Set();
      const v = (p, end) => table(grid, { small: true, s: (r, c) => { const k = r * 10 + c; return grid[r][c] === '' ? '' : k === p ? 'now' : cut.has(k) ? 'bad' : !prime[k] ? 'dim' : end ? 'win' : ''; } });
      at('init', 'Assume every number from 2 on is prime.', { n }, v());
      let p = 2; for (; p * p <= n; p++) {
        cut = new Set(); if (!prime[p]) { at('test', `${p} is already crossed out, so its multiples are too. Skip it.`, { p }, v(p)); continue; }
        let k = p * p, last = k, fresh = 0; for (; k <= n; k += p) { if (prime[k]) fresh++; prime[k] = false; cut.add(k); last = k; }
        at('cross', `${p} is still standing, so it is prime. Cross out ${p * p}, ${p * p + p <= n ? p * p + p + ', ' : ''}and so on in steps of ${p}. ${fresh === cut.size ? 'All of them are new.' : fresh + ' of these ' + cut.size + ' were still standing.'}`, { p, k: last }, v(p));
      }
      cut = new Set(); const count = prime.filter(Boolean).length; at('ret', `${p} times ${p} is more than ${n}, so we can stop. Everything still standing is prime: ${count} numbers.`, { p }, v(null, true)); return prime;
    }
  });

  scene('lru', {
    title: 'Forget the least recently used', watch: 'Every use moves an entry to the recent end. When there is no room, the one at the old end goes.', legend: { now: 'just used', bad: 'thrown out', win: 'just added' },
    code: `
class LRUCache:
    def __init__(self, capacity):
        self.cap = capacity
        self.items = OrderedDict()           #@init
    def get(self, key):
        if key not in self.items:
            return -1                        #@miss
        self.items.move_to_end(key)          #@touch
        return self.items[key]               #@hit
    def put(self, key, value):
        if key in self.items:
            self.items.move_to_end(key)      #@again
        self.items[key] = value              #@set
        if len(self.items) > self.cap:
            self.items.popitem(last=False)   #@evict
`,
    in: { cap: ['Capacity', 'int', 2, { min: 1, max: 5 }], ops: ['Operations', 'ops', [['put', 1, 10], ['put', 2, 20], ['get', 1], ['put', 3, 30], ['get', 2], ['get', 3], ['put', 1, 11], ['put', 4, 40], ['get', 3]], { len: 14 }] }, try: [['Room for one', { cap: 1, ops: [['put', 1, 5], ['put', 2, 6], ['get', 1], ['get', 2]] }], ['Change a value', { cap: 2, ops: [['put', 1, 5], ['put', 1, 6], ['get', 1]] }]],
    setup: (x, py) => `ops = ${py(x.ops)}`, call: x => `(lambda c: [getattr(c, o[0])(*o[1:]) for o in ops])(LRUCache(${x.cap}))`,
    run({ cap, ops }, at) {
      let m = new Map(); const res = []; const v = (i, key, st) => [line('operations', ops.map(o => o.join(' ')), { s: k => k === i ? 'now' : k < i ? 'dim' : '' }), line('entries, least recently used first', [...m].map(e => e.join(': ')), { kind: 'queue', s: k => [...m.keys()][k] === key ? st : '' })], keys = () => ({ 'list(self.items)': [...m.keys()] });
      at('init', `An empty cache with room for ${times(cap, 'entry').replace('entrys', 'entries')}.`, { 'self.cap': cap }, v(-1));
      ops.forEach(([op, key, value], i) => {
        if (op === 'get') {
          if (!m.has(key)) { res.push(-1); at('miss', `\`get(${key})\`: ${key} is not here (any more). Return -1.`, { key, ...keys() }, v(i)); return; }
          const x = m.get(key); m.delete(key); m.set(key, x); at('touch', `\`get(${key})\`: found. It was just used, so move it to the recent end.`, { key, ...keys() }, v(i, key, 'now')); res.push(x); at('hit', `Return ${x}.`, { key }, v(i, key, 'now')); return;
        }
        const had = m.has(key); if (had) { const x = m.get(key); m.delete(key); m.set(key, x); at('again', `\`put(${key}, ${value})\`: ${key} exists already. Using it moves it to the recent end.`, { key, value, ...keys() }, v(i, key, 'now')); }
        m.set(key, value); res.push(null); const over = m.size > cap; at('set', had ? `Its value becomes ${value}.` : `\`put(${key}, ${value})\`: add it at the recent end.${over ? ` Now there are ${m.size} entries, one too many.` : ''}`, { key, value, ...keys() }, v(i, key, 'win'));
        if (over) { const old = m.keys().next().value, pic = v(i, old, 'bad'); void pic; m.delete(old); at('evict', `Throw out ${old}: it has gone unused the longest.`, { key, value, ...keys() }, v(i, key, 'win')); }
      });
      return res;
    }
  });
})(globalThis.DR);
