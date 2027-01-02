/* Level 2 lessons, continued: the dynamic programming family, maths and design. */
DR.lessons.push({
  id: 'dp-1d', name: 'Dynamic programming, 1-D', min: 45, viz: ['robber'],
  line: 'Solve small versions first, write the answers down, and never solve the same thing twice.',
  idea: [
    "Dynamic programming is recursion with a notebook. It applies when a problem breaks into smaller versions of itself (**optimal substructure**) and those versions **repeat** (overlapping subproblems). Without repeats it is just divide and conquer.",
    "Everything starts with one sentence that defines the state: \"`best(i)` is the most money from the first `i` houses\". If you cannot finish that sentence, do not write code yet.",
    "Then ask about the **last decision**. At house `i` either you skip it, and the answer is `best(i-1)`, or you take it, and the answer is `best(i-2) + value`. Take the better one. That line is the whole algorithm.",
    "You can write it top down (recursion plus memo, closest to how you think) or bottom up (a loop that fills a table, faster and with no stack). If each answer needs only the last two, keep two variables and drop the table."
  ],
  cues: [
    "\"How many ways\", \"minimum cost\", \"maximum profit\", \"is it possible\"",
    "Each step offers a few choices, and choices affect later ones",
    "Greedy fails on a small example",
    "The brute-force recursion is called with the same arguments again and again"
  ],
  steps: [
    "**State**: what does `dp[i]` mean, in words?",
    "**Transition**: what was the last decision, and which smaller states does it need?",
    "**Base cases**: the smallest inputs, including zero.",
    "**Order**: make sure the needed states are computed first.",
    "**Answer**: which state is it, the last one or the best of all?"
  ],
  cost: [['General rule', 'states × work per state'], ['House Robber', 'O(n) time, O(1) space'], ['Word Break', 'O(n · longest word)']],
  traps: [
    "`dp[i]` meaning \"ending exactly at i\" is different from \"using the first i\". Mixing them breaks the answer.",
    "Counting problems often need `dp[0] = 1`: there is one way to do nothing.",
    "For maximum product, a negative number swaps the roles of largest and smallest."
  ],
  code: [{
    name: 'Take it or leave it',
    note: 'House Robber. Two variables replace the whole table.',
    py: String.raw`def rob(a):
    two = one = 0                        # best up to i-2, best up to i-1
    for x in a:
        two, one = one, max(one, two + x)   # skip this house, or take it
    return one`
  }, {
    name: 'Where did the last piece start?',
    note: 'Word Break. The same shape works for decoding and for cutting strings.',
    py: String.raw`def word_break(s, words):
    dictionary = set(words)
    longest = max(map(len, words), default=0)
    can = [True] + [False] * len(s)      # can[i]: the first i letters split
    for i in range(1, len(s) + 1):
        for j in range(max(0, i - longest), i):
            if can[j] and s[j:i] in dictionary:
                can[i] = True
                break
    return can[len(s)]`
  }],
  quiz: [
    ["What is the first thing to write in any DP?", ["The loops", "What dp[i] means, in words", "The base case"], 1, "Everything else follows from an exact definition of the state."],
    ["You have 1,000 states and each looks at 50 earlier ones. What is the cost?", ["About 1,050", "About 50,000", "About 2^50"], 1, "States times work per state."],
    ["When can a DP table be reduced to two variables?", ["When n is small", "When each state needs only the previous two", "When all values are positive"], 1, "Anything older will never be read again."]
  ]
});

DR.lessons.push({
  id: 'dp-grid', name: 'Grid DP', min: 30, viz: ['pathSum'],
  line: 'Each cell asks: from which neighbours could I have been reached?',
  idea: [
    "If you may only move right and down, every cell is entered from above or from the left. So its answer depends on just two finished cells, and filling the grid row by row always has them ready.",
    "The same picture covers many questions by changing one operation. **Add** the two for the number of paths. **Take the minimum** and add the cell's cost for the cheapest path. **Take the minimum of three** and add one for the largest square ending here.",
    "You only ever need the previous row, so one row of memory is enough. While moving right, `row[c]` still holds the value from above, and `row[c-1]` already holds the one from the left.",
    "Sometimes the forward direction needs too much information. In Dungeon Game you would have to know both your health and your lowest point. Going **backwards** from the goal, one number is enough. If the state feels crowded, try the other direction."
  ],
  cues: [
    "Movement limited to right and down, or always to the next row",
    "\"Number of paths\", \"minimum path cost\"",
    "\"Largest square\" in a grid",
    "Two people walking at once: put both positions in the state"
  ],
  steps: [
    "Define `dp[r][c]`: the best or the count **for reaching** this cell, or **from** it.",
    "List the cells that lead into it.",
    "Handle the first row and column, or add a border of neutral values.",
    "Reduce to one row once the version with the full table works."
  ],
  cost: [['Time', 'O(mn)'], ['Space', 'O(mn), or O(n) with one row'], ['Two walkers', 'O(m · n²)']],
  traps: [
    "Using 0 as the border in a minimum problem. Use infinity.",
    "If you can move in all four directions, the cells depend on each other in circles and plain DP fails. Use BFS or Dijkstra.",
    "Two separate greedy walks do not solve Cherry Pickup. Both must move together."
  ],
  code: [{
    name: 'Cheapest path with one row',
    note: 'row[c] is the value from above until you overwrite it.',
    py: String.raw`def min_path_sum(g):
    n = len(g[0])
    row = [0] + [float('inf')] * (n - 1)
    for cells in g:
        row[0] += cells[0]                           # only from above
        for c in range(1, n):
            row[c] = min(row[c], row[c - 1]) + cells[c]   # above or left
    return row[-1]`
  }, {
    name: 'Largest square',
    note: 'A square ending here is limited by the weakest of its three neighbours.',
    py: String.raw`def largest_square(g):                 # returns the side length
    n, best = len(g[0]), 0
    row = [0] * (n + 1)
    for cells in g:
        diagonal = 0
        for c in range(1, n + 1):
            above = row[c]
            row[c] = 1 + min(diagonal, above, row[c - 1]) if cells[c - 1] else 0
            diagonal = above
            best = max(best, row[c])
    return best`
  }],
  quiz: [
    ["In the one-row version, what does row[c] hold just before you update it?", ["The value from the left", "The value from above", "Zero"], 1, "It was written while processing the previous row."],
    ["Why does Dungeon Game run from the goal backwards?", ["It is faster", "Backwards, one number per cell is enough", "The grid is sorted"], 1, "Forwards you would need both the current health and the lowest health so far."],
    ["You may move in all four directions with different costs. Which method?", ["Grid DP row by row", "Dijkstra", "Prefix sums"], 1, "There is no order in which all neighbours are already final."]
  ]
});

DR.lessons.push({
  id: 'knapsack', name: 'Knapsack', min: 40, viz: ['subsetSum'],
  line: 'For each item: take it or leave it, with a limited budget.',
  idea: [
    "You have items and a capacity. Let `can[s]` say whether sum `s` is reachable with the items seen so far. A new item of size `w` adds one option: `s` is reachable if it already was, or if `s - w` was. That is **0/1 knapsack**.",
    "With a single array, the **loop direction** decides everything. Going from high sums to low, `can[s - w]` still belongs to the time before this item, so each item is used at most once. Going from low to high, it may already include the item, so it can be used **again and again** (unbounded knapsack).",
    "When counting, **loop order** decides what you count. Items outside and sums inside counts **combinations**, where 1 + 2 and 2 + 1 are the same. Sums outside and items inside counts **orderings**.",
    "Many problems are knapsacks in disguise. Splitting into two equal halves means reaching half the total. Assigning plus and minus signs means choosing which numbers get the plus."
  ],
  cues: [
    "\"Subset with sum\", \"split into two groups\"",
    "\"Fewest coins\", \"number of ways to make change\"",
    "Each item is used once or without limit, under a budget",
    "The sum or budget is small (up to about 10^5), even if there are many subsets"
  ],
  steps: [
    "Name the items, the capacity, and the value you track (possible, count, best).",
    "Used once: loop the capacity **downwards**. Unlimited: **upwards**.",
    "Set the start: `can[0] = True`, `ways[0] = 1`, or `best[0] = 0` and infinity elsewhere.",
    "Check parity or impossible targets before you start."
  ],
  cost: [['Time', 'O(items × capacity)'], ['Space', 'O(capacity)'], ['Two capacities', 'O(items × a × b)']],
  traps: [
    "Looping upwards in 0/1 knapsack silently uses items twice.",
    "Greedy coin change fails for coin sets such as 1, 3, 4.",
    "Running time depends on the **value** of the capacity. With sums up to 10^9 this approach is hopeless."
  ],
  code: [{
    name: '0/1: each item once',
    note: 'Can some numbers add up to the target? High to low.',
    py: String.raw`def subset_sum(items, target):
    can = [True] + [False] * target
    for w in items:
        for s in range(target, w - 1, -1):    # downwards: use w at most once
            can[s] = can[s] or can[s - w]
    return can[target]`
  }, {
    name: 'Unbounded: items can repeat',
    note: 'Fewest coins, and the number of combinations. Low to high.',
    py: String.raw`def fewest_coins(coins, amount):
    best = [0] + [amount + 1] * amount             # "infinity"
    for c in coins:
        for s in range(c, amount + 1):             # upwards: c may repeat
            best[s] = min(best[s], best[s - c] + 1)
    return -1 if best[amount] > amount else best[amount]

def count_ways(coins, amount):
    ways = [1] + [0] * amount
    for c in coins:
        for s in range(c, amount + 1):
            ways[s] += ways[s - c]
    return ways[amount]`
  }],
  quiz: [
    ["Why does 0/1 knapsack loop the capacity from high to low?", ["It is faster", "So each item is used at most once", "To avoid negative indices"], 1, "The smaller sums have not been updated with this item yet."],
    ["You want the number of ordered ways to reach a sum. Which loop goes outside?", ["The items", "The sums", "It makes no difference"], 1, "For every sum you then try each item as the last one."],
    ["Can {3, 5, 6, 8} be split into two equal halves?", ["Yes: 3 + 8 and 5 + 6", "No, the total is odd", "No, no subset reaches the half"], 0, "The total is 22, so one half must reach 11. 3 + 8 does."]
  ]
});

DR.lessons.push({
  id: 'dp-strings', name: 'DP on strings', min: 45, viz: ['lcs'],
  line: 'Compare prefixes: look only at the two last letters, and hand the rest to a smaller table cell.',
  idea: [
    "For two strings, let `dp[i][j]` be the answer for the first `i` letters of one and the first `j` of the other. Look at the last letter of each. If they match, both are settled and you go to `dp[i-1][j-1]`. If not, at least one of them is not used, so try dropping either.",
    "**Longest common subsequence** is the mother of this family. **Edit distance** has the same table with three choices on a mismatch: insert (left), delete (above), replace (diagonal). Once you see the three neighbours as three actions, you can derive most variations yourself.",
    "For **one** string, two shapes appear. `dp[i]` for the best subsequence **ending** at `i`, as in longest increasing subsequence. Or `dp[i][j]` for the piece from `i` to `j`, as in palindromes.",
    "Longest increasing subsequence has a beautiful `O(n log n)` version: keep, for each length, the **smallest possible last value**. That list is always sorted, so each new number finds its place with binary search."
  ],
  cues: [
    "Two strings and \"longest common\", \"minimum edits\", \"is a match\", \"how many ways\"",
    "\"Subsequence\": letters can be skipped but order stays",
    "Palindromes by deleting or inserting: compare with the reverse",
    "Limits near 1,000 to 5,000 for each string: an `n × m` table fits"
  ],
  steps: [
    "Let the table have one extra row and column for the empty prefix. That is where the base cases live.",
    "Write two cases: last letters equal, last letters different.",
    "Name what each neighbour means as an action.",
    "To rebuild the actual string, walk back from the last corner."
  ],
  cost: [['LCS, edit distance', 'O(nm)'], ['Space', 'O(min(n, m)) for the length only'], ['LIS', 'O(n log n)']],
  traps: [
    "Letter `i` of the string is at index `i - 1` when the table has an extra row.",
    "Substring means contiguous, subsequence does not. The recurrences are different.",
    "In LIS, use lower bound for strictly increasing, upper bound if equal values are allowed."
  ],
  code: [{
    name: 'Longest common subsequence',
    note: 'Match: step diagonally. Otherwise the better of dropping one letter.',
    py: String.raw`def lcs(a, b):
    n, m = len(a), len(b)
    dp = [[0] * (m + 1) for _ in range(n + 1)]
    for i in range(1, n + 1):
        for j in range(1, m + 1):
            if a[i - 1] == b[j - 1]:
                dp[i][j] = dp[i - 1][j - 1] + 1
            else:
                dp[i][j] = max(dp[i - 1][j], dp[i][j - 1])
    return dp[n][m]`
  }, {
    name: 'Longest increasing subsequence, fast',
    note: 'tails[k] is the smallest value that can end a rising sequence of length k + 1.',
    py: String.raw`from bisect import bisect_left

def length_of_lis(a):
    tails = []
    for x in a:
        at = bisect_left(tails, x)
        if at == len(tails):
            tails.append(x)                          # longer than ever
        else:
            tails[at] = x                            # a better ending
    return len(tails)`
  }],
  quiz: [
    ["In edit distance, what does the diagonal neighbour stand for on a mismatch?", ["Insert", "Delete", "Replace"], 2, "Both last letters are settled by changing one into the other."],
    ["Is \"ace\" a subsequence of \"abcde\"? A substring?", ["Both", "Subsequence only", "Substring only"], 1, "The letters appear in order, but not next to each other."],
    ["After 3, 5, 6 the next number is 4. What happens to tails?", ["It becomes 3, 4, 6", "It becomes 3, 5, 6, 4", "Nothing changes"], 0, "4 replaces 5: a length-2 sequence can now end on a smaller value. The length stays 3."]
  ]
});

DR.lessons.push({
  id: 'math', name: 'Interview maths', min: 30, viz: ['sieve'],
  line: 'A handful of facts about divisors, primes and chance covers almost every maths question you will meet.',
  idea: [
    "**Greatest common divisor.** Euclid's rule: `gcd(a, b) = gcd(b, a % b)`, ending when `b` is 0. It takes about `log` steps. The least common multiple is `a * b // gcd(a, b)`. Python has both ready: `math.gcd` and `math.lcm`.",
    "**Primes.** To test one number, try divisors up to its square root, since divisors come in pairs. To get all primes up to `n`, use the sieve: start with everything marked prime, and cross out the multiples of each prime. That costs `n log log n`, which is almost linear.",
    "**Digits.** `x % 10` reads the last digit and `x // 10` removes it, and `divmod(x, 10)` gives you both. With that you can reverse, sum or compare numbers without strings.",
    "**Randomness.** Fisher-Yates shuffles fairly: for each position choose a random partner from the part that is not fixed yet. Reservoir sampling picks a fair winner from a stream of unknown length: keep the i-th item with probability `1/i`."
  ],
  cues: [
    "\"Repeats\", \"cycles meet\", \"tiles\": gcd or lcm",
    "\"Count primes\", many factorisations: sieve",
    "A huge `n` with a simple rule: look for a formula or a pattern in small cases",
    "\"Equal probability\": Fisher-Yates, reservoir, or rejection sampling"
  ],
  steps: [
    "Compute the answers for `n` = 1 to 10 by hand and look for a pattern.",
    "Python never overflows, but some tasks ask for 32-bit behaviour. Then check the limits yourself.",
    "Treat zero, negative numbers and the smallest integer as separate cases."
  ],
  cost: [['gcd', 'O(log n)'], ['Prime test by trial', 'O(√n)'], ['Sieve up to n', 'O(n log log n)'], ['Shuffle', 'O(n)']],
  traps: [
    "`-7 // 2` is `-4` and `-7 % 3` is `2`: Python rounds down, not towards zero. When a task wants truncation, use `int(a / b)` for small numbers.",
    "In the sieve, start crossing out at `p * p`. Smaller multiples are already gone.",
    "Comparing slopes as floating point numbers. Reduce the fraction with gcd and compare integers."
  ],
  code: [{
    name: 'gcd and the sieve',
    note: 'Both are short enough to know by heart.',
    py: String.raw`def gcd_of(a, b):
    while b:
        a, b = b, a % b
    return a

def sieve(n):                            # prime[i] for 0 <= i <= n
    prime = [False, False] + [True] * (n - 1)
    p = 2
    while p * p <= n:
        if prime[p]:
            for k in range(p * p, n + 1, p):
                prime[k] = False
        p += 1
    return prime`
  }, {
    name: 'Fair shuffle',
    note: 'Choosing from the unfixed part, not from the whole array, is what makes it fair.',
    py: String.raw`import random

def shuffle_all(a):
    for i in range(len(a) - 1, 0, -1):
        j = random.randint(0, i)          # a partner from 0..i
        a[i], a[j] = a[j], a[i]`
  }],
  quiz: [
    ["Why is it enough to test divisors up to the square root?", ["Larger divisors do not exist", "Every larger divisor has a smaller partner", "It is an approximation"], 1, "If d divides n, so does n / d, and one of the two is at most √n."],
    ["What is gcd(48, 18)?", ["6", "9", "3"], 0, "48 % 18 = 12, 18 % 12 = 6, 12 % 6 = 0."],
    ["A stream has unknown length. How do you pick one item fairly?", ["Take the first", "Keep the i-th item with probability 1/i", "Keep each item with probability 1/2"], 1, "Then every item survives with the same final probability of 1/n."]
  ]
});

DR.lessons.push({
  id: 'design', name: 'Design a data structure', min: 40, viz: ['lru'],
  line: 'Combine two simple structures so that each covers what the other is bad at.',
  idea: [
    "These questions give you a list of operations and a required speed. No single structure manages everything, so you pair them. A hash map finds things at once but has no order. A linked list keeps order and moves items cheaply but cannot find anything. Together they make an **LRU cache**.",
    "Work from the requirement backwards. \"Random element in `O(1)`\" needs an array. \"Delete in `O(1)`\" fights with arrays, unless you swap the item with the last one first. For that you must know its index, so add a map.",
    "For \"latest value at or before time t\", keep a sorted list per key and use binary search. For \"most frequent, then most recent\", keep one list per frequency.",
    "In an interview, say your invariant out loud: \"the map always points to the node in the list, and the front of the list is the most recent\". Then every method is just: do the job, restore the invariant."
  ],
  cues: [
    "\"Implement a class with these methods, each in O(1)\"",
    "Eviction rules: least recently or least frequently used",
    "Versions, snapshots or timestamps",
    "\"getRandom\" together with delete"
  ],
  steps: [
    "Write a small table: operation, required cost, structure that gives it.",
    "Find the operation that no single structure covers. That is the heart of the problem.",
    "State the invariant that links the structures.",
    "Update **all** structures in every method, including the edge case where one becomes empty."
  ],
  cost: [['LRU get and put', 'O(1)'], ['Insert, delete, getRandom', 'O(1) average'], ['Time-based lookup', 'O(log n)']],
  traps: [
    "On eviction, remove the key from the map too. So store the key in the list node.",
    "Updating an existing key also counts as using it.",
    "`OrderedDict` or a plain `dict` solves LRU in a few lines, but interviewers often ask for the linked list behind it. Practise both, with sentinel nodes at each end."
  ],
  code: [{
    name: 'LRU cache',
    note: 'The front is the most recent, the back is evicted. Know this one cold.',
    py: String.raw`from collections import OrderedDict

class LRUCache:
    def __init__(self, capacity):
        self.cap = capacity
        self.items = OrderedDict()                               # end = most recent

    def get(self, key):
        if key not in self.items:
            return -1
        self.items.move_to_end(key)
        return self.items[key]

    def put(self, key, value):
        if key in self.items:
            self.items.move_to_end(key)
        self.items[key] = value
        if len(self.items) > self.cap:
            self.items.popitem(last=False)                       # evict the oldest`
  }, {
    name: 'Insert, delete, getRandom',
    note: 'To delete in O(1), move the last element into the gap.',
    py: String.raw`import random

class RandomSet:
    def __init__(self):
        self.items, self.at = [], {}     # at: value -> index

    def insert(self, x):
        if x in self.at:
            return False
        self.at[x] = len(self.items)
        self.items.append(x)
        return True

    def remove(self, x):
        if x not in self.at:
            return False
        i, last = self.at[x], self.items[-1]
        self.items[i] = last             # fill the gap
        self.at[last] = i
        self.items.pop()
        del self.at[x]
        return True

    def get_random(self):
        return random.choice(self.items)`
  }],
  quiz: [
    ["Why does the LRU list node store the key as well as the value?", ["For printing", "So the map entry can be removed on eviction", "To keep the list sorted"], 1, "You reach the oldest node through the list, and then need its key to clean up the map."],
    ["How do you delete from the middle of an array in O(1), if order does not matter?", ["Shift the rest left", "Overwrite it with the last element and drop the last", "Mark it as deleted"], 1, "Only one element moves."],
    ["\"Value at or before time t\" with rising timestamps. What fits?", ["A list per key with binary search", "A heap per key", "One global sorted list"], 0, "The list is sorted without extra work, so the lookup is O(log n)."]
  ]
});
