/* Level 3 lessons, continued. */
DR.lessons.push({
  id: 'dp-trees', name: 'DP on trees', min: 35, viz: ['robTree'],
  line: 'Each node collects small reports from its children and hands one small report to its parent.',
  idea: [
    "A tree has no cycles, so a postorder walk is already the perfect order for DP: when you reach a node, its children are finished. The state is a small **bundle of facts about a subtree**.",
    "The trick is choosing the bundle. For House Robber III, one number per node is not enough, because the parent must know whether this node was robbed. So return two: the best **with** this node and the best **without** it. The parent can then combine them safely.",
    "For counting or distance questions over **all** roots, use **rerooting**. First compute the answer for one root from the bottom up. Then move the root to a neighbour, and update the answer in `O(1)`: everything on the neighbour's side gets one step closer, everything else one step farther.",
    "If the tree is given as edges, build neighbour lists and pass the parent along, so that you never walk back up."
  ],
  cues: [
    "\"No two adjacent nodes\", cameras, colouring on a tree",
    "\"Longest path\" with conditions",
    "\"Answer for every node as the root\": rerooting",
    "`n` edges for `n + 1` nodes: it is a tree, even if the statement never says so"
  ],
  steps: [
    "Ask what the parent needs to know about this subtree. Return exactly that.",
    "Write the combination for one child and fold the children in one by one.",
    "Record a global best where paths may bend.",
    "For rerooting, write down what changes when the root moves over one edge."
  ],
  cost: [['One pass', 'O(n)'], ['Rerooting', 'O(n)'], ['Recursion space', 'O(height)']],
  traps: [
    "Calling the function twice per child, once per state. Return both values in one call.",
    "Forgetting the parent check in an undirected tree, which causes endless recursion.",
    "Trees with 10^5 nodes can be one long line. Visit them in an explicit order, as in the second template, and skip recursion."
  ],
  code: [{
    name: 'With me or without me',
    note: 'House Robber III on an ordinary tree given as edges.',
    py: String.raw`def rob_tree(val, edges):
    adj = [[] for _ in val]
    for a, b in edges:
        adj[a].append(b)
        adj[b].append(a)

    def rob_from(u, parent):
        with_me, without = val[u], 0
        for v in adj[u]:
            if v == parent:
                continue
            taken, skipped = rob_from(v, u)
            with_me += skipped                      # children must be skipped
            without += max(taken, skipped)          # children are free to choose
        return with_me, without

    return max(rob_from(0, -1))`
  }, {
    name: 'Rerooting',
    note: 'Sum of distances from every node to all others, in two passes.',
    py: String.raw`def sum_of_distances(n, edges):
    adj = [[] for _ in range(n)]
    for a, b in edges:
        adj[a].append(b)
        adj[b].append(a)
    parent, order = [-1] * n, [0]
    for u in order:                                 # parents before children
        for v in adj[u]:
            if v != parent[u]:
                parent[v] = u
                order.append(v)
    size, total = [1] * n, [0] * n
    for v in reversed(order[1:]):                   # bottom up: answer for root 0
        p = parent[v]
        size[p] += size[v]
        total[p] += total[v] + size[v]
    for v in order[1:]:                             # top down: move the root
        total[v] = total[parent[v]] - size[v] + (n - size[v])
    return total`
  }],
  quiz: [
    ["Why does House Robber III return two numbers per node?", ["To save memory", "The parent must know the best result when this node is not robbed", "One per child"], 1, "If the parent is robbed, only the \"without\" value of the child may be used."],
    ["The root moves to a neighbour whose subtree has s of n nodes. How does the distance sum change?", ["It drops by s and grows by n - s", "It grows by s", "It stays the same"], 0, "s nodes get one step closer, and the remaining n - s get one step farther."],
    ["Which traversal order suits a DP that needs the children first?", ["Preorder", "Postorder", "Level order"], 1, "Children are finished before their parent."]
  ]
});

DR.lessons.push({
  id: 'game-theory', name: 'Games and minimax', min: 30, viz: ['nim', 'pickEnds'],
  line: 'A position is winning if at least one move leaves your opponent in a losing one.',
  idea: [
    "In a two-player game with perfect play, every position is either **winning** or **losing** for the player to move. A position with no moves is losing (or whatever the rules say). It is winning if **some** move leads to a losing position, and losing if **every** move leads to a winning one.",
    "When there are scores, track the **difference**: `diff(state)` is my points minus yours when both play well. After my move it is your turn, so what you achieve counts against me: `diff = max(gain - diff(next))`. One line handles both players, and you never need to ask whose turn it is.",
    "This is memoised recursion where the state is the board. If the board is a set of used numbers, store it as a bitmask.",
    "Always compute small cases first. Many games follow a simple pattern: in Nim with up to three stones per turn you lose exactly when the pile is a multiple of 4. If you have several independent Nim piles, XOR the sizes: zero means losing."
  ],
  cues: [
    "\"Two players take turns\", \"both play optimally\"",
    "\"Can the first player win?\"",
    "Taking from the ends of a row, removing stones",
    "Limits up to about 20 used numbers: bitmask"
  ],
  steps: [
    "Describe the state without mentioning whose turn it is.",
    "Decide what a position without moves means.",
    "Win or lose: any move into a losing state. Scores: maximise `gain - diff(next)`.",
    "Print small results and look for a pattern before you optimise."
  ],
  cost: [['Win or lose', 'O(states × moves)'], ['Ends of a row', 'O(n²)'], ['Used numbers as a mask', 'O(2^n · n)']],
  traps: [
    "Assuming the opponent plays badly. Always subtract their best result.",
    "Taking the largest number first is not optimal in end-picking games.",
    "In graph games where play can repeat, plain recursion loops forever. Work backwards from the finished positions."
  ],
  code: [{
    name: 'Winning and losing positions',
    note: 'One pile. You may take any amount from the list of moves. No move means you lose.',
    py: String.raw`def winning(max_pile, moves):
    win = [False] * (max_pile + 1)               # win[0] = False: no move left
    for pile in range(1, max_pile + 1):
        win[pile] = any(take <= pile and not win[pile - take] for take in moves)
    return win`
  }, {
    name: 'Score difference',
    note: 'Take a number from either end. Positive means the first player wins.',
    py: String.raw`def best_difference(a):
    diff = a[:]                                  # stretches of length 1
    n = len(a)
    for length in range(2, n + 1):
        for i in range(n - length + 1):
            diff[i] = max(a[i] - diff[i + 1],            # take the left end
                          a[i + length - 1] - diff[i])   # take the right end
    return diff[0]`
  }],
  quiz: [
    ["All of your moves lead to positions that are winning for the opponent. Your position is…", ["Winning", "Losing", "Undecided"], 1, "Whatever you do, the opponent gets a winning position."],
    ["You may take 1, 2 or 3 stones. Which pile is lost for the player to move?", ["7", "8", "9"], 1, "Multiples of 4: whatever you take, the opponent completes it to 4."],
    ["In diff = gain - diff(next), why the minus?", ["To keep numbers small", "After your move the next result belongs to the opponent", "Because you lose points"], 1, "What is good for them is bad for you."]
  ]
});

DR.lessons.push({
  id: 'spanning-trees', name: 'Spanning trees and bridges', min: 40, viz: ['kruskal'],
  line: 'Connect everything at the lowest price by taking the cheapest edge that joins two separate groups.',
  idea: [
    "A **spanning tree** connects all `n` nodes with exactly `n - 1` edges. The minimum spanning tree does it at the lowest total cost.",
    "**Kruskal** sorts the edges and takes each one unless both ends are already connected, which union-find can tell instantly. **Prim** grows one group and always adds the cheapest edge leaving it, like Dijkstra but with the edge weight in place of the distance. On dense graphs, where every pair is connected, Prim with a simple array is best.",
    "Both are correct because of the **cut property**: split the nodes into two sides, and the cheapest edge between the sides belongs to some minimum spanning tree.",
    "A **bridge** is an edge whose removal disconnects the graph. One DFS finds them all. Number the nodes in the order you visit them, and compute the smallest number each subtree can reach without using the edge to its parent. If a child cannot reach anything as early as its parent, the edge between them is a bridge. An **Euler path** uses every edge exactly once and is found with a DFS that writes nodes down on the way back."
  ],
  cues: [
    "\"Connect all points\" at minimum cost",
    "\"Critical connections\", a single point of failure",
    "\"Use every ticket exactly once\": Euler path",
    "Building something new in each place or connecting to others: add a virtual node"
  ],
  steps: [
    "Are the edges given? Kruskal. Is it every pair of points? Prim.",
    "Stop after `n - 1` accepted edges. Fewer means the graph is not connected.",
    "For bridges, keep `order[u]` and `low[u]`, and skip only the one edge you came in on.",
    "For Euler paths, consume edges as you use them, and reverse the list at the end."
  ],
  cost: [['Kruskal', 'O(e log e)'], ['Prim, dense', 'O(n²)'], ['Bridges', 'O(n + e)'], ['Euler path', 'O(e log e) with sorted edges']],
  traps: [
    "A minimum spanning tree is not a shortest path tree. The route between two nodes may be long.",
    "Comparing `low[v] >= order[u]` finds cut **nodes**. Bridges need strictly greater.",
    "With parallel edges, skip the parent **edge**, not the parent node."
  ],
  code: [{
    name: 'Kruskal',
    note: 'Returns the total cost, or -1 if the graph cannot be connected.',
    py: String.raw`def spanning_cost(n, edges):                             # (a, b, weight)
    parent = list(range(n))

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    cost = used = 0
    for a, b, w in sorted(edges, key=lambda e: e[2]):
        a, b = find(a), find(b)
        if a == b:
            continue                                     # would close a cycle
        parent[a] = b
        cost += w
        used += 1
    return cost if used == n - 1 else -1`
  }, {
    name: 'Bridges',
    note: 'low[v] is the earliest node that the subtree of v can reach without its parent edge.',
    py: String.raw`def bridges(n, edges):
    adj = [[] for _ in range(n)]                         # neighbour, edge id
    for i, (a, b) in enumerate(edges):
        adj[a].append((b, i))
        adj[b].append((a, i))
    order, low, found = [0] * n, [0] * n, []
    clock = 0

    def visit(u, via):
        nonlocal clock
        clock += 1
        order[u] = low[u] = clock
        for v, i in adj[u]:
            if i == via:
                continue                                 # not back the same way
            if order[v]:
                low[u] = min(low[u], order[v])           # a back edge
            else:
                visit(v, i)
                low[u] = min(low[u], low[v])
                if low[v] > order[u]:
                    found.append([u, v])

    for u in range(n):
        if not order[u]:
            visit(u, -1)
    return found`
  }],
  quiz: [
    ["When does Kruskal reject an edge?", ["When it is more expensive than the last", "When both ends are already connected", "When a node has degree 2"], 1, "It would close a cycle and add cost without connecting anything new."],
    ["1,000 points, and any two can be connected. Which is better?", ["Kruskal over all pairs", "Prim with a simple array", "Dijkstra"], 1, "Half a million edges would have to be sorted. Prim in O(n²) avoids that."],
    ["When is the edge (u, v) to a DFS child a bridge?", ["low[v] > order[u]", "low[v] <= order[u]", "order[v] > order[u]"], 0, "Then nothing below v can get back to u or above in another way."]
  ]
});

DR.lessons.push({
  id: 'string-matching', name: 'String matching', min: 40, viz: ['kmp'],
  line: 'When a match breaks, do not start over. Use what the matched part already told you.',
  idea: [
    "Searching a pattern of length `m` in a text of length `n` by trying every position costs `n × m` in the worst case. Two ideas make it linear.",
    "**KMP** asks: when a mismatch happens after `k` matched letters, how much is still useful? Exactly the longest **proper prefix of the pattern that is also a suffix** of those `k` letters. That is precomputed in the **failure table**. The pattern slides forward, and the text pointer never moves back.",
    "The table is useful by itself. If a string has length `n` and its last value is `b`, then `n - b` is the shortest period. That answers \"is it made of a repeated piece?\" and \"shortest palindrome by adding letters in front\".",
    "**Rolling hash** treats a block as a number in some base. Sliding by one letter subtracts the first digit, multiplies, and adds the new one, all in `O(1)`. Equal hashes almost always mean equal blocks. Together with binary search on the length, it finds the longest repeated substring."
  ],
  cues: [
    "\"Find the pattern\", with long inputs",
    "\"Repeated pattern\", \"period\", \"border\", \"happy prefix\"",
    "\"Longest duplicate substring\": hash plus binary search",
    "Comparing many substrings for equality"
  ],
  steps: [
    "Build the failure table by matching the pattern against itself.",
    "Scan the text once. On a mismatch, fall back through the table.",
    "For hashes, use a 61-bit modulus or two moduli, and choose the base at random.",
    "When a wrong answer is not acceptable, verify matches by comparing."
  ],
  cost: [['KMP', 'O(n + m)'], ['Failure table', 'O(m)'], ['Rolling hash', 'O(1) per slide'], ['Longest duplicate', 'O(n log n)']],
  traps: [
    "On a mismatch, fall back **repeatedly** with a loop, not only once.",
    "After a full match, continue from `fail[m-1]` to find overlapping matches.",
    "A small modulus with a known base invites collisions, by accident or on purpose."
  ],
  code: [{
    name: 'KMP',
    note: 'Returns the start of every match, including overlapping ones.',
    py: String.raw`def failure_table(p):
    fail = [0] * len(p)
    k = 0
    for i in range(1, len(p)):
        while k > 0 and p[i] != p[k]:
            k = fail[k - 1]                              # fall back
        if p[i] == p[k]:
            k += 1
        fail[i] = k                                      # prefix that is also a suffix
    return fail

def find_all(text, p):
    fail, at, k = failure_table(p), [], 0
    for i, c in enumerate(text):
        while k > 0 and c != p[k]:
            k = fail[k - 1]
        if c == p[k]:
            k += 1
        if k == len(p):
            at.append(i - k + 1)
            k = fail[k - 1]                              # allow overlaps
    return at`
  }, {
    name: 'Rolling hash',
    note: 'Is some block of this length repeated? Combine it with binary search on the length.',
    py: String.raw`def repeated_block(s, length):                       # start of a repeat, or -1
    mod, base = (1 << 61) - 1, 911382323
    if length == 0 or length > len(s):
        return -1
    h, top = 0, pow(base, length - 1, mod)           # weight of the first letter
    for c in s[:length]:
        h = (h * base + ord(c)) % mod
    seen = {h: [0]}
    for i in range(length, len(s)):
        h = (h - ord(s[i - length]) * top) % mod     # drop the first
        h = (h * base + ord(s[i])) % mod             # add the next
        start = i - length + 1
        for j in seen.get(h, []):                    # verify
            if s[j:j + length] == s[start:start + length]:
                return start
        seen.setdefault(h, []).append(start)
    return -1`
  }],
  quiz: [
    ["What does fail[i] store?", ["The last mismatch", "The length of the longest proper prefix that is also a suffix of p[0..i]", "The next letter to compare"], 1, "It tells you how much of the match survives a mismatch."],
    ["For \"abcabcab\" the last failure value is 5. What is the shortest period?", ["3", "5", "8"], 0, "8 - 5 = 3: the string follows \"abc\" throughout."],
    ["Why does KMP never move backwards in the text?", ["The text is sorted", "The table already encodes what the matched letters were", "It uses hashing"], 1, "The matched part equals a prefix of the pattern, so nothing has to be read again."]
  ]
});
