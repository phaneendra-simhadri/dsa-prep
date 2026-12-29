/* The way to each idea, continued. The fields are explained in js/depth-1.js. */
(function (DR) {
  'use strict';
  Object.assign(DR.depth = DR.depth || {}, {
    'knapsack': {
      ask: "Can you pick some of the numbers `3, 5, 7` so that they add up to exactly 12?",
      py: `def can_reach_slow(nums, target, i=0):
    if target == 0:
        return True
    if target < 0 or i == len(nums):
        return False
    take = can_reach_slow(nums, target - nums[i], i + 1)
    leave = can_reach_slow(nums, target, i + 1)
    return take or leave`,
      run: 'can_reach_slow([3, 5, 7], 12), can_reach_slow([3, 5, 7], 11)', out: '(True, False)', cost: 'O(2^n)', fast: 'O(n * target)',
      waste: "Different choices lead to the same place. Whether you took 1 and 4 or 2 and 3, five is gone, and the same numbers are still to come. What you took no longer matters, only how much is left. Still each case is worked out from the beginning.",
      turn: "So the state is small: how many numbers are decided, and which sums can be reached. Keep a list `can[s]`. A new number `w` makes `s` reachable if `s - w` was reachable before. Go through the sums from high to low, so that the number is not used twice.",
      why: "With the first `i` numbers, a sum `s` can be reached either without number `i`, or with it, and then `s - w` must have been reachable with the numbers before. Going from high to low, `can[s - w]` is still the old value when you read it. Going from low to high it could already contain `w`, and that means unlimited copies.",
      talk: [
        ["Is that polynomial?", "Only in the value of the target, not in the length of the input. If the target is 10^12, the table is far too big. This is called pseudo-polynomial. With few numbers and huge values I would split them into two halves and combine the sums of both."],
        ["When you count ways to pay an amount, why does the loop order matter?", "Coins outside, sums inside: each combination is built in the order of the coins, so 1 + 2 is counted once. Sums outside, coins inside: any coin can come last, so 1 + 2 and 2 + 1 both count."],
        ["What does splitting into two equal halves have to do with this?", "Each half adds up to half of the total. So the question is whether that sum can be reached. If the total is odd, the answer is no at once."]
      ]
    },
    'dp-strings': {
      ask: "What is the longest sequence of letters that appears in both words in the same order? Gaps are allowed. For `abcde` and `ace` it is `ace`.",
      py: `def lcs_slow(a, b):
    if not a or not b:
        return 0
    if a[-1] == b[-1]:
        return lcs_slow(a[:-1], b[:-1]) + 1
    return max(lcs_slow(a[:-1], b), lcs_slow(a, b[:-1]))`,
      run: "lcs_slow('abcde', 'ace')", out: '3', cost: 'exponential', fast: 'O(mn)',
      waste: "Dropping a letter from the first word and then one from the second leaves the same two words as the other way round. Two words of 20 letters have only 441 pairs of beginnings, but if no letters match, this code makes more than a hundred billion calls.",
      turn: "Each call only asks about the first `i` letters of one word and the first `j` of the other. So make a table with one cell for each pair. Same last letter: one more than the cell diagonally above. Otherwise: the better one of the cell above and the cell to the left.",
      why: "If the last letters are equal, some best solution uses both: one that does not can swap its last pair for this one without getting shorter. If they differ, at least one of them is not used, so dropping that one loses nothing. There is no third case.",
      talk: [
        ["How do you get edit distance from this?", "Same table, other question: the fewest changes that make the words equal. Equal letters cost nothing and go diagonally. Otherwise one plus the best of three neighbours: left is insert, above is delete, diagonal is replace. The borders are 0, 1, 2, … because an empty word needs that many letters."],
        ["Can you save memory?", "Each row needs only the one before, so two rows are enough: `O(min(m, n))`. If I have to return the letters themselves, I keep the full table."],
        ["Can the longest increasing subsequence be faster than O(n²)?", "Yes, `O(n log n)`. For each length I keep the smallest possible last value. This list is sorted, so each new number finds its place with binary search. The length of the list is the answer, but the list itself is not always a real subsequence."]
      ]
    },
    'math': {
      ask: "Which numbers up to 20 are prime? Now do the same up to ten million.",
      py: `def primes_slow(n):
    out = []
    for x in range(2, n + 1):
        if all(x % d for d in range(2, x)):
            out.append(x)
    return out`,
      run: 'primes_slow(20)', out: '[2, 3, 5, 7, 11, 13, 17, 19]', cost: 'O(n^2)', fast: 'O(n log log n)',
      waste: "A prime is divided by every smaller number. But if 2 does not divide it, 4, 6 and 8 cannot either. And divisors come in pairs, so above the square root nothing new is found.",
      turn: "Do not ask each number for its divisors. Let each prime cross out its multiples. The first number that is not crossed out must be prime. Cross out its multiples, starting at its square, and go on to the next one. What is left at the end are the primes.",
      why: "A number that is not prime has a prime divisor that is at most its square root, so that prime crosses it out. A prime is never crossed out, because it is no multiple of a smaller one. And starting at `p * p` is enough: a smaller multiple `k * p` with `k < p` was already crossed out by a prime that divides `k`.",
      talk: [
        ["Why does Euclid's algorithm for the gcd work?", "Everything that divides `a` and `b` also divides the remainder `a % b`, and the other way round. So the numbers get smaller and their common divisors stay the same. After two steps the larger number is at most half as big, so it takes `O(log n)` steps."],
        ["How do you test one large number for being prime?", "Trial division up to the square root, skipping the even numbers. For numbers with hundreds of digits I would use a random test such as Miller-Rabin."],
        ["How do you compare two fractions without rounding errors?", "I multiply crosswise: `a / b < c / d` becomes `a * d < c * b` for positive denominators. To store fractions as keys, I divide both parts by their gcd and use the pair."]
      ]
    },
    'design': {
      ask: "A cache with room for two entries. When it is full and a new entry comes, the one that was not used for the longest time has to go.",
      py: `class SlowCache:
    def __init__(self, capacity):
        self.capacity = capacity
        self.items = []                  # [key, value], last used at the end

    def get(self, key):
        for i, (k, value) in enumerate(self.items):
            if k == key:
                self.items.append(self.items.pop(i))
                return value
        return -1

    def put(self, key, value):
        self.items = [p for p in self.items if p[0] != key]
        if len(self.items) == self.capacity:
            self.items.pop(0)
        self.items.append([key, value])`,
      run: "c = SlowCache(2)\nc.put(1, 'a')\nc.put(2, 'b')\nc.get(1)\nc.put(3, 'c')\nc.get(1), c.get(2), c.get(3)", out: "('a', -1, 'c')", cost: 'O(n) for each call', fast: 'O(1) for each call',
      waste: "The list keeps the order well. But to find a key you read through it, and taking something out of the middle moves everything behind it.",
      turn: "Each structure is good at one half. A dictionary finds a key at once. A linked list moves an entry to its end at once, if you already hold the node. So let the dictionary store the nodes of the list. In Python, `OrderedDict` is this pair, ready made.",
      why: "Two sentences are true after each call: the dictionary knows exactly the entries that are in the list, and the list is ordered by last use. `get` moves its entry to the newest end. `put` adds there and removes at the other end. Both keep the two sentences true, so the entry at the old end is always the right one to remove.",
      talk: [
        ["Why does the list have to be doubly linked?", "To take a node out I need the one before it and the one after it. With single links I would have to search for the one before, `O(n)`."],
        ["How would you remove the least frequently used entry instead?", "One ordered list for each number of uses, and a variable with the smallest number. A use moves the key from list `f` to list `f + 1`. The one to remove is the oldest in the list with the smallest number. All of that is `O(1)`."],
        ["Several threads use the cache at once. What can go wrong?", "Two of them can change the links at the same moment and break the list. The simplest fix is one lock around each call. For more speed I split the cache into parts by the hash of the key, each with its own lock."]
      ]
    },
    'tries': {
      ask: "Thousands of words are stored. Does any of them start with `app`? The answer should be there while somebody is typing.",
      py: `class WordList:
    def __init__(self):
        self.words = []

    def insert(self, word):
        self.words.append(word)

    def search(self, word):
        return word in self.words

    def starts_with(self, prefix):
        return any(w.startswith(prefix) for w in self.words)`,
      run: "t = WordList()\nt.insert('apple')\nt.search('apple'), t.search('app'), t.starts_with('app')", out: '(True, False, True)', cost: 'O(n * L) for each question', fast: 'O(L) for each question',
      waste: "Each question compares with every word. Thousands of words begin with the same letters, and you check those letters again for each of them.",
      turn: "Store common beginnings only once. Make a tree with one letter for each step: `apple` and `apply` share four steps and then split. A question walks down along its own letters and does not care how many other words there are.",
      why: "Each node stands for exactly one beginning: the letters on the way to it. The node exists exactly when some stored word starts like that. A mark on the node says whether a word also ends there. That is why `app` can be found as a beginning without being a word.",
      talk: [
        ["Why not a set with all beginnings of all words?", "It works, with `O(L)` for each lookup. But a word with `L` letters then needs `L` strings, so much more memory. And a trie can do more: go on letter by letter, stop early, and list everything below a node."],
        ["How much memory does a trie need?", "At most one node for each letter of all words together. With a dictionary in each node I pay only for the children that exist. An array of 26 is faster but wastes space."],
        ["How do you search with a wildcard, such as `a.p`?", "For a letter I go to one child. For the dot I try all children, with recursion. The worst case is a pattern of dots only, which visits the whole trie down to that depth."]
      ]
    },
    'union-find': {
      ask: "Friendships arrive one at a time. After each one: how many separate groups are there?",
      py: `def groups_after_each(n, pairs):
    label = list(range(n))
    out = []
    for a, b in pairs:
        old, new = label[a], label[b]
        label = [new if x == old else x for x in label]
        out.append(len(set(label)))
    return out`,
      run: 'groups_after_each(4, [[0, 1], [2, 3], [1, 0]])', out: '[3, 2, 2]', cost: 'O(n) for each pair', fast: 'almost O(1) for each pair',
      waste: "To join two groups, everybody is asked for their label, also the ones who have nothing to do with it.",
      turn: "Do not change every member, only the leader. Each element points to someone in its group, and the leader points to itself. To join two groups, let one leader point to the other: one change. To find the leader, follow the arrows, and shorten the way for the next time.",
      why: "Two elements are in the same group exactly when their arrows end at the same leader, and letting one leader point to another keeps that true. The ways stay short: if the smaller group always hangs below the larger one, an element moves one step away from its leader only when its group at least doubles. That can happen `log n` times at most.",
      talk: [
        ["Why not run a DFS after each new edge?", "A DFS costs `O(n + e)` every time, which becomes quadratic. Union-find handles all edges in almost linear time. But if all edges are known from the start and I ask only once, DFS is just as good."],
        ["What does one operation cost exactly?", "With both tricks `O(α(n))` amortised. α is the inverse Ackermann function, which is below 5 for any input that could exist. With only one of the tricks it is `O(log n)`."],
        ["How do you remove an edge?", "Union-find cannot take a join back once the ways are shortened. If I know all events in advance, I go through them backwards: removing becomes adding."]
      ]
    },
    'shortest-paths': {
      ask: "One-way roads of different lengths. How far is it from place 0 to every other place?",
      py: `def distances_slow(n, roads, start):
    dist = [float('inf')] * n
    dist[start] = 0
    changed = True
    while changed:
        changed = False
        for a, b, w in roads:
            if dist[a] + w < dist[b]:
                dist[b] = dist[a] + w
                changed = True
    return dist`,
      run: 'distances_slow(4, [[0, 1, 4], [0, 2, 1], [2, 1, 2], [1, 3, 5]], 0)', out: '[0, 3, 1, 8]', cost: 'O(n * e)', fast: 'O(e log n)',
      waste: "It goes through all roads again and again until nothing changes. In most rounds only a few places got better, and all roads that start somewhere else are looked at for nothing.",
      turn: "Finish the places in the order of their distance. The nearest open place is final: every other way to it would first go through a place that is at least as far away. So take it, improve its neighbours, and never touch it again. A min-heap hands you the nearest one.",
      why: "Suppose there were a shorter way to the nearest open place `x`. It leaves the finished part somewhere and enters an open place `y`. Lengths are never negative, so `y` would have to be nearer than `x`. But `x` was the nearest. So there is no such way. With negative lengths this argument breaks, and so does the algorithm.",
      talk: [
        ["Why does Dijkstra fail with negative lengths?", "A place is finished when it is the nearest one. A negative road that is found later could make it nearer, but it is never opened again. Then I use Bellman-Ford: `n - 1` rounds over all edges, `O(n * e)`. If one more round still improves something, there is a negative cycle."],
        ["The heap still contains old entries. Is that a problem?", "No. If I take one out and its distance is larger than the one I know, I skip it. The heap can hold up to `e` entries, but `log e` is at most `2 log n`, so the cost stays `O(e log n)`."],
        ["What if only k stops are allowed?", "The shortest way may use too many stops, so one distance for each place is not enough. I run `k + 1` rounds of Bellman-Ford, each from a copy of the round before. Or I use Dijkstra on pairs of place and stops used."]
      ]
    },
    'dp-states': {
      ask: "Stock prices by day: `[1, 2, 3, 0, 2]`. Buy and sell as often as you like, but after selling you must wait one day. What is the best profit?",
      py: `def profit_slow(prices, day=0, holding=False):
    if day >= len(prices):
        return 0
    wait = profit_slow(prices, day + 1, holding)
    if holding:
        sell = prices[day] + profit_slow(prices, day + 2, False)
        return max(wait, sell)
    buy = profit_slow(prices, day + 1, True) - prices[day]
    return max(wait, buy)`,
      run: 'profit_slow([1, 2, 3, 0, 2])', out: '3', cost: 'O(2^n)', fast: 'O(n) time, O(1) memory',
      waste: "The past can contain many different trades. But for the days that are left only two things matter: which day it is, and whether you hold a stock. That is `2n` different questions, asked again and again.",
      turn: "Give each situation a name and one variable with its best result so far: holding, just sold, free. For each day, ask where you can come from. You hold now because you held yesterday, or because you bought today from “free”. That is one line for each situation.",
      why: "Each plan is in exactly one situation on each evening. What it may do tomorrow depends only on that, not on how it got there. So of all plans in the same situation, only the best can be the beginning of a best plan. All others can be forgotten.",
      talk: [
        ["How do you find the right states?", "I ask: what must I know about the past to decide what is allowed tomorrow? Here: do I hold a stock, and did I sell today? Everything else is already in the profit."],
        ["What if at most k trades are allowed?", "I add the number of trades to the state: `hold[j]` and `free[j]` for `j` up to `k`. That is `O(n * k)`. If `k` is at least `n / 2`, the limit means nothing, and I can simply add up all rises."],
        ["Why must you be careful with the order of the updates?", "All new values must come from yesterday's. If I change “free” first and then use it for “holding”, I sell and buy on the same day. One tuple assignment in Python updates all of them at once."]
      ]
    }
  });
})(globalThis.DR = globalThis.DR || {});
