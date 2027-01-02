/* Level 3 lessons. */
DR.lessons.push({
  id: 'tries', name: 'Tries', min: 30, viz: ['trie'],
  line: 'Words that begin the same share the same path, so a prefix is a place you can stand.',
  idea: [
    "A trie is a tree with one letter on each edge. To find a word you walk letter by letter, so the cost depends only on the **length of the word** and not on how many words are stored.",
    "A hash set can tell you whether a word exists, but it knows nothing about beginnings. In a trie, reaching a node means \"some stored word starts like this\". That is what makes autocomplete, wildcard search and early stopping possible.",
    "The most valuable use is **pruning**. In Word Search II you walk over the board and the trie together. As soon as the current letters are not a prefix of any word, you turn back, no matter how many words there are.",
    "Letters can also be **bits**. Store numbers from the highest bit to the lowest. To find the best XOR partner, at each level try to go to the opposite bit. That is greedy, and correct, because a higher bit is worth more than all lower bits together."
  ],
  cues: [
    "\"Prefix\", \"starts with\", \"autocomplete\"",
    "Many words searched in the same text or board",
    "Wildcards in a dictionary search",
    "\"Maximum XOR\": binary trie"
  ],
  steps: [
    "Decide the alphabet: 26 letters, 2 bits, or a map of children.",
    "Decide what the end of a word stores: a flag, a count, or the word itself.",
    "Write insert first. Search is the same walk without creating nodes.",
    "For suffix questions, insert the words reversed."
  ],
  cost: [['Insert or search', 'O(word length)'], ['Memory', 'O(total letters × alphabet)'], ['Best XOR partner', 'O(32)']],
  traps: [
    "Reaching a node does not mean the word exists. Check the end mark.",
    "Nested dictionaries are the shortest way to write a trie in Python. For speed, a list of 26 children per node is faster but uses more memory.",
    "In Word Search II, remove found words, or the same one is reported many times."
  ],
  code: [{
    name: 'Insert, search, startsWith',
    note: 'One walk function does nearly all the work.',
    py: String.raw`class Trie:
    def __init__(self):
        self.root = {}

    def _walk(self, s):
        cur = self.root
        for c in s:
            if c not in cur:
                return None
            cur = cur[c]
        return cur

    def insert(self, word):
        cur = self.root
        for c in word:
            cur = cur.setdefault(c, {})
        cur['$'] = True                  # end mark

    def search(self, word):
        node = self._walk(word)
        return node is not None and '$' in node

    def starts_with(self, prefix):
        return self._walk(prefix) is not None`
  }],
  quiz: [
    ["A trie holds a million words. What does searching for a 7-letter word cost?", ["About 20 steps", "7 steps", "A million steps"], 1, "Only the length of the word matters."],
    ["You walk to the end of \"car\" and the node exists. Is \"car\" stored?", ["Yes", "Only if the node has an end mark", "Only if it has no children"], 1, "The node may exist just because of \"card\"."],
    ["Why start with the highest bit when maximising XOR?", ["It is easier to code", "One higher bit outweighs all lower bits combined", "Lower bits are always zero"], 1, "So a greedy choice at the top can never be regretted."]
  ]
});

DR.lessons.push({
  id: 'union-find', name: 'Union-find', min: 30, viz: ['dsu'],
  line: 'Everyone points to a leader, and merging two groups means one leader starts following the other.',
  idea: [
    "Union-find answers two requests extremely fast: **are these two in the same group?** and **merge these two groups**. Each element points to a parent, and following the parents leads to the group's representative, the root.",
    "Two small tricks keep the paths short. **Path compression**: after finding the root, point everything on the way straight at it. **Union by size**: hang the smaller tree under the larger one. Together the cost per operation is practically constant.",
    "It shines when connections **arrive over time**. A DFS would start over after every new edge, while union-find just merges. And if both ends of a new edge already share a root, that edge closes a **cycle**.",
    "It can add but not remove. If edges disappear, process the events in reverse, so that deletions become additions. If a query has a limit such as \"only edges below 5\", sort queries and edges and grow the structure step by step."
  ],
  cues: [
    "\"Connected components\" that change as edges are added",
    "\"Which edge creates a cycle?\"",
    "\"Are x and y equivalent?\", merging accounts",
    "Kruskal's minimum spanning tree"
  ],
  steps: [
    "Map the things you unite to the numbers `0..n-1`.",
    "Unite on every relation. Count successful unions: components = `n` minus that count.",
    "Store extra facts at the root if needed: size, minimum, number of edges.",
    "Always compare **roots**, never parents."
  ],
  cost: [['Find, union', 'O(α(n)), about constant'], ['m operations', 'O(m α(n))'], ['Space', 'O(n)']],
  traps: [
    "Writing `parent[a] = b`. It must be `parent[find(a)] = find(b)`.",
    "Data stored at a node that is no longer a root is out of date.",
    "Recursive find on a long chain can hit the recursion limit before it is compressed. The loop version is safe."
  ],
  code: [{
    name: 'Union-find with both tricks',
    note: 'unite returns False when the two were already together, which is your cycle test.',
    py: String.raw`class DSU:
    def __init__(self, n):
        self.parent = list(range(n))
        self.size = [1] * n
        self.groups = n

    def find(self, x):
        while self.parent[x] != x:
            self.parent[x] = self.parent[self.parent[x]]   # shorten the path
            x = self.parent[x]
        return x

    def unite(self, a, b):
        a, b = self.find(a), self.find(b)
        if a == b:
            return False                          # already connected
        if self.size[a] < self.size[b]:
            a, b = b, a
        self.parent[b] = a                        # smaller joins larger
        self.size[a] += self.size[b]
        self.groups -= 1
        return True`
  }],
  quiz: [
    ["You add an edge and both ends have the same root. What does that mean?", ["The edge is invalid", "The edge closes a cycle", "The graph is complete"], 1, "They were already connected by another path."],
    ["10 nodes, 7 successful unions. How many groups are there?", ["3", "7", "17"], 0, "Each successful union reduces the number of groups by one."],
    ["Edges are removed one after another. How can union-find help?", ["Delete parent links", "Process the removals backwards as additions", "It cannot help"], 1, "Start from the final graph and add the edges back."]
  ]
});

DR.lessons.push({
  id: 'shortest-paths', name: 'Shortest paths', min: 45, viz: ['dijkstra'],
  line: 'Always expand the closest unfinished node. With no negative edges, its distance is final.',
  idea: [
    "**Dijkstra** keeps a tentative distance for each node and a min-heap of candidates. Take the closest one. No shorter route to it can appear later, because any other route would first pass through something farther away. Then try to improve its neighbours, which is called **relaxing** the edges.",
    "That argument needs **non-negative weights**. With negative edges use **Bellman-Ford**: relax every edge, `n - 1` times over. If something still improves after that, there is a negative cycle. After `k` rounds you know the best routes using at most `k` edges, which is exactly what \"cheapest flight with at most k stops\" asks for.",
    "For all pairs in a small graph, **Floyd-Warshall** is three loops: may the path from `i` to `j` go through `k`? For weights of only 0 and 1, a deque replaces the heap (**0-1 BFS**).",
    "The cost of a path does not have to be a sum. It can be the **largest step** (Path With Minimum Effort) or a **product of probabilities**. Dijkstra still works as long as extending a path never makes it better."
  ],
  cues: [
    "Weighted edges and \"minimum cost\", \"fastest\", \"cheapest\"",
    "\"Smallest maximum step\" along a path",
    "\"At most k stops\": Bellman-Ford rounds, or the stop count in the state",
    "All pairs and `n ≤ 400`: Floyd-Warshall"
  ],
  steps: [
    "Check the weights: all equal → BFS, 0 and 1 → deque, non-negative → Dijkstra, negative → Bellman-Ford.",
    "Decide what the cost of a path is, and how one more edge changes it.",
    "Add to the state whatever limits the next move: stops used, keys held, fuel left.",
    "Skip heap entries that are older than the best known distance."
  ],
  cost: [['Dijkstra with a heap', 'O(e log n)'], ['Bellman-Ford', 'O(n · e)'], ['Floyd-Warshall', 'O(n³)'], ['0-1 BFS', 'O(n + e)']],
  traps: [
    "Not skipping outdated heap entries makes it slow.",
    "In limited Bellman-Ford, copy the distances before each round, or one round uses several edges.",
    "In Floyd-Warshall the middle node `k` must be the **outermost** loop."
  ],
  code: [{
    name: 'Dijkstra',
    note: 'Edges are (from, to, weight). Outdated heap entries are skipped, not removed.',
    py: String.raw`import heapq

def dijkstra(n, edges, src):
    adj = [[] for _ in range(n)]
    for u, v, w in edges:
        adj[u].append((v, w))
    dist = [float('inf')] * n
    dist[src] = 0
    heap = [(0, src)]
    while heap:
        d, u = heapq.heappop(heap)
        if d > dist[u]:
            continue                             # outdated entry
        for v, w in adj[u]:
            if d + w < dist[v]:                  # relax
                dist[v] = d + w
                heapq.heappush(heap, (dist[v], v))
    return dist`
  }, {
    name: 'Bellman-Ford with a limit',
    note: 'After r rounds, dist holds the cheapest routes that use at most r edges.',
    py: String.raw`def cheapest(n, edges, src, dst, max_edges):
    inf = float('inf')
    dist = [inf] * n
    dist[src] = 0
    for _ in range(max_edges):
        nxt = dist[:]                            # build on the previous round only
        for u, v, w in edges:
            nxt[v] = min(nxt[v], dist[u] + w)
        dist = nxt
    return -1 if dist[dst] == inf else dist[dst]`
  }],
  quiz: [
    ["Why does Dijkstra need non-negative weights?", ["The heap cannot store negatives", "A finished node could later be reached more cheaply", "Sums would get too large"], 1, "The proof relies on longer routes never becoming cheaper."],
    ["All weights are 0 or 1. What is the fastest choice?", ["Dijkstra with a heap", "0-1 BFS with a deque", "Floyd-Warshall"], 1, "Zero edges go to the front and one edges to the back, so no heap is needed."],
    ["\"At most k stops\" means at most how many edges?", ["k", "k + 1", "k - 1"], 1, "k stops in between split the route into k + 1 flights."]
  ]
});

DR.lessons.push({
  id: 'dp-states', name: 'State-machine DP', min: 30, viz: ['stocks'],
  line: 'Name the situations you can be in, draw the arrows between them, and walk through the days.',
  idea: [
    "Some problems are not about where you are but about what **mode** you are in: holding a stock or not, resting or ready, last step up or down. Give each mode a variable that keeps the best result if you end today in that mode.",
    "Draw it as circles and arrows. For stocks with a cooldown there are three circles: **holding**, **just sold**, and **free**. You go from free to holding by buying, from holding to just sold by selling, and from just sold to free by waiting a day.",
    "Each arrow becomes one line of code: the new value of a circle is the best over all arrows that point to it. Every day you update all circles **at the same time** from yesterday's values.",
    "Once you draw it, variations are easy. A fee changes a number on one arrow. A limit of `k` trades copies the picture `k` times. Counting problems use sums where these use maximums."
  ],
  cues: [
    "\"Buy and sell\" with rules",
    "\"Cannot do X twice in a row\", \"must rest after Y\"",
    "Alternating patterns: up and down, colours of neighbours",
    "Counting strings that avoid certain patterns"
  ],
  steps: [
    "List the modes. Ask what must be known to decide what is allowed tomorrow.",
    "Draw the arrows with their gain or cost.",
    "Set the starting values. Impossible modes start at minus infinity.",
    "Update from yesterday's copies, and take the best allowed final mode."
  ],
  cost: [['Time', 'O(n × arrows)'], ['Space', 'O(number of modes)'], ['k trades', 'O(n · k)']],
  traps: [
    "Reading a variable that has already been updated today. Copy the old values first.",
    "Starting \"holding\" at 0. It must be minus infinity, because you cannot hold what you never bought.",
    "With very large `k` (at least `n / 2`), the limit does not matter. Just add up all rises."
  ],
  code: [{
    name: 'Stock with cooldown',
    note: 'Three modes, updated together once per day.',
    py: String.raw`def max_profit_cooldown(prices):
    hold, sold, rest = float('-inf'), 0, 0
    for p in prices:
        hold, sold, rest = max(hold, rest - p), hold + p, max(rest, sold)
        # buy after resting   sell today   wait a day
    return max(sold, rest, 0)`
  }, {
    name: 'At most k trades',
    note: 'The same picture, copied k times.',
    py: String.raw`def max_profit_k(k, prices):
    buy = [float('-inf')] * (k + 1)
    sell = [0] * (k + 1)
    for p in prices:
        for j in range(1, k + 1):
            sell[j] = max(sell[j], buy[j] + p)
            buy[j] = max(buy[j], sell[j - 1] - p)
    return sell[k]`
  }],
  quiz: [
    ["What does one variable stand for in a state-machine DP?", ["A day", "The best result if you end today in that mode", "A trade"], 1, "One value per mode, carried from day to day."],
    ["Why does \"holding\" start at minus infinity?", ["To save memory", "Before the first day you cannot own a stock", "Prices may be negative"], 1, "It must never be chosen until a purchase has actually happened."],
    ["A fee is charged for each sale. What changes?", ["A new mode is needed", "The number on the selling arrow", "The order of the days"], 1, "Selling now adds price minus fee."]
  ]
});

DR.lessons.push({
  id: 'dp-intervals', name: 'Interval DP', min: 40, viz: ['cuts'],
  line: 'Solve every short stretch first, then join two neighbours at the best split point.',
  idea: [
    "Here a state is a **stretch** of the input, from `i` to `j`. The answer for a long stretch comes from splitting it into two shorter ones. So you fill the table by **length**: first all stretches of length 1, then 2, and so on.",
    "The key question is which step to fix. For cutting a stick, fix the **first cut**: it costs the current length, and the two pieces are then independent. For Burst Balloons, fixing the first balloon fails, because its neighbours change. Fix the **last** balloon instead: at that moment only the two walls are left, and both sides are independent.",
    "If two sides are not independent after your choice, turn it around: try last in place of first.",
    "There are about `n²/2` stretches with up to `n` splits each, which gives `O(n³)`. That fits for `n` up to about 500."
  ],
  cues: [
    "\"Merge neighbours\", \"cut\", \"burst\", \"triangulate\" with a cost that depends on the order",
    "\"Best way to put brackets\"",
    "Palindromes and games played from both ends",
    "`n` is at most a few hundred"
  ],
  steps: [
    "Define `dp[i][j]`, and say whether the ends are included.",
    "Choose the step to fix, first or last, so that both sides become independent.",
    "Loop over length, then start, then split.",
    "Empty and one-element stretches are the base cases."
  ],
  cost: [['Time', 'O(n³)'], ['Space', 'O(n²)'], ['From both ends only', 'O(n²)']],
  traps: [
    "Looping `i` and `j` upwards reads unfinished cells. Loop by length, or `i` downwards.",
    "Forgetting to add sentinels: walls of 1 in Burst Balloons, 0 and `n` when cutting.",
    "Confusing open and closed ends. Write it as a comment next to the table."
  ],
  code: [{
    name: 'Cheapest order of cuts',
    note: 'dp[i][j] is the cost of making all cuts strictly between points i and j.',
    py: String.raw`def min_cut_cost(n, cuts):
    p = sorted(cuts + [0, n])
    m = len(p)
    dp = [[0] * m for _ in range(m)]
    for length in range(2, m):
        for i in range(m - length):
            j = i + length
            best = min(dp[i][k] + dp[k][j] for k in range(i + 1, j))
            dp[i][j] = best + p[j] - p[i]             # the first cut costs the length
    return dp[0][m - 1]`
  }, {
    name: 'Burst Balloons: fix the last one',
    note: 'l and r are walls that stay. k is the last balloon popped between them.',
    py: String.raw`def max_coins(nums):
    a = [1] + nums + [1]
    n = len(a)
    dp = [[0] * n for _ in range(n)]
    for length in range(2, n):
        for l in range(n - length):
            r = l + length
            dp[l][r] = max(dp[l][k] + a[l] * a[k] * a[r] + dp[k][r]
                           for k in range(l + 1, r))
    return dp[0][n - 1]`
  }],
  quiz: [
    ["In which order do you fill an interval DP table?", ["Row by row from the top", "By length of the stretch", "Any order works"], 1, "Longer stretches need all shorter ones inside them."],
    ["Why fix the last balloon and not the first?", ["The first one is unknown", "Then both sides are independent of each other", "It gives more coins"], 1, "If k is last, its neighbours are the walls, and the two sides never touch."],
    ["n = 400. Is O(n³) acceptable?", ["Usually yes, about 11 million real steps", "No, far too slow", "Only with a heap"], 0, "Only about a sixth of the 64 million triples are used. That is fine in Python as long as the inner loop stays lean."]
  ]
});
