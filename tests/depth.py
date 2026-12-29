# Compares the slow way of every lesson (js/depth-*.js) with the lesson's own code on random inputs. tests/depth.mjs runs it.
# In front of this file come the harness of js/judge.js, and one line of JSON with the code comes on the standard input.
import json, random, sys
R = random.Random(7)
def nums(n=8, a=-5, b=9, least=0): return [R.randint(a, b) for _ in range(R.randint(least, n))]
def word(n=8, letters='abc', least=0): return ''.join(R.choice(letters) for _ in range(R.randint(least, n)))
def tree(depth, TreeNode, low=-20, high=20):
    if depth == 0 or low > high or R.random() < 0.2: return None
    v = R.randint(low, high) if R.random() < 0.95 else R.randint(-20, 20)
    return TreeNode(v, tree(depth - 1, TreeNode, low, v - 1), tree(depth - 1, TreeNode, v + 1, high))
def chain(v, ListNode):
    head = None
    for x in reversed(v): head = ListNode(x, head)
    return head
def unchain(n):
    out = []
    while n: out.append(n.val); n = n.next
    return out
def grid(lo=0, hi=9, n=3): r, c = R.randint(1, n), R.randint(1, n); return [[R.randint(lo, hi) for _ in range(c)] for _ in range(r)]
def edges(n, k=6): return [[a, b] for a, b in ((R.randrange(n), R.randrange(n)) for _ in range(R.randint(0, k))) if a != b]
def kids(n): return [[R.randrange(i), i] for i in range(1, n)]
def valid(order, n, e): return sorted(order) == list(range(n)) and all(order.index(a) < order.index(b) for a, b in e)
def pair(f, v, t): p = f(v, t); return bool(p) and (p[0] != p[1] and v[p[0]] + v[p[1]] == t or 'wrong')
def play(make, ops): c = make(); return [getattr(c, o[0])(*o[1:]) for o in ops]

CHECK = {
    'bigo': (lambda g: (nums(6),), lambda g, v: g['has_twice'](v), lambda g, v: len(set(v)) < len(v)),
    'arrays': (lambda g: (nums(least=1),), lambda g, v: g['best_block'](v), lambda g, v: g['max_sub_array'](v)),
    'hashing': (lambda g: (nums(), R.randint(-5, 15)), lambda g, v, t: pair(g['two_sum_pairs'], v, t), lambda g, v, t: pair(g['two_sum'], v, t)),
    'strings': (lambda g: (word(4, 'ab'), word(4, 'ab')), lambda g, a, b: g['same_letters'](a, b), lambda g, a, b: g['is_anagram'](a, b)),
    'two-pointers': (lambda g: (sorted(nums()), R.randint(-5, 15)), lambda g, v, t: pair(g['pair_by_trying'], v, t), lambda g, v, t: pair(g['pair_in_sorted'], v, t)),
    'sliding-window': (lambda g: (word(9, 'abcd'),), lambda g, s: g['longest_piece'](s), lambda g, s: g['longest_unique'](s)),
    'prefix-sums': (lambda g: (nums(8, -3, 3), R.randint(-3, 3)), lambda g, v, k: g['count_blocks'](v, k), lambda g, v, k: g['subarray_sum'](v, k)),
    'sorting': (lambda g: (nums(),), lambda g, v: g['insertion_sort'](v), lambda g, v: g['merge_sort'](a := v[:]) or a),
    'binary-search': (lambda g: (sorted(nums()), R.randint(-6, 10)), lambda g, v, x: g['first_at_least'](v, x), lambda g, v, x: g['lower_bound'](v, x)),
    'stacks-queues': (lambda g: (R.choice([word(6, '()[]{}'), '([]){}', '{[()()]}', '((', '']),), lambda g, s: g['brackets_by_deleting'](s), lambda g, s: g['valid_brackets'](s)),
    'linked-lists': (lambda g: (nums(),), lambda g, v: unchain(g['reverse_with_list'](chain(v, g['ListNode']))), lambda g, v: unchain(g['reverse_list'](chain(v, g['ListNode'])))),
    'recursion': (lambda g: (R.randint(0, 15),), lambda g, n: g['fib_slow'](n), lambda g, n: g['fib'](n)),
    'trees': (lambda g: (tree(5, g['TreeNode']),), lambda g, t: g['longest_path'](t), lambda g, t: g['diameter'](t)),
    'bst': (lambda g: (tree(4, g['TreeNode']),), lambda g, t: g['is_search_tree'](t), lambda g, t: g['is_bst'](t)),
    'bits': (lambda g: ((lambda v: R.sample(v + v + [R.randint(20, 40)], 2 * len(v) + 1))(list(set(nums()))),), lambda g, v: g['appears_once'](v), lambda g, v: g['single_number'](v)),
    'greedy': (lambda g: (nums(8, 1, 4, 1),), lambda g, v: g['jumps_slow'](v), lambda g, v: g['min_jumps'](v)),
    'matrix': (lambda g: ((lambda n: [[R.randint(0, 9) for _ in range(n)] for _ in range(n)])(R.randint(1, 4)),), lambda g, m: g['rotated_copy'](m), lambda g, m: (g['rotate_grid'](a := [r[:] for r in m]), a)[1]),
    'monotonic-stack': (lambda g: (nums(),), lambda g, v: g['wait_for_warmer'](v), lambda g, v: g['days_until_warmer'](v)),
    'backtracking': (lambda g: (nums(5, 1, 3),), lambda g, v: sorted(map(sorted, g['subsets_slow'](v))), lambda g, v: sorted(map(sorted, g['subsets'](v[:])))),
    'heaps': (lambda g: (lambda v: (v, R.randint(1, len(v))))(nums(least=1)), lambda g, v, k: g['kth_by_sorting'](v, k), lambda g, v, k: g['kth_largest'](v, k)),
    'intervals': (lambda g: ([[a, a + R.randint(0, 5)] for a in nums(6, 0, 20)],), lambda g, v: g['merge_slow'](v), lambda g, v: [list(x) for x in g['merge_all']([m[:] for m in v])]),
    'graphs': (lambda g: ((lambda m: ([[0] + m[0][1:]] + m[1:]))([[int(R.random() < 0.35) for _ in r] for r in grid(n=4)]),), lambda g, m: g['steps_slow'](m), lambda g, m: g['distances'](m, 0, 0)),
    'topological-sort': (lambda g: (4, edges(4, 4)), lambda g, n, e: valid(g['order_slow'](n, e), n, e), lambda g, n, e: valid(g['topo_order'](n, e), n, e)),
    'dp-1d': (lambda g: (nums(9, 0, 9),), lambda g, v: g['rob_slow'](v), lambda g, v: g['rob'](v)),
    'dp-grid': (lambda g: (grid(n=4),), lambda g, m: g['cheapest_slow'](m), lambda g, m: g['min_path_sum']([r[:] for r in m])),
    'knapsack': (lambda g: (nums(6, 1, 9), R.randint(0, 20)), lambda g, v, t: g['can_reach_slow'](v, t), lambda g, v, t: g['subset_sum'](v, t)),
    'dp-strings': (lambda g: (word(6), word(6)), lambda g, a, b: g['lcs_slow'](a, b), lambda g, a, b: g['lcs'](a, b)),
    'math': (lambda g: (R.randint(2, 90),), lambda g, n: g['primes_slow'](n), lambda g, n: [i for i, p in enumerate(g['sieve'](n)) if p]),
    'design': (lambda g: (R.randint(1, 3), [('get', R.randint(1, 4)) if R.random() < 0.5 else ('put', R.randint(1, 4), R.randint(1, 9)) for _ in range(12)]), lambda g, n, o: play(lambda: g['SlowCache'](n), o), lambda g, n, o: play(lambda: g['LRUCache'](n), o)),
    'tries': (lambda g: ([(R.choice(['insert', 'search', 'starts_with']), word(3, 'ab', 1)) for _ in range(12)],), lambda g, o: play(g['WordList'], o), lambda g, o: play(g['Trie'], o)),
    'union-find': (lambda g: (6, edges(6)), lambda g, n, e: g['groups_after_each'](n, e), lambda g, n, e: (lambda d: [(d.unite(a, b), d.groups)[1] for a, b in e])(g['DSU'](n))),
    'shortest-paths': (lambda g: (5, [[a, b, R.randint(0, 9)] for a, b in edges(5, 9)]), lambda g, n, e: g['distances_slow'](n, e, 0), lambda g, n, e: g['dijkstra'](n, e, 0)),
    'dp-states': (lambda g: (nums(8, 0, 9),), lambda g, v: g['profit_slow'](v), lambda g, v: g['max_profit_cooldown'](v)),
    'dp-intervals': (lambda g: (12, sorted(R.sample(range(1, 12), R.randint(0, 5)))), lambda g, n, c: g['cuts_slow'](0, n, c), lambda g, n, c: g['min_cut_cost'](n, c)),
    'dp-trees': (lambda g: (lambda m: (m, kids(len(m))))(nums(8, 0, 9, 1)), lambda g, m, e: g['rob_tree_slow'](m, e), lambda g, m, e: g['rob_tree'](m, e)),
    'game-theory': (lambda g: (R.randint(0, 11), sorted(R.sample([1, 2, 3, 4, 5], R.randint(1, 3)))), lambda g, n, m: g['wins_slow'](n, m), lambda g, n, m: g['winning'](n, m)[n]),
    'spanning-trees': (lambda g: (4, [(a, b, R.randint(1, 9)) for a, b in edges(4, 7)]), lambda g, n, e: g['spanning_slow'](n, e), lambda g, n, e: (lambda c: float('inf') if c == -1 else c)(g['spanning_cost'](n, e))),
    'string-matching': (lambda g: (word(9, 'ab'), word(3, 'ab', 1)), lambda g, t, p: g['find_slow'](t, p), lambda g, t, p: g['find_all'](t, p)),
    'range-queries': (lambda g: ([('add', R.randint(0, 5), R.randint(-5, 9)) if R.random() < 0.6 else ('range', *sorted((R.randint(0, 5), R.randint(0, 5)))) for _ in range(12)],), lambda g, o: play(lambda: g['PlainSums'](6), o), lambda g, o: play(lambda: g['Fenwick'](6), o)),
    'dp-bitmask': (lambda g: ((lambda n: [[R.randint(1, 9) for _ in range(n)] for _ in range(n)])(R.randint(1, 5)),), lambda g, c: g['assignment_slow'](c), lambda g, c: g['cheapest_assignment'](c)),
    'binary-lifting': (lambda g: ([-1] + [p for p, _ in kids(9)], R.randint(0, 8), R.randint(0, 9)), lambda g, p, v, k: g['ancestor_slow'](p, v, k), lambda g, p, v, k: g['Lifting'](p).kth(v, k)),
    'number-theory': (lambda g: (R.randint(0, 50), R.randint(0, 60)), lambda g, a, n: g['power_slow'](a, n), lambda g, a, n: g['mod_pow'](a, n)),
}
bad = 0
for t, slow, lesson in json.loads(sys.stdin.readline()):
    if t not in CHECK: print(t + ': is not compared'); bad += 1; continue
    g = loose(); exec(slow, g); exec(lesson, g); make, a, b = CHECK[t]; same = set()
    for _ in range(250):
        v = make(g); x = a(g, *copy.deepcopy(v)); y = b(g, *copy.deepcopy(v)); same.add(repr(x))
        if x != y: print(f'{t}: {v} gives {x}, the lesson says {y}'); bad += 1; break
    if len(same) < 2: print(t + ': all random inputs give the same'); bad += 1
print(json.dumps(bad))
