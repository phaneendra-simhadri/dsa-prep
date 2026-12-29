/* Problems to solve inside Skyline: graphs, topological sort, dynamic programming, math, design. The notation is explained in js/judge.js. */
DR.judge(String.raw`
## flood-fill
@ floodFill(image: List[List[int]], sr: int, sc: int, color: int) -> List[List[int]]
> image is a grid of colours. Start at row sr and column sc. Repaint this cell, and all cells of the same colour that are connected with it above, below, left or right, with color. Return the image.
* [[1, 1, 1], [1, 1, 0], [1, 0, 1]], 1, 1, 2 => [[2, 2, 2], [2, 2, 0], [2, 0, 1]]
* [[0, 0]], 0, 0, 0 => [[0, 0]]
* [[3]], 0, 0, 5 => [[5]]
% g = grid(1, 4, 1, 4, [0, 1, 1])
% g, ri(0, len(g) - 1), ri(0, len(g[0]) - 1), ri(0, 2)
old = image[sr][sc]

def paint(r, c):
    if 0 <= r < len(image) and 0 <= c < len(image[0]) and image[r][c] == old:
        image[r][c] = color
        for y, x in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
            paint(y, x)

if old != color:                    # otherwise painting would never end
    paint(sr, sc)
return image

## find-if-path-exists-in-graph
@ validPath(n: int, edges: List[List[int]], source: int, destination: int) -> bool
> The graph has the points 0 to n - 1, and each edge connects two of them in both directions. Return True if there is a way from source to destination.
* 3, [[0, 1], [1, 2]], 0, 2 => True
* 4, [[0, 1], [2, 3]], 0, 3 => False
* 1, [], 0, 0 => True
% n = ri(1, 7)
% n, edges(n, ri(0, 7)), ri(0, n - 1), ri(0, n - 1)
! 20000: n, [[i, i + 1] for i in range(n - 1)], 0, n - 1
near = [[] for _ in range(n)]
for a, b in edges:
    near[a].append(b)
    near[b].append(a)
seen, stack = {source}, [source]
while stack:
    x = stack.pop()
    for y in near[x]:
        if y not in seen:
            seen.add(y)
            stack.append(y)
return destination in seen

## find-the-town-judge
@ findJudge(n: int, trust: List[List[int]]) -> int
> A town has the people 1 to n, and [a, b] means that a trusts b. The judge trusts nobody and is trusted by everybody else. Return the judge, or -1 if there is none.
* 2, [[1, 2]] => 2
* 3, [[1, 3], [2, 3], [3, 1]] => -1
* 1, [] => 1
% n = ri(1, 4)
% j = ri(1, n)
% e = [[a, j] for a in range(1, n + 1) if a != j] + [[a + 1, b + 1] for a, b in edges(n, ri(0, 3), True) if a + 1 != j or chance(0.2)]
% e = [list(x) for x in sorted(set(map(tuple, e)))]
% n, mixed(e)[chance(0.2):]
! 20000: n, [[i, n] for i in range(1, n)]
score = [0] * (n + 1)
for a, b in trust:
    score[a] -= 1                   # whoever trusts cannot be the judge
    score[b] += 1
for x in range(1, n + 1):
    if score[x] == n - 1:
        return x
return -1

## number-of-islands
@ numIslands(grid: List[List[str]]) -> int
> "1" is land and "0" is water. Land cells that touch above, below, left or right belong to the same island. Return the number of islands.
* [["1", "1", "0"], ["0", "1", "0"], ["0", "0", "1"]] => 2
* [["0"]] => 0
* [["1", "0"], ["0", "1"]] => 2
% grid(1, 5, 1, 5, '01')
! 100: [['1'] * n for _ in range(n)]
rows, cols = len(grid), len(grid[0])
count = 0
for r in range(rows):
    for c in range(cols):
        if grid[r][c] != '1':
            continue
        count += 1                  # new land: sink the whole island
        grid[r][c] = '0'
        stack = [(r, c)]
        while stack:
            y, x = stack.pop()
            for ny, nx in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
                if 0 <= ny < rows and 0 <= nx < cols and grid[ny][nx] == '1':
                    grid[ny][nx] = '0'
                    stack.append((ny, nx))
return count

## max-area-of-island
@ maxAreaOfIsland(grid: List[List[int]]) -> int
> 1 is land and 0 is water. Land cells that touch above, below, left or right belong to the same island. Return the number of cells of the largest island, or 0 if there is no land.
* [[1, 1, 0], [0, 1, 0], [1, 0, 1]] => 3
* [[0, 0]] => 0
* [[1]] => 1
% grid(1, 5, 1, 5, [0, 1])
def area(r, c):
    if not (0 <= r < len(grid) and 0 <= c < len(grid[0])) or grid[r][c] == 0:
        return 0
    grid[r][c] = 0                  # counted, so never again
    return 1 + area(r + 1, c) + area(r - 1, c) + area(r, c + 1) + area(r, c - 1)

return max(area(r, c) for r in range(len(grid)) for c in range(len(grid[0])))

## number-of-provinces
@ findCircleNum(isConnected: List[List[int]]) -> int
> isConnected[i][j] is 1 if the cities i and j are directly connected. A province is a group of cities that are connected directly or through others. Return the number of provinces.
* [[1, 1, 0], [1, 1, 0], [0, 0, 1]] => 2
* [[1]] => 1
* [[1, 0], [0, 1]] => 2
% n = ri(1, 6)
% e = edges(n, ri(0, 6))
% [[int(a == b or [a, b] in e or [b, a] in e) for b in range(n)] for a in range(n)]
seen = set()

def visit(a):
    seen.add(a)
    for b, linked in enumerate(isConnected[a]):
        if linked and b not in seen:
            visit(b)

count = 0
for a in range(len(isConnected)):
    if a not in seen:
        count += 1
        visit(a)
return count

## clone-graph
@ cloneGraph(node: Optional['Node']) -> Optional['Node']
> Every node has val and neighbors, a list of nodes. You get node 1 of a connected graph, or None. Return node 1 of a complete copy made only of new nodes (create one with Node(val)). In the input, position i lists the neighbours of node i + 1.
* [[2, 4], [1, 3], [2, 4], [1, 3]] => [[2, 4], [1, 3], [2, 4], [1, 3]]
* [[]] => [[]]
* [] => []
+ class Node:
+     def __init__(self, val: int = 0, neighbors: List['Node'] = None):
+         self.val = val
+         self.neighbors = neighbors if neighbors is not None else []
+ def compare(S, v):
+     old = [Node(i + 1) for i in range(len(v))]
+     for n, near in zip(old, v): n.neighbors = [old[i - 1] for i in near]
+     first = S.cloneGraph(old[0] if old else None); seen, todo = {}, [first] if first else []
+     while todo and len(seen) < 999:
+         n = todo.pop()
+         if any(n is x for x in old): return 'a node of the old graph is part of the copy'
+         if id(n) not in seen: seen[id(n)] = n; todo += n.neighbors
+     return [[m.val for m in n.neighbors] for n in sorted(seen.values(), key=lambda n: n.val)]
$ compare(S, a[0])
% n = ri(0, 6)
% e = [[i, ri(0, i - 1)] for i in range(1, n)] + (edges(n, ri(0, 3)) if n > 2 else [])
% e = {(min(a, b), max(a, b)) for a, b in e}
% [[b + 1 for b in range(n) if (min(a, b), max(a, b)) in e] for a in range(n)]
copies = {}                         # old node -> new node

def copy_of(old):
    if old in copies:
        return copies[old]
    copies[old] = Node(old.val)     # remember it before going on: the graph has circles
    copies[old].neighbors = [copy_of(n) for n in old.neighbors]
    return copies[old]

return copy_of(node) if node else None

## rotting-oranges
@ orangesRotting(grid: List[List[int]]) -> int
> 0 is an empty cell, 1 a fresh orange and 2 a rotten one. Every minute, all fresh oranges directly above, below, left or right of a rotten one rot. Return the number of minutes until no fresh one is left, or -1 if that never happens.
* [[2, 1, 1], [1, 1, 0], [0, 1, 1]] => 4
* [[2, 0, 1]] => -1
* [[0, 2]] => 0
% grid(1, 4, 1, 4, [0, 1, 1, 1, 2])
! 100: [[2] + [1] * (n - 1)] + [[1] * n for _ in range(n - 1)]
rows, cols = len(grid), len(grid[0])
fresh = sum(row.count(1) for row in grid)
rotten = [(r, c) for r in range(rows) for c in range(cols) if grid[r][c] == 2]
minutes = 0
while rotten and fresh:
    minutes += 1
    new = []
    for r, c in rotten:             # everything that rots in this minute
        for y, x in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
            if 0 <= y < rows and 0 <= x < cols and grid[y][x] == 1:
                grid[y][x] = 2
                fresh -= 1
                new.append((y, x))
    rotten = new
return -1 if fresh else minutes

## 01-matrix
@ updateMatrix(mat: List[List[int]]) -> List[List[int]]
> mat holds only 0 and 1, with at least one 0. For each cell, return the number of steps to the nearest 0, going up, down, left and right.
* [[0, 0, 0], [0, 1, 0], [1, 1, 1]] => [[0, 0, 0], [0, 1, 0], [1, 2, 1]]
* [[0]] => [[0]]
* [[1, 1, 0]] => [[2, 1, 0]]
% g = grid(1, 5, 1, 5, [0, 1, 1])
% need(any(0 in r for r in g))
% g
! 100: [[0] + [1] * (n - 1)] + [[1] * n for _ in range(n - 1)]
rows, cols = len(mat), len(mat[0])
steps = [[-1] * cols for _ in range(rows)]
queue = deque()
for r in range(rows):
    for c in range(cols):
        if mat[r][c] == 0:          # start from all zeros at once
            steps[r][c] = 0
            queue.append((r, c))
while queue:
    r, c = queue.popleft()
    for y, x in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
        if 0 <= y < rows and 0 <= x < cols and steps[y][x] < 0:
            steps[y][x] = steps[r][c] + 1
            queue.append((y, x))
return steps

## surrounded-regions
@ solve(board: List[List[str]]) -> None
> The board holds "X" and "O". A group of connected "O" cells (above, below, left, right) is surrounded if none of them lies on the edge of the board. Turn all surrounded groups into "X", in place. Return nothing.
* [["X", "X", "X"], ["X", "O", "X"], ["X", "X", "O"]] => [["X", "X", "X"], ["X", "X", "X"], ["X", "X", "O"]]
* [["O"]] => [["O"]]
* [["X", "O", "X"], ["X", "O", "X"], ["X", "X", "X"]] => [["X", "O", "X"], ["X", "O", "X"], ["X", "X", "X"]]
% grid(1, 5, 1, 5, 'XXO')
rows, cols = len(board), len(board[0])
stack = [(r, c) for r in range(rows) for c in range(cols) if r in (0, rows - 1) or c in (0, cols - 1)]
safe = set()
while stack:                        # everything that hangs together with the edge
    r, c = stack.pop()
    if 0 <= r < rows and 0 <= c < cols and board[r][c] == 'O' and (r, c) not in safe:
        safe.add((r, c))
        stack += [(r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)]
for r in range(rows):
    for c in range(cols):
        if (r, c) not in safe:
            board[r][c] = 'X'

## pacific-atlantic-water-flow
@ pacificAtlantic(heights: List[List[int]]) -> List[List[int]]
> Rain falls on a grid of heights. Water flows to a neighbour above, below, left or right that is not higher. One ocean lies along the top and the left edge, the other along the bottom and the right edge. Return all cells [row, column] from which water can reach both oceans, in any order.
* [[1, 2], [4, 3]] => [[0, 1], [1, 0], [1, 1]]
* [[5]] => [[0, 0]]
* [[3, 3, 3], [3, 1, 3], [3, 3, 3]] => [[0, 0], [0, 1], [0, 2], [1, 0], [1, 2], [2, 0], [2, 1], [2, 2]]
% grid(1, 4, 1, 4, range(5))
~ any order
rows, cols = len(heights), len(heights[0])

def reach(stack):                   # walk uphill from the edge
    seen = set(stack)
    while stack:
        r, c = stack.pop()
        for y, x in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
            if 0 <= y < rows and 0 <= x < cols and (y, x) not in seen and heights[y][x] >= heights[r][c]:
                seen.add((y, x))
                stack.append((y, x))
    return seen

first = reach([(0, c) for c in range(cols)] + [(r, 0) for r in range(rows)])
second = reach([(rows - 1, c) for c in range(cols)] + [(r, cols - 1) for r in range(rows)])
return [[r, c] for r, c in first & second]

## is-graph-bipartite
@ isBipartite(graph: List[List[int]]) -> bool
> graph[i] lists the neighbours of point i. Return True if the points can be split into two groups so that every edge runs between the groups. The graph may have several separate parts.
* [[1, 3], [0, 2], [1, 3], [0, 2]] => True
* [[1, 2], [0, 2], [0, 1]] => False
* [[]] => True
% n = ri(1, 6)
% e = edges(n, ri(0, 7))
% [[b for b in range(n) if [a, b] in e or [b, a] in e] for a in range(n)]
side = {}
for start in range(len(graph)):
    if start in side:
        continue
    side[start] = 0
    stack = [start]
    while stack:
        a = stack.pop()
        for b in graph[a]:
            if b not in side:
                side[b] = 1 - side[a]         # neighbours go to the other group
                stack.append(b)
            elif side[b] == side[a]:
                return False
return True

## keys-and-rooms
@ canVisitAllRooms(rooms: List[List[int]]) -> bool
> rooms[i] lists the keys that lie in room i. Only room 0 is open at the start, and a key opens the room with its number. Return True if you can get into every room.
* [[1], [2], []] => True
* [[1], [], [0]] => False
* [[]] => True
% n = ri(1, 6)
% [sorted(set(ints(0, 2, 0, n - 1))) for _ in range(n)]
seen, stack = {0}, [0]
while stack:
    for key in rooms[stack.pop()]:
        if key not in seen:
            seen.add(key)
            stack.append(key)
return len(seen) == len(rooms)

## shortest-path-in-binary-matrix
@ shortestPathBinaryMatrix(grid: List[List[int]]) -> int
> The grid is n by n, and you may only step on cells with a 0, in all eight directions. Return the number of cells on the shortest way from the top left to the bottom right corner, both included, or -1 if there is none.
* [[0, 1], [1, 0]] => 2
* [[0, 0, 0], [1, 1, 0], [1, 1, 0]] => 4
* [[1]] => -1
% n = ri(1, 5)
% grid(n, n, n, n, [0, 0, 1])
! 100: [[0] * n for _ in range(n)]
n = len(grid)
if grid[0][0] or grid[n - 1][n - 1]:
    return -1
queue, seen = deque([(0, 0, 1)]), {(0, 0)}
while queue:
    r, c, length = queue.popleft()
    if r == c == n - 1:
        return length
    for y in range(r - 1, r + 2):
        for x in range(c - 1, c + 2):
            if 0 <= y < n and 0 <= x < n and not grid[y][x] and (y, x) not in seen:
                seen.add((y, x))
                queue.append((y, x, length + 1))
return -1

## course-schedule
@ canFinish(numCourses: int, prerequisites: List[List[int]]) -> bool
> There are the courses 0 to numCourses - 1. [a, b] means that you have to finish b before a. Return True if you can finish all courses.
* 2, [[1, 0]] => True
* 2, [[1, 0], [0, 1]] => False
* 3, [] => True
% n = ri(1, 6)
% n, edges(n, ri(0, 7), True)
! 5000: n, [[i + 1, i] for i in range(n - 1)]
after = [[] for _ in range(numCourses)]
missing = [0] * numCourses          # how many earlier courses are still open
for a, b in prerequisites:
    after[b].append(a)
    missing[a] += 1
ready = [c for c in range(numCourses) if missing[c] == 0]
for c in ready:                     # the list grows while we go through it
    for a in after[c]:
        missing[a] -= 1
        if missing[a] == 0:
            ready.append(a)
return len(ready) == numCourses

## course-schedule-ii
@ findOrder(numCourses: int, prerequisites: List[List[int]]) -> List[int]
> There are the courses 0 to numCourses - 1. [a, b] means that you have to finish b before a. Return an order in which you can take all courses. If there are several, any of them is right. If there is none, return [].
* 4, [[1, 0], [2, 0], [3, 1], [3, 2]] => [0, 1, 2, 3]
* 2, [[0, 1], [1, 0]] => []
* 1, [] => [0]
% n = ri(1, 6)
% n, edges(n, ri(0, 6), True)
! 2000: n, [[i + 1, i] for i in range(n - 1)]
~ got == [] if want == [] else isinstance(got, list) and sorted(got) == list(range(a[0])) and (lambda place: all(place[y] < place[x] for x, y in a[1]))({c: i for i, c in enumerate(got)})
after = [[] for _ in range(numCourses)]
missing = [0] * numCourses
for a, b in prerequisites:
    after[b].append(a)
    missing[a] += 1
order = [c for c in range(numCourses) if missing[c] == 0]
for c in order:
    for a in after[c]:
        missing[a] -= 1
        if missing[a] == 0:
            order.append(a)
return order if len(order) == numCourses else []

## find-eventual-safe-states
@ eventualSafeNodes(graph: List[List[int]]) -> List[int]
> graph[i] lists the points that arrows lead to from point i. A point is safe if every way from it comes to an end instead of running in a circle. Return all safe points from small to large.
* [[1, 2], [2, 3], [5], [0], [5], [], []] => [2, 4, 5, 6]
* [[]] => [0]
* [[1], [0]] => []
% n = ri(1, 6)
% e = edges(n, ri(0, 7), True)
% [sorted(b for x, b in e if x == a) for a in range(n)]
state = {}                          # missing: new, False: on the current way or unsafe, True: safe

def safe(a):
    if a not in state:
        state[a] = False
        state[a] = all(safe(b) for b in graph[a])
    return state[a]

return [a for a in range(len(graph)) if safe(a)]

## minimum-height-trees
@ findMinHeightTrees(n: int, edges: List[List[int]]) -> List[int]
> The points 0 to n - 1 are connected as a tree. If you choose a point as the root, the tree gets a certain height. Return all roots that give the smallest height, in any order.
* 4, [[1, 0], [1, 2], [1, 3]] => [1]
* 2, [[0, 1]] => [0, 1]
* 1, [] => [0]
% n = ri(1, 8)
% p = mixed(range(n))
% n, [[p[i], p[ri(0, i - 1)]] for i in range(1, n)]
! 10000: n, [[i, i + 1] for i in range(n - 1)]
~ any order
near = [set() for _ in range(n)]
for a, b in edges:
    near[a].add(b)
    near[b].add(a)
left, leaves = n, [a for a in range(n) if len(near[a]) < 2]
while left > 2:                     # take away all leaves, again and again
    left -= len(leaves)
    new = []
    for a in leaves:
        b = near[a].pop()
        near[b].remove(a)
        if len(near[b]) == 1:
            new.append(b)
    leaves = new
return leaves

## find-all-possible-recipes-from-given-supplies
@ findAllRecipes(recipes: List[str], ingredients: List[List[str]], supplies: List[str]) -> List[str]
> ingredients[i] lists what recipes[i] needs. You have an endless amount of everything in supplies, and what you have cooked can go into other recipes. Return all recipes you can make, in any order.
* ["bread", "sandwich"], [["flour"], ["bread", "ham"]], ["flour", "ham"] => ["bread", "sandwich"]
* ["a"], [["b"]], ["c"] => []
* ["p", "q"], [["q"], ["p"]], ["x"] => []
% n = ri(1, 5)
% r = list('PQRST'[:n])
% r, [R.sample([x for x in r + list('abc') if x != y], ri(1, 3)) for y in r], R.sample('abc', ri(1, 3))
~ any order
used_in, missing = defaultdict(list), {}
for name, needs in zip(recipes, ingredients):
    missing[name] = len(needs)
    for x in needs:
        used_in[x].append(name)
out, ready = [], list(supplies)
for x in ready:
    for name in used_in[x]:
        missing[name] -= 1
        if missing[name] == 0:
            out.append(name)
            ready.append(name)      # it is an ingredient now
return out

## climbing-stairs
@ climbStairs(n: int) -> int
> You climb n steps and take 1 or 2 at a time. Return in how many different ways you can reach the top. n can be up to 90.
* 2 => 2
* 5 => 8
* 1 => 1
% ri(1, 20)
! 90: n
a, b = 1, 1                         # ways to reach the step before, and this one
for _ in range(n - 1):
    a, b = b, a + b
return b

## min-cost-climbing-stairs
@ minCostClimbingStairs(cost: List[int]) -> int
> Leaving step i costs cost[i], and then you climb one or two steps. You start on step 0 or on step 1. Return the lowest cost to get past the last step.
* [10, 15, 20] => 15
* [1, 100, 1, 1, 100, 1] => 4
* [5, 4] => 4
% ints(2, 9, 0, 9)
! 900: ints(n, n, 0, 99)
a = b = 0                           # the cost to stand two steps back, and one step back
for i in range(2, len(cost) + 1):
    a, b = b, min(a + cost[i - 2], b + cost[i - 1])
return b

## house-robber
@ rob(nums: List[int]) -> int
> nums[i] is what you can take from house i. You cannot take from two houses next to each other. Return the largest total.
* [2, 7, 9, 3, 1] => 12
* [2, 1, 1, 2] => 4
* [5] => 5
% ints(1, 9, 0, 9)
! 400: ints(n, n, 0, 400)
skip = take = 0                     # the best without, and with the house before
for x in nums:
    skip, take = max(skip, take), skip + x
return max(skip, take)

## house-robber-ii
@ rob(nums: List[int]) -> int
> The houses stand in a circle, so the first and the last one are neighbours. You cannot take from two neighbouring houses. Return the largest total.
* [2, 3, 2] => 3
* [1, 2, 3, 1] => 4
* [6] => 6
% ints(1, 9, 0, 9)
! 400: ints(n, n, 0, 400)
def line(houses):
    skip = take = 0
    for x in houses:
        skip, take = max(skip, take), skip + x
    return max(skip, take)

if len(nums) == 1:
    return nums[0]
return max(line(nums[1:]), line(nums[:-1]))   # leave out the first or the last

## decode-ways
@ numDecodings(s: str) -> int
> Letters are written as numbers: A as 1, B as 2, up to Z as 26. Return in how many ways the digits in s can be read as letters. No number has a leading zero, so "06" is not F.
* "12" => 2
* "226" => 3
* "06" => 0
% word(1, 8, '0112267')
! 80: '1' * n
before, ways = 0, 1                 # ways to read s without its last digit, and s so far
for i, c in enumerate(s):
    new = ways if c != '0' else 0
    if i and 10 <= int(s[i - 1:i + 1]) <= 26:
        new += before
    before, ways = ways, new
return ways

## word-break
@ wordBreak(s: str, wordDict: List[str]) -> bool
> Return True if s can be cut into words of wordDict. A word can be used several times.
* "sunflower", ["sun", "flower", "low"] => True
* "catsandog", ["cats", "dog", "sand", "and", "cat"] => False
* "aaa", ["aa"] => False
% word(1, 9, 'ab'), sorted(set(words(1, 4, 1, 4, 'ab')))
! 300: 'a' * (n - 1) + 'b', ['a' * i for i in range(1, 11)]
words = set(wordDict)
longest = max(map(len, words))
can = [True] + [False] * len(s)     # can[i]: the first i letters can be cut
for i in range(1, len(s) + 1):
    can[i] = any(can[j] and s[j:i] in words for j in range(max(0, i - longest), i))
return can[-1]

## maximum-product-subarray
@ maxProduct(nums: List[int]) -> int
> Return the largest product of a stretch of neighbouring elements. The stretch has at least one element.
* [2, 3, -2, 4] => 6
* [-2, 0, -1] => 0
* [-2, 3, -4] => 24
% ints(1, 8, -4, 4)
! 20000: [1, -1] * (n // 2)
best = high = low = nums[0]
for x in nums[1:]:                  # a negative number turns the lowest into the highest
    high, low = max(x, high * x, low * x), min(x, high * x, low * x)
    best = max(best, high)
return best

## delete-and-earn
@ deleteAndEarn(nums: List[int]) -> int
> Choose a number x from nums: you earn x points and it disappears, together with every x - 1 and every x + 1. Repeat this until nothing is left. Return the most points you can earn.
* [3, 4, 2] => 6
* [2, 2, 3, 3, 3, 4] => 9
* [1] => 1
% ints(1, 9, 1, 7)
! 20000: ints(n, n, 1, 10000)
count = Counter(nums)
skip = take = 0                     # like the houses in a row: x and x + 1 are neighbours
for x in range(1, max(nums) + 1):
    skip, take = max(skip, take), skip + x * count[x]
return max(skip, take)

## integer-break
@ integerBreak(n: int) -> int
> Write n as a sum of at least two positive whole numbers so that their product is as large as possible. Return that product.
* 10 => 36
* 2 => 1
* 5 => 6
% ri(2, 30)
! 58: n
best = [0, 1] + [0] * (n - 1)
for x in range(2, n + 1):
    for part in range(1, x):        # cut off one part, and leave the rest or cut it further
        best[x] = max(best[x], part * max(x - part, best[x - part]))
return best[n]

## minimum-cost-for-tickets
@ mincostTickets(days: List[int], costs: List[int]) -> int
> days lists the days of the year (1 to 365) on which you travel, sorted. A ticket for 1, 7 or 30 days in a row costs costs[0], costs[1] or costs[2]. Return the lowest cost that covers all travel days.
* [1, 4, 6, 7, 8, 20], [2, 7, 15] => 11
* [5], [3, 2, 9] => 2
* [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 30, 31], [2, 7, 15] => 17
% sorted(some(1, 10, 1, 45)), [ri(1, 4), ri(3, 12), ri(8, 30)]
! 365: list(range(1, n + 1)), [2, 7, 15]
travel = set(days)
cost = [0] * (days[-1] + 1)         # cost[d]: everything up to day d is covered
for d in range(1, days[-1] + 1):
    if d not in travel:
        cost[d] = cost[d - 1]
    else:
        cost[d] = min(cost[max(0, d - length)] + price for length, price in zip((1, 7, 30), costs))
return cost[-1]

## unique-paths
@ uniquePaths(m: int, n: int) -> int
> The grid has m rows and n columns. You start at the top left and only move right or down. Return the number of ways to the bottom right.
* 3, 7 => 28
* 3, 2 => 3
* 1, 1 => 1
% ri(1, 7), ri(1, 7)
! 60: n, n
row = [1] * n
for _ in range(m - 1):
    for c in range(1, n):
        row[c] += row[c - 1]        # from above, plus from the left
return row[-1]

## unique-paths-ii
@ uniquePathsWithObstacles(obstacleGrid: List[List[int]]) -> int
> You start at the top left of the grid and only move right or down. Cells with a 1 are blocked. Return the number of ways to the bottom right.
* [[0, 0, 0], [0, 1, 0], [0, 0, 0]] => 2
* [[0, 1], [0, 0]] => 1
* [[1]] => 0
% grid(1, 5, 1, 5, [0, 0, 0, 1])
! 50: [[0] * n for _ in range(n)]
ways = [1] + [0] * (len(obstacleGrid[0]) - 1)
for row in obstacleGrid:
    for c, blocked in enumerate(row):
        if blocked:
            ways[c] = 0
        elif c:
            ways[c] += ways[c - 1]
return ways[-1]

## minimum-path-sum
@ minPathSum(grid: List[List[int]]) -> int
> You go from the top left to the bottom right and only move right or down. Return the smallest sum of the numbers on such a way, both corners included.
* [[1, 3, 1], [1, 5, 1], [4, 2, 1]] => 7
* [[1, 2, 3], [4, 5, 6]] => 12
* [[8]] => 8
% grid(1, 5, 1, 5, range(10))
! 100: grid(n, n, n, n, range(100))
row = [0] + [inf] * (len(grid[0]) - 1)
for numbers in grid:
    for c, x in enumerate(numbers):
        row[c] = x + min(row[c], row[c - 1] if c else inf)
return row[-1]

## triangle
@ minimumTotal(triangle: List[List[int]]) -> int
> Row i of the triangle has i + 1 numbers. Go from the top to the last row. From place j you step to place j or j + 1 of the next row. Return the smallest sum of such a way.
* [[2], [3, 4], [6, 5, 7], [4, 1, 8, 3]] => 11
* [[-10]] => -10
* [[1], [5, 2], [0, 9, 9]] => 6
% [ints(i, i, -5, 9) for i in range(1, ri(1, 6) + 1)]
! 100: [ints(i, i, -99, 99) for i in range(1, n + 1)]
best = triangle[-1][:]
for row in reversed(triangle[:-1]):           # from the bottom up
    for j, x in enumerate(row):
        best[j] = x + min(best[j], best[j + 1])
return best[0]

## minimum-falling-path-sum
@ minFallingPathSum(matrix: List[List[int]]) -> int
> The matrix is n by n. Start anywhere in the first row and go down to the last. Each step leads to the cell directly below, or to the one left or right of that. Return the smallest sum of such a way.
* [[2, 1, 3], [6, 5, 4], [7, 8, 9]] => 13
* [[-5]] => -5
* [[1, 9], [9, 1]] => 2
% n = ri(1, 5)
% grid(n, n, n, n, range(-5, 10))
! 100: grid(n, n, n, n, range(-99, 100))
best = matrix[0]
for row in matrix[1:]:
    best = [x + min(best[max(0, c - 1):c + 2]) for c, x in enumerate(row)]
return min(best)

## maximal-square
@ maximalSquare(matrix: List[List[str]]) -> int
> The matrix holds "0" and "1". Return the area of the largest square that has only ones.
* [["1", "0", "1"], ["1", "1", "1"], ["1", "1", "1"]] => 4
* [["0"]] => 0
* [["0", "1"], ["1", "0"]] => 1
% grid(1, 5, 1, 5, '0111')
! 200: [['1'] * n for _ in range(n)]
best = 0
side = [0] * (len(matrix[0]) + 1)   # the largest square that ends at each cell
for row in matrix:
    corner = 0
    for c, x in enumerate(row, 1):
        above = side[c]
        side[c] = 1 + min(above, side[c - 1], corner) if x == '1' else 0
        corner = above
        best = max(best, side[c])
return best * best

## count-square-submatrices-with-all-ones
@ countSquares(matrix: List[List[int]]) -> int
> The matrix holds 0 and 1. Count all squares, of every size, that have only ones.
* [[0, 1, 1], [1, 1, 1], [0, 1, 1]] => 9
* [[0]] => 0
* [[1, 1], [1, 1]] => 5
% grid(1, 5, 1, 5, [0, 1, 1, 1])
! 200: [[1] * n for _ in range(n)]
total = 0
for r, row in enumerate(matrix):
    for c in range(len(row)):
        if row[c] and r and c:      # the largest square that ends here; as many squares end here
            row[c] = 1 + min(row[c - 1], matrix[r - 1][c], matrix[r - 1][c - 1])
        total += row[c]
return total

## partition-equal-subset-sum
@ canPartition(nums: List[int]) -> bool
> Return True if the numbers can be split into two groups with the same sum.
* [1, 5, 11, 5] => True
* [1, 2, 3, 5] => False
* [3, 3] => True
% ints(1, 8, 1, 9)
! 100: [100] * (n - 1) + [98, 1, 1]
total = sum(nums)
if total % 2:
    return False
sums = {0}                          # every sum that some group can have
for x in nums:
    sums |= {s + x for s in sums if s + x <= total // 2}
return total // 2 in sums

## coin-change
@ coinChange(coins: List[int], amount: int) -> int
> You have any number of each coin. Return the smallest number of coins that add up to amount, or -1 if it is not possible.
* [1, 2, 5], 11 => 3
* [2], 3 => -1
* [1, 3, 4], 6 => 2
% some(1, 4, 1, 9), ri(0, 25)
! 5000: [186, 83, 40, 25], n
best = [0] + [inf] * amount
for x in range(1, amount + 1):
    for c in coins:
        if c <= x:
            best[x] = min(best[x], best[x - c] + 1)
return best[amount] if best[amount] < inf else -1

## coin-change-ii
@ change(amount: int, coins: List[int]) -> int
> You have any number of each coin. Return in how many ways they can add up to amount. The order of the coins does not count.
* 5, [1, 2, 5] => 4
* 3, [2] => 0
* 0, [7] => 1
% ri(0, 20), some(1, 4, 1, 9)
! 2000: n, [1, 2, 5, 10, 20, 50]
ways = [1] + [0] * amount
for c in coins:                     # coin by coin, so every order counts only once
    for x in range(c, amount + 1):
        ways[x] += ways[x - c]
return ways[amount]

## target-sum
@ findTargetSumWays(nums: List[int], target: int) -> int
> Put a plus or a minus in front of every number. Return in how many ways the result is target.
* [1, 1, 1, 1, 1], 3 => 5
* [1], 1 => 1
* [0, 2], 2 => 2
% ints(1, 7, 0, 4), ri(-5, 7)
! 60: [1] * n, 10
ways = Counter([0])                 # sum -> number of ways to get it
for x in nums:
    new = Counter()
    for s, n in ways.items():
        new[s + x] += n
        new[s - x] += n
    ways = new
return ways[target]

## perfect-squares
@ numSquares(n: int) -> int
> Return the smallest number of square numbers (1, 4, 9, 16, ...) that add up to n.
* 12 => 3
* 13 => 2
* 1 => 1
% ri(1, 90)
! 5000: n
best = [0]
for x in range(1, n + 1):
    best.append(1 + min(best[x - i * i] for i in range(1, isqrt(x) + 1)))
return best[n]

## combination-sum-iv
@ combinationSum4(nums: List[int], target: int) -> int
> All numbers are different and positive. Return how many ordered lists of them add up to target. A number can be used several times, and the same numbers in another order count again.
* [1, 2, 3], 4 => 7
* [9], 3 => 0
* [2, 5], 7 => 2
% some(1, 4, 1, 6), ri(1, 14)
! 200: [1, 2, 3], n
ways = [1] + [0] * target
for total in range(1, target + 1):  # total by total: the last number can be any
    ways[total] = sum(ways[total - x] for x in nums if x <= total)
return ways[target]

## longest-common-subsequence
@ longestCommonSubsequence(text1: str, text2: str) -> int
> Cross out letters in both texts, without changing their order, so that the same text remains. Return the largest length it can have.
* "abcde", "ace" => 3
* "abc", "xyz" => 0
* "ab", "ba" => 1
% word(1, 7), word(1, 7)
! 600: word(n, n), word(n, n)
row = [0] * (len(text2) + 1)
for a in text1:
    corner = 0
    for j, b in enumerate(text2, 1):
        above = row[j]
        row[j] = corner + 1 if a == b else max(above, row[j - 1])
        corner = above
return row[-1]

## longest-increasing-subsequence
@ lengthOfLIS(nums: List[int]) -> int
> Cross out numbers, without changing the order, so that the rest strictly increases. Return the largest number of elements that can remain.
* [10, 9, 2, 5, 3, 7, 101, 18] => 4
* [7, 7] => 1
* [1, 3, 2, 4] => 3
% ints(1, 9, 0, 9)
! 2500: ints(n, n, 0, 9999)
ends = []                           # ends[i]: the smallest end of a rising row of i + 1 numbers
for x in nums:
    i = bisect_left(ends, x)
    ends[i:i + 1] = [x]
return len(ends)

## edit-distance
@ minDistance(word1: str, word2: str) -> int
> In one step you insert a letter, delete one or replace one. Return the smallest number of steps that turn word1 into word2.
* "horse", "ros" => 3
* "", "ab" => 2
* "same", "same" => 0
% word(0, 6), word(0, 6)
! 400: word(n, n), word(n, n)
row = list(range(len(word2) + 1))   # from the empty word: insert everything
for i, a in enumerate(word1, 1):
    corner, row[0] = row[0], i
    for j, b in enumerate(word2, 1):
        above = row[j]
        row[j] = corner if a == b else 1 + min(corner, above, row[j - 1])
        corner = above
return row[-1]

## longest-palindromic-substring
@ longestPalindrome(s: str) -> str
> Return the longest stretch of neighbouring letters that reads the same from both ends. If several have the same length, any of them is right.
* "babad" => "bab"
* "cbbd" => "bb"
* "a" => "a"
% word(1, 9, 'abc')
! 600: 'ab' * (n // 2)
~ isinstance(got, str) and len(got) == len(want) and got in a[0] and got == got[::-1]
best = ''
for middle in range(len(s)):
    for i, j in ((middle, middle), (middle, middle + 1)):            # odd and even length
        while i >= 0 and j < len(s) and s[i] == s[j]:
            i, j = i - 1, j + 1
        if j - i - 1 > len(best):
            best = s[i + 1:j]
return best

## palindromic-substrings
@ countSubstrings(s: str) -> int
> Count the stretches of neighbouring letters that read the same from both ends. Equal stretches at different places count separately.
* "aaa" => 6
* "abc" => 3
* "aba" => 4
% word(1, 9, 'ab')
! 600: 'a' * n
count = 0
for middle in range(len(s)):
    for i, j in ((middle, middle), (middle, middle + 1)):
        while i >= 0 and j < len(s) and s[i] == s[j]:
            count += 1
            i, j = i - 1, j + 1
return count

## longest-palindromic-subsequence
@ longestPalindromeSubseq(s: str) -> int
> Cross out letters, without changing the order, so that the rest reads the same from both ends. Return the largest number of letters that can remain.
* "bbbab" => 4
* "abc" => 1
* "abcba" => 5
% word(1, 9, 'abc')
! 600: word(n, n, 'abcd')
row = [0] * len(s)                  # row[j]: the best inside s[i..j]
for i in reversed(range(len(s))):
    inside, row[i] = 0, 1
    for j in range(i + 1, len(s)):
        below = row[j]
        row[j] = inside + 2 if s[i] == s[j] else max(below, row[j - 1])
        inside = below
return row[-1]

## delete-operation-for-two-strings
@ minDistance(word1: str, word2: str) -> int
> In one step you delete one letter from either word. Return the smallest number of steps until both words are the same.
* "sea", "eat" => 2
* "abc", "abc" => 0
* "ab", "cd" => 4
% word(1, 7), word(1, 7)
! 400: word(n, n), word(n, n)
row = list(range(len(word2) + 1))
for i, a in enumerate(word1, 1):
    corner, row[0] = row[0], i
    for j, b in enumerate(word2, 1):
        above = row[j]
        row[j] = corner if a == b else 1 + min(above, row[j - 1])
        corner = above
return row[-1]

## number-of-longest-increasing-subsequence
@ findNumberOfLIS(nums: List[int]) -> int
> Cross out numbers so that the rest strictly increases and is as long as possible. Return in how many ways that can be done. Different positions count as different ways.
* [1, 3, 5, 4, 7] => 2
* [2, 2, 2] => 3
* [4] => 1
% ints(1, 9, 0, 7)
! 600: ints(n, n, 0, 999)
length, ways = [1] * len(nums), [1] * len(nums)
for i in range(len(nums)):
    for j in range(i):
        if nums[j] < nums[i]:
            if length[j] + 1 > length[i]:
                length[i], ways[i] = length[j] + 1, ways[j]
            elif length[j] + 1 == length[i]:
                ways[i] += ways[j]
best = max(length)
return sum(w for n, w in zip(length, ways) if n == best)

## greatest-common-divisor-of-strings
@ gcdOfStrings(str1: str, str2: str) -> str
> A text t divides s if s is t written several times in a row. Return the longest text that divides both str1 and str2, or "" if there is none.
* "ABCABC", "ABC" => "ABC"
* "ABABAB", "ABAB" => "AB"
* "LEET", "CODE" => ""
% t = word(1, 3, 'AB')
% t * ri(1, 4), t * ri(1, 4) + pick(['', '', 'A'])
if str1 + str2 != str2 + str1:      # equal only if both repeat the same part
    return ''
return str1[:gcd(len(str1), len(str2))]

## reverse-integer
@ reverse(x: int) -> int
> Reverse the digits of x and keep its sign. Return 0 if the result is below -2147483648 or above 2147483647.
* 123 => 321
* -120 => -21
* 1534236469 => 0
% pick([ri(-999, 999), ri(-2 ** 31, 2 ** 31 - 1)])
sign, rest, out = (-1 if x < 0 else 1), abs(x), 0
while rest:
    out = out * 10 + rest % 10
    rest //= 10
out *= sign
return out if -2 ** 31 <= out < 2 ** 31 else 0

## count-primes
@ countPrimes(n: int) -> int
> Return how many prime numbers are smaller than n.
* 10 => 4
* 2 => 0
* 0 => 0
% ri(0, 120)
! 1000000: n
if n < 3:
    return 0
prime = [True] * n
prime[0] = prime[1] = False
for p in range(2, isqrt(n) + 1):
    if prime[p]:                    # cross out all multiples of p
        prime[p * p::p] = [False] * len(range(p * p, n, p))
return sum(prime)

## factorial-trailing-zeroes
@ trailingZeroes(n: int) -> int
> n! is 1 * 2 * ... * n. Return how many zeros stand at its end.
* 5 => 1
* 3 => 0
* 30 => 7
% ri(0, 130)
! 1000000000: n
count = 0
while n:                            # every factor 5 meets a factor 2 and gives a zero
    n //= 5
    count += n
return count

## minimum-moves-to-equal-array-elements-ii
@ minMoves2(nums: List[int]) -> int
> In one move you make one number larger or smaller by 1. Return the smallest number of moves until all numbers are equal.
* [1, 2, 3] => 2
* [1, 10, 2, 9] => 16
* [7] => 0
% ints(1, 7, -9, 9)
! 50000: ints(n, n, -10 ** 6, 10 ** 6)
nums.sort()
middle = nums[len(nums) // 2]       # the median is the best meeting point
return sum(abs(x - middle) for x in nums)

## shuffle-an-array
@ class Solution
> Solution(nums) keeps the list. shuffle() returns the numbers in a random order, where every order has the same chance. reset() returns the list as it was at the start.
* ["Solution", "shuffle", "reset"], [[[1, 2, 3]], [], []] => [None, [3, 1, 2], [1, 2, 3]]
* ["Solution", "reset", "shuffle"], [[[5]], [], []] => [None, [5], [5]]
~ isinstance(got, list) and len(got) == len(want) and all(g == w if f != 'shuffle' else isinstance(g, list) and sorted(g) == sorted(w) for f, g, w in zip(a[0], got, want)) and (len(a[1][0][0]) < 6 or a[0].count('shuffle') < 3 or any(g != a[1][0][0] for f, g in zip(a[0], got) if f == 'shuffle'))
% v = some(1, 8, 0, 20)
% ops = [pick(['shuffle', 'reset']) for _ in range(ri(1, 8))]
% ['Solution'] + ops, [[v]] + [[] for _ in ops]
class Solution:
    def __init__(self, nums: List[int]):
        self.nums = nums

    def reset(self) -> List[int]:
        return self.nums[:]

    def shuffle(self) -> List[int]:
        out = self.nums[:]
        for i in reversed(range(len(out))):   # choose who gets the last free place
            j = random.randint(0, i)
            out[i], out[j] = out[j], out[i]
        return out

## design-hashmap
@ class MyHashMap
> Build a dictionary without using dict or set. put(key, value) stores a value or replaces the old one, get(key) returns the value or -1, remove(key) deletes the key if it is there. Keys are whole numbers from 0 to 1000000.
* ["MyHashMap", "put", "put", "get", "put", "get", "remove", "get"], [[], [1, 1], [2, 2], [3], [2, 9], [2], [2], [2]] => [None, None, None, -1, None, 9, None, -1]
* ["MyHashMap", "get"], [[], [0]] => [None, -1]
% keys = some(1, 4, 0, 5000)
% ops = [pick(['put', 'put', 'get', 'get', 'remove']) for _ in range(ri(1, 10))]
% ['MyHashMap'] + ops, [[]] + [[pick(keys)] + ([ri(0, 9)] if f == 'put' else []) for f in ops]
! 10000: ['MyHashMap'] + ['put'] * n + ['get'] * n, [[]] + [[i, i] for i in range(n)] + [[i] for i in range(n)]
class MyHashMap:
    def __init__(self):
        self.buckets = [[] for _ in range(2003)]

    def _find(self, key):           # the bucket, and the place in it or -1
        bucket = self.buckets[key % len(self.buckets)]
        for i, (k, _) in enumerate(bucket):
            if k == key:
                return bucket, i
        return bucket, -1

    def put(self, key: int, value: int) -> None:
        bucket, i = self._find(key)
        if i < 0:
            bucket.append((key, value))
        else:
            bucket[i] = (key, value)

    def get(self, key: int) -> int:
        bucket, i = self._find(key)
        return bucket[i][1] if i >= 0 else -1

    def remove(self, key: int) -> None:
        bucket, i = self._find(key)
        if i >= 0:
            bucket.pop(i)

## lru-cache
@ class LRUCache
> LRUCache(capacity) stores up to capacity pairs. get(key) returns the value or -1. put(key, value) stores a value or replaces the old one. If there are too many keys then, the one that was not used for the longest time is deleted. Both get and put count as using a key. Every call should take constant time.
* ["LRUCache", "put", "put", "get", "put", "get", "get"], [[2], [1, 1], [2, 2], [1], [3, 3], [2], [3]] => [None, None, None, 1, None, -1, 3]
* ["LRUCache", "put", "put", "get"], [[1], [5, 1], [6, 2], [5]] => [None, None, None, -1]
% ops = [pick(['put', 'get']) for _ in range(ri(2, 12))]
% ['LRUCache'] + ops, [[ri(1, 3)]] + [[ri(0, 4)] + ([ri(0, 9)] if f == 'put' else []) for f in ops]
! 20000: ['LRUCache'] + ['put'] * n + ['get'] * n, [[n]] + [[i, i] for i in range(n)] + [[i] for i in range(n)]
class LRUCache:
    def __init__(self, capacity: int):
        self.capacity = capacity
        self.nodes = {}             # key -> [key, value, before, after]
        self.old, self.new = [0, 0, None, None], [0, 0, None, None]
        self.old[3], self.new[2] = self.new, self.old                # a chain from old to new

    def _take_out(self, node):
        node[2][3], node[3][2] = node[3], node[2]

    def _put_last(self, node):
        node[2], node[3] = self.new[2], self.new
        node[2][3] = self.new[2] = node

    def get(self, key: int) -> int:
        if key not in self.nodes:
            return -1
        node = self.nodes[key]
        self._take_out(node)        # it was used just now
        self._put_last(node)
        return node[1]

    def put(self, key: int, value: int) -> None:
        if key in self.nodes:
            self._take_out(self.nodes[key])
        self.nodes[key] = [key, value, None, None]
        self._put_last(self.nodes[key])
        if len(self.nodes) > self.capacity:
            oldest = self.old[3]
            self._take_out(oldest)
            del self.nodes[oldest[0]]

## insert-delete-getrandom-o1
@ class RandomizedSet
> insert(val) adds a value and returns True, or returns False if it is already there. remove(val) deletes a value and returns True, or returns False if it is not there. getRandom() returns one of the values, each with the same chance, and is only called when there is one. Every call should take constant time.
* ["RandomizedSet", "insert", "insert", "remove", "getRandom"], [[], [1], [1], [2], []] => [None, True, False, False, 1]
* ["RandomizedSet", "remove", "insert", "remove"], [[], [4], [4], [4]] => [None, False, True, True]
+ def fair(ops, args, got, want):
+     have = set()
+     for f, p, g, w in zip(ops, args, got, want):
+         if f == 'getRandom':
+             if type(g) is not int or g not in have: return False
+         elif g != w or type(g) is not type(w): return False
+         if f == 'insert': have.add(p[0])
+         if f == 'remove': have.discard(p[0])
+     return len(got) == len(want)
~ isinstance(got, list) and fair(a[0], a[1], got, want)
% ops, args, have = ['RandomizedSet'], [[]], set()
% for _ in range(ri(2, 12)):
%     f = pick(['insert', 'insert', 'remove'] + ['getRandom'] * (len(have) > 0)); x = ri(0, 4); ops.append(f); args.append([] if f == 'getRandom' else [x])
%     if f == 'insert': have.add(x)
%     if f == 'remove': have.discard(x)
% ops, args
! 20000: ['RandomizedSet'] + ['insert'] * n + ['remove'] * n, [[]] + [[i] for i in range(n)] * 2
class RandomizedSet:
    def __init__(self):
        self.values = []
        self.place = {}             # value -> its position in values

    def insert(self, val: int) -> bool:
        if val in self.place:
            return False
        self.place[val] = len(self.values)
        self.values.append(val)
        return True

    def remove(self, val: int) -> bool:
        if val not in self.place:
            return False
        i, last = self.place.pop(val), self.values.pop()
        if last != val:             # the last value fills the gap
            self.values[i] = last
            self.place[last] = i
        return True

    def getRandom(self) -> int:
        return random.choice(self.values)

## time-based-key-value-store
@ class TimeMap
> set(key, value, timestamp) stores a value for a key at a time. get(key, timestamp) returns the value that was stored for this key last at or before that time, or "" if there is none. The times of the calls of set only get larger.
* ["TimeMap", "set", "get", "get", "set", "get"], [[], ["a", "x", 1], ["a", 1], ["a", 3], ["a", "y", 4], ["a", 4]] => [None, None, "x", "x", None, "y"]
* ["TimeMap", "get", "set", "get"], [[], ["k", 5], ["k", "v", 7], ["k", 6]] => [None, "", None, ""]
% ops, args, t = ['TimeMap'], [[]], 0
% for _ in range(ri(2, 10)):
%     f = pick(['set', 'get']); t += ri(1, 3) * (f == 'set'); ops.append(f); args.append([pick('ab'), word(1, 2, 'xyz'), t] if f == 'set' else [pick('ab'), ri(1, t + 3)])
% ops, args
! 20000: ['TimeMap'] + ['set'] * n + ['get'] * n, [[]] + [['a', 'x', i] for i in range(1, n + 1)] + [['a', 1]] * n
class TimeMap:
    def __init__(self):
        self.times = defaultdict(list)
        self.values = defaultdict(list)

    def set(self, key: str, value: str, timestamp: int) -> None:
        self.times[key].append(timestamp)
        self.values[key].append(value)

    def get(self, key: str, timestamp: int) -> str:
        i = bisect_right(self.times[key], timestamp)                 # how many are early enough
        return self.values[key][i - 1] if i else ''

## design-browser-history
@ class BrowserHistory
> BrowserHistory(homepage) opens the homepage. visit(url) opens a page and forgets everything ahead of the current one. back(steps) and forward(steps) go up to steps pages back or ahead, as far as there are any, and return the page you are on then.
* ["BrowserHistory", "visit", "visit", "back", "forward", "visit", "back"], [["home"], ["a"], ["b"], [1], [1], ["c"], [9]] => [None, None, None, "a", "b", None, "home"]
* ["BrowserHistory", "back"], [["x"], [1]] => [None, "x"]
% ops = [pick(['visit', 'visit', 'back', 'forward']) for _ in range(ri(2, 10))]
% ['BrowserHistory'] + ops, [['home']] + [[word(1, 1, 'abcdefgh')] if f == 'visit' else [ri(1, 4)] for f in ops]
class BrowserHistory:
    def __init__(self, homepage: str):
        self.pages = [homepage]
        self.now = 0

    def visit(self, url: str) -> None:
        self.now += 1
        self.pages[self.now:] = [url]         # everything ahead is gone

    def back(self, steps: int) -> str:
        self.now = max(0, self.now - steps)
        return self.pages[self.now]

    def forward(self, steps: int) -> str:
        self.now = min(len(self.pages) - 1, self.now + steps)
        return self.pages[self.now]

## design-circular-queue
@ class MyCircularQueue
> MyCircularQueue(k) is a queue with room for k values. enQueue(value) adds one at the end and deQueue() removes the first one. Both return True, or False if the queue is full or empty. Front() and Rear() return the first and the last value, or -1 if the queue is empty. isEmpty() and isFull() tell the state. Use a list of fixed length instead of a ready-made queue.
* ["MyCircularQueue", "enQueue", "enQueue", "enQueue", "Rear", "isFull", "deQueue", "Front"], [[2], [1], [2], [3], [], [], [], []] => [None, True, True, False, 2, True, True, 2]
* ["MyCircularQueue", "deQueue", "Front", "isEmpty"], [[1], [], [], []] => [None, False, -1, True]
% ops = [pick(['enQueue', 'enQueue', 'deQueue', 'Front', 'Rear', 'isEmpty', 'isFull']) for _ in range(ri(2, 12))]
% ['MyCircularQueue'] + ops, [[ri(1, 3)]] + [[ri(0, 9)] if f == 'enQueue' else [] for f in ops]
class MyCircularQueue:
    def __init__(self, k: int):
        self.values = [0] * k
        self.first = 0              # the place of the first value
        self.size = 0

    def enQueue(self, value: int) -> bool:
        if self.isFull():
            return False
        self.values[(self.first + self.size) % len(self.values)] = value
        self.size += 1
        return True

    def deQueue(self) -> bool:
        if self.isEmpty():
            return False
        self.first = (self.first + 1) % len(self.values)
        self.size -= 1
        return True

    def Front(self) -> int:
        return -1 if self.isEmpty() else self.values[self.first]

    def Rear(self) -> int:
        return -1 if self.isEmpty() else self.values[(self.first + self.size - 1) % len(self.values)]

    def isEmpty(self) -> bool:
        return self.size == 0

    def isFull(self) -> bool:
        return self.size == len(self.values)
`);
