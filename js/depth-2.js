/* The way to each idea, continued. The fields are explained in js/depth-1.js. */
(function (DR) {
  'use strict';
  Object.assign(DR.depth = DR.depth || {}, {
    'binary-search': {
      ask: "A sorted list: `[1, 3, 3, 5, 8]`. At which position is the first number that is at least 3? Now imagine a million numbers.",
      py: `def first_at_least(a, x):
    for i, v in enumerate(a):
        if v >= x:
            return i
    return len(a)`,
      run: 'first_at_least([1, 3, 3, 5, 8], 3)', out: '1', cost: 'O(n)', fast: 'O(log n)',
      waste: "If the number in the middle is still too small, everything to its left is too small as well. One look would settle half a million numbers, but the loop checks them one at a time.",
      turn: "Always ask the middle. The answer tells you which half to forget. A million numbers need 20 questions, a billion need 30. And you do not even need a list: a question whose answer is no up to some point and yes from there on is enough.",
      why: "One sentence stays true the whole time: the first yes lies between `lo` and `hi`. If the middle is a yes, the first yes is there or further left, so `hi = mid` keeps it inside. If it is a no, the first yes is further right, so `lo = mid + 1` keeps it inside. The range gets smaller in each round. When one place is left, that must be it.",
      talk: [
        ["How do you make sure that the loop ends?", "Each round must make the range smaller. `mid` is rounded down, so it is less than `hi`, and `hi = mid` shrinks the range. `lo = mid + 1` does too. If I wrote `lo = mid`, a range of two would never end, unless I round up."],
        ["The list is sorted but rotated. Does it still work?", "Yes. One of the two halves is always in order. I check which one, see whether the target lies between its ends, and go there or to the other half. With many equal values that check can fail, and the worst case becomes `O(n)`."],
        ["When do you search over the answer instead of a list?", "When I can test one candidate quickly and the tests go no, no, yes, yes. “The slowest speed that still finishes in time”: if one speed works, every faster one does too. The cost is one test times the logarithm of the range."]
      ]
    },
    'stacks-queues': {
      ask: "Are the brackets in `([]{})` correct? And in `([)]`?",
      py: `def brackets_by_deleting(s):
    while '()' in s or '[]' in s or '{}' in s:
        s = s.replace('()', '').replace('[]', '').replace('{}', '')
    return s == ''`,
      run: "brackets_by_deleting('([]{})'), brackets_by_deleting('([)]')", out: '(True, False)', cost: 'O(n^2)', fast: 'O(n)',
      waste: "This is how you would do it on paper: cross out inner pairs until nothing is left. But each round reads the whole text again, and brackets that are deep inside each other need up to `n / 2` rounds.",
      turn: "Read once from left to right. A closing bracket must fit the last one that is still open. So all you need is the list of open brackets, and only its end matters. That is a stack: push when one opens, compare and pop when one closes.",
      why: "The stack always holds the brackets that are open right now, the innermost on top. In a correct text a closing bracket can only belong to the innermost open one. If it fits, both are done and can be forgotten, just like crossing them out. At the end nothing may be open.",
      talk: [
        ["How do you build a queue from two stacks?", "One stack takes new items, the other gives them out. When the second is empty, I pour the first one into it, which turns the order around. Each item is moved once, so each operation costs `O(1)` amortised."],
        ["How can a stack return its minimum in O(1)?", "With each item I store the minimum up to that point. A push compares the new value with the old minimum. After a pop, the item below still knows the right one."],
        ["Why deque and not a list as a queue?", "`list.pop(0)` moves all other items one place forward, `O(n)`. `deque.popleft()` is `O(1)`."]
      ]
    },
    'linked-lists': {
      ask: "Turn a linked list around: 1 → 2 → 3 becomes 3 → 2 → 1.",
      py: `def reverse_with_list(head):
    values, node = [], head
    while node:
        values.append(node.val)
        node = node.next
    node = head
    while node:
        node.val = values.pop()
        node = node.next
    return head`,
      run: 'node = reverse_with_list(ListNode(1, ListNode(2, ListNode(3))))\nwhile node:\n    print(node.val)\n    node = node.next', out: '3\n2\n1\n', cost: 'O(n) time, O(n) memory', fast: 'O(n) time, O(1) memory',
      waste: "It is linear, but it copies every value and walks twice. In an interview the next sentence is: now without extra memory, please.",
      turn: "No value has to move. Only the arrows point the wrong way. Walk once and turn each arrow around, so that it points to the node you came from. Before you turn it, save where it pointed, or the rest of the list is lost.",
      why: "Before each round, everything behind you (`prev`) is a finished reversed list, and everything from `cur` on is untouched. One round moves exactly one node from the second part to the first. When the second part is empty, `prev` is the whole list, turned around.",
      talk: [
        ["How do you find the middle in one pass?", "Two pointers: one takes one step, the other two. When the fast one is at the end, the slow one is in the middle. I check `fast and fast.next`, so that it works for odd and even lengths."],
        ["How do you find where a cycle starts?", "Fast and slow meet somewhere inside the loop. Then one starts again at the head, and both take single steps. They meet at the start of the cycle, because from the head it is as far as from the meeting point, apart from full rounds."],
        ["When would you really use a linked list?", "When I must remove or move items in `O(1)` at a place I already hold, as in an LRU cache. For almost everything else an array is faster, because its items lie next to each other in memory."]
      ]
    },
    'recursion': {
      ask: "In the Fibonacci numbers each one is the sum of the two before it: 0, 1, 1, 2, 3, 5, 8. What is number 40?",
      py: `def fib_slow(n):
    if n < 2:
        return n
    return fib_slow(n - 1) + fib_slow(n - 2)`,
      run: 'fib_slow(15)', out: '610', cost: 'O(2^n)', fast: 'O(n)',
      waste: "`fib(40)` calls `fib(39)` and `fib(38)`, and `fib(39)` calls `fib(38)` again. In the end `fib(2)` is computed more than 60 million times.",
      turn: "There are only 41 different questions, from `fib(0)` to `fib(40)`. Write down each answer the first time and look it up after that. The code stays the same, with one dictionary more. This is called memoisation.",
      why: "Recursion is correct for the same reason as induction. The base cases are right. If all smaller answers are right, the step makes this one right too. And it ends, because `n` gets smaller with each call and cannot jump over the base cases. Check these three things, and you never have to follow the calls in your head.",
      talk: [
        ["How much memory does your recursion use?", "As much as it is deep, times what one call keeps. `fib` with a memo is `O(n)`. On a balanced tree it is `O(log n)`, on a tree that is one long line `O(n)`."],
        ["Python stops at about 1,000 calls inside each other. What do you do?", "If it can get deep, I rewrite it as a loop, or with my own stack in a list. `sys.setrecursionlimit` helps in a contest, but too high a limit can crash the program."],
        ["How do you find the cost of a recursive function?", "Number of calls times the work in each. I draw the tree of calls: how many children, how deep. Two halves with linear work give `n log n`. Two calls with `n - 1` give `2^n`."]
      ]
    },
    'trees': {
      ask: "How many edges are on the longest path between any two nodes of a tree? It does not have to go through the root.",
      py: `def height(node):
    return 1 + max(height(node.left), height(node.right)) if node else 0

def longest_path(node):
    if not node:
        return 0
    here = height(node.left) + height(node.right)
    return max(here, longest_path(node.left), longest_path(node.right))`,
      run: 'longest_path(TreeNode(1, TreeNode(2, TreeNode(4), TreeNode(5)), TreeNode(3)))', out: '3', cost: 'O(n^2)', fast: 'O(n)',
      waste: "`height` walks through a whole subtree, and it does so again for each node. In a tree that is one long line, the lowest node is counted by everyone above it.",
      turn: "When you ask a node for its height, it has just learned the heights of both children. That is all it needs for the path through itself. So let one walk do both: return the height, and note the longest path on the side.",
      why: "Every path has exactly one highest node. From there it goes down to the left and down to the right, and it is longest when both sides go as deep as possible. So taking each node once as the highest one covers all paths. Children answer before their parent, so both heights are there when they are needed.",
      talk: [
        ["Why does the function not simply return the longest path?", "Because the parent cannot use it. A path that bends inside the subtree cannot be continued upwards. The parent needs the height. So the function returns what the parent needs and records what the question asks for."],
        ["How do you do it without recursion?", "With a stack of pairs (node, seen before). The first time, I put the node back and its children on top. The second time, the children are finished, and I combine their results, which I keep in a dictionary."],
        ["DFS or BFS for a tree?", "Both visit each node once. DFS needs memory for the height, BFS for the widest level, which can be half of all nodes. For levels or the nearest leaf I take BFS, for anything about subtrees DFS."]
      ]
    },
    'bst': {
      ask: "Is this a search tree? For each node, everything on its left must be smaller and everything on its right larger.",
      py: `def values(node):
    return values(node.left) + [node.val] + values(node.right) if node else []

def is_search_tree(node):
    if not node:
        return True
    return (all(v < node.val for v in values(node.left))
            and all(v > node.val for v in values(node.right))
            and is_search_tree(node.left)
            and is_search_tree(node.right))`,
      run: 'is_search_tree(TreeNode(5, TreeNode(3), TreeNode(8))), is_search_tree(TreeNode(5, TreeNode(3, None, TreeNode(6)), TreeNode(8)))', out: '(True, False)', cost: 'O(n^2)', fast: 'O(n)',
      waste: "Each node collects all values below it, and its parent collects the same values again.",
      turn: "Turn the question around. A node does not ask everybody below it. It tells its children what is allowed: on the left everything must be below my value, on the right above it. Pass a range `(low, high)` down. Each node is then checked once, against one range.",
      why: "A value is allowed exactly when it respects all nodes above it. Going left sets an upper limit for the rest of the way, going right a lower limit. The range holds the tightest limits so far, so one check covers all nodes above at once. Comparing only with the parent is not enough: a 6 below the 3 on the left of a 5 looks fine to its parent.",
      talk: [
        ["Is there another way to check it?", "An inorder walk visits a search tree in sorted order. I walk and check that each value is larger than the one before. That needs one variable and `O(h)` memory for the walk."],
        ["How do you delete a node with two children?", "I replace its value with the smallest value on its right side, the next one in order, and delete that node instead. It has no left child, so it is easy to take out."],
        ["What if the values arrive in sorted order?", "Then a plain search tree becomes a line, and each operation costs `O(n)`. Real libraries use trees that balance themselves, such as red-black trees. In Python I use `bisect` on a list, or `SortedList`."]
      ]
    },
    'bits': {
      ask: "Each number in `[4, 1, 4]` appears twice, except one. Which one? And can you find it without extra memory?",
      py: `def appears_once(nums):
    seen = set()
    for x in nums:
        if x in seen:
            seen.remove(x)
        else:
            seen.add(x)
    return seen.pop()`,
      run: 'appears_once([4, 1, 4])', out: '1', cost: 'O(n) time, O(n) memory', fast: 'O(n) time, O(1) memory',
      waste: "This is already one pass. But the set can grow to half of the list, only to find out that almost everything cancels.",
      turn: "There is an operation that cancels by itself: `x ^ x` is 0, and `x ^ 0` is `x`, in any order. So combine all numbers with `^`. Each pair disappears, and what is left is the single one. One integer in place of a set.",
      why: "XOR treats each bit on its own: a bit of the result is 1 if an odd number of inputs have a 1 there. The pairs add an even number everywhere, so they change nothing. Only the bits of the single number are left.",
      talk: [
        ["What if every other number appears three times?", "XOR no longer cancels. For each of the 32 bit positions I count how many numbers have a 1 there. The count modulo 3 is the bit of the single number. Still `O(n)` time and `O(1)` memory."],
        ["And if two numbers appear only once?", "The XOR of everything is `a ^ b`. I take one bit that is set in it, for example the lowest, `x & -x`. There `a` and `b` differ. I split all numbers by that bit and XOR each group. Each group gives one of the two."],
        ["How do you check for a power of two?", "`n > 0 and n & (n - 1) == 0`. Subtracting one flips the lowest set bit and everything below it, so the `&` removes exactly that bit. A power of two has no other one."]
      ]
    },
    'greedy': {
      ask: "Each number says how far you may jump from there. How many jumps do you need from the first place to the last in `[2, 3, 1, 1, 4]`?",
      py: `def jumps_slow(a):
    best = [0] + [float('inf')] * (len(a) - 1)
    for i in range(len(a)):
        for j in range(i + 1, min(i + a[i], len(a) - 1) + 1):
            best[j] = min(best[j], best[i] + 1)
    return best[-1]`,
      run: 'jumps_slow([2, 3, 1, 1, 4])', out: '2', cost: 'O(n^2)', fast: 'O(n)',
      waste: "Each place improves every place that it can reach, one by one. But the places you can reach always form one piece, from the start to some furthest point. You keep a number for each place, although one border says it all.",
      turn: "Think in rings: all places you can reach with one jump, then with two. Walk through the current ring and remember the furthest point that any of its places can reach. At the end of the ring you have to jump, and that furthest point is the end of the next ring.",
      why: "After `k` jumps you can stand anywhere up to some border. The greedy walk pushes each border as far as possible, and a further border includes every nearer one. So no other plan can be somewhere after `k` jumps where the greedy one cannot be. That is the shape of many greedy proofs: greedy is never behind.",
      talk: [
        ["How do you know that a greedy choice is correct?", "I take any best solution, swap its first choice for the greedy one, and show that it does not get worse. For meetings: the one that ends first leaves at least as much room as any other. If I find no such argument, I look for a counterexample and then use DP."],
        ["Give me an example where greedy fails.", "Coins 1, 3 and 4, and the amount 6. Taking the largest first gives 4 + 1 + 1, three coins. The best is 3 + 3. The first choice takes away better possibilities, so I need DP."],
        ["How would you test a greedy idea quickly?", "I write the slow version that tries everything and compare both on many small random inputs. The first difference is my counterexample."]
      ]
    },
    'matrix': {
      ask: "Turn a square picture by 90 degrees to the right, so that the first row becomes the last column.",
      py: `def rotated_copy(g):
    n = len(g)
    out = [[0] * n for _ in range(n)]
    for r in range(n):
        for c in range(n):
            out[c][n - 1 - r] = g[r][c]
    return out`,
      run: 'rotated_copy([[1, 2], [3, 4]])', out: '[[3, 1], [4, 2]]', cost: 'O(n^2) time, O(n^2) memory', fast: 'O(n^2) time, O(1) memory',
      waste: "The time is fine, since every cell has to move. But you need a second picture of the same size, and a formula like `out[c][n - 1 - r]` is easy to get wrong.",
      turn: "Split the turn into two simple moves that both work in place. First mirror along the diagonal, so that rows become columns. Then reverse each row. Both only swap two cells at a time.",
      why: "Follow one cell. The diagonal mirror sends `(r, c)` to `(c, r)`. Reversing the row sends that to `(c, n - 1 - r)`, which is exactly the formula above. When you are not sure about such a move, follow one corner through it.",
      talk: [
        ["How do you turn it to the left?", "Mirror along the diagonal, then turn the order of the rows around, which is just `g.reverse()`. Or reverse each row first and mirror after that."],
        ["Every row and every column is sorted. How do you search?", "I start in the top right corner. If the value is too large, its whole column is too large, so I go left. If it is too small, its whole row is too small, so I go down. That is `O(m + n)`."],
        ["If a cell is 0, its row and column become 0. How, without extra memory?", "I use the first row and the first column as notes for what has to become 0, and two variables for those two themselves. I read the notes at the end, and clear the first row and column last."]
      ]
    }
  });
})(globalThis.DR = globalThis.DR || {});
