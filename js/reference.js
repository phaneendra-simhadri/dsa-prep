/* Facts for the Reference page. tests/reference.mjs runs every snippet in Python and compares the result shown here. */
(function (DR) {
  'use strict';
  DR.sheet = {
    /* largest n, slowest cost that still passes in Python, what that usually means */
    limits: [
      ['10', 'O(n!)', 'Try every ordering with backtracking'],
      ['20', 'O(2^n * n)', 'Try every subset, or a bitmask DP'],
      ['300', 'O(n³)', 'Interval DP, Floyd-Warshall, three loops'],
      ['3,000', 'O(n²)', 'Every pair, or a DP over a grid'],
      ['200,000', 'O(n log n)', 'Sort, heap, binary search, divide and conquer'],
      ['1,000,000', 'O(n)', 'One pass: hash map, two pointers, sliding window, prefix sums'],
      ['10^9 and more', 'O(log n)', 'Binary search on the answer, or a formula']
    ],
    costs: [
      { name: 'list', rows: [['a[i]', 'O(1)'], ['a.append(x), a.pop()', 'O(1)'], ['a.pop(0), a.insert(0, x)', 'O(n)'], ['x in a', 'O(n)'], ['a[i:j]', 'O(j − i)'], ['a.sort(), sorted(a)', 'O(n log n)'], ['min(a), max(a), sum(a)', 'O(n)']] },
      { name: 'dict and set', rows: [['d[k], d.get(k)', 'O(1)'], ['k in d, x in s', 'O(1)'], ['s.add(x), s.remove(x)', 'O(1)'], ['s & t', 'O(smaller of the two)'], ['tuple or str as a key', 'O(length) to hash']] },
      { name: 'deque', rows: [['q.append(x), q.appendleft(x)', 'O(1)'], ['q.pop(), q.popleft()', 'O(1)'], ['q[0], q[-1]', 'O(1)'], ['q[i] in the middle', 'O(n)']] },
      { name: 'heapq', rows: [['h[0], the smallest', 'O(1)'], ['heappush(h, x), heappop(h)', 'O(log n)'], ['heapify(a)', 'O(n)'], ['nlargest(k, a)', 'O(n log k)']] },
      { name: 'str', rows: [['s[i], len(s)', 'O(1)'], ['s + t', 'O(both lengths)'], ["''.join(parts)", 'O(total length)'], ['t in s', 'O(n * m) at worst']] },
      { name: 'sorted data', rows: [['bisect_left(a, x)', 'O(log n)'], ['insort(a, x)', 'O(n)'], ['SortedList add, remove', 'O(log n)'], ['SortedList bisect_left, sl[i]', 'O(log n)']] }
    ],
    /* what it does, code, result */
    snippets: [
      { name: 'Lists', rows: [
        ['Sort by length, then alphabet', "sorted(['bb', 'a', 'aa'], key=lambda w: (len(w), w))", "['a', 'aa', 'bb']"],
        ['Sort biggest first', 'sorted([3, 1, 2], reverse=True)', '[3, 2, 1]'],
        ['Grid of zeros, 2 rows by 3', '[[0] * 3 for _ in range(2)]', '[[0, 0, 0], [0, 0, 0]]'],
        ['Swap rows and columns', 'list(zip(*[[1, 2], [3, 4]]))', '[(1, 3), (2, 4)]'],
        ['Running totals', 'list(accumulate([1, 2, 3]))', '[1, 3, 6]'],
        ['Neighbours in a list', 'list(pairwise([1, 4, 9]))', '[(1, 4), (4, 9)]'],
        ['Index and value together', "list(enumerate('ab'))", "[(0, 'a'), (1, 'b')]"],
        ['The longest word', "max(['a', 'ccc', 'bb'], key=len)", "'ccc'"]
      ] },
      { name: 'Dictionaries and sets', rows: [
        ['Count everything', "Counter('banana').most_common(1)", "[('a', 3)]"],
        ['Group by a key', "g = defaultdict(list)\nfor w in ['cat', 'dog', 'ox']:\n    g[len(w)].append(w)\ndict(g)", "{3: ['cat', 'dog'], 2: ['ox']}"],
        ['Read with a fallback', "{'a': 1}.get('b', 0)", '0'],
        ['Keys sorted by value', "d = {'a': 2, 'b': 1}\nsorted(d, key=d.get)", "['b', 'a']"],
        ['In both sets', '{1, 2, 3} & {2, 3, 4}', '{2, 3}'],
        ['Same letters?', "Counter('listen') == Counter('silent')", 'True']
      ] },
      { name: 'Queues and heaps', rows: [
        ['Queue', 'q = deque([1, 2, 3])\nq.popleft()', '1'],
        ['Smallest first', 'h = [5, 1, 4]\nheapify(h)\nheappop(h)', '1'],
        ['Biggest first: store negatives', 'h = [-x for x in [5, 1, 4]]\nheapify(h)\n-heappop(h)', '5'],
        ['Order by distance', "h = []\nheappush(h, (3, 'b'))\nheappush(h, (1, 'a'))\nh[0]", "(1, 'a')"],
        ['The two biggest', 'nlargest(2, [5, 1, 4])', '[5, 4]']
      ] },
      { name: 'Binary search', rows: [
        ['First position with a value of at least 3', 'bisect_left([1, 3, 3, 5], 3)', '1'],
        ['First position with a value above 3', 'bisect_right([1, 3, 3, 5], 3)', '3'],
        ['Smallest x that passes a test', 'bisect_left(range(100), True, key=lambda x: x * x >= 30)', '6']
      ] },
      { name: 'Recursion and DP', rows: [
        ['Remember every answer', '@cache\ndef fib(n):\n    return n if n < 2 else fib(n - 1) + fib(n - 2)\nfib(50)', '12586269025'],
        ['Start value for a minimum', 'min(inf, 7)', '7'],
        ['Every pair', 'list(combinations([1, 2, 3], 2))', '[(1, 2), (1, 3), (2, 3)]'],
        ['Every ordering', 'len(list(permutations([1, 2, 3])))', '6'],
        ['Cells next to (0, 0) in a 2 by 2 grid', '[(r, c) for r, c in ((0, 1), (1, 0), (0, -1), (-1, 0))\n if 0 <= r < 2 and 0 <= c < 2]', '[(0, 1), (1, 0)]']
      ] },
      { name: 'Strings', rows: [
        ['Join a list', "''.join(['a', 'b', 'c'])", "'abc'"],
        ['Reverse', "'abc'[::-1]", "'cba'"],
        ['Letter to number', "ord('c') - ord('a')", '2'],
        ['Number to letter', "chr(ord('a') + 2)", "'c'"],
        ['Split at any spaces', "' a  b '.split()", "['a', 'b']"],
        ['Letter or digit?', "'_'.isalnum()", 'False']
      ] },
      { name: 'Numbers and bits', rows: [
        ['Quotient and remainder', 'divmod(17, 5)', '(3, 2)'],
        ['Whole square root', 'isqrt(17)', '4'],
        ['Greatest common divisor', 'gcd(12, 18)', '6'],
        ['Power with a modulus', 'pow(2, 10, 1000)', '24'],
        ['Number to binary', 'bin(10)', "'0b1010'"],
        ['Binary to number', "int('1010', 2)", '10'],
        ['How many ones', '(13).bit_count()', '3'],
        ['Lowest one', '12 & -12', '4'],
        ['Remove the lowest one', '12 & (12 - 1)', '8']
      ] }
    ],
    /* title, wrong code, what you get, right code, what you get, why */
    gotchas: [
      ['A grid made with *', 'g = [[0] * 2] * 2\ng[0][0] = 1\ng', '[[1, 0], [1, 0]]', 'g = [[0] * 2 for _ in range(2)]\ng[0][0] = 1\ng', '[[1, 0], [0, 0]]', 'Every row is the same list, so one change shows up in all of them.'],
      ['sort() returns nothing', '[3, 1, 2].sort()', 'None', 'sorted([3, 1, 2])', '[1, 2, 3]', 'It sorts in place. Use `sorted` when you need the result.'],
      ['Saving a path while backtracking', 'path, out = [1], []\nout.append(path)\npath.pop()\nout', '[[]]', 'path, out = [1], []\nout.append(path[:])\npath.pop()\nout', '[[1]]', 'You saved the list itself, and it keeps changing. Save a copy.'],
      ['Rounding a negative number', '-7 // 2', '-4', 'int(-7 / 2)', '-3', '`//` rounds down, not towards zero. Several LeetCode problems want the second one.'],
      ['A list as a default value', 'def f(x, seen=[]):\n    seen.append(x)\n    return seen\nf(1)\nf(2)', '[1, 2]', 'def f(x, seen=None):\n    if seen is None:\n        seen = []\n    seen.append(x)\n    return seen\nf(1)\nf(2)', '[2]', 'The default list is created once and shared by every call.'],
      ['Removing while looping', 'a = [1, 1, 2]\nfor x in a:\n    if x == 1:\n        a.remove(x)\na', '[1, 2]', '[x for x in [1, 1, 2] if x != 1]', '[2]', 'The list shifts under the loop, so it skips elements. Build a new list.'],
      ['Changing a variable of the outer function', 'def outer():\n    count = 0\n    def inner():\n        count += 1\n    inner()\n    return count\nouter()', 'UnboundLocalError', 'def outer():\n    count = 0\n    def inner():\n        nonlocal count\n        count += 1\n    inner()\n    return count\nouter()', '1', 'Assigning makes the name local. `nonlocal` says you mean the outer one.'],
      ['Recursion that goes deep', 'def depth(n):\n    return 0 if n == 0 else 1 + depth(n - 1)\ndepth(5000)', 'RecursionError', 'sys.setrecursionlimit(10_000)\ndef depth(n):\n    return 0 if n == 0 else 1 + depth(n - 1)\ndepth(5000)', '5000', 'Python stops at about 1,000 calls. Raise the limit, or use your own stack.'],
      ['Ties in a heap', "h = [(1, {'id': 'a'})]\nheappush(h, (1, {'id': 'b'}))\nlen(h)", 'TypeError', "h = [(1, 0, {'id': 'a'})]\nheappush(h, (1, 1, {'id': 'b'}))\nlen(h)", '2', 'Equal priorities make Python compare the next item. Put a counter in between.'],
      ['Big numbers and /', 'int((2**53 + 1) / 1)', '9007199254740992', '(2**53 + 1) // 1', '9007199254740993', '`/` goes through a decimal number and loses digits. Use `//` for whole numbers.']
    ],
    prelude: 'import sys\nfrom bisect import bisect_left, bisect_right, insort\nfrom collections import Counter, defaultdict, deque\nfrom functools import cache\nfrom heapq import heapify, heappop, heappush, nlargest\nfrom itertools import accumulate, combinations, pairwise, permutations\nfrom math import gcd, inf, isqrt'
  };
})(globalThis.DR = globalThis.DR || {});
