/* The way to each idea, last part. The fields are explained in js/depth-1.js. */
(function (DR) {
  'use strict';
  Object.assign(DR.depth = DR.depth || {}, {
    'dp-intervals': {
      ask: "A stick of length 7 has to be cut at 1, 3, 4 and 5. Each cut costs the length of the piece that you cut. Which order is the cheapest?",
      py: `def cuts_slow(left, right, cuts):
    inside = [c for c in cuts if left < c < right]
    if not inside:
        return 0
    return right - left + min(cuts_slow(left, c, cuts) + cuts_slow(c, right, cuts)
                              for c in inside)`,
      run: 'cuts_slow(0, 7, [1, 3, 4, 5])', out: '16', cost: 'O(3^n)', fast: 'O(n^3)',
      waste: "The piece from 1 to 5 appears after many different orders of the other cuts, and each time its best order is worked out again. With 4 cuts there are only 15 possible pieces.",
      turn: "Keep one answer for each piece: the cheapest way to make all cuts inside it. Its first cut splits it into two smaller pieces. So work from short pieces to long ones, and both halves are always ready. For each piece, try each cut as the first one.",
      why: "Some cut is the first one in this piece. It costs the length of the piece, whichever it is. After it the two halves have nothing to do with each other, so each can be solved on its own. Trying every cut as the first one covers all orders.",
      talk: [
        ["Why do you fill the table by length?", "The answer for a piece needs only shorter pieces inside it, so all short ones must be finished first. Moving the left end from high to low works as well."],
        ["In Burst Balloons you fix the last balloon, not the first. Why?", "If I burst one first, its neighbours become neighbours of each other, and the two sides depend on each other. If it is the last one in its range, everything else there is gone, only the two borders are left, and the two sides are independent."],
        ["What if n is 5,000?", "Then `n³` is 125 billion, far too much. I would look for a rule about the best split. For cutting sticks it only moves in one direction when the piece grows, and trying only the splits in between gives `O(n²)`. That is known as Knuth's trick."]
      ]
    },
    'dp-trees': {
      ask: "Houses that form a tree. If you take from one house, you may not take from the houses directly connected to it. What is the most you can get?",
      py: `def rob_tree_slow(money, edges):
    best = 0
    for mask in range(2 ** len(money)):
        if all(not (mask >> a & 1 and mask >> b & 1) for a, b in edges):
            best = max(best, sum(m for i, m in enumerate(money) if mask >> i & 1))
    return best`,
      run: 'rob_tree_slow([3, 4, 5, 1, 3], [[0, 1], [0, 2], [1, 3], [1, 4]])', out: '9', cost: 'O(n * 2^n)', fast: 'O(n)',
      waste: "It tries every selection of all houses together. But as soon as you know whether the house in the middle is taken, what happens on its left has nothing to do with what happens on its right.",
      turn: "Ask each subtree for two numbers: the most you can get if its top house is taken, and if it is not. Your own two numbers follow from those of your children. Taken: no child is taken. Not taken: the better one of both for each child.",
      why: "The only connection between a subtree and the rest of the tree is its top node. So all that the rest has to know is whether that node is taken and what the best result is in each case. The walk goes from the leaves up, so the numbers of the children are always finished first.",
      talk: [
        ["Why is one number for each node not enough?", "If I only know the best result of a child, I do not know whether the child was taken. Then I cannot say whether I may take its parent. The state must contain everything that the parent needs."],
        ["The tree is given as a list of edges. How do you walk it?", "I build a list of neighbours, start anywhere and pass the parent along, so that I never go back up. For deep trees I write down the visiting order with a loop and go through it backwards."],
        ["You need the answer with every node as the root. Do you start n times?", "No, that would be `O(n²)`. One walk from the leaves up gives the answer for one root. A second walk from the top down moves the root from a node to its child and corrects the numbers in `O(1)`. This is called rerooting."]
      ]
    },
    'game-theory': {
      ask: "A pile of 8 stones. Two players take 1, 2 or 3 in turn, and whoever takes the last one wins. Can the first player always win?",
      py: `def wins_slow(stones, moves):
    for m in moves:
        if m <= stones and not wins_slow(stones - m, moves):
            return True
    return False`,
      run: '[wins_slow(n, [1, 2, 3]) for n in range(9)]', out: '[False, True, True, True, False, True, True, True, False]', cost: 'exponential', fast: 'O(n * moves)',
      waste: "The game has only 9 different situations: the number of stones that are left. But many orders of moves lead to the same number, and each time the rest of the game is played again.",
      turn: "Decide the small piles first and write them down. With 0 stones you have lost, because the other player took the last one. A larger pile is won if one move leads to a pile that is lost for the other player. Go up from 0 and look.",
      why: "If one move leads to a lost position, you make that move, and the other player has a problem. If all moves lead to won positions, you can do nothing. The pile gets smaller with each move, so every position depends only on smaller ones, and going up from 0 is correct. No player can do better, because all moves of both are considered.",
      talk: [
        ["Is there a formula?", "With moves 1 to 3 the lost piles are the multiples of 4: whatever the other player takes, I fill it up to 4. I see that by printing the table for small piles, and then I prove it with this sentence."],
        ["There are scores instead of just winning. How do you handle two players?", "I store the difference, my points minus theirs, for the player whose turn it is: `diff = max(gain - diff(next))`. The minus turns the other player's best result into mine, so one function is enough."],
        ["What if there are several piles at once?", "If the piles are independent and the last move wins, each pile gets a number, its Grundy value. I XOR all of them, and zero means lost. If any number of stones may be taken, that value is the size of the pile."]
      ]
    },
    'spanning-trees': {
      ask: "Four houses and a price for each possible cable. What is the cheapest way to connect all of them, directly or through others?",
      py: `from itertools import combinations

def spanning_slow(n, cables):
    best = float('inf')
    for pick in combinations(cables, n - 1):
        group = list(range(n))
        for a, b, w in pick:
            old, new = group[a], group[b]
            group = [new if g == old else g for g in group]
        if len(set(group)) == 1:
            best = min(best, sum(w for a, b, w in pick))
    return best`,
      run: 'spanning_slow(4, [(0, 1, 1), (1, 2, 4), (0, 2, 3), (2, 3, 2)])', out: '6', cost: 'exponential', fast: 'O(e log e)',
      waste: "It tries every selection of `n - 1` cables. Most of them make no sense: they leave a house alone, or they pay for a circle.",
      turn: "Build it up from the cheapest cable. Take it, unless both ends are already connected, because then it would only close a circle. Whether two ends are connected is exactly what union-find answers at once.",
      why: "Look at the moment when a cable is taken. It joins two groups that had no connection, and it is the cheapest one that leaves its group. Every finished network must leave that group somehow. If it uses another cable for that, swap the two: everything is still connected, and it is not more expensive. So taking it was no mistake.",
      talk: [
        ["Kruskal or Prim?", "Kruskal when there are few edges, or when they are already sorted. Prim when almost every pair is connected: with a simple array it costs `O(n²)`, without sorting all those edges."],
        ["Does the cheapest network also give the shortest ways?", "No. It makes the total cheap, not the way between two places. For shortest ways I need Dijkstra, and the result can be a different tree."],
        ["What is a bridge, and how do you find it?", "An edge without which the graph falls apart, so it is in every spanning tree. One DFS finds them all: the edge from `u` down to `v` is a bridge if nothing at or below `v` has another edge back to `u` or higher."]
      ]
    },
    'string-matching': {
      ask: "At which positions does `abab` appear in `ababab`? The places may overlap.",
      py: `def find_slow(text, pattern):
    m = len(pattern)
    out = []
    for i in range(len(text) - m + 1):
        k = 0
        while k < m and text[i + k] == pattern[k]:
            k += 1
        if k == m:
            out.append(i)
    return out`,
      run: "find_slow('ababab', 'abab')", out: '[0, 2]', cost: 'O(n * m)', fast: 'O(n + m)',
      waste: "After four matching letters it moves one place and reads them again. But you already know these letters: they are the pattern itself. With a text of only `a` and the pattern `aaab`, every place costs the full length.",
      turn: "Ask one question in advance: if the first `k` letters fit and the next one does not, how many of them are still useful? It is the longest end of that part which is also a beginning of the pattern. So the text never goes back, only the pattern slides forward.",
      why: "A later start can only work if the letters that were read there fit the beginning of the pattern. So an end of the matched part must be a beginning of the pattern. The table names the longest one, so no possible start is skipped. And the number of matched letters grows by at most one for each letter of the text, so it cannot shrink more than `n` times in total.",
      talk: [
        ["What does the table tell you about the pattern itself?", "Its last value `b` is the length of the longest beginning that is also an end. So `n - b` is the shortest period. If `b` is not 0 and `n - b` divides `n`, the word is one piece repeated, as in `abcabc`."],
        ["What can go wrong with a rolling hash?", "Two different blocks can have the same hash. So I compare the letters when the hashes are equal, or I use two hashes. With a fixed base somebody can build bad inputs, so I pick the base at random."],
        ["What would you use in real code?", "`pattern in text` or `text.find`. They are written in C and fast. I write KMP when I need the table itself, or when the text is a stream and I cannot go back."]
      ]
    },
    'range-queries': {
      ask: "The numbers in a list keep changing, and in between comes the question: what is the sum from here to there?",
      py: `class PlainSums:
    def __init__(self, n):
        self.a = [0] * n

    def add(self, i, x):
        self.a[i] += x

    def range(self, l, r):
        return sum(self.a[l:r + 1])`,
      run: 'p = PlainSums(5)\nfor i, x in enumerate([3, 1, 4, 1, 5]):\n    p.add(i, x)\np.range(1, 3)', out: '6', cost: 'O(1) to change, O(n) to ask', fast: 'O(log n) for both',
      waste: "Changing is fast, but each sum adds up everything again. With prefix sums it is the other way round: the question is fast, and each change rewrites all later sums. With 100,000 of both, either way makes billions of steps.",
      turn: "Store the sums of blocks with different lengths: 1, 2, 4, 8 and so on. A question is put together from a few blocks, and a change touches only the few blocks that contain the place. The binary form of the position says which ones.",
      why: "Write the length of a prefix in binary, for example 13 = 8 + 4 + 1. The first 13 numbers are a block of 8, a block of 4 and a block of 1: one block for each 1 in the binary form. So a question needs `log n` blocks at most. A change goes from the smallest block that contains the place to the next larger one, and the size at least doubles each time.",
      talk: [
        ["Fenwick tree or segment tree?", "Fenwick for sums and counts: short and fast. A segment tree for minimum and maximum, which cannot be subtracted, and for changes to whole ranges. If nothing changes, prefix sums or a sparse table are enough."],
        ["For each number, how many smaller ones come after it?", "I go from right to left with a Fenwick tree over the values. For each number I ask how many smaller values are already in it, and then I add it. Large values are first replaced by their rank. `O(n log n)`."],
        ["How do you add something to a whole range quickly?", "In a segment tree I write the change at the few nodes that cover the range, and pass it on only when somebody looks below them. This is called lazy propagation. For sums, two Fenwick trees can do it too."]
      ]
    },
    'dp-bitmask': {
      ask: "Three people, three jobs, and a price for each pair. Everybody gets one job. What is the cheapest way?",
      py: `from itertools import permutations

def assignment_slow(cost):
    n = len(cost)
    return min(sum(cost[i][job[i]] for i in range(n)) for job in permutations(range(n)))`,
      run: 'assignment_slow([[9, 2, 7], [6, 4, 3], [5, 8, 1]])', out: '9', cost: 'O(n * n!)', fast: 'O(n * 2^n)',
      waste: "Say the first three people took the jobs 0, 1 and 2. There are six ways to do that. For everybody else only one thing matters: these three jobs are gone. Still the rest is worked out six times.",
      turn: "The state is the set of jobs that are taken. Write it as a number in binary: bit `j` is 1 if job `j` is gone. The number of ones tells you whose turn it is. For each set, keep only the cheapest way to get there.",
      why: "Two ways that gave the same jobs to the same people leave the same choices for the others. So the cheaper one can replace the other in any complete plan. There are `2^n` sets in place of `n!` orders. For n = 15 that is 32,768 instead of 1.3 trillion.",
      talk: [
        ["How do you see that a bitmask is meant?", "By the limits. If `n` is at most about 20 and the question is which items are used, there are about a million sets, which fits. If the last item matters too, as on a round trip through cities, I add it to the state: `O(2^n * n^2)`."],
        ["How do you go through all subsets of a set?", "`sub = (sub - 1) & mask`, starting with `mask` itself, until it is 0. Over all masks together that is `3^n` steps, because each item is outside, only in the mask, or in both."],
        ["How do you save memory or time?", "I use a list and not a dictionary, since the masks are simply the numbers from 0 to `2^n - 1`. And sets with `k` items often need only the sets with `k - 1`, so two layers can be enough."]
      ]
    },
    'binary-lifting': {
      ask: "A family tree and many questions: who is the ancestor of this person, 1,000 steps up?",
      py: `def ancestor_slow(parent, v, k):
    while k and v != -1:
        v = parent[v]
        k -= 1
    return v`,
      run: 'ancestor_slow([-1, 0, 0, 1, 1, 3], 5, 2)', out: '1', cost: 'O(k) for each question', fast: 'O(log k) for each question',
      waste: "Each question goes up one step at a time. Questions from neighbouring people walk the same way, and nothing is remembered. With 100,000 questions on a tree that is one long line, that is billions of steps.",
      turn: "Prepare jumps of 1, 2, 4, 8, … steps for every person. A jump of 8 is two jumps of 4, so each row of the table comes from the row before. Then 13 steps are 8 + 4 + 1: three jumps.",
      why: "Every number is a sum of different powers of two, its binary form, and the order of the jumps does not matter. For a common ancestor, lift both nodes with the largest jumps that keep them apart. One try for each size is enough: if the same jump were possible twice, the jump of double size before it would have been possible too.",
      talk: [
        ["What does the preparation cost, and when is it worth it?", "`O(n log n)` time and memory: about 17 rows for 100,000 nodes. It pays off when there are many questions. For a single one I walk up step by step."],
        ["How do you get the distance between two nodes of a tree?", "From the depths: `depth[a] + depth[b] - 2 * depth[c]`, where `c` is their lowest common ancestor. The way goes up from `a` to `c` and down to `b`."],
        ["Where else does this doubling help?", "Wherever the same step is repeated very often: fast power, or the position after 10^18 moves when each place has one next place. And sparse tables, which give the minimum of a range from two blocks that overlap."]
      ]
    },
    'number-theory': {
      ask: "What is the remainder when you divide `2^1000000000` by `10^9 + 7`?",
      py: `def power_slow(a, n, mod=10**9 + 7):
    result = 1
    for _ in range(n):
        result = result * a % mod
    return result`,
      run: 'power_slow(2, 40)', out: '511620083', cost: 'O(n)', fast: 'O(log n)',
      waste: "That is a billion multiplications, one after the other. But once you know `2^500000000`, a single multiplication gives you the rest: square it.",
      turn: "Square instead of counting up. `a^13` is `a^8 * a^4 * a`, because 13 is 1101 in binary. Square `a` again and again, and multiply it into the result where the bit of `n` is 1. A billion has 30 bits, so 60 multiplications are enough.",
      why: "You may take the remainder after every step, because the remainder of a product depends only on the remainders of its factors. The same holds for plus and minus. Division is different: there you multiply with the inverse, the number that gives 1 together with the divisor. For a prime `p` that is `a^(p-2)`, a rule from Fermat.",
      talk: [
        ["Why is it always 10^9 + 7?", "It is prime, so every number that is not a multiple of it has an inverse. And it is small enough that the product of two remainders fits into 64 bits, which matters in other languages."],
        ["How do you compute many binomials modulo a prime?", "I prepare all factorials up to `n` and their inverses. One inverse comes from fast power, the others going down: `inv[i - 1] = inv[i] * i`. After that each binomial is two multiplications."],
        ["How do you factorise many numbers?", "With a sieve I store the smallest prime factor of each number. Then I divide by that factor again and again. Each number takes `log n` steps at most."]
      ]
    }
  });
})(globalThis.DR = globalThis.DR || {});
