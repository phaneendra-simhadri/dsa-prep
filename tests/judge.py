# A second, simple solution for every problem in js/judge-*.js. tests/judge.mjs compares both on random inputs.
# They try everything instead of being clever, and get the arguments as plain lists. Names: the problem, with _ for -.
from collections import Counter
from functools import cache
from itertools import combinations, permutations, product, groupby
import math, re

def runs(v): return [v[i:j] for i in range(len(v)) for j in range(i + 1, len(v) + 1)]
def subs(v): return [[x for i, x in enumerate(v) if m >> i & 1] for m in range(1 << len(v))]
def uniq(v): return [list(x) for x in dict.fromkeys(map(tuple, v))]
def pal(s): return s == s[::-1]
def nodes(n): return nodes(n.left) + [n] + nodes(n.right) if n else []
def depth(n): return 1 + max(depth(n.left), depth(n.right)) if n else 0
def rows(n): return [[m for m, k in ranked(n) if k == d] for d in range(depth(n))]
def ranked(n, d=0): return [(n, d)] + ranked(n.left, d + 1) + ranked(n.right, d + 1) if n else []
def ways(n): return [] if not n else [[n.val]] if not n.left and not n.right else [[n.val] + w for w in ways(n.left) + ways(n.right)]
def up(n, p=None): return {} if not n else {n.val: p, **up(n.left, n.val), **up(n.right, n.val)}
def chain(p, x): return [] if x is None else [x] + chain(p, p[x])
def bst(v):
    root = None
    for x in v:
        if not root: root = TreeNode(x); continue
        n = root
        while True:
            side = 'left' if x < n.val else 'right'
            if not getattr(n, side): setattr(n, side, TreeNode(x)); break
            n = getattr(n, side)
    return root
def reach(n, links, a):
    seen = {a}
    for _ in range(n):
        for x, y in links:
            if x in seen: seen.add(y)
    return seen
def both(links): return [(a, b) for a, b in links] + [(b, a) for a, b in links]
def cells(g, ok): return [((r, c), (y, x)) for r in range(len(g)) for c in range(len(g[0])) for y, x in ((r + 1, c), (r, c + 1), (r - 1, c), (r, c - 1)) if 0 <= y < len(g) and 0 <= x < len(g[0]) and ok(g[r][c], g[y][x])]
def parts(g, land):
    links = cells(g, lambda a, b: a == b == land); todo = {(r, c) for r in range(len(g)) for c in range(len(g[0])) if g[r][c] == land}; out = []
    while todo: s = reach(len(links) + 1, links, min(todo)); out.append(s); todo -= s
    return out

# basics
def running_sum_of_1d_array(v): return [sum(v[:i + 1]) for i in range(len(v))]
def number_of_steps_to_reduce_a_number_to_zero(n): return len(bin(n)) - 3 + bin(n).count('1') if n else 0
def fizz_buzz(n): return ['Fizz' * (i % 3 < 1) + 'Buzz' * (i % 5 < 1) or str(i) for i in range(1, n + 1)]
def palindrome_number(x): return pal(str(x))
def count_odd_numbers_in_an_interval_range(a, b): return sum(x % 2 for x in range(a, b + 1))
# arrays
def max_consecutive_ones(v): return max(map(len, ''.join(map(str, v)).split('0')))
def remove_duplicates_from_sorted_array(v): return sorted(set(v))
def remove_element(v, x): return [y for y in v if y != x]
def move_zeroes(v): return sorted(v, key=lambda x: x == 0)
def plus_one(v): return [int(c) for c in str(int(''.join(map(str, v))) + 1)]
def best_time_to_buy_and_sell_stock(v): return max([0] + [b - a for a, b in combinations(v, 2)])
def majority_element(v): return sorted(v)[len(v) // 2]
def missing_number(v): return next(x for x in range(len(v) + 1) if x not in v)
def find_all_numbers_disappeared_in_an_array(v): return [x for x in range(1, len(v) + 1) if x not in v]
def rotate_array(v, k):
    for _ in range(k): v = v[-1:] + v[:-1]
    return v
def maximum_subarray(v): return max(map(sum, runs(v)))
def next_permutation(v): p = sorted(set(permutations(v))); return list(p[(p.index(tuple(v)) + 1) % len(p)])
def rearrange_array_elements_by_sign(v): return [x for p in zip([x for x in v if x > 0], [x for x in v if x < 0]) for x in p]
def majority_element_ii(v): return [x for x in set(v) if 3 * v.count(x) > len(v)]
def increasing_triplet_subsequence(v): return any(a < b < c for a, b, c in combinations(v, 3))
# hashing
def contains_duplicate(v): return len(set(v)) < len(v)
def two_sum(v, t): return next([i, j] for i in range(len(v)) for j in range(i + 1, len(v)) if v[i] + v[j] == t)
def valid_anagram(s, t): return sorted(s) == sorted(t)
def ransom_note(a, b): return all(a.count(c) <= b.count(c) for c in a)
def intersection_of_two_arrays(a, b): return [x for x in set(a) if x in b]
def first_unique_character_in_a_string(s): return next((i for i, c in enumerate(s) if s.count(c) == 1), -1)
def isomorphic_strings(s, t): return len(set(s)) == len(set(t)) == len(set(zip(s, t)))
def word_pattern(p, s): w = s.split(' '); return len(w) == len(p) and len(set(p)) == len(set(w)) == len(set(zip(p, w)))
def happy_number(n):
    for _ in range(100): n = sum(int(c) ** 2 for c in str(n))
    return n == 1
def group_anagrams(v): return [[x for x in v if sorted(x) == list(k)] for k in {tuple(sorted(w)) for w in v}]
def longest_consecutive_sequence(v): return max([0] + [k for x in v for k in range(1, len(v) + 1) if all(x + i in v for i in range(k))])
def valid_sudoku(b):
    boxes = [[b[r + i][c + j] for i in range(3) for j in range(3)] for r in (0, 3, 6) for c in (0, 3, 6)]
    return all(len([x for x in g if x != '.']) == len({x for x in g if x != '.'}) for g in b + [list(c) for c in zip(*b)] + boxes)
def _4sum_ii(a, b, c, d): return sum(sum(p) == 0 for p in product(a, b, c, d))
def equal_row_and_column_pairs(g): return sum(r == list(c) for r in g for c in zip(*g))
# strings
def reverse_string(s): return s[::-1]
def longest_common_prefix(v): return max((v[0][:i] for i in range(len(v[0]) + 1) if all(w.startswith(v[0][:i]) for w in v)), key=len)
def length_of_last_word(s): return len(s.split()[-1])
ROMAN = [a + b + c + d for a in ['', 'M', 'MM', 'MMM'] for b in ['', 'C', 'CC', 'CCC', 'CD', 'D', 'DC', 'DCC', 'DCCC', 'CM'] for c in ['', 'X', 'XX', 'XXX', 'XL', 'L', 'LX', 'LXX', 'LXXX', 'XC'] for d in ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX']]
def roman_to_integer(s): return ROMAN.index(s)
def integer_to_roman(n): return ROMAN[n]
def is_subsequence(s, t): return re.search('.*'.join(s), t) is not None
def merge_strings_alternately(a, b): return ''.join(x + y for x, y in zip(a, b)) + a[len(b):] + b[len(a):]
def add_strings(a, b): return str(int(a) + int(b))
def find_the_index_of_the_first_occurrence_in_a_string(a, b): return a.find(b)
def reverse_words_in_a_string(s): return ' '.join(s.split()[::-1])
def string_to_integer_atoi(s): m = re.match(r' *([+-]?\d+)', s); return max(-2 ** 31, min(2 ** 31 - 1, int(m[1]))) if m else 0
def string_compression(v): return [x for k, g in groupby(v) for n in [len(list(g))] for x in [k] + (list(str(n)) if n > 1 else [])]
def zigzag_conversion(s, n): p = max(1, 2 * n - 2); return ''.join(c for _, _, c in sorted((min(i % p, p - i % p), i, c) for i, c in enumerate(s)))
def multiply_strings(a, b): return str(int(a) * int(b))
def compare_version_numbers(a, b): f = lambda s: ([int(x) for x in s.split('.')] + [0] * 9)[:9]; return (f(a) > f(b)) - (f(a) < f(b))
# two pointers
def valid_palindrome(s): return pal([c.lower() for c in s if c.isalnum()])
def two_sum_ii_input_array_is_sorted(v, t): return [x + 1 for x in two_sum(v, t)]
def squares_of_a_sorted_array(v): return sorted(x * x for x in v)
def merge_sorted_array(a, m, b, n): return sorted(a[:m] + b)
def reverse_vowels_of_a_string(s): v = [c for c in s if c in 'aeiouAEIOU']; return ''.join(v.pop() if c in 'aeiouAEIOU' else c for c in s)
def valid_palindrome_ii(s): return pal(s) or any(pal(s[:i] + s[i + 1:]) for i in range(len(s)))
def container_with_most_water(v): return max((j - i) * min(v[i], v[j]) for i in range(len(v)) for j in range(i + 1, len(v)))
def _3sum(v): return uniq(sorted(c) for c in combinations(v, 3) if sum(c) == 0)
def sort_colors(v): return sorted(v)
def _3sum_closest(v, t): return min((sum(c) for c in combinations(v, 3)), key=lambda s: abs(s - t))
def remove_duplicates_from_sorted_array_ii(v): return [x for i, x in enumerate(v) if v[:i].count(x) < 2]
def boats_to_save_people(v, k):
    if not v: return 0
    a, rest = v[0], v[1:]; return 1 + min([boats_to_save_people(rest, k)] + [boats_to_save_people(rest[:i] + rest[i + 1:], k) for i in range(len(rest)) if a + rest[i] <= k])
def _4sum(v, t): return uniq(sorted(c) for c in combinations(v, 4) if sum(c) == t)
# sliding window
def maximum_average_subarray_i(v, k): return max(sum(r) / k for r in runs(v) if len(r) == k)
def contains_duplicate_ii(v, k): return any(v[i] == v[j] and abs(i - j) <= k for i in range(len(v)) for j in range(i))
def maximum_number_of_vowels_in_a_substring_of_given_length(s, k): return max(sum(c in 'aeiou' for c in r) for r in runs(s) if len(r) == k)
def longest_substring_without_repeating_characters(s): return max([0] + [len(r) for r in runs(s) if len(set(r)) == len(r)])
def minimum_size_subarray_sum(t, v): return min([len(r) for r in runs(v) if sum(r) >= t] or [0])
def max_consecutive_ones_iii(v, k): return max([0] + [len(r) for r in runs(v) if r.count(0) <= k])
def longest_repeating_character_replacement(s, k): return max(len(r) for r in runs(s) if len(r) - max(map(r.count, r)) <= k)
def permutation_in_string(a, b): return any(sorted(r) == sorted(a) for r in runs(b))
def find_all_anagrams_in_a_string(s, p): return [i for i in range(len(s)) if sorted(s[i:i + len(p)]) == sorted(p)]
def fruit_into_baskets(v): return max(len(r) for r in runs(v) if len(set(r)) < 3)
def subarray_product_less_than_k(v, k): return sum(math.prod(r) < k for r in runs(v))
def maximum_points_you_can_obtain_from_cards(v, k): return max(sum(v[:i]) + sum(v[len(v) - (k - i):]) for i in range(k + 1))
# prefix sums
def find_the_highest_altitude(v): return max(sum(v[:i]) for i in range(len(v) + 1))
def find_pivot_index(v): return next((i for i in range(len(v)) if sum(v[:i]) == sum(v[i + 1:])), -1)
def range_sum_query_immutable(ops, a): return [None] + [sum(a[0][0][l:r + 1]) for l, r in a[1:]]
def product_of_array_except_self(v): return [math.prod(v[:i] + v[i + 1:]) for i in range(len(v))]
def subarray_sum_equals_k(v, k): return sum(sum(r) == k for r in runs(v))
def contiguous_array(v): return max([0] + [len(r) for r in runs(v) if 2 * sum(r) == len(r)])
def subarray_sums_divisible_by_k(v, k): return sum(sum(r) % k == 0 for r in runs(v))
def range_sum_query_2d_immutable(ops, a): return [None] + [sum(map(sum, [r[b:d + 1] for r in a[0][0][x:c + 1]])) for x, b, c, d in a[1:]]
def car_pooling(t, k): return all(sum(n for n, a, b in t if a <= x < b) <= k for x in range(1001))
def corporate_flight_bookings(v, n): return [sum(s for a, b, s in v if a <= i <= b) for i in range(1, n + 1)]
# sorting
def sort_array_by_parity(v): return sorted(v, key=lambda x: x % 2)
def how_many_numbers_are_smaller_than_the_current_number(v): return [sum(y < x for y in v) for x in v]
def relative_sort_array(a, b): return [y for x in b for y in a if y == x] + sorted(y for y in a if y not in b)
def sort_an_array(v): return sorted(v)
def largest_number(v): return str(max(int(''.join(map(str, p))) for p in permutations(v)))
def sort_characters_by_frequency(s): return ''.join(sorted(s, key=lambda c: (-s.count(c), c)))
def h_index(v): return max(h for h in range(len(v) + 1) if sum(x >= h for x in v) >= h)
def custom_sort_string(o, s): return ''.join(sorted(s, key=o.find))
# binary search
def binary_search(v, t): return v.index(t) if t in v else -1
def search_insert_position(v, t): return sum(x < t for x in v)
def first_bad_version(n, bad): return bad
def guess_number_higher_or_lower(n, x): return x
def sqrtx(x): return math.isqrt(x)
def valid_perfect_square(x): return math.isqrt(x) ** 2 == x
def find_first_and_last_position_of_element_in_sorted_array(v, t): i = [i for i, x in enumerate(v) if x == t] or [-1]; return [i[0], i[-1]]
def search_a_2d_matrix(m, t): return any(t in r for r in m)
def search_in_rotated_sorted_array(v, t): return binary_search(v, t)
def find_minimum_in_rotated_sorted_array(v): return min(v)
def find_peak_element(v): return v.index(max(v))
def single_element_in_a_sorted_array(v): return next(x for x in v if v.count(x) == 1)
def koko_eating_bananas(p, h): return next(k for k in range(1, 99) if sum(math.ceil(x / k) for x in p) <= h)
def capacity_to_ship_packages_within_d_days(w, d):
    if not w: return 0
    return sum(w) if d == 1 else min(max(sum(w[:i]), capacity_to_ship_packages_within_d_days(w[i:], d - 1)) for i in range(1, len(w) + 1))
def minimum_number_of_days_to_make_m_bouquets(b, m, k): return next((d for d in range(10) if sum(len(x) // k for x in ''.join('x' if y <= d else ' ' for y in b).split()) >= m), -1)
def successful_pairs_of_spells_and_potions(a, b, s): return [sum(x * y >= s for y in b) for x in a]
# stacks and queues
def valid_parentheses(s):
    for _ in s: s = s.replace('()', '').replace('[]', '').replace('{}', '')
    return s == ''
def implement_queue_using_stacks(ops, a, top=0, pop=0):
    v, out = [], []
    for f, p in zip(ops, a):
        if f == 'push': v.append(p[0])
        out.append(v.pop(pop) if f == 'pop' else v[top] if f in ('peek', 'top') else not v if f == 'empty' else None)
    return out
def implement_stack_using_queues(ops, a): return implement_queue_using_stacks(ops, a, -1, -1)
def baseball_game(v): s = []; [s.append(s[-1] + s[-2]) if x == '+' else s.append(s[-1] * 2) if x == 'D' else s.pop() if x == 'C' else s.append(int(x)) for x in v]; return sum(s)
def number_of_recent_calls(ops, a): t = [x for p in a for x in p]; return [None] + [sum(x - 3000 <= y <= x for y in t) for x in t]
def remove_all_adjacent_duplicates_in_string(s):
    while True:
        r = re.sub(r'(.)\1', '', s, count=1)
        if r == s: return s
        s = r
def min_stack(ops, a):
    v, out = [], []
    for f, p in zip(ops, a):
        if f == 'push': v.append(p[0])
        if f == 'pop': v.pop()
        out.append(v[-1] if f == 'top' else min(v) if f == 'getMin' else None)
    return out
def evaluate_reverse_polish_notation(v):
    t = v.pop()
    if t not in '+-*/': return int(t)
    b = evaluate_reverse_polish_notation(v); a = evaluate_reverse_polish_notation(v); return {'+': a + b, '-': a - b, '*': a * b}[t] if t != '/' else (abs(a) // abs(b)) * (1 if a * b >= 0 else -1)
def decode_string(s):
    while '[' in s: s = re.sub(r'(\d+)\[([a-z]*)\]', lambda m: int(m[1]) * m[2], s)
    return s
def asteroid_collision(v):
    v = v[:]
    while True:
        i = next((i for i in range(len(v) - 1) if v[i] > 0 > v[i + 1]), None)
        if i is None: return v
        a, b = v[i], -v[i + 1]; v[i:i + 2] = [a] if a > b else [-b] if b > a else []
def minimum_remove_to_make_valid_parentheses(s):
    def ok(t):
        t = re.sub('[a-z]', '', t)
        while '()' in t: t = t.replace('()', '')
        return not t
    return next(''.join(s[i] for i in range(len(s)) if i not in d) for k in range(len(s) + 1) for d in combinations(range(len(s)), k) if ok(''.join(s[i] for i in range(len(s)) if i not in d)))
def simplify_path(p):
    p = re.sub('/+', '/', p + '/')
    while '/./' in p: p = p.replace('/./', '/')
    while '/../' in p: p = re.sub(r'^/\.\./', '/', re.sub(r'/(?!\.\./)[^/]+/\.\./', '/', p, count=1))
    return p.rstrip('/') or '/'
def validate_stack_sequences(a, b):
    def go(i, s, j): return j == len(b) or bool(s) and s[-1] == b[j] and go(i, s[:-1], j + 1) or i < len(a) and go(i + 1, s + [a[i]], j)
    return go(0, [], 0)
# linked lists, as plain lists
def reverse_linked_list(v): return v[::-1]
def middle_of_the_linked_list(v): return v[len(v) // 2:]
def merge_two_sorted_lists(a, b): return sorted(a + b)
def linked_list_cycle(v, p): return p >= 0
def remove_duplicates_from_sorted_list(v): return sorted(set(v))
def remove_linked_list_elements(v, x): return [y for y in v if y != x]
def palindrome_linked_list(v): return pal(v)
def intersection_of_two_linked_lists(a, b, c): return c
def remove_nth_node_from_end_of_list(v, n): return v[:len(v) - n] + v[len(v) - n + 1:]
def add_two_numbers(a, b): f = lambda v: int(''.join(map(str, v[::-1]))); return [int(c) for c in str(f(a) + f(b))[::-1]]
def linked_list_cycle_ii(v, p): return p
def reorder_list(v): return [v[i // 2] if i % 2 == 0 else v[-1 - i // 2] for i in range(len(v))]
def copy_list_with_random_pointer(v): return v
def reverse_linked_list_ii(v, a, b): return v[:a - 1] + v[a - 1:b][::-1] + v[b:]
def swap_nodes_in_pairs(v): return [x for i in range(0, len(v), 2) for x in v[i:i + 2][::-1]]
def odd_even_linked_list(v): return v[::2] + v[1::2]
def rotate_list(v, k): return rotate_array(v, k)
def sort_list(v): return sorted(v)
def find_the_duplicate_number(v): return next(x for x in v if v.count(x) > 1)
# recursion
def fibonacci_number(n): return n if n < 2 else fibonacci_number(n - 1) + fibonacci_number(n - 2)
def n_th_tribonacci_number(n): return [0, 1, 1][n] if n < 3 else sum(n_th_tribonacci_number(n - i) for i in (1, 2, 3))
def pascals_triangle(n): return [[math.comb(r, c) for c in range(r + 1)] for r in range(n)]
def powx_n(x, n): return x ** n
def k_th_symbol_in_grammar(n, k):
    s = '0'
    for _ in range(n - 1): s = ''.join('01' if c == '0' else '10' for c in s)
    return int(s[k - 1])
def find_the_winner_of_the_circular_game(n, k):
    v = list(range(1, n + 1))
    while len(v) > 1: v = rotate_array(v, len(v) - (k - 1) % len(v)); v = v[1:]
    return v[0]
def different_ways_to_add_parentheses(s):
    t = re.split(r'([+*-])', s)
    def go(t): return [t[0]] if len(t) == 1 else ['(' + a + t[i] + b + ')' for i in range(1, len(t), 2) for a in go(t[:i]) for b in go(t[i + 1:])]
    return [eval(x) for x in go(t)]
# trees
def binary_tree_inorder_traversal(v): return [n.val for n in nodes(tree(v))]
def binary_tree_preorder_traversal(v): return [n.val for n, d in ranked(tree(v))]
def binary_tree_postorder_traversal(v): f = lambda n: f(n.left) + f(n.right) + [n.val] if n else []; return f(tree(v))
def maximum_depth_of_binary_tree(v): return max([d + 1 for n, d in ranked(tree(v))] or [0])
def invert_binary_tree(v): f = lambda n: TreeNode(n.val, f(n.right), f(n.left)) if n else None; return f(tree(v))
def same_tree(a, b): return a == b
def symmetric_tree(v): return invert_binary_tree(v) is None or untree(invert_binary_tree(v)) == v
def path_sum(v, t): return t in map(sum, ways(tree(v)))
def diameter_of_binary_tree(v): p = up_ids(tree(v)); return max(len(set(a) ^ set(b)) for a in p for b in p)
def up_ids(n, above=()): return [] if not n else [above + (id(n),)] + up_ids(n.left, above + (id(n),)) + up_ids(n.right, above + (id(n),))
def balanced_binary_tree(v): return all(abs(depth(n.left) - depth(n.right)) < 2 for n in nodes(tree(v)))
def minimum_depth_of_binary_tree(v): return min(map(len, ways(tree(v))), default=0)
def subtree_of_another_tree(a, b): return any(untree(n) == b for n in nodes(tree(a)))
def binary_tree_level_order_traversal(v): return [[n.val for n in r] for r in rows(tree(v))]
def binary_tree_right_side_view(v): return [r[-1].val for r in rows(tree(v))]
def binary_tree_zigzag_level_order_traversal(v): return [[n.val for n in r][::-1 if i % 2 else 1] for i, r in enumerate(rows(tree(v)))]
def lowest_common_ancestor_of_a_binary_tree(v, a, b): p = up(tree(v)); return next(x for x in chain(p, a) if x in chain(p, b))
def construct_binary_tree_from_preorder_and_inorder_traversal(a, b):
    if not a: return None
    i = b.index(a[0]); f = construct_binary_tree_from_preorder_and_inorder_traversal; return TreeNode(a[0], f(a[1:i + 1], b[:i]), f(a[i + 1:], b[i + 1:]))
def count_good_nodes_in_binary_tree(v): f = lambda n, w: (n.val >= max(w + [n.val])) + f(n.left, w + [n.val]) + f(n.right, w + [n.val]) if n else 0; return f(tree(v), [])
def path_sum_ii(v, t): return [w for w in ways(tree(v)) if sum(w) == t]
def path_sum_iii(v, t): f = lambda n, w: sum(sum(w[i:]) == t for i in range(len(w))) + sum(f(m, w + [m.val]) for m in (n.left, n.right) if m); return f(tree(v), [v[0]]) if v else 0
def flatten_binary_tree_to_linked_list(v): p = binary_tree_preorder_traversal(v); return [x for y in p for x in (None, y)][1:]
def populating_next_right_pointers_in_each_node(v): return [v[2 ** d - 1:2 ** (d + 1) - 1] for d in range(9) if 2 ** d <= len(v)]
def maximum_width_of_binary_tree(v):
    f = lambda n, d, i: [(d, i)] + f(n.left, d + 1, 2 * i) + f(n.right, d + 1, 2 * i + 1) if n else []
    p = f(tree(v), 0, 0); return max(j - i + 1 for d, i in p for e, j in p if d == e)
def all_nodes_distance_k_in_binary_tree(v, t, k): p = up(tree(v)); return [x for x in p if len(set(chain(p, x)) ^ set(chain(p, t))) == k]
# search trees
def search_in_a_binary_search_tree(v, x): return find(tree(v), x)
def range_sum_of_bst(v, a, b): return sum(x for x in v if x is not None and a <= x <= b)
def minimum_absolute_difference_in_bst(v): return min(abs(a - b) for a, b in combinations([x for x in v if x is not None], 2))
def convert_sorted_array_to_binary_search_tree(v): return bst(sorted(v, key=lambda x: 0)) if len(v) < 2 else TreeNode(v[(len(v) - 1) // 2], convert_sorted_array_to_binary_search_tree(v[:(len(v) - 1) // 2]), convert_sorted_array_to_binary_search_tree(v[(len(v) - 1) // 2 + 1:]))
def insert_into_a_binary_search_tree(v, x): return bst(inorder(v) + [x])
def validate_binary_search_tree(v): p = inorder(v); return p == sorted(set(p))
def kth_smallest_element_in_a_bst(v, k): return sorted(x for x in v if x is not None)[k - 1]
def lowest_common_ancestor_of_a_binary_search_tree(v, a, b): return lowest_common_ancestor_of_a_binary_tree(v, a, b)
def delete_node_in_a_bst(v, x): return bst([y for y in inorder(v) if y != x])
def binary_search_tree_iterator(ops, a):
    v, out = inorder(a[0][0]), [None]
    for f in ops[1:]: out.append(v.pop(0) if f == 'next' else bool(v))
    return out
def convert_bst_to_greater_tree(v): return [None if x is None else sum(y for y in v if y is not None and y >= x) for x in v]
# bits
def single_number(v): return next(x for x in v if v.count(x) == 1)
def number_of_1_bits(n): return bin(n).count('1')
def counting_bits(n): return [bin(i).count('1') for i in range(n + 1)]
def power_of_two(n): return n in [2 ** i for i in range(40)]
def hamming_distance(a, b): return sum(x != y for x, y in zip(f'{a:040b}', f'{b:040b}'))
def reverse_bits(n): return int(f'{n:032b}'[::-1], 2)
def add_binary(a, b): return bin(int(a, 2) + int(b, 2))[2:]
def sum_of_two_integers(a, b): return a + b
def single_number_iii(v): return [x for x in v if v.count(x) == 1]
def single_number_ii(v): return single_number(v)
def bitwise_and_of_numbers_range(a, b):
    r = a
    for x in range(a, b + 1): r &= x
    return r
def divide_two_integers(a, b): return min(2 ** 31 - 1, int(a / b))
# greedy
def assign_cookies(g, s): return max(k for k in range(min(len(g), len(s)) + 1) if all(x <= y for x, y in zip(sorted(g)[:k], sorted(s)[len(s) - k:])))
def lemonade_change(v):
    def go(i, a, b): return i == len(v) or (go(i + 1, a + 1, b) if v[i] == 5 else a > 0 and go(i + 1, a - 1, b + 1) if v[i] == 10 else a > 0 and b > 0 and go(i + 1, a - 1, b - 1) or a > 2 and go(i + 1, a - 3, b))
    return go(0, 0, 0)
def can_place_flowers(v, n): return any(sum(p) >= n and all(a + b < 2 for a, b in zip([0, *p, *[0]], [x + y for x, y in zip([0, *p, 0], [0] * 9 + [0] * 9)][1:])) and all(x + y < 2 for x, y in zip(v, p)) and all(a + b < 2 for w in [[x + y for x, y in zip(v, p)]] for a, b in zip(w, w[1:])) for p in product([0, 1], repeat=len(v)))
def best_time_to_buy_and_sell_stock_ii(v): f = lambda i, own: 0 if i == len(v) else max(f(i + 1, own), f(i + 1, not own) + (v[i] if own else -v[i])); return f(0, False)
def maximum_units_on_a_truck(b, k): return sum(sorted((u for n, u in b for _ in range(n)), reverse=True)[:k])
def jump_game(v): return len(v) - 1 in reach(len(v), [(i, i + d) for i, x in enumerate(v) for d in range(1, x + 1)], 0)
def jump_game_ii(v): f = cache(lambda i: 0 if i >= len(v) - 1 else 1 + min([f(i + d) for d in range(1, v[i] + 1)] or [99])); return f(0)
def gas_station(g, c): n = len(g); return next((s for s in range(n) if all(sum(g[(s + j) % n] - c[(s + j) % n] for j in range(k + 1)) >= 0 for k in range(n))), -1)
def partition_labels(s): cut = [i for i in range(1, len(s) + 1) if not set(s[:i]) & set(s[i:])]; return [b - a for a, b in zip([0] + cut, cut)]
def valid_parenthesis_string(s): return any(valid_parentheses(''.join(next(q) if c == '*' else c for c in s)) for p in product(['(', ')', ''], repeat=s.count('*')) for q in [iter(p)])
def hand_of_straights(v, k):
    v = sorted(v)
    while v:
        for x in range(v[0], v[0] + k):
            if x not in v: return False
            v.remove(x)
    return True
def two_city_scheduling(c): return min(sum(x[i not in p] for i, x in enumerate(c)) for p in combinations(range(len(c)), len(c) // 2))
def queue_reconstruction_by_height(v): return next(list(p) for p in permutations(v) if all(sum(q[0] >= x[0] for q in p[:i]) == x[1] for i, x in enumerate(p)))
# matrix
def transpose_matrix(m): return [list(c) for c in zip(*m)]
def set_matrix_zeroes(m): return [[0 if 0 in r or 0 in c else x for x, c in zip(r, zip(*m))] for r in m]
def spiral_matrix(m): return [] if not m else list(m[0]) + spiral_matrix([list(r) for r in zip(*m[1:])][::-1])
def rotate_image(m): return [list(r) for r in zip(*m[::-1])]
def spiral_matrix_ii(n):
    order = spiral_matrix([[r * n + c for c in range(n)] for r in range(n)]); return [[order.index(r * n + c) + 1 for c in range(n)] for r in range(n)]
def search_a_2d_matrix_ii(m, t): return search_a_2d_matrix(m, t)
def game_of_life(b):
    near = lambda r, c: sum(b[y][x] for y in range(len(b)) for x in range(len(b[0])) if max(abs(y - r), abs(x - c)) == 1)
    return [[int(near(r, c) == 3 or x == 1 and near(r, c) == 2) for c, x in enumerate(row)] for r, row in enumerate(b)]
# monotonic stack
def next_greater_element_i(a, b): return [next((y for y in b[b.index(x):] if y > x), -1) for x in a]
def daily_temperatures(v): return [next((j - i for j in range(i, len(v)) if v[j] > x), 0) for i, x in enumerate(v)]
def next_greater_element_ii(v): return [next((y for y in v[i:] + v[:i] if y > x), -1) for i, x in enumerate(v)]
def online_stock_span(ops, a): v = [p[0] for p in a[1:]]; return [None] + [next((k for k in range(i + 1) if v[i - k] > x), i + 1) for i, x in enumerate(v)]
def remove_k_digits(s, k): return str(min(int(''.join(c) or '0') for c in combinations(s, len(s) - k)))
def car_fleet(t, p, s):
    cars = sorted(zip(p, s), reverse=True); at = []
    for x, v in cars: at.append(max((t - x) / v, at[-1] if at else 0))
    return len(set(at))
# backtracking
def subsets(v): return subs(v)
def permutations_(v): return [list(p) for p in PERM(v)]
PERM = permutations
def combination_sum(v, t): return uniq(sorted(c) for k in range(1, t // min(v) + 1) for c in __import__('itertools').combinations_with_replacement(v, k) if sum(c) == t)
def letter_combinations_of_a_phone_number(s): return [''.join(p) for p in product(*[['abc', 'def', 'ghi', 'jkl', 'mno', 'pqrs', 'tuv', 'wxyz'][int(c) - 2] for c in s])]
def generate_parentheses(n): return [''.join(p) for p in product('()', repeat=2 * n) if valid_parentheses(''.join(p))]
def subsets_ii(v): return uniq(sorted(s) for s in subs(v))
def combination_sum_ii(v, t): return uniq(sorted(s) for s in subs(v) if sum(s) == t)
def combinations_(n, k): return [s for s in subs(list(range(1, n + 1))) if len(s) == k]
def permutations_ii(v): return [list(p) for p in set(PERM(v))]
def word_search(b, w):
    p = [(r, c) for r in range(len(b)) for c in range(len(b[0]))]
    return any(all(abs(x[0] - y[0]) + abs(x[1] - y[1]) == 1 for x, y in zip(q, q[1:])) and all(b[r][c] == a for (r, c), a in zip(q, w)) for q in PERM(p, len(w))) if len(p) <= 9 else NotImplemented
def palindrome_partitioning(s): return [v for m in product([0, 1], repeat=len(s) - 1) for v in [''.join(c + ' ' * b for c, b in zip(s, m + (0,))).split()] if all(map(pal, v))]
# heaps
def kth_largest_element_in_a_stream(ops, a):
    k, v = a[0]; out = [None]
    for p in a[1:]: v = v + p; out.append(sorted(v)[-k])
    return out
def last_stone_weight(v):
    while len(v) > 1: v = sorted(v); b, a = v.pop(), v.pop(); v += [b - a] if b > a else []
    return v[0] if v else 0
def kth_largest_element_in_an_array(v, k): return sorted(v)[-k]
def top_k_frequent_elements(v, k): return sorted(set(v), key=lambda x: -v.count(x))[:k]
def k_closest_points_to_origin(v, k): return sorted(v, key=lambda p: math.hypot(*p))[:k]
def task_scheduler(v, n):
    c, last, t = Counter(v), {}, 0
    while sum(c.values()):
        ready = [x for x in c if c[x] and t - last.get(x, -99) > n]
        if ready: x = max(ready, key=lambda y: c[y]); c[x] -= 1; last[x] = t
        t += 1
    return t
def top_k_frequent_words(v, k): return sorted(sorted(set(v)), key=lambda x: -v.count(x))[:k]
def reorganize_string(s): return next((''.join(p) for p in set(PERM(s)) if all(a != b for a, b in zip(p, p[1:]))), '') if len(s) < 8 else NotImplemented
def ugly_number_ii(n): return sorted(2 ** a * 3 ** b * 5 ** c for a in range(12) for b in range(9) for c in range(7))[n - 1]
# intervals
def summary_ranges(v): return [f'{g[0]}->{g[-1]}' if len(g) > 1 else str(g[0]) for _, h in groupby(enumerate(v), lambda p: p[1] - p[0]) for g in [[x for _, x in h]]]
def merge_intervals(v):
    v = [x[:] for x in v]
    while True:
        p = next(((a, b) for a, b in combinations(range(len(v)), 2) if v[a][0] <= v[b][1] and v[b][0] <= v[a][1]), None)
        if not p: return v
        a, b = p; y = v.pop(b); v[a] = [min(v[a][0], y[0]), max(v[a][1], y[1])]
def insert_interval(v, x): return sorted(merge_intervals(v + [x]))
def non_overlapping_intervals(v): return len(v) - max(len(s) for s in subs(v) if all(a[1] <= b[0] or b[1] <= a[0] for a, b in combinations(s, 2)))
def minimum_number_of_arrows_to_burst_balloons(v): return next(k for k in range(1, 9) if any(all(any(a <= x <= b for x in c) for a, b in v) for c in combinations({b for a, b in v}, min(k, len({b for a, b in v})))))
def interval_list_intersections(a, b): return sorted([max(x[0], y[0]), min(x[1], y[1])] for x in a for y in b if max(x[0], y[0]) <= min(x[1], y[1]))
def my_calendar_i(ops, a):
    have, out = [], [None]
    for s, e in a[1:]: ok = all(e <= x or s >= y for x, y in have); out.append(ok); have += [(s, e)] if ok else []
    return out
# graphs
def flood_fill(g, r, c, k): s = next(p for p in parts(g, g[r][c]) if (r, c) in p); return [[k if (y, x) in s else v for x, v in enumerate(row)] for y, row in enumerate(g)]
def find_if_path_exists_in_graph(n, e, a, b): return b in reach(n, both(e), a)
def find_the_town_judge(n, t): return next((j for j in range(1, n + 1) if all([a, j] in t for a in range(1, n + 1) if a != j) and all(a != j for a, b in t)), -1)
def number_of_islands(g): return len(parts(g, '1'))
def max_area_of_island(g): return max(map(len, parts(g, 1)), default=0)
def number_of_provinces(m): n = len(m); return len({frozenset(reach(n, [(a, b) for a in range(n) for b in range(n) if m[a][b]], x)) for x in range(n)})
def clone_graph(v): return v
def rotting_oranges(g):
    for t in range(99):
        if not any(1 in r for r in g): return t
        g = [[2 if x == 1 and any(g[y][z] == 2 for y in range(len(g)) for z in range(len(g[0])) if abs(y - r) + abs(z - c) == 1) else x for c, x in enumerate(row)] for r, row in enumerate(g)]
    return -1
def _01_matrix(g): z = [(r, c) for r in range(len(g)) for c in range(len(g[0])) if g[r][c] == 0]; return [[min(abs(r - y) + abs(c - x) for y, x in z) for c in range(len(g[0]))] for r in range(len(g))]
def surrounded_regions(b):
    b = [r[:] for r in b]
    for p in parts(b, 'O'):
        if all(0 < r < len(b) - 1 and 0 < c < len(b[0]) - 1 for r, c in p):
            for r, c in p: b[r][c] = 'X'
    return b
def pacific_atlantic_water_flow(h):
    links, R, C = cells(h, lambda a, b: a >= b), len(h), len(h[0]); f = {(r, c): reach(R * C, links, (r, c)) for r in range(R) for c in range(C)}
    return [list(p) for p, s in f.items() if any(r == 0 or c == 0 for r, c in s) and any(r == R - 1 or c == C - 1 for r, c in s)]
def is_graph_bipartite(g): return any(all(p[a] != p[b] for a in range(len(g)) for b in g[a]) for p in product([0, 1], repeat=len(g)))
def keys_and_rooms(v): return len(reach(len(v), [(a, b) for a in range(len(v)) for b in v[a]], 0)) == len(v)
def shortest_path_in_binary_matrix(g):
    n = len(g); at = {(0, 0)} if not g[0][0] else set()
    for k in range(1, n * n + 1):
        if (n - 1, n - 1) in at: return k
        at |= {(y, x) for r, c in at for y in range(r - 1, r + 2) for x in range(c - 1, c + 2) if 0 <= y < n and 0 <= x < n and not g[y][x]}
    return -1
# topological sort
def course_schedule(n, e): return any(all(p.index(b) < p.index(a) for a, b in e) for p in PERM(range(n)))
def course_schedule_ii(n, e): return next((list(p) for p in PERM(range(n)) if all(p.index(b) < p.index(a) for a, b in e)), [])
def find_eventual_safe_states(g):
    n = len(g); links = [(a, b) for a in range(n) for b in g[a]]; circle = {a for a in range(n) if any(a in reach(n, links, b) for b in g[a])}
    return [a for a in range(n) if not reach(n, links, a) & circle]
def minimum_height_trees(n, e):
    def h(a, before): return 1 + max([h(y if x == a else x, a) for x, y in e if a in (x, y) and before not in (x, y)] or [0])
    t = [h(a, None) for a in range(n)]; return [a for a in range(n) if t[a] == min(t)]
def find_all_possible_recipes_from_given_supplies(r, need, s):
    have = set(s)
    for _ in r: have |= {x for x, v in zip(r, need) if set(v) <= have}
    return [x for x in r if x in have]
# one-dimensional dynamic programming
def climbing_stairs(n): return sum(math.comb(n - k, k) for k in range(n // 2 + 1))
def min_cost_climbing_stairs(c): f = lambda i: 0 if i >= len(c) else c[i] + min(f(i + 1), f(i + 2)); return min(f(0), f(1))
def house_robber(v): return max(sum(v[i] for i in s) for s in subs(list(range(len(v)))) if all(b - a > 1 for a, b in zip(s, s[1:])))
def house_robber_ii(v): return max(sum(v[i] for i in s) for s in subs(list(range(len(v)))) if all(b - a > 1 for a, b in zip(s, s[1:])) and not (len(v) > 1 and {0, len(v) - 1} <= set(s)))
def decode_ways(s): return sum(all(x[0] != '0' and 1 <= int(x) <= 26 for x in v) for m in product([0, 1], repeat=len(s) - 1) for v in [''.join(c + ' ' * b for c, b in zip(s, m + (0,))).split()])
def word_break(s, w): return re.fullmatch('(' + '|'.join(w) + ')+', s) is not None
def maximum_product_subarray(v): return max(map(math.prod, runs(v)))
def delete_and_earn(v): return max([x * v.count(x) + delete_and_earn([y for y in v if abs(y - x) > 1]) for x in set(v)] or [0])
def integer_break(n): f = cache(lambda n, least: max([0] + [k * max(n - k if n - k >= least else 0, f(n - k, k)) for k in range(least, n)])); return f(n, 1)
def minimum_cost_for_tickets(d, c): f = lambda d: 0 if not d else min(p + f([x for x in d if x >= d[0] + n]) for n, p in zip((1, 7, 30), c)); return f(d)
# dynamic programming on grids
def unique_paths(m, n): return math.comb(m + n - 2, n - 1)
def unique_paths_ii(g): f = lambda r, c: 0 if r >= len(g) or c >= len(g[0]) or g[r][c] else 1 if (r, c) == (len(g) - 1, len(g[0]) - 1) else f(r + 1, c) + f(r, c + 1); return f(0, 0)
def minimum_path_sum(g): f = lambda r, c: math.inf if r >= len(g) or c >= len(g[0]) else g[r][c] + (0 if (r, c) == (len(g) - 1, len(g[0]) - 1) else min(f(r + 1, c), f(r, c + 1))); return f(0, 0)
def triangle(t): f = lambda r, j: 0 if r == len(t) else t[r][j] + min(f(r + 1, j), f(r + 1, j + 1)); return f(0, 0)
def minimum_falling_path_sum(m): f = lambda r, c: math.inf if not 0 <= c < len(m) else m[r][c] + (0 if r == len(m) - 1 else min(f(r + 1, c + d) for d in (-1, 0, 1))); return min(f(0, c) for c in range(len(m)))
def squares(m, one): return [k for r in range(len(m)) for c in range(len(m[0])) for k in range(1, min(len(m) - r, len(m[0]) - c) + 1) if all(m[y][x] == one for y in range(r, r + k) for x in range(c, c + k))]
def maximal_square(m): return max(squares(m, '1'), default=0) ** 2
def count_square_submatrices_with_all_ones(m): return len(squares(m, 1))
# knapsack
def partition_equal_subset_sum(v): return any(2 * sum(s) == sum(v) for s in subs(v))
def coin_change(c, a): f = cache(lambda a: 0 if a == 0 else min([1 + f(a - x) for x in c if x <= a] or [math.inf])); r = f(a); return -1 if r == math.inf else r
def coin_change_ii(a, c): return int(a == 0) if not c else sum(coin_change_ii(a - k * c[0], c[1:]) for k in range(a // c[0] + 1))
def target_sum(v, t): return sum(sum(p) == t for p in product(*[(x, -x) for x in v])) if v else int(t == 0)
def perfect_squares(n): return next(k for k in range(1, 5) if any(sum(c) == n for c in __import__('itertools').combinations_with_replacement([i * i for i in range(1, 10)], k)))
def combination_sum_iv(v, t): return int(t == 0) if t <= 0 else sum(combination_sum_iv(v, t - x) for x in v)
# dynamic programming on strings
def common(a, b): return max(len(s) for s in map(''.join, subs(a)) if is_subsequence(s, b))
def longest_common_subsequence(a, b): return common(a, b)
def rising(v): r = [s for s in subs(v) if s and all(a < b for a, b in zip(s, s[1:]))]; k = max(map(len, r)); return k, sum(len(s) == k for s in r)
def longest_increasing_subsequence(v): return rising(v)[0]
def edit_distance(a, b): return len(a) + len(b) if not a or not b else edit_distance(a[1:], b[1:]) if a[0] == b[0] else 1 + min(edit_distance(a[1:], b), edit_distance(a, b[1:]), edit_distance(a[1:], b[1:]))
def longest_palindromic_substring(s): return max(filter(pal, runs(s)), key=len)
def palindromic_substrings(s): return sum(map(pal, runs(s)))
def longest_palindromic_subsequence(s): return max(len(x) for x in subs(s) if pal(x))
def delete_operation_for_two_strings(a, b): return len(a) + len(b) - 2 * common(a, b)
def number_of_longest_increasing_subsequence(v): return rising(v)[1]
# math
def greatest_common_divisor_of_strings(a, b): return max((a[:k] for k in range(len(a) + 1) if k == 0 or a[:k] * (len(a) // k) == a and a[:k] * (len(b) // k) == b), key=len)
def reverse_integer(x): r = int(str(abs(x))[::-1]) * (1 if x >= 0 else -1); return r if -2 ** 31 <= r < 2 ** 31 else 0
def count_primes(n): return sum(all(x % d for d in range(2, x)) for x in range(2, n))
def factorial_trailing_zeroes(n): s = str(math.factorial(n)); return len(s) - len(s.rstrip('0'))
def minimum_moves_to_equal_array_elements_ii(v): return min(sum(abs(x - y) for y in v) for x in range(min(v), max(v) + 1))
def shuffle_an_array(ops, a): return [None] + [sorted(a[0][0]) if f == 'shuffle' else a[0][0] for f in ops[1:]] if len(a[0][0]) < 6 else NotImplemented
# design
def design_hashmap(ops, a):
    d, out = {}, []
    for f, p in zip(ops, a):
        if f == 'put': d[p[0]] = p[1]
        if f == 'remove': d.pop(p[0], 0)
        out.append(d.get(p[0], -1) if f == 'get' else None)
    return out
def lru_cache(ops, a):
    v, out = [], [None]
    for f, p in zip(ops[1:], a[1:]):
        old = next((x for x in v if x[0] == p[0]), None)
        if old: v.remove(old)
        new = [p[0], p[1]] if f == 'put' else old
        if new: v.append(new)
        if len(v) > a[0][0]: v.pop(0)
        out.append(None if f == 'put' else old[1] if old else -1)
    return out
def insert_delete_getrandom_o1(ops, a):
    v, out = [], [None]
    for f, p in zip(ops[1:], a[1:]):
        if f == 'getRandom': out.append(v[-1]); continue
        there = p[0] in v; out.append(there if f == 'remove' else not there)
        if f == 'insert' and not there: v.append(p[0])
        if f == 'remove' and there: v.remove(p[0])
    return out
def time_based_key_value_store(ops, a):
    v, out = [], []
    for f, p in zip(ops, a):
        if f == 'set': v.append(p)
        out.append(([''] + [x[1] for x in v if x[0] == p[0] and x[2] <= p[1]])[-1] if f == 'get' else None)
    return out
def design_browser_history(ops, a):
    back, ahead, out = [a[0][0]], [], [None]
    for f, p in zip(ops[1:], a[1:]):
        if f == 'visit': back.append(p[0]); ahead = []; out.append(None); continue
        for _ in range(p[0]):
            if f == 'back' and len(back) > 1: ahead.append(back.pop())
            if f == 'forward' and ahead: back.append(ahead.pop())
        out.append(back[-1])
    return out
def design_circular_queue(ops, a):
    k, v, out = a[0][0], [], [None]
    for f, p in zip(ops[1:], a[1:]):
        full, none = len(v) == k, not v
        out.append({'enQueue': not full, 'deQueue': not none, 'Front': v[0] if v else -1, 'Rear': v[-1] if v else -1, 'isEmpty': none, 'isFull': full}[f])
        if f == 'enQueue' and not full: v.append(p[0])
        if f == 'deQueue' and v: v.pop(0)
    return out

# the classics
def trapping_rain_water(v): return sum(max(0, min(max(v[:i + 1]), max(v[i:])) - x) for i, x in enumerate(v))
def minimum_window_substring(s, t): return min([r for r in runs(s) if not Counter(t) - Counter(r)], key=len, default='')
def binary_tree_maximum_path_sum(v):
    n = nodes(tree(v)); near = {id(x): [y for y in (x.left, x.right) if y] for x in n}
    for x in n:
        for y in list(near[id(x)]):
            if y in (x.left, x.right): near[id(y)].append(x)
    def go(x, seen): return x.val + max([0] + [go(y, seen | {id(y)}) for y in near[id(x)] if id(y) not in seen])
    return max(go(x, {id(x)}) for x in n)
def serialize_and_deserialize_binary_tree(v): return v
def find_median_from_data_stream(ops, a):
    v, out = [], [None]
    for f, p in zip(ops[1:], a[1:]):
        v = sorted(v + p); out.append(None if f == 'addNum' else (v[len(v) // 2] + v[(len(v) - 1) // 2]) / 2)
    return out
def merge_k_sorted_lists(v): return sorted(sum(v, []))
def word_ladder(a, b, v):
    now, n = {a}, 1
    while now and n < 30:
        if b in now: return n
        now = {w for w in v for x in now if sum(c != d for c, d in zip(w, x)) == 1}; n += 1
    return 0
def implement_trie_prefix_tree(ops, a):
    v, out = [], [None]
    for f, p in zip(ops[1:], a[1:]):
        if f == 'insert': v += p
        out.append(None if f == 'insert' else p[0] in v if f == 'search' else any(w.startswith(p[0]) for w in v))
    return out
def design_add_and_search_words_data_structure(ops, a):
    v, out = [], [None]
    for f, p in zip(ops[1:], a[1:]):
        if f == 'addWord': v += p
        out.append(None if f == 'addWord' else any(re.fullmatch(p[0], w) for w in v))
    return out
def word_search_ii(b, v):
    def way(w, c, used): return not w or any(b[y][x] == w[0] and (y, x) not in used and (c is None or abs(c[0] - y) + abs(c[1] - x) == 1) and way(w[1:], (y, x), used | {(y, x)}) for y in range(len(b)) for x in range(len(b[0])))
    return [w for w in v if way(w, None, frozenset())]
