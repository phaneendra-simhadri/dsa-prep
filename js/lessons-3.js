/* Level 2 lessons. */
DR.lessons.push({
  id: 'matrix', name: 'Matrices', min: 25, viz: ['spiral'],
  line: 'Grid questions are index questions: say how (row, column) moves, and the code writes itself.',
  idea: [
    "A matrix is an array of rows. The algorithms are usually simple, and the difficulty is keeping the indices straight. So name them `r` and `c`, never `i` and `j`, and write down the size of each one.",
    "Learn the useful invariants. Along a diagonal going down and right, `r - c` is constant. Along the other diagonal, `r + c` is constant. A cell's 3 × 3 box is `(r // 3, c // 3)`. A flat index `i` maps to row `i // n` and column `i % n`.",
    "Transformations combine. Rotating by 90 degrees is a transpose followed by reversing every row. Two easy steps beat one confusing formula.",
    "For walks such as a spiral, keep four walls and move them inward as you finish each side. For neighbours, keep a small list of directions and loop over it, instead of writing four nearly equal blocks."
  ],
  cues: [
    "\"Rotate\", \"spiral\", \"diagonal\"",
    "\"In place\" on a grid: store the marks in the first row and column, or in spare bits",
    "Sorted rows and columns: start in a corner where one move is larger and the other smaller"
  ],
  steps: [
    "Draw a 3 × 4 example, not a square one. Squares hide mistakes.",
    "Write the bounds as `0 ≤ r < m` and `0 ≤ c < n`.",
    "Find the invariant or the walls.",
    "Test one row, one column, and a single cell."
  ],
  cost: [['Visit every cell', 'O(mn)'], ['Staircase search', 'O(m + n)'], ['Rotate in place', 'O(n²), O(1) space']],
  traps: [
    "Swapping `m` and `n`. It works on squares and fails everywhere else.",
    "In a spiral, check the walls again before walking left and up, or a single row is read twice.",
    "Changing cells you still need to read. Mark first, change later."
  ],
  code: [{
    name: 'Spiral walk',
    note: 'Four walls that close in. The two checks in the middle protect single rows and columns.',
    py: String.raw`def spiral(g):
    out = []
    top, bottom, left, right = 0, len(g) - 1, 0, len(g[0]) - 1
    while top <= bottom and left <= right:
        for c in range(left, right + 1):
            out.append(g[top][c])
        top += 1
        for r in range(top, bottom + 1):
            out.append(g[r][right])
        right -= 1
        if top <= bottom:
            for c in range(right, left - 1, -1):
                out.append(g[bottom][c])
            bottom -= 1
        if left <= right:
            for r in range(bottom, top - 1, -1):
                out.append(g[r][left])
            left += 1
    return out`
  }, {
    name: 'Rotate by 90 degrees',
    note: 'Transpose, then reverse each row.',
    py: String.raw`def rotate_grid(g):
    n = len(g)
    for r in range(n):
        for c in range(r + 1, n):
            g[r][c], g[c][r] = g[c][r], g[r][c]
    for row in g:
        row.reverse()`
  }],
  quiz: [
    ["Which value stays the same along a diagonal that goes down and to the right?", ["r + c", "r - c", "r × c"], 1, "Both grow by one at each step, so their difference is fixed."],
    ["Rows and columns are sorted. Where should a staircase search start?", ["Top left", "Top right", "The middle"], 1, "From there, left is smaller and down is larger, so every comparison removes a row or a column."],
    ["A grid has 4 rows and 6 columns. Where is flat index 15?", ["Row 2, column 3", "Row 3, column 2", "Row 2, column 4"], 0, "15 // 6 = 2 and 15 % 6 = 3."]
  ]
});

DR.lessons.push({
  id: 'monotonic-stack', name: 'Monotonic stack', min: 35, viz: ['temperatures', 'histogram'],
  line: 'Keep a line of elements waiting for an answer, and let each newcomer settle everyone it beats.',
  idea: [
    "Question: for each day, how long until a warmer one? The slow way scans forward from every day. The fast way keeps a stack of days **still waiting**. Their temperatures fall from bottom to top, because any day that had already met a warmer one has left.",
    "When a warmer day arrives, it is the answer for everything it beats. Pop those days, record the answer, then push the newcomer. Each day is pushed once and popped once, so the total is `O(n)`.",
    "Every pop tells you **two** boundaries. The element that removes you is the first larger (or smaller) one on your right. The element beneath you is the nearest one on your left. That is how the largest rectangle in a histogram works: when a bar is popped, you know exactly how far it stretches.",
    "Replace the stack with a deque, also drop items from the front when they get too old, and you have the **sliding window maximum** in linear time."
  ],
  cues: [
    "\"Next greater\", \"previous smaller\", \"days until\"",
    "\"How far can this bar extend\": histograms, rectangles",
    "\"Sum over all subarrays of the min or max\": count how many blocks each element rules",
    "\"Smallest number after removing k digits\": pop larger digits greedily"
  ],
  steps: [
    "Say who is waiting on the stack, and for what.",
    "That fixes the direction: waiting for something **larger** means a decreasing stack.",
    "Store indices, so you can compute distances and widths.",
    "Decide what happens to those who are never answered. A sentinel at the end often helps."
  ],
  cost: [['Next greater for all', 'O(n)'], ['Largest rectangle', 'O(n)'], ['Window maximum', 'O(n)'], ['Space', 'O(n)']],
  traps: [
    "Strict or not strict: with equal values, counting blocks needs `<` on one side and `<=` on the other, or duplicates are counted twice.",
    "Width in the histogram is `right - left - 1`, using the bars that stopped you on both sides.",
    "Forgetting to empty the stack after the loop."
  ],
  code: [{
    name: 'Next greater element',
    note: 'The stack holds the indices that are still waiting for a warmer day.',
    py: String.raw`def days_until_warmer(t):
    ans = [0] * len(t)
    waiting = []                         # temperatures fall from bottom to top
    for i, x in enumerate(t):
        while waiting and t[waiting[-1]] < x:
            j = waiting.pop()
            ans[j] = i - j
        waiting.append(i)
    return ans`
  }, {
    name: 'Largest rectangle in a histogram',
    note: 'A final bar of height 0 empties the stack for you.',
    py: String.raw`def largest_rectangle(h):
    h = h + [0]
    stack = []                           # heights rise from bottom to top
    best = 0
    for i, now in enumerate(h):
        while stack and h[stack[-1]] >= now:
            height = h[stack.pop()]
            left = stack[-1] if stack else -1
            best = max(best, height * (i - left - 1))
        stack.append(i)
    return best`
  }],
  quiz: [
    ["You want the next **smaller** element to the right. Which stack do you keep?", ["Increasing from bottom to top", "Decreasing from bottom to top", "Any order"], 0, "Elements wait until something smaller comes, so those still waiting are in rising order."],
    ["Why is it O(n) although there is a while loop inside?", ["The stack never holds more than two items", "Each index is pushed once and popped at most once", "The input is sorted"], 1, "Total pops can never exceed total pushes."],
    ["When a bar is popped in the histogram, what is now on top of the stack?", ["The next bar to the right", "The nearest shorter bar to its left", "The tallest bar so far"], 1, "Everything taller in between has already been popped."]
  ]
});

DR.lessons.push({
  id: 'backtracking', name: 'Backtracking', min: 40, viz: ['subsets', 'queens'],
  line: 'Make a choice, explore everything that follows, then undo it as if it never happened.',
  idea: [
    "Backtracking is a depth-first search through a tree of **choices**. Each node is a partial answer. You extend it by one choice, recurse, and then restore the state exactly, so the next choice starts clean. Choose, explore, undo.",
    "The art is to keep each answer from being produced twice. For combinations and subsets, pass a **start index** so you only ever move forward. For permutations, keep a **used** array, because any unused element may come next.",
    "When the input has duplicates, sort it and skip a value if it equals the one you just tried **at the same depth**. The first copy has already explored everything the second would.",
    "**Pruning** is what makes it practical. If the sum is already too large, stop. If a queen is attacked, do not go deeper. A check made one level earlier can remove most of the tree."
  ],
  cues: [
    "\"All\", \"every\", \"list\", \"generate\"",
    "Small limits, with `n` up to about 20",
    "Puzzles with constraints: queens, Sudoku, word search",
    "If only the **count** or the best value is asked, look for DP instead"
  ],
  steps: [
    "Define the partial answer and the point where it is complete.",
    "List the choices at one node. Loop over them.",
    "Apply the choice, recurse, undo it in reverse order.",
    "Add pruning, then handle duplicates."
  ],
  cost: [['Subsets', 'O(n · 2^n)'], ['Permutations', 'O(n · n!)'], ['Recursion depth', 'O(n)']],
  traps: [
    "Storing the live list instead of a **copy**. All answers end up empty or identical.",
    "Forgetting to undo one of the changes.",
    "Skipping duplicates at the wrong depth: use `i > start`, not `i > 0`."
  ],
  code: [{
    name: 'Choose, explore, undo',
    note: 'Subsets without duplicates. Change the loop start to 0 and add a used array, and it becomes permutations.',
    py: String.raw`def subsets(a):
    a = sorted(a)
    out, path = [], []

    def dfs(start):
        out.append(path[:])              # every node is an answer
        for i in range(start, len(a)):
            if i > start and a[i] == a[i - 1]:
                continue                 # same value, same depth
            path.append(a[i])            # choose
            dfs(i + 1)                   # explore
            path.pop()                   # undo

    dfs(0)
    return out`
  }, {
    name: 'N-Queens',
    note: 'One queen per row. Three arrays answer "is this square attacked?" at once.',
    py: String.raw`def count_queens(n):
    col, d1, d2 = set(), set(), set()

    def place(r):
        if r == n:
            return 1
        ways = 0
        for c in range(n):
            if c in col or r + c in d1 or r - c in d2:
                continue                 # attacked
            col.add(c); d1.add(r + c); d2.add(r - c)
            ways += place(r + 1)
            col.remove(c); d1.remove(r + c); d2.remove(r - c)
        return ways

    return place(0)`
  }],
  quiz: [
    ["Why must you copy the path when saving an answer?", ["Copies are faster", "The same list keeps changing afterwards", "To sort it"], 1, "Saving a reference means every stored answer shows the final, empty path."],
    ["Combinations use a start index. Permutations use…", ["The same start index", "A used array", "Two start indices"], 1, "In a permutation any unused element can come next, including earlier ones."],
    ["To skip duplicate subsets, when do you skip a[i]?", ["When a[i] equals a[i-1] and i > start", "When a[i] equals a[i-1] and i > 0", "Whenever the value was used before"], 0, "Going deeper with an equal value is fine. Only a repeat at the same depth is redundant."]
  ]
});

DR.lessons.push({
  id: 'heaps', name: 'Heaps and priority queues', min: 35, viz: ['heap'],
  line: 'When you keep asking for the smallest or the largest, do not sort. Keep a heap.',
  idea: [
    "A heap is a tree where every parent is at most (or at least) as large as its children. So the extreme value is always at the root. It is stored in a plain array: the children of index `i` are at `2i + 1` and `2i + 2`.",
    "To add a value, put it at the end and let it bubble up. To remove the top, move the last value to the root and let it sink. Both follow one path from top to bottom, so they cost `O(log n)`.",
    "The surprising trick is for the **k largest**: use a **min**-heap of size `k`. Its root is the weakest member of the club. A new value only gets in by beating it. You never store more than `k` items, so it works on endless streams.",
    "**Two heaps** give you the median: a max-heap for the lower half and a min-heap for the upper half, with sizes kept within one of each other. A heap of **current heads** merges `k` sorted lists."
  ],
  cues: [
    "\"k largest\", \"k closest\", \"k most frequent\"",
    "\"Always take the cheapest, shortest or earliest next\"",
    "\"Median of a stream\"",
    "Merging many sorted sequences"
  ],
  steps: [
    "Decide what sits on top: the item you take next, or the item you would throw out first.",
    "Decide the sort key and how ties are broken.",
    "Keep the heap small if only `k` items matter.",
    "If items can become outdated, leave them in and ignore them when they reach the top (lazy deletion)."
  ],
  cost: [['Look at the top', 'O(1)'], ['Push or pop', 'O(log n)'], ['Build from n items', 'O(n)'], ['Top k of n', 'O(n log k)']],
  traps: [
    "`heapq` is always a **min**-heap. For a max-heap push `-x`, and negate again when you pop.",
    "Tuples compare item by item. If two priorities tie, Python compares the next field, which fails for objects such as nodes. Add a counter: `(priority, i, node)`.",
    "A heap is not sorted. Only the top is guaranteed."
  ],
  code: [{
    name: 'k-th largest with a small heap',
    note: 'The root is the weakest of the best k.',
    py: String.raw`import heapq

def kth_largest(a, k):
    heap = []                            # min-heap
    for x in a:
        heapq.heappush(heap, x)
        if len(heap) > k:
            heapq.heappop(heap)          # drop the weakest
    return heap[0]`
  }, {
    name: 'Median of a stream',
    note: 'Lower half in a max-heap, upper half in a min-heap. The middle is always on top.',
    py: String.raw`import heapq

class MedianFinder:
    def __init__(self):
        self.low, self.high = [], []     # low holds negatives (max-heap)

    def add(self, x):
        heapq.heappush(self.low, -x)
        heapq.heappush(self.high, -heapq.heappop(self.low))
        if len(self.high) > len(self.low):
            heapq.heappush(self.low, -heapq.heappop(self.high))

    def median(self):
        if len(self.low) > len(self.high):
            return -self.low[0]
        return (self.high[0] - self.low[0]) / 2`
  }],
  quiz: [
    ["You want the 10 largest of a billion numbers. Which heap do you keep?", ["A max-heap of all numbers", "A min-heap of size 10", "A max-heap of size 10"], 1, "The root is the smallest of your best ten, which is exactly the one to beat."],
    ["In an array heap, where are the children of index 3?", ["4 and 5", "6 and 7", "7 and 8"], 2, "2 × 3 + 1 and 2 × 3 + 2."],
    ["What does building a heap from n items at once cost?", ["O(n)", "O(n log n)", "O(n²)"], 0, "Most nodes are near the bottom and sink only a little. The sum of all the work is linear."]
  ]
});

DR.lessons.push({
  id: 'intervals', name: 'Intervals', min: 30, viz: ['mergeIntervals'],
  line: 'Sort them by the right end, or the right start, and overlaps become neighbours.',
  idea: [
    "Two intervals overlap when each one starts before the other ends. Comparing all pairs is `n²`. After sorting, an interval can only overlap the ones right next to it, so one pass is enough.",
    "**Sort by start** when you want to merge: keep the current block, extend its end while the next one starts inside it, otherwise begin a new block.",
    "**Sort by end** when you want to keep as many as possible: the one that finishes first leaves the most room.",
    "For \"how many at the same time\", use a **sweep line**. Turn each interval into two events, +1 at the start and -1 at the end, sort the events, and watch the running total. Its highest value is the number of rooms you need. A min-heap of end times gives the same result."
  ],
  cues: [
    "Meetings, bookings, ranges, segments",
    "\"Merge\", \"insert\" or \"remove the fewest\"",
    "\"Minimum number of rooms, platforms or groups\"",
    "\"Covered by the most\": sweep line"
  ],
  steps: [
    "Decide whether touching ends count as an overlap. Read the statement twice.",
    "Choose the sort key: start for merging, end for selecting.",
    "Write the overlap test once: `a.start < b.end && b.start < a.end`.",
    "For counting, make events and decide which comes first on a tie."
  ],
  cost: [['Merge', 'O(n log n)'], ['Insert into a sorted list', 'O(n)'], ['Most at one time', 'O(n log n)']],
  traps: [
    "When merging, the new end is `max(end, next.end)`. The next interval may lie completely inside.",
    "If one ends at 5 and another starts at 5, the order of events decides whether they clash.",
    "Sorting by end and then trying to merge does not work in one simple pass."
  ],
  code: [{
    name: 'Merge',
    note: 'Compare only with the last block you kept.',
    py: String.raw`def merge_all(v):
    out = []
    for start, end in sorted(v):
        if out and start <= out[-1][1]:
            out[-1][1] = max(out[-1][1], end)           # overlaps: extend
        else:
            out.append([start, end])                    # gap: new block
    return out`
  }, {
    name: 'Rooms needed',
    note: 'The heap holds the end times of rooms in use. Its top is the room that frees up first.',
    py: String.raw`import heapq

def rooms_needed(v):                         # [start, end), may touch
    ends = []
    for start, end in sorted(v):
        if ends and ends[0] <= start:
            heapq.heapreplace(ends, end)     # reuse that room
        else:
            heapq.heappush(ends, end)
    return len(ends)`
  }],
  quiz: [
    ["You want to keep as many non-overlapping intervals as possible. Sort by…", ["Start", "End", "Length"], 1, "Finishing early leaves the most room."],
    ["When merging [1, 10] with [2, 5], what is the new end?", ["5", "10", "15"], 1, "Take the maximum. The second interval is fully inside."],
    ["What does the highest running total in a sweep line mean?", ["The total length", "The largest number of intervals open at once", "The number of gaps"], 1, "Each start adds one and each end removes one."]
  ]
});

DR.lessons.push({
  id: 'graphs', name: 'Graph traversal', min: 45, viz: ['gridBfs', 'graphDfs'],
  line: 'Visit everything you can reach, and never visit anything twice.',
  idea: [
    "A graph is a set of things and the connections between them. The hard part is often **noticing** it: a grid of cells, words that differ by one letter, states of a lock. Ask what a node is and what an edge is, and the algorithm is usually standard.",
    "**DFS** follows one path to its end before trying the next. It is short to write with recursion and ideal for \"is it connected?\", \"how many groups?\" and \"is there a cycle?\".",
    "**BFS** moves in rings using a queue. The first time it reaches a node, it has used the fewest possible steps. So whenever every step costs the same and you need the **shortest** path, use BFS.",
    "**Multi-source BFS** starts with many nodes in the queue at once. Rotting oranges, distance to the nearest zero, spreading fire: pretend that one invisible node is connected to all sources, and nothing else changes."
  ],
  cues: [
    "\"Connected\", \"region\", \"island\", \"can you reach\"",
    "\"Fewest steps\" with equal costs: BFS",
    "\"Nearest X for every cell\": BFS from all X together",
    "\"Shortest sequence of changes\": states are nodes"
  ],
  steps: [
    "Define nodes and edges in one sentence.",
    "Build the neighbour lists, or a function that lists the neighbours.",
    "Mark a node as visited **when you add it**, not when you take it out.",
    "Loop over all nodes as starting points if the graph may be disconnected."
  ],
  cost: [['DFS or BFS', 'O(n + e)'], ['On a grid', 'O(mn)'], ['Space', 'O(n)']],
  traps: [
    "Marking visited too late in BFS. The same cell is queued many times.",
    "DFS does not find shortest paths.",
    "Recursive DFS on a large grid hits Python's recursion limit. Use BFS, or keep your own stack in a list."
  ],
  code: [{
    name: 'BFS on a grid',
    note: 'Steps from the start to every open cell, -1 if unreachable. Put many starts in the queue and it becomes multi-source.',
    py: String.raw`from collections import deque

def distances(wall, sr, sc):
    m, n = len(wall), len(wall[0])
    dist = [[-1] * n for _ in range(m)]
    dist[sr][sc] = 0
    q = deque([(sr, sc)])
    while q:
        r, c = q.popleft()
        for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nr, nc = r + dr, c + dc
            if 0 <= nr < m and 0 <= nc < n and not wall[nr][nc] and dist[nr][nc] == -1:
                dist[nr][nc] = dist[r][c] + 1    # mark when added
                q.append((nr, nc))
    return dist`
  }, {
    name: 'Count connected groups',
    note: 'Each time you find an unvisited node, a DFS swallows its whole group.',
    py: String.raw`def count_groups(n, edges):
    adj = [[] for _ in range(n)]
    for u, v in edges:
        adj[u].append(v)
        adj[v].append(u)
    seen = [False] * n

    def visit(u):
        seen[u] = True
        for v in adj[u]:
            if not seen[v]:
                visit(v)

    groups = 0
    for u in range(n):
        if not seen[u]:
            groups += 1
            visit(u)
    return groups`
  }],
  quiz: [
    ["Every step costs 1 and you need the fewest steps. Use…", ["DFS", "BFS", "Dijkstra"], 1, "BFS reaches nodes in order of distance. Dijkstra works too, but is slower for nothing."],
    ["When should BFS mark a cell as visited?", ["When it is taken out of the queue", "When it is put into the queue", "At the end of the level"], 1, "Otherwise several neighbours add the same cell."],
    ["For each cell you need the distance to the nearest hospital. Best approach?", ["BFS from every cell", "BFS once, starting from all hospitals", "DFS from every hospital"], 1, "All sources start at distance 0 and spread together."]
  ]
});

DR.lessons.push({
  id: 'topological-sort', name: 'Topological sort', min: 30, viz: ['kahn'],
  line: 'Do whatever has nothing left to wait for, again and again.',
  idea: [
    "When some tasks must come before others, draw an arrow from the earlier to the later one. A **topological order** is a line-up in which every arrow points forward. It exists exactly when there is no cycle, since tasks in a cycle all wait for each other.",
    "**Kahn's algorithm** copies what you would do by hand. Count the incoming arrows of each task. Tasks with zero can start now. Finish one, remove its arrows, and any task that drops to zero joins the queue. If you finish fewer than `n` tasks, the rest are stuck in a cycle.",
    "The **DFS** version writes a node down after everything it leads to is finished, then reverses the list. With three colours (unseen, in progress, done), meeting an in-progress node means a cycle.",
    "Once you have the order, DP on the graph is easy: when you reach a node, all of its predecessors are already final. Longest path, number of ways and earliest finishing time each take one pass."
  ],
  cues: [
    "\"Prerequisites\", \"dependencies\", \"build order\"",
    "\"Is there a cycle in a directed graph?\"",
    "Longest path in a graph without cycles",
    "Deducing an order from comparisons"
  ],
  steps: [
    "Settle the direction of the arrows: `[a, b]` often means b must come **before** a.",
    "Count incoming edges and queue the zeroes.",
    "Take one out, lower its neighbours, queue the new zeroes.",
    "Compare the number of processed nodes with `n`."
  ],
  cost: [['Order or cycle check', 'O(n + e)'], ['DP along the order', 'O(n + e)'], ['Space', 'O(n + e)']],
  traps: [
    "Reversed arrows are the most common mistake. Check with the sample.",
    "Two colours are not enough for DFS cycle detection in a directed graph.",
    "If the smallest valid order is wanted, use a min-heap in place of the queue."
  ],
  code: [{
    name: "Kahn's algorithm",
    note: 'Returns an empty list when there is a cycle.',
    py: String.raw`from collections import deque

def topo_order(n, edges):                # (a, b) means a before b
    adj = [[] for _ in range(n)]
    waiting = [0] * n
    for a, b in edges:
        adj[a].append(b)
        waiting[b] += 1
    ready = deque(u for u in range(n) if waiting[u] == 0)
    order = []
    while ready:
        u = ready.popleft()
        order.append(u)
        for v in adj[u]:
            waiting[v] -= 1
            if waiting[v] == 0:
                ready.append(v)
    return order if len(order) == n else []   # a cycle blocks the rest`
  }],
  quiz: [
    ["Kahn's algorithm stops after 7 of 10 nodes. What does that mean?", ["The graph is disconnected", "There is a cycle", "The start node was wrong"], 1, "The other three are waiting for each other."],
    ["Which graphs have a topological order?", ["All directed graphs", "Directed graphs without cycles", "Undirected graphs"], 1, "In a cycle there is no valid first element."],
    ["Why is DP easy along a topological order?", ["Nodes are sorted by value", "All predecessors are final when you reach a node", "There are fewer edges"], 1, "Every arrow points forward, so nothing changes behind you."]
  ]
});
