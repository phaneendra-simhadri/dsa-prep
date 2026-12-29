/* The way to each idea, continued. The fields are explained in js/depth-1.js. */
(function (DR) {
  'use strict';
  Object.assign(DR.depth = DR.depth || {}, {
    'monotonic-stack': {
      ask: "For each day: how many days until it gets warmer? `[70, 73, 71, 69, 75]` gives `[1, 3, 2, 1, 0]`.",
      py: `def wait_for_warmer(t):
    out = [0] * len(t)
    for i in range(len(t)):
        for j in range(i + 1, len(t)):
            if t[j] > t[i]:
                out[i] = j - i
                break
    return out`,
      run: 'wait_for_warmer([70, 73, 71, 69, 75])', out: '[1, 3, 2, 1, 0]', cost: 'O(n^2)', fast: 'O(n)',
      waste: "In a long cold spell every day walks forward over the same cold days, to the same warm one at the end. 73, 71 and 69 all wait for 75, and each of them looks for it alone.",
      turn: "Let the days wait, and let the warm day find them. Keep a list of the days that still wait. Their temperatures never rise, because otherwise one of them would already have its answer. A new warm day answers them from the back, until it meets one that is at least as warm as itself.",
      why: "As long as a day is on the stack, no later day was warmer, or it would have been taken off. So the day that takes it off is the first warmer one. Each day is put on once and taken off at most once. That makes at most `2n` steps, even though there is a loop inside a loop.",
      talk: [
        ["How do you know which way the stack must be ordered?", "I ask who still waits for an answer. For “next greater”, a smaller item followed by a larger one is finished, so the values that wait fall from bottom to top. For “next smaller” they rise."],
        ["What do you store, values or positions?", "Positions. The value is one lookup away, and for distances and widths I need the position."],
        ["How does the largest rectangle in a histogram follow from this?", "For each bar I need the first lower bar on both sides. With a stack of rising bars, the bar that takes one off is the first lower one on its right, and the bar below it on the stack is the one on its left. Height times the distance between them is the largest rectangle of that height."]
      ]
    },
    'backtracking': {
      ask: "List all different selections from `[1, 2, 2]`, from nothing to everything.",
      py: `def subsets_slow(nums):
    found = []
    for mask in range(2 ** len(nums)):
        pick = sorted(x for i, x in enumerate(nums) if mask >> i & 1)
        if pick not in found:
            found.append(pick)
    return found`,
      run: 'subsets_slow([1, 2, 2])', out: '[[], [1], [2], [1, 2], [2, 2], [1, 2, 2]]', cost: 'O(4^n)', fast: 'O(n * 2^n)',
      waste: "It builds the same selection several times and throws the copies away afterwards. From ten equal numbers it builds 1,024 selections and keeps 11.",
      turn: "Build each selection one number at a time and decide early. Sort first. At each place try each different value once: if a number equals the one you just tried at the same place, skip it. So no copy is ever built. The same early look also stops branches that cannot work any more.",
      why: "Choose, explore, undo visits the whole tree of choices, so nothing is missed. And nothing comes twice: each selection is built in sorted order, and two different ways through the tree split at some first place, where they have different values.",
      talk: [
        ["What does it cost?", "The number of results times the work for each. Subsets: `2^n` results, each copied in `O(n)`. Permutations: `n!` of them. Cutting branches early does not change the worst case, but it changes the real running time a lot."],
        ["Why do you copy the list when you save it?", "Because it is one list that keeps changing. Without the copy, all saved results would be the same list, and at the end it is empty."],
        ["How do you make it faster?", "I check as early as possible, and I start with the choice that has the fewest options: in Sudoku, the cell with the fewest candidates. If only the number of results is asked and the same state is reached in several ways, I add a memo, and it becomes DP."]
      ]
    },
    'heaps': {
      ask: "What is the second largest number in `[3, 2, 1, 5, 6, 4]`? And the tenth largest in a stream of millions?",
      py: `def kth_by_sorting(nums, k):
    return sorted(nums, reverse=True)[k - 1]`,
      run: 'kth_by_sorting([3, 2, 1, 5, 6, 4], 2)', out: '5', cost: 'O(n log n) time, O(n) memory', fast: 'O(n log k) time, O(k) memory',
      waste: "You put everything in order and then read a single number. Nobody asked for the order of the small ones. And a stream has to be stored completely before you can start.",
      turn: "Keep only the `k` best so far. A new number has to beat the weakest of them. So what you need to see quickly is the smallest of the best, and a min-heap has it on top. If the new number is larger, it takes that place.",
      why: "After each number the heap holds the `k` largest so far. A number that is thrown out has `k` others that are at least as large, so it can never come back. At the end, the smallest one in the heap has `k - 1` numbers above it, which is what “k-th largest” means.",
      talk: [
        ["Why a min-heap for the largest numbers?", "Because I need to find the one to throw out, and that is the smallest of my `k`. A max-heap would show me the largest, which I never remove."],
        ["Is there a faster way if you need it only once?", "Quickselect: split around a random pivot and go on only in the part that contains position `k`. `O(n)` on average, `O(n²)` in the worst case. It needs the whole list in memory. For a stream I stay with the heap."],
        ["What does it cost to build a heap?", "`O(n)` with `heapify` if all values are there from the start: most nodes are near the bottom and sink only a little. Pushing them one by one costs `O(n log n)`."]
      ]
    },
    'intervals': {
      ask: "Merge all meetings that overlap: `[[1, 3], [8, 10], [2, 6]]` becomes `[[1, 6], [8, 10]]`.",
      py: `def merge_slow(meetings):
    out = [m[:] for m in meetings]
    i = 0
    while i < len(out):
        for j in range(i + 1, len(out)):
            a, b = out[i], out[j]
            if a[0] <= b[1] and b[0] <= a[1]:
                out[i] = [min(a[0], b[0]), max(a[1], b[1])]
                out.pop(j)
                i = -1            # it may touch another one now: start again
                break
        i += 1
    return sorted(out)`,
      run: 'merge_slow([[1, 3], [8, 10], [2, 6]])', out: '[[1, 6], [8, 10]]', cost: 'O(n^3)', fast: 'O(n log n)',
      waste: "After each merge it starts from the beginning, because the new block may touch another one. The meetings are in no order, so everything could overlap with everything.",
      turn: "Sort by start. Then only the last block can still grow, because every further meeting starts later than all the ones before. Compare it with the last block only. Either it starts inside, and the end may move, or it opens a new block.",
      why: "Say the next meeting starts after the end of the last block. All later ones start even later, so nobody will touch that block again. It is finished, and one look back is always enough. The new end is the larger of both ends, because a short meeting can lie completely inside a long one.",
      talk: [
        ["Sort by start or by end?", "By start for merging, because I build the blocks from left to right. By end when I want to keep as many meetings as possible: the one that ends first leaves the most room for the rest."],
        ["How many rooms do you need for all meetings?", "Each meeting becomes +1 at its start and -1 at its end. I sort these events and watch the running total. Its highest value is the number of rooms. If one ends when another starts, I count the end first, so they can share a room."],
        ["New meetings keep arriving. Do you sort each time?", "No. I keep the blocks sorted, find the place with binary search and merge with the neighbours. Finding costs `O(log n)`, inserting into a list `O(n)`, which is fast in practice."]
      ]
    },
    'graphs': {
      ask: "A grid with free cells (0) and walls (1). How many steps does it take at least from the top left corner to each free cell?",
      py: `def steps_slow(g):
    rows, cols = len(g), len(g[0])
    best = [[-1] * cols for _ in range(rows)]

    def walk(r, c, steps, way):
        if not (0 <= r < rows and 0 <= c < cols) or g[r][c] or (r, c) in way:
            return
        if best[r][c] < 0 or steps < best[r][c]:
            best[r][c] = steps
        for dr, dc in ((1, 0), (0, 1), (-1, 0), (0, -1)):
            walk(r + dr, c + dc, steps + 1, way | {(r, c)})

    walk(0, 0, 0, set())
    return best`,
      run: 'steps_slow([[0, 0, 0], [1, 1, 0], [0, 0, 0]])', out: '[[0, 1, 2], [-1, -1, 3], [6, 5, 4]]', cost: 'exponential', fast: 'O(mn)',
      waste: "It tries every path. In an empty grid of 6 × 6 there are more than a million of them between two opposite corners. Most reach a cell by a detour, long after a shorter way was known.",
      turn: "Go in rings. First everything one step away, then everything two steps away. When a cell is reached for the first time, there can be no shorter way, so mark it and never visit it again. A queue does exactly this: first in, first out.",
      why: "The queue always holds cells at distance `d`, followed by cells at distance `d + 1`. So a cell is marked by the nearest of its neighbours, because that one leaves the queue first. Its distance is one more than the smallest distance around it, and that is what a shortest way is.",
      talk: [
        ["Do you mark a cell when you push it or when you pop it?", "When I push it. Otherwise the same cell enters the queue several times before it is taken out for the first time, and the queue can grow very large."],
        ["DFS or BFS?", "For the fewest steps BFS, because it reaches nodes in the order of their distance. For “is it connected?”, “how many groups?” or “is there a cycle?” both work, and DFS is often shorter to write. If the steps have different lengths, I need Dijkstra."],
        ["What does it cost on a general graph?", "`O(n + e)` with a list of neighbours: each node enters the queue once, and each edge is looked at at most twice. With a matrix it is `O(n²)`, because I have to read whole rows."]
      ]
    },
    'topological-sort': {
      ask: "Some courses must be finished before others. In which order can you take them?",
      py: `def order_slow(n, before):
    order = []
    while len(order) < n:
        ready = [c for c in range(n) if c not in order
                 and all(a in order for a, b in before if b == c)]
        if not ready:
            return []
        order.append(ready[0])
    return order`,
      run: 'order_slow(4, [[0, 1], [0, 2], [1, 3], [2, 3]])', out: '[0, 1, 2, 3]', cost: 'O(n^2 * e)', fast: 'O(n + e)',
      waste: "After each course you check all the others again from the beginning. But finishing one course only changes something for the courses that need it directly.",
      turn: "Give each course a number: how many of its requirements are still open. When a course is finished, lower the number of the ones that need it. Whoever reaches 0 is ready and goes into the queue. Nothing is checked twice.",
      why: "A course enters the queue only when everything it needs is already in the order, so the order is valid. And if the queue runs empty too early, each course that is left needs another one that is left. Follow these needs from one to the next, and at some point you must meet a course for the second time. That is a cycle, so no order exists.",
      talk: [
        ["How do you find out that there is a cycle?", "I count the finished nodes. Fewer than `n` means that the rest are on a cycle or behind one. With DFS: if I meet a node that is still in progress, I have found a cycle."],
        ["What if several orders are possible and you want the smallest?", "I use a heap in place of the queue, so that the smallest ready node comes first. That costs `O((n + e) log n)`."],
        ["You can take any number of courses at once. How many terms do you need?", "I empty the queue level by level, as in BFS. The number of levels is the answer. It is also the length of the longest chain of requirements."]
      ]
    },
    'dp-1d': {
      ask: "Houses in a row with money inside: `[2, 7, 9, 3, 1]`. You may not take from two neighbours. What is the most you can get?",
      py: `def rob_slow(money, i=0):
    if i >= len(money):
        return 0
    leave = rob_slow(money, i + 1)
    take = money[i] + rob_slow(money, i + 2)
    return max(leave, take)`,
      run: 'rob_slow([2, 7, 9, 3, 1])', out: '12', cost: 'O(2^n)', fast: 'O(n) time, O(1) memory',
      waste: "There are only `n` different questions, one for each `i`. But the calls ask the same ones again and again. With 40 houses, the last one is asked more than a hundred million times.",
      turn: "Say it in one sentence: `best(i)` is the most money from the first `i` houses. The last of them is either left out, which gives `best(i - 1)`, or taken, which gives `best(i - 2)` plus its money. Go from left to right and both values are known. You only ever need the last two.",
      why: "The best plan does one of two things with the last house. If it leaves it out, the rest must be a best plan for `i - 1` houses, or you could improve it. If it takes it, the rest is a best plan for `i - 2`. One of these cases is true, so the larger one is the answer. Looking at the last decision like this works for nearly every DP.",
      talk: [
        ["How did you get to the recurrence?", "I first wrote the recursion that tries both choices. Then I saw that only `i` changes between the calls. What changes is the state, so I store one answer for each `i`."],
        ["The houses stand in a circle. What changes?", "The first and the last are neighbours now, so at most one of them is taken. I solve the row without the first, then the row without the last, and take the larger result."],
        ["How do you return which houses were taken?", "I keep the whole table and go backwards. If `best(i) == best(i - 1)`, house `i` was left out. Otherwise it was taken, and I go on at `i - 2`."]
      ]
    },
    'dp-grid': {
      ask: "Each cell of a grid costs something. What is the cheapest way from the top left to the bottom right, if you may only go right and down?",
      py: `def cheapest_slow(g, r=0, c=0):
    if r == len(g) or c == len(g[0]):
        return float('inf')
    if r == len(g) - 1 and c == len(g[0]) - 1:
        return g[r][c]
    down = cheapest_slow(g, r + 1, c)
    right = cheapest_slow(g, r, c + 1)
    return g[r][c] + min(down, right)`,
      run: 'cheapest_slow([[1, 3, 1], [1, 5, 1], [4, 2, 1]])', out: '7', cost: 'exponential', fast: 'O(mn) time, O(n) memory',
      waste: "Many paths lead to the cell in the middle, and for each of them the rest of the way is worked out again. A grid of 10 × 10 has 48,620 paths, but only 100 cells.",
      turn: "Store one number for each cell: the cheapest way to get there. You can only come from above or from the left, so take the smaller of the two and add the cell. Row by row, both are always ready. Only the row above is needed, so one row of memory is enough.",
      why: "The last step into a cell comes from above or from the left. Whatever the best way is, the part before that step must itself be the cheapest way to that neighbour, or you could replace it. So those two numbers contain everything you need to know about the past.",
      talk: [
        ["How can one row of memory be enough?", "I overwrite the row from left to right. Before I write `row[c]`, it still holds the value from above, and `row[c - 1]` is already the one from the left."],
        ["What if you could also go up and left?", "Then there is no order in which all neighbours are finished, and going row by row fails. It is a shortest path problem: Dijkstra, with the cell costs as lengths."],
        ["How do you print the path itself?", "I keep the whole table, start at the end and always go to the neighbour with the smaller value. Or I store for each cell where it came from."]
      ]
    }
  });
})(globalThis.DR = globalThis.DR || {});
