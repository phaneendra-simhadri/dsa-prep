/* Level 4 lessons. */
DR.lessons.push({
  id: 'range-queries', name: 'Fenwick and segment trees', min: 50, viz: ['segtree', 'fenwick'],
  line: 'Store answers for blocks of 1, 2, 4, 8 and so on, so that any range is a few blocks and any change touches a few blocks.',
  idea: [
    "Prefix sums answer range questions instantly, but one change forces you to rebuild everything. Trees over ranges balance the two: **both** query and update take `O(log n)`.",
    "A **segment tree** splits the array in halves again and again. Each node stores the answer for its range: a sum, a maximum, or anything that can be **combined from two halves**. A query is assembled from at most about `2 log n` nodes.",
    "A **Fenwick tree** does the same for sums in about ten lines. Index `i` is responsible for a block whose length is the lowest set bit of `i`. To get a prefix, keep removing that bit. To update, keep adding it.",
    "Many hard problems become easy once you **sweep** and ask the tree about what came before: \"how many earlier values are larger than this one?\". If values are huge, replace them with their rank first (**coordinate compression**). To change whole ranges, store a pending update at a node and push it down only when needed (**lazy propagation**)."
  ],
  cues: [
    "Range queries **mixed with** updates",
    "\"Count smaller numbers after self\", inversions, reverse pairs",
    "`n` and `q` up to 10^5",
    "DP that asks for the best value over a range of earlier states"
  ],
  steps: [
    "Check first whether prefix sums or a sorted set are enough.",
    "Only sums and point updates: Fenwick. Minimum, maximum, or special merging: segment tree.",
    "Define the merge of two halves and the neutral element.",
    "Compress coordinates if values are large.",
    "Add lazy propagation only if ranges are updated."
  ],
  cost: [['Query, update', 'O(log n)'], ['Build', 'O(n)'], ['Fenwick memory', 'n + 1 numbers'], ['Segment tree memory', '2n to 4n nodes']],
  traps: [
    "Fenwick trees are 1-based. Index 0 loops for ever.",
    "The neutral element of maximum is minus infinity, not 0.",
    "In \"smaller than\" counts, decide whether equal values belong in the query."
  ],
  code: [{
    name: 'Fenwick tree',
    note: 'i & -i is the lowest set bit, and also the length of the block stored at i.',
    py: String.raw`class Fenwick:
    def __init__(self, n):
        self.t = [0] * (n + 1)

    def add(self, i, delta):                        # i is 0-based
        i += 1
        while i < len(self.t):
            self.t[i] += delta
            i += i & -i

    def prefix(self, i):                            # sum of the first i items
        s = 0
        while i > 0:
            s += self.t[i]
            i -= i & -i
        return s

    def range(self, l, r):
        return self.prefix(r + 1) - self.prefix(l)`
  }, {
    name: 'Segment tree without recursion',
    note: 'Range maximum. Change the merge and the neutral value to get minimum, gcd or sum.',
    py: String.raw`class SegTree:
    def __init__(self, a):
        self.n = n = len(a)
        self.t = [float('-inf')] * n + a[:]                       # leaves
        for i in range(n - 1, 0, -1):
            self.t[i] = max(self.t[2 * i], self.t[2 * i + 1])

    def set(self, i, value):
        i += self.n
        self.t[i] = value
        while i > 1:
            self.t[i // 2] = max(self.t[i], self.t[i ^ 1])
            i //= 2

    def query(self, l, r):                                        # both included
        best = float('-inf')
        l, r = l + self.n, r + self.n + 1
        while l < r:
            if l & 1:
                best = max(best, self.t[l])
                l += 1
            if r & 1:
                r -= 1
                best = max(best, self.t[r])
            l //= 2
            r //= 2
        return best`
  }],
  quiz: [
    ["There are many range sums and no updates. What should you use?", ["A segment tree", "A Fenwick tree", "Prefix sums"], 2, "O(1) per query and far simpler. Trees pay off only when the data changes."],
    ["In a Fenwick tree, how many items does index 12 cover?", ["4", "12", "8"], 0, "12 is 1100 in binary, and its lowest set bit is 4."],
    ["What must be true of the operation in a segment tree?", ["It must be reversible", "The answer for a range can be combined from two halves", "It must be a sum"], 1, "That property is called associativity. Reversibility is only needed for prefix subtraction."]
  ]
});

DR.lessons.push({
  id: 'dp-bitmask', name: 'Bitmask and digit DP', min: 50, viz: ['assign'],
  line: 'When the state is "which items are used", write it down as a single integer.',
  idea: [
    "With at most about 20 items, the set of used ones fits in an integer. `dp[mask]` is the best result once exactly those items are used. From each mask you add one unused item, so the total is `2^n · n` instead of `n!`.",
    "Often one more fact is needed. For a tour through all cities you must also know where you are now: `dp[mask][last]`. For assigning tasks to people, the number of set bits tells you which person is next, so nothing more is needed.",
    "Some problems ask you to split a set into groups. Going over all submasks of a mask with `sub = (sub - 1) & mask` costs `3^n` in total, which fits for `n` up to about 15.",
    "**Digit DP** counts numbers up to a limit `N` that have some property. Build the number from the left, and remember only what matters: the position, whether you are still **tight** against the limit, whether you have started, and the property so far. The number `10^18` has only 19 digits, so the state space is tiny."
  ],
  cues: [
    "`n ≤ 20` and the order or the assignment matters",
    "\"Visit all\", \"shortest string containing all\", matching people to tasks",
    "Placing things row by row where only the previous row matters",
    "\"How many numbers from 1 to N\" with a condition on the digits"
  ],
  steps: [
    "Say what a set bit means.",
    "Ask what else you must know to continue: the last item, the group sum, or nothing.",
    "Loop over masks in rising order. Adding a bit always gives a larger number.",
    "For digit DP, write a memoised function `(position, tight, state)`, and compute `count(R) - count(L-1)`."
  ],
  cost: [['Assignment', 'O(2^n · n)'], ['Tour through all', 'O(2^n · n²)'], ['All submasks', 'O(3^n)'], ['Digit DP', 'O(digits × states × 10)']],
  traps: [
    "`2^20 · 20²` is already 400 million steps. Check the sizes before you start.",
    "In digit DP, only memoise when not tight, or include the flag in the key.",
    "Leading zeroes: 007 does not contain a repeated zero. That is why you need the \"started\" flag."
  ],
  code: [{
    name: 'Assignment',
    note: 'Person i does task j at cost[i][j]. The number of set bits is the next person.',
    py: String.raw`def cheapest_assignment(cost):
    n = len(cost)
    full = 1 << n
    dp = [float('inf')] * full
    dp[0] = 0
    for mask in range(full - 1):
        person = bin(mask).count('1')                    # people already served
        for task in range(n):
            if mask >> task & 1:
                continue                                 # task is taken
            nxt = mask | 1 << task
            dp[nxt] = min(dp[nxt], dp[mask] + cost[person][task])
    return dp[full - 1]`
  }, {
    name: 'Digit DP',
    note: 'How many numbers from 1 to n have no repeated digit?',
    py: String.raw`from functools import lru_cache

def distinct_digits(n):
    s = str(n)

    @lru_cache(maxsize=None)
    def go(pos, used, tight, started):
        if pos == len(s):
            return int(started)
        total = 0 if started else go(pos + 1, used, False, False)   # still empty
        top = int(s[pos]) if tight else 9
        for d in range(0 if started else 1, top + 1):
            if not used >> d & 1:
                total += go(pos + 1, used | 1 << d, tight and d == top, True)
        return total

    return go(0, 0, True, False)`
  }],
  quiz: [
    ["Why does looping over masks from 0 upwards work?", ["Small masks are cheaper", "Adding a bit always gives a larger number", "It does not matter"], 1, "So every state is final before anything depends on it."],
    ["The shortest route through 12 cities. How large is the DP table?", ["12!", "2^12 × 12", "12²"], 1, "The set of visited cities, and the current one: about 49,000 states."],
    ["What does \"tight\" mean in digit DP?", ["The number is almost finished", "All digits so far equal those of the limit", "No digit repeats"], 1, "Only then is the next digit restricted by the limit."]
  ]
});

DR.lessons.push({
  id: 'binary-lifting', name: 'Binary lifting', min: 35, viz: ['lifting'],
  line: 'Remember where you land after 1, 2, 4, 8 steps, and a million steps take only twenty jumps.',
  idea: [
    "Suppose each node has exactly one next node, such as the parent in a tree. Finding the k-th ancestor step by step costs `k`. Instead, store `up[j][v]`: where you land after `2^j` steps from `v`.",
    "The table builds itself: `2^j` steps are two times `2^(j-1)` steps, so `up[j][v] = up[j-1][ up[j-1][v] ]`. Then write `k` in binary and make one jump for each set bit.",
    "The **lowest common ancestor** follows from it. First lift the deeper node to the same depth. If the nodes differ, lift both together with the largest jumps that still keep them **apart**. After that, their parents are the same node.",
    "Next to each jump you can store something about the path, such as its sum or its maximum. Then any path question takes `O(log n)`. The same doubling idea is behind sparse tables (minimum of a range in `O(1)`, without updates) and fast matrix power."
  ],
  cues: [
    "\"k-th ancestor\", with many queries",
    "\"Where are you after k steps\", with `k` up to 10^10 or more",
    "Many LCA or path queries on a fixed tree",
    "The fewest jumps to cover a distance, where greedy gives one best jump from each place"
  ],
  steps: [
    "Check that each state has exactly one next state.",
    "Choose the number of levels: `log2(max k) + 1`.",
    "Fill level 0, then every level from the one below.",
    "Answer queries by going through the bits of `k`."
  ],
  cost: [['Build', 'O(n log k)'], ['Jump k steps', 'O(log k)'], ['LCA', 'O(log n)'], ['Memory', 'O(n log k)']],
  traps: [
    "Jumping above the root. Let the root point to itself or use -1, and check for it.",
    "For the LCA, go from the largest jump to the smallest.",
    "Too few levels. With `k = 10^10` you need 34."
  ],
  code: [{
    name: 'k-th ancestor and LCA',
    note: 'parent[root] is -1. Parents have smaller indices than their children here.',
    py: String.raw`class Lifting:
    def __init__(self, parent):
        n = len(parent)
        self.depth = [0] * n
        for v in range(1, n):
            self.depth[v] = self.depth[parent[v]] + 1
        self.up = [parent[:]]
        while (1 << len(self.up)) < n:
            last = self.up[-1]
            self.up.append([-1 if p == -1 else last[p] for p in last])

    def kth(self, v, k):                         # -1 above the root
        j = 0
        while v != -1 and k:
            if j >= len(self.up):
                return -1
            if k & 1:
                v = self.up[j][v]
            k >>= 1
            j += 1
        return v

    def lca(self, a, b):
        if self.depth[a] < self.depth[b]:
            a, b = b, a
        a = self.kth(a, self.depth[a] - self.depth[b])   # same depth
        if a == b:
            return a
        for row in reversed(self.up):
            if row[a] != row[b]:
                a, b = row[a], row[b]
        return self.up[0][a]                     # one step below the meeting point`
  }],
  quiz: [
    ["How do you jump 13 steps?", ["13 jumps of 1", "Jumps of 8, 4 and 1", "Jumps of 10 and 3"], 1, "13 is 1101 in binary."],
    ["In the LCA search, when do you jump both nodes?", ["When their ancestors at that distance differ", "When they are equal", "Always"], 0, "If they are equal you may have jumped past the lowest common ancestor."],
    ["You need the minimum of any range, and nothing changes. What gives O(1) per query?", ["A sparse table", "A Fenwick tree", "Binary search"], 0, "Two overlapping blocks of length 2^j cover any range, and overlap does not matter for a minimum."]
  ]
});

DR.lessons.push({
  id: 'number-theory', name: 'Number theory and counting', min: 45, viz: ['fastPower', 'pascal'],
  line: 'Work with remainders all the way through, and turn division into multiplication by an inverse.',
  idea: [
    "Answers that are \"huge, so return them modulo `10^9 + 7`\" can be reduced after every addition, subtraction and multiplication. **Division is the exception**: multiply by the **modular inverse**. For a prime `p`, the inverse of `a` is `a^(p-2) mod p`.",
    "**Fast power** computes `a^n` in about `log n` steps: square the base, and multiply it in when the current bit of `n` is set. The same code works for matrices, which solves linear recurrences such as Fibonacci for `n` up to 10^18.",
    "**Choosing** `k` of `n` is `n! / (k! (n-k)!)`. Precompute factorials and inverse factorials once, and every binomial costs `O(1)`. Many counting problems are just binomials after the right translation: grid paths, dividing identical items into boxes.",
    "To count what satisfies **at least one** of several conditions, use inclusion and exclusion: add the singles, subtract the pairs, add the triples. For divisors and multiples, the sum `n/1 + n/2 + n/3 + …` is only about `n log n`, so looping over all multiples is affordable."
  ],
  cues: [
    "\"Return the answer modulo 10^9 + 7\"",
    "\"In how many ways\", with `n` up to 10^5 or more",
    "`n` up to 10^18 with a linear recurrence: matrix power",
    "gcd, divisors or multiples of many numbers"
  ],
  steps: [
    "Translate the task into standard pieces: choices, arrangements, distributions.",
    "Test the formula on small cases against brute force.",
    "Reduce after each multiplication. Python would stay correct without it, but huge numbers get slow.",
    "After a subtraction, add the modulus before you reduce."
  ],
  cost: [['Fast power', 'O(log n)'], ['Binomial after setup', 'O(1)'], ['Smallest prime factors', 'O(n log log n)'], ['Matrix power', 'O(k³ log n)']],
  traps: [
    "Dividing a reduced number directly gives nonsense. Use the inverse.",
    "Using `/` anywhere in modular code. It turns exact integers into rounded floats.",
    "Comparing two numbers after reduction. Their order is lost."
  ],
  code: [{
    name: 'Fast power, inverse, binomials',
    note: 'Set up once, then every C(n, k) takes three multiplications.',
    py: String.raw`MOD = 1_000_000_007

def mod_pow(a, n):                       # the built-in pow(a, n, MOD) does the same
    result, a = 1, a % MOD
    while n > 0:
        if n & 1:
            result = result * a % MOD    # this bit is set
        a = a * a % MOD                  # square
        n >>= 1
    return result

class Binomial:
    def __init__(self, n):
        self.fact = [1] * (n + 1)
        for i in range(1, n + 1):
            self.fact[i] = self.fact[i - 1] * i % MOD
        self.inv = [1] * (n + 1)
        self.inv[n] = mod_pow(self.fact[n], MOD - 2)
        for i in range(n, 0, -1):
            self.inv[i - 1] = self.inv[i] * i % MOD

    def choose(self, n, k):
        if k < 0 or k > n:
            return 0
        return self.fact[n] * self.inv[k] % MOD * self.inv[n - k] % MOD`
  }, {
    name: 'Factorise many numbers',
    note: 'Store the smallest prime factor of every number, then divide it out step by step.',
    py: String.raw`def smallest_factor(n):
    spf = list(range(n + 1))
    p = 2
    while p * p <= n:
        if spf[p] == p:                          # p is prime
            for k in range(p * p, n + 1, p):
                if spf[k] == k:
                    spf[k] = p
        p += 1
    return spf

def prime_factors(x, spf):                       # distinct primes
    out = []
    while x > 1:
        p = spf[x]
        out.append(p)
        while x % p == 0:
            x //= p
    return out`
  }],
  quiz: [
    ["How do you divide by a under a prime modulus p?", ["Use a normal division", "Multiply by a^(p-2)", "Subtract a repeatedly"], 1, "Fermat's little theorem: a^(p-1) is 1, so a^(p-2) is the inverse of a."],
    ["How many right and down paths lead across a grid with 3 steps right and 2 down?", ["6", "10", "32"], 1, "Choose which 2 of the 5 steps go down: C(5, 2) = 10."],
    ["How many numbers from 1 to 100 are divisible by 2 or 3?", ["83", "67", "50"], 1, "50 + 33 - 16 = 67. The multiples of 6 were counted twice."]
  ]
});
