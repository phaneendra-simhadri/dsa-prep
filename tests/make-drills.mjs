/*
 * Makes js/drills.js, the calls that check a template which was written from memory. Each call runs on the lesson's own
 * code, and its result is stored next to it. Change the calls here, then run it again:
 *
 *   node tests/make-drills.mjs      (needs python on the PATH)
 *
 * Results that may come in any order are sorted inside the call, so that every correct solution gives the same.
 */
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const CALLS = {
  'bigo/0': ['has_pair_slow([4, 9, 2, 7], 11), has_pair_fast([4, 9, 2, 7], 11)', 'has_pair_slow([3, 3], 6), has_pair_fast([3, 3], 6)', 'has_pair_slow([5], 10), has_pair_fast([5], 10)'],
  'arrays/0': ['a = [0, 5, 0, 3, 8]\nmove_zeroes(a)\na', 'a = [0, 0, 1]\nmove_zeroes(a)\na', 'a = [4, 2]\nmove_zeroes(a)\na'],
  'arrays/1': ['max_sub_array([-2, 4, -1, 3, -5, 2])', 'max_sub_array([-3, -1, -2])', 'max_sub_array([5])', 'max_sub_array([1, 2, 3, -10, 4])'],
  'hashing/0': ['two_sum([8, 1, 5, 3], 6)', 'two_sum([3, 3], 6)', 'two_sum([-4, 1, 9], 5)'],
  'hashing/1': ["sorted(sorted(g) for g in group_anagrams(['tea', 'tan', 'eat', 'nat', 'bat']))", "sorted(sorted(g) for g in group_anagrams(['', 'ab', 'aab', 'ba']))"],
  'strings/0': ["is_anagram('listen', 'silent')", "is_anagram('aab', 'abb')", "is_anagram('a', 'aa')"],
  'strings/1': ["add_strings('958', '67')", "add_strings('999', '1')", "add_strings('0', '0')"],
  'two-pointers/0': ['pair_in_sorted([1, 3, 4, 7, 11], 11)', 'pair_in_sorted([2, 3, 4], 6)', 'pair_in_sorted([-5, -1, 0, 5], 0)'],
  'two-pointers/1': ['sorted(sorted(t) for t in three_sum([-2, 0, 1, 1, 2]))', 'sorted(sorted(t) for t in three_sum([0, 0, 0, 0]))', 'sorted(sorted(t) for t in three_sum([-1, 0, 1, 2, -1, -4]))', 'three_sum([1, 2, 3])'],
  'sliding-window/0': ["longest_unique('abcabd')", "longest_unique('bbbb')", "longest_unique('abba')", "longest_unique('')"],
  'sliding-window/1': ['shortest_with_sum(7, [2, 3, 1, 2, 4, 3])', 'shortest_with_sum(11, [1, 1, 1])', 'shortest_with_sum(4, [1, 4, 4])'],
  'prefix-sums/0': ['subarray_sum([1, 2, 3, -3, 3], 3)', 'subarray_sum([0, 0], 0)', 'subarray_sum([1, -1, 1], 1)', 'subarray_sum([5], 3)'],
  'prefix-sums/1': ['apply_updates(5, [(1, 3, 2), (2, 4, 3), (0, 2, -1)])', 'apply_updates(4, [(0, 3, 1), (3, 3, 5)])', 'apply_updates(3, [])'],
  'sorting/0': ['a = [5, 2, 8, 1]\nb = merge_sort(a)\nb or a', 'a = [3, 3, 1]\nb = merge_sort(a)\nb or a', 'a = [4, -1, 0, 9, -7, 4]\nb = merge_sort(a)\nb or a'],
  'sorting/1': ['a = [5, 2, 8, 1]\nquick_sort(a, 0, len(a) - 1)\na', 'a = [3, 3, 1, 3]\nquick_sort(a, 0, len(a) - 1)\na', 'a = [9, 8, 7, 6, 5, 4]\nquick_sort(a, 0, len(a) - 1)\na'],
  'binary-search/0': ['lower_bound([1, 3, 3, 5, 8], 3)', 'lower_bound([1, 3, 3, 5, 8], 9)', 'lower_bound([1, 3, 3, 5, 8], 4)', 'lower_bound([], 1)'],
  'binary-search/1': ['min_speed([3, 6, 7, 11], 8)', 'min_speed([30, 11, 23, 4, 20], 5)', 'min_speed([30, 11, 23, 4, 20], 6)'],
  'stacks-queues/0': ["valid_brackets('([]{})')", "valid_brackets('([)]')", "valid_brackets('(')", "valid_brackets(')(')"],
  'stacks-queues/1': ["decode('2[a3[b]]c')", "decode('10[a]b')", "decode('abc')"],
  'linked-lists/0': ['node, out = reverse_list(ListNode(1, ListNode(2, ListNode(3)))), []\nwhile node:\n    out.append(node.val)\n    node = node.next\nout', 'node = reverse_list(ListNode(7))\nnode.val, node.next', 'reverse_list(None)'],
  'linked-lists/1': ['a, b, c = ListNode(1), ListNode(2), ListNode(3)\na.next, b.next, c.next = b, c, b      # 1 -> 2 -> 3 -> back to 2\ncycle_start(a).val', 'cycle_start(ListNode(1, ListNode(2)))', 'a = ListNode(1)\na.next = a\ncycle_start(a).val'],
  'recursion/0': ['power(2, 10)', 'power(3, 0)', 'power(5, 3)', 'power(2, -2)'],
  'recursion/1': ['fib(6)', 'fib(0), fib(1)', 'fib(60)'],
  'trees/0': ['root = TreeNode(1, TreeNode(2, TreeNode(4), TreeNode(5)), TreeNode(3))\ndiameter(root)', 'left = TreeNode(2, TreeNode(3, TreeNode(4)), TreeNode(5, None, TreeNode(6)))\ndiameter(TreeNode(1, left))', 'diameter(TreeNode(1))'],
  'trees/1': ['root = TreeNode(1, TreeNode(2, TreeNode(4)), TreeNode(3))\nlevels(root)', 'levels(TreeNode(1, None, TreeNode(2, None, TreeNode(3))))', 'levels(None)'],
  'bst/0': ['is_bst(Node(5, Node(3), Node(8)))', 'is_bst(Node(5, Node(3, None, Node(6)), Node(8)))', 'is_bst(Node(2, Node(2)))'],
  'bst/1': ['root = TreeNode(5, TreeNode(3, TreeNode(1)), TreeNode(8))\nkth_smallest(root, 2)', 'root = TreeNode(5, TreeNode(3, TreeNode(1), TreeNode(4)), TreeNode(8, TreeNode(7)))\n[kth_smallest(root, k) for k in range(1, 7)]'],
  'bits/0': ['test_bit(10, 1), test_bit(10, 0)', 'set_bit(10, 0), clear_bit(10, 1), toggle_bit(10, 3)', 'single_number([4, 1, 4]), single_number([7])', 'count_bits(10), count_bits(0), count_bits(255)'],
  'bits/1': ['sorted(sorted(s) for s in all_subsets([1, 2, 3]))', 'sorted(sorted(s) for s in all_subsets([7]))'],
  'greedy/0': ['min_jumps([2, 3, 1, 1, 4])', 'min_jumps([0])', 'min_jumps([1, 1, 1, 1])', 'min_jumps([2, 3, 0, 1, 4])'],
  'greedy/1': ['start_station([1, 2, 3, 4, 5], [3, 4, 5, 1, 2])', 'start_station([2, 3, 4], [3, 4, 3])', 'start_station([5], [4])'],
  'matrix/0': ['spiral([[1, 2, 3], [4, 5, 6], [7, 8, 9]])', 'spiral([[1, 2, 3, 4]])', 'spiral([[1], [2], [3]])', 'spiral([[1, 2], [3, 4], [5, 6]])'],
  'matrix/1': ['g = [[1, 2], [3, 4]]\nrotate_grid(g)\ng', 'g = [[1, 2, 3], [4, 5, 6], [7, 8, 9]]\nrotate_grid(g)\ng'],
  'monotonic-stack/0': ['days_until_warmer([70, 73, 71, 69, 75])', 'days_until_warmer([50, 50, 51])', 'days_until_warmer([30, 20, 10])'],
  'monotonic-stack/1': ['largest_rectangle([2, 1, 5, 6, 2, 3])', 'largest_rectangle([2, 4])', 'largest_rectangle([3, 3, 3])', 'largest_rectangle([1, 2, 3, 4])'],
  'backtracking/0': ['sorted(sorted(s) for s in subsets([1, 2, 2]))', 'sorted(sorted(s) for s in subsets([3, 1]))'],
  'backtracking/1': ['count_queens(4)', '[count_queens(n) for n in range(1, 7)]'],
  'heaps/0': ['kth_largest([3, 2, 1, 5, 6, 4], 2)', 'kth_largest([3, 2, 3, 1, 2, 4, 5, 5, 6], 4)', 'kth_largest([1], 1)'],
  'heaps/1': ['m, out = MedianFinder(), []\nfor x in [5, 1, 8, 2]:\n    m.add(x)\n    out.append(m.median())\nout', 'm, out = MedianFinder(), []\nfor x in [4, 4, 1, 9, 9]:\n    m.add(x)\n    out.append(m.median())\nout'],
  'intervals/0': ['merge_all([[1, 3], [8, 10], [2, 6]])', 'merge_all([[1, 4], [4, 5]])', 'merge_all([[1, 10], [2, 3]])'],
  'intervals/1': ['rooms_needed([[0, 30], [5, 10], [15, 20]])', 'rooms_needed([[1, 2], [2, 3]])', 'rooms_needed([[1, 9], [2, 8], [3, 7]])'],
  'graphs/0': ['distances([[0, 0, 0], [1, 1, 0], [0, 0, 0]], 0, 0)', 'distances([[0, 1], [1, 0]], 0, 0)', 'distances([[0, 0], [0, 0]], 1, 1)'],
  'graphs/1': ['count_groups(5, [[0, 1], [1, 2], [3, 4]])', 'count_groups(3, [])', 'count_groups(4, [[0, 1], [1, 2], [2, 3], [3, 0]])'],
  'topological-sort/0': ['order = topo_order(4, [[0, 1], [0, 2], [1, 3], [2, 3]])\nsorted(order), order[0], order[-1]', 'topo_order(3, [[2, 1], [1, 0]])', 'topo_order(2, [[0, 1], [1, 0]])'],
  'dp-1d/0': ['rob([2, 7, 9, 3, 1])', 'rob([5])', 'rob([2, 1, 1, 2])'],
  'dp-1d/1': ["word_break('catsand', ['cat', 'cats', 'and'])", "word_break('catsandog', ['cats', 'dog', 'sand', 'and', 'cat'])", "word_break('aaa', ['aa', 'a'])"],
  'dp-grid/0': ['min_path_sum([[1, 3, 1], [1, 5, 1], [4, 2, 1]])', 'min_path_sum([[5]])', 'min_path_sum([[1, 2, 3], [4, 5, 6]])'],
  'dp-grid/1': ['largest_square([[1, 0, 1], [1, 1, 1], [1, 1, 1]])', 'largest_square([[0]])', 'largest_square([[1, 1, 1], [1, 1, 1], [1, 1, 1]])'],
  'knapsack/0': ['subset_sum([3, 5, 7], 12)', 'subset_sum([3, 5, 7], 11)', 'subset_sum([2], 4)'],
  'knapsack/1': ['fewest_coins([1, 2, 5], 11), count_ways([1, 2, 5], 5)', 'fewest_coins([1, 3, 4], 6), count_ways([1, 3, 4], 6)', 'fewest_coins([2], 3), count_ways([2], 3)'],
  'dp-strings/0': ["lcs('abcde', 'ace')", "lcs('abc', 'xyz')", "lcs('bsbininm', 'jmjkbkjkv')"],
  'dp-strings/1': ['length_of_lis([10, 9, 2, 5, 3, 7, 101, 18])', 'length_of_lis([7, 7, 7])', 'length_of_lis([0, 1, 0, 3, 2, 3])'],
  'math/0': ['gcd_of(48, 36), gcd_of(7, 0), gcd_of(17, 5)', '[n for n, prime in enumerate(sieve(50)) if prime]'],
  'math/1': ['a = [1, 2, 3, 4, 5]\nshuffle_all(a)\nsorted(a), len(a)', 'a = list(range(200))\nshuffle_all(a)\na != list(range(200)), sorted(a) == list(range(200))'],
  'design/0': ["c = LRUCache(2)\nc.put(1, 'a')\nc.put(2, 'b')\nc.get(1)\nc.put(3, 'c')      # 2 has to go\nc.get(1), c.get(2), c.get(3)", 'c = LRUCache(1)\nc.put(1, 1)\nc.put(2, 2)\nc.get(1), c.get(2)', 'c = LRUCache(2)\nc.put(1, 1)\nc.put(2, 2)\nc.put(1, 9)      # an update counts as a use\nc.put(3, 3)\nc.get(1), c.get(2), c.get(3)'],
  'design/1': ['s = RandomSet()\ns.insert(4), s.insert(7), s.insert(4), s.remove(4), s.get_random()', 's = RandomSet()\nfor x in [1, 2, 3]:\n    s.insert(x)\ns.remove(1), s.remove(5), sorted({s.get_random() for _ in range(100)})'],
  'tries/0': ["t = Trie()\nt.insert('apple')\nt.search('apple'), t.search('app'), t.starts_with('app')", "t = Trie()\nt.insert('a')\nt.insert('abc')\nt.search('a'), t.search('ab'), t.search('b'), t.starts_with('abc'), t.starts_with('abcd')"],
  'union-find/0': ['d = DSU(4)\nd.unite(0, 1), d.unite(2, 3), d.unite(1, 0), d.groups', 'd = DSU(5)\nfor a, b in [(0, 1), (1, 2), (3, 4)]:\n    d.unite(a, b)\nd.find(0) == d.find(2), d.find(0) == d.find(3), d.groups'],
  'shortest-paths/0': ['dijkstra(4, [[0, 1, 4], [0, 2, 1], [2, 1, 2], [1, 3, 5]], 0)', "dijkstra(3, [[0, 1, 5]], 0)", 'dijkstra(3, [[0, 1, 9], [0, 2, 1], [2, 1, 1]], 0)'],
  'shortest-paths/1': ['cheapest(4, [[0, 1, 1], [1, 2, 1], [2, 3, 1], [0, 3, 9]], 0, 3, 2)', 'cheapest(4, [[0, 1, 1], [1, 2, 1], [2, 3, 1], [0, 3, 9]], 0, 3, 3)', 'cheapest(2, [], 0, 1, 1)'],
  'dp-states/0': ['max_profit_cooldown([1, 2, 3, 0, 2])', 'max_profit_cooldown([1])', 'max_profit_cooldown([1, 2, 4])', 'max_profit_cooldown([6, 1, 6, 4, 3, 0, 2])'],
  'dp-states/1': ['max_profit_k(2, [3, 2, 6, 5, 0, 3])', 'max_profit_k(1, [3, 2, 6, 5, 0, 3])', 'max_profit_k(2, [5, 4, 3])'],
  'dp-intervals/0': ['min_cut_cost(7, [1, 3, 4, 5])', 'min_cut_cost(9, [5, 6, 1, 4, 2])', 'min_cut_cost(5, [2])'],
  'dp-intervals/1': ['max_coins([3, 1, 5, 8])', 'max_coins([1, 5])', 'max_coins([7])'],
  'dp-trees/0': ['rob_tree([3, 4, 5, 1, 3], [[0, 1], [0, 2], [1, 3], [1, 4]])', 'rob_tree([3, 2, 3, 3, 1], [[0, 1], [0, 2], [1, 3], [2, 4]])', 'rob_tree([5], [])'],
  'dp-trees/1': ['sum_of_distances(4, [[0, 1], [0, 2], [2, 3]])', 'sum_of_distances(6, [[0, 1], [0, 2], [2, 3], [2, 4], [2, 5]])', 'sum_of_distances(1, [])'],
  'game-theory/0': ['winning(8, [1, 2, 3])', 'winning(6, [1, 3, 4])', 'winning(5, [2])'],
  'game-theory/1': ['best_difference([1, 5, 2])', 'best_difference([1, 5, 233, 7])', 'best_difference([4])'],
  'spanning-trees/0': ['spanning_cost(4, [(0, 1, 1), (1, 2, 4), (0, 2, 3), (2, 3, 2)])', 'spanning_cost(3, [(0, 1, 1)])', 'spanning_cost(4, [(0, 1, 5), (1, 2, 5), (2, 3, 5), (3, 0, 1), (0, 2, 2)])'],
  'spanning-trees/1': ['sorted(sorted(b) for b in bridges(4, [[0, 1], [1, 2], [2, 0], [1, 3]]))', 'sorted(sorted(b) for b in bridges(3, [[0, 1], [1, 2]]))', 'len(bridges(3, [[0, 1], [1, 2], [2, 0]]))'],
  'string-matching/0': ["failure_table('abab'), find_all('ababab', 'abab')", "failure_table('aabaaab'), find_all('aaaa', 'aa')", "find_all('abc', 'd')"],
  'string-matching/1': ["repeated_block('banana', 3)", "repeated_block('abcab', 2)", "repeated_block('abcd', 1)"],
  'range-queries/0': ['f = Fenwick(5)\nfor i, x in enumerate([3, 1, 4, 1, 5]):\n    f.add(i, x)\nf.prefix(3), f.range(1, 3)', 'f = Fenwick(8)\nfor i in range(8):\n    f.add(i, i + 1)\nf.add(2, -3)\n[f.range(0, i) for i in range(8)], f.range(3, 5)'],
  'range-queries/1': ['s = SegTree([3, 1, 4, 1, 5])\nbefore = s.query(0, 2)\ns.set(1, 9)\nbefore, s.query(0, 2)', 's = SegTree([2, 7, 1, 8, 2, 8])\n[s.query(0, i) for i in range(6)], s.query(2, 2), s.query(4, 5)'],
  'dp-bitmask/0': ['cheapest_assignment([[9, 2, 7], [6, 4, 3], [5, 8, 1]])', 'cheapest_assignment([[5]])', 'cheapest_assignment([[1, 2], [1, 9]])'],
  'dp-bitmask/1': ['distinct_digits(135)', '[distinct_digits(n) for n in (1, 10, 11, 100, 999)]'],
  'binary-lifting/0': ['t = Lifting([-1, 0, 0, 1, 1, 3])\nt.kth(5, 2), t.lca(5, 4)', 't = Lifting([-1, 0, 1, 2, 3])\nt.kth(4, 4), t.kth(4, 9), t.lca(4, 2)', 't = Lifting([-1, 0, 0, 1, 2])\nt.lca(3, 4), t.lca(3, 3)'],
  'number-theory/0': ['mod_pow(2, 40), mod_pow(3, 0), mod_pow(7, 5)', 'b = Binomial(30)\nb.choose(5, 2), b.choose(30, 15), b.choose(4, 0), b.choose(3, 5)'],
  'number-theory/1': ['spf = smallest_factor(60)\nprime_factors(60, spf)', 'spf = smallest_factor(100)\nprime_factors(97, spf), prime_factors(64, spf)']
};

const here = path.dirname(fileURLToPath(import.meta.url)), js = path.join(here, '../js'), require = createRequire(import.meta.url);
for (const f of [...readdirSync(js).filter(f => /^lessons-\d+\.js$/.test(f)).sort(), 'judge.js']) require(path.join(js, f));
const DR = globalThis.DR, jobs = []; let bad = 0;
for (const L of DR.lessons) L.code.forEach((c, i) => { const k = L.id + '/' + i; if (!CALLS[k]) { console.log(k + ': has no calls'); bad++; } else for (const call of CALLS[k]) jobs.push([k, call, c.py + '\n\n' + call]); });
const py = 'import sys, json\nexec(compile(json.loads(sys.stdin.readline()), "harness.py", "exec"), globals())\nfor line in sys.stdin: print(json.dumps(do_free(None, json.loads(line))))';
const r = spawnSync('python', ['-c', py], { input: [DR.harness, ...jobs.map(j => j[2])].map(x => JSON.stringify(x)).join('\n') + '\n', encoding: 'utf8', maxBuffer: 1 << 26 }); if (r.status) { console.log(r.stderr); process.exit(1); }
const out = {}; r.stdout.trim().split('\n').forEach((l, i) => { const x = JSON.parse(l), [k, call] = jobs[i]; if (x.err || x.out) { console.log(`${k}: ${call} gives ${x.err || 'printed text'} ${x.msg || ''}`); bad++; } (out[k] = out[k] || []).push([call, x.value || 'None']); });
if (bad) process.exit(1);
writeFileSync(path.join(js, 'drills.js'), `/* Made by tests/make-drills.mjs, do not edit. For each code template: calls and their results, to check what was written from memory. */
(globalThis.DR = globalThis.DR || {}).drills = {
${Object.entries(out).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n')}
};
`); console.log(`${jobs.length} calls for ${Object.keys(out).length} templates`);
