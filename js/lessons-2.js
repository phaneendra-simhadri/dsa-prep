/* Level 1 lessons, continued. */
DR.lessons.push({
  id: 'binary-search', name: 'Binary search', min: 40, viz: ['bsearch', 'answerSearch'],
  line: 'If one look can tell you which half to throw away, a billion items take thirty looks.',
  idea: [
    "Binary search is not really about sorted arrays. It is about a **yes or no question whose answers look like** no, no, no, yes, yes, yes. Find the first yes. Any problem you can bend into that shape can be solved in `log n` questions.",
    "In a sorted array the question is \"is `a[i]` at least the target?\". The first yes is called the **lower bound**, and almost everything can be built from it: whether a value exists, where it would be inserted, the first and last copy, and how many values are smaller.",
    "The most useful form in interviews is **searching the answer**. \"What is the slowest speed that still finishes in time?\" You cannot compute it directly, but you can easily **check** one speed, and if a speed works then every faster one does too. So search over speeds.",
    "Use one template and stop fighting with off-by-one errors: keep `lo` and `hi` so that the answer is always inside `[lo, hi]`. When the middle is a yes, it might be the answer, so set `hi = mid`. When it is a no, it cannot be, so set `lo = mid + 1`. When they meet, that is your answer."
  ],
  cues: [
    "Sorted input, or sorted and then rotated",
    "\"Minimum speed, capacity or days so that …\"",
    "\"Maximise the minimum\" or \"minimise the maximum\"",
    "Limits as large as `10^9`, or the statement asks for `O(log n)`"
  ],
  steps: [
    "Write the yes or no question in words, and check that once it is yes it stays yes.",
    "Pick `lo` and `hi` so that the answer must lie between them.",
    "Write a separate check function. Most of the thinking lives there.",
    "Loop while `lo < hi`, and return `lo`."
  ],
  cost: [['Search a sorted array', 'O(log n)'], ['Search the answer', 'O(check × log range)'], ['Space', 'O(1)']],
  traps: [
    "Use `//`, not `/`. A single slash gives a float, and `a[2.0]` is an error.",
    "If you ever write `lo = mid`, round the middle **up**, or the loop never ends.",
    "In a rotated array with duplicates the sorted half cannot always be recognised, and the worst case becomes `O(n)`."
  ],
  code: [{
    name: 'Lower bound: the first yes',
    note: 'Returns the first index whose value is at least the target, or n if there is none.',
    py: String.raw`def lower_bound(a, target):
    lo, hi = 0, len(a)                   # the answer is in [lo, hi]
    while lo < hi:
        mid = (lo + hi) // 2
        if a[mid] >= target:
            hi = mid                     # yes: could be the first
        else:
            lo = mid + 1                 # no: must be further right
    return lo`
  }, {
    name: 'Search the answer',
    note: 'Slowest eating speed that finishes all piles within h hours. Swap the check to solve many other problems.',
    py: String.raw`def min_speed(piles, h):
    lo, hi = 1, max(piles)
    while lo < hi:
        speed = (lo + hi) // 2
        hours = sum((p + speed - 1) // speed for p in piles)    # round up
        if hours <= h:
            hi = speed                   # fast enough, try slower
        else:
            lo = speed + 1
    return lo`
  }],
  quiz: [
    ["How many looks does binary search need in a billion sorted items?", ["About 30", "About 1,000", "About 30,000"], 0, "2^30 is a little over a billion."],
    ["When mid answers yes and you want the first yes, what do you do?", ["hi = mid - 1", "hi = mid", "lo = mid"], 1, "mid may itself be the first yes, so it must stay in the range."],
    ["What must be true to search over the answer?", ["The input is sorted", "Once a value works, all larger (or all smaller) values work too", "The answer is an index"], 1, "That is what makes the pattern no, no, yes, yes."]
  ]
});

DR.lessons.push({
  id: 'stacks-queues', name: 'Stacks and queues', min: 30, viz: ['brackets'],
  line: 'A stack answers "what was I in the middle of?", and a queue answers "who has waited longest?".',
  idea: [
    "A **stack** gives back the newest thing first. That is exactly what nesting needs: the bracket opened last must be closed first, the function called last returns first, and Undo reverts the latest change.",
    "A **queue** gives back the oldest thing first. It is fair, and it explores in rings: everything one step away before anything two steps away. That is why breadth-first search uses one.",
    "When you scan and meet something you cannot finish yet (an open bracket, a number waiting for its operator), push it and move on. When the matching event arrives, the item you need is on top.",
    "A **deque** opens at both ends. Use it as either structure, and later for sliding-window maximums."
  ],
  cues: [
    "Matching or nesting: brackets, tags, encoded strings",
    "\"Undo\", \"cancel the previous one\", \"adjacent duplicates\"",
    "Evaluating expressions",
    "Process in arrival order, or level by level: queue"
  ],
  steps: [
    "Say what one entry on the stack means. Store enough to continue later.",
    "Decide what makes you push and what makes you pop.",
    "Check for an empty stack before every pop.",
    "Ask what it means if something is left at the end."
  ],
  cost: [['Push, pop, top', 'O(1)'], ['Queue from two stacks', 'O(1) amortised'], ['Space', 'O(n)']],
  traps: [
    "Popping from an empty stack: the classic crash on inputs such as `)`.",
    "Operand order: for `a - b` the first pop gives `b`.",
    "Never use `list.pop(0)` as a queue: it shifts everything and costs `O(n)`. Use `collections.deque` with `popleft()`."
  ],
  code: [{
    name: 'Matching brackets',
    note: 'Push the closer you expect. Then each closer only has to equal the top.',
    py: String.raw`def valid_brackets(s):
    closer = {'(': ')', '[': ']', '{': '}'}
    need = []
    for c in s:
        if c in closer:
            need.append(closer[c])
        elif not need or need.pop() != c:
            return False
    return not need`
  }, {
    name: 'Expand a nested string',
    note: 'At [ save where you were. At ] go back and glue the repeated part on.',
    py: String.raw`def decode(s):
    saved = []
    cur, num = '', 0
    for c in s:
        if c.isdigit():
            num = num * 10 + int(c)
        elif c == '[':
            saved.append((cur, num))
            cur, num = '', 0
        elif c == ']':
            before, times = saved.pop()
            cur = before + cur * times
        else:
            cur += c
    return cur`
  }],
  quiz: [
    ["Why is a stack right for matching brackets?", ["It sorts them", "The last one opened must be the first one closed", "It uses less memory"], 1, "Nesting is last in, first out."],
    ["A queue built from two stacks: what does one dequeue cost?", ["Always O(1)", "O(1) on average over many operations, sometimes O(n)", "Always O(n)"], 1, "Each element is poured across at most once."],
    ["The string is ((( . Your loop finishes with no mismatch. What is missing?", ["Nothing, it is valid", "A check that the stack is empty", "A second pass"], 1, "Unclosed openers are still waiting on the stack."]
  ]
});

DR.lessons.push({
  id: 'linked-lists', name: 'Linked lists', min: 35, viz: ['reverseList', 'cycle'],
  line: 'Each item knows only who comes next, so changing the order means changing arrows.',
  idea: [
    "A linked list gives up instant access in return for cheap surgery. Reaching the tenth node takes ten steps, but inserting or removing at a place you already hold is `O(1)`: you only redirect arrows.",
    "Almost every problem here is made of three skills. **Reversing** part of a list. **Fast and slow pointers** to find the middle or a cycle. A **dummy node** in front of the head, so that the head is no longer a special case.",
    "Reversal is where people lose nodes. Before you turn an arrow around, save what it was pointing to. Then the pattern is always the same four lines: save next, flip, move previous, move current.",
    "Fast and slow: when fast moves two and slow moves one, slow is in the middle when fast reaches the end. If there is a loop, fast must land on slow, because the distance between them shrinks by one at every step."
  ],
  cues: [
    "\"In place\" on a list: rewire arrows, do not copy values",
    "\"Middle\", \"cycle\" or \"n-th from the end\": two pointers at different speeds or offsets",
    "The head might be removed or replaced: dummy node",
    "Values of an array are valid indices: hidden linked list"
  ],
  steps: [
    "Draw the nodes, and draw the arrows after the change.",
    "Write down the order in which arrows change, saving anything you would lose.",
    "Use a dummy node whenever the head can change.",
    "Test with zero nodes, one node, two nodes, and an operation at the very end."
  ],
  cost: [['Reach index i', 'O(i)'], ['Insert or remove at a known node', 'O(1)'], ['Reverse', 'O(n)'], ['Find middle or cycle', 'O(n), O(1) space']],
  traps: [
    "Using `node.next` after you have already changed it.",
    "Forgetting to end the list with `None` after reordering, which creates an endless loop.",
    "Checking `fast.next` before checking `fast`."
  ],
  code: [{
    name: 'Reverse',
    note: 'Save, flip, step, step. Say it while you type it.',
    py: String.raw`class ListNode:
    def __init__(self, val, next=None):
        self.val = val
        self.next = next

def reverse_list(head):
    prev = None
    while head:
        nxt = head.next                  # save
        head.next = prev                 # flip
        prev = head                      # step
        head = nxt                       # step
    return prev`
  }, {
    name: 'Fast and slow',
    note: 'Where the cycle starts, or None. The second loop works because the head and the meeting point are equally far from the entry.',
    py: String.raw`def cycle_start(head):
    slow = fast = head
    while fast and fast.next:
        slow = slow.next
        fast = fast.next.next
        if slow is fast:                 # they met: a cycle exists
            slow = head
            while slow is not fast:
                slow = slow.next
                fast = fast.next
            return slow
    return None`
  }],
  quiz: [
    ["While reversing, what must you save first?", ["The previous node", "The next node", "The head"], 1, "Once the arrow is flipped, the rest of the list would be unreachable."],
    ["What does a dummy node before the head buy you?", ["Faster access", "The head can be handled like any other node", "Less memory"], 1, "Every real node now has a predecessor."],
    ["Fast moves two steps, slow moves one. In a cycle, why can fast not jump over slow for ever?", ["The gap shrinks by exactly one each step", "Fast stops at the entry", "The cycle has even length"], 0, "A gap that falls by one must reach zero."]
  ]
});

DR.lessons.push({
  id: 'recursion', name: 'Recursion', min: 35, viz: ['fib'],
  line: 'Solve one small step, and trust the same function to handle the rest.',
  idea: [
    "A recursive function has two parts: a **base case** it can answer at once, and a **step** that turns the problem into smaller copies of itself. If every call moves closer to a base case, it will finish.",
    "The hard part is psychological. Do not trace every call in your head. Assume the function already works for smaller input, and only check that you combine the results correctly. This is called the leap of faith, and it is the same reasoning as proof by induction.",
    "Each call waits on the **call stack** until its children return. So recursion that goes `n` deep uses `O(n)` memory even if you allocate nothing, and Python stops at about 1,000 levels by default (`sys.setrecursionlimit` raises it).",
    "Cost is the number of calls times the work per call. Computing Fibonacci naively makes an exponential number of calls because the same values are solved again and again. Remembering them (**memoisation**) makes it linear, and that is the whole idea behind dynamic programming."
  ],
  cues: [
    "The problem contains a smaller version of itself: trees, nested structures, halves",
    "\"All ways\", \"all combinations\": recursion that branches",
    "Divide and conquer: split, solve both sides, combine",
    "The definition is itself recursive, such as `x^n = x^(n/2) · x^(n/2)`"
  ],
  steps: [
    "Say in words what the function returns for any input. Be exact.",
    "Write the base cases first, including the empty input.",
    "Assume it works for smaller input, and write the combination.",
    "Count the calls. If the same input appears twice, memoise."
  ],
  cost: [['Depth n, one call each', 'O(n)'], ['Halving, one call', 'O(log n)'], ['Two calls on halves + O(n) merge', 'O(n log n)'], ['Two calls on n - 1', 'O(2^n)']],
  traps: [
    "A missing base case, or a step that does not shrink the input.",
    "Calling the function twice for the same value. Store the result in a variable.",
    "A list as a default argument, `def f(path=[])`, is shared between all calls. Use `None` and create it inside."
  ],
  code: [{
    name: 'Fast power',
    note: 'Halving turns a billion multiplications into about thirty.',
    py: String.raw`def power(x, n):
    if n < 0:
        return 1 / power(x, -n)
    if n == 0:
        return 1                         # base case
    half = power(x, n // 2)              # solve once, use twice
    return half * half * x if n % 2 else half * half`
  }, {
    name: 'Memoised recursion',
    note: 'Check the notebook before working. Write the answer down before returning.',
    py: String.raw`from functools import lru_cache

@lru_cache(maxsize=None)
def fib(n):
    if n <= 1:
        return n
    return fib(n - 1) + fib(n - 2)`
  }],
  quiz: [
    ["Recursion goes n levels deep and allocates nothing. How much memory does it use?", ["O(1)", "O(log n)", "O(n)"], 2, "Every waiting call keeps a frame on the call stack."],
    ["Naive fib(40) is slow because…", ["The numbers are big", "The same values are computed millions of times", "Recursion is always slow"], 1, "There are only 41 different inputs, but hundreds of millions of calls."],
    ["power(x, n) calls itself once with n // 2. How many calls are made?", ["About n", "About log n", "About n / 2"], 1, "The exponent is halved each time."]
  ]
});

DR.lessons.push({
  id: 'trees', name: 'Binary trees', min: 40, viz: ['traversal', 'diameter'],
  line: 'Every node is the root of its own small tree, so solve it for one node and let recursion do the rest.',
  idea: [
    "A tree problem usually comes down to one question: **if my left and right children told me their answers, what would I say?** For height: one more than the taller child. For counting: one plus both counts. That single sentence is the code.",
    "Information can flow in two directions. **Up**, as return values: heights, sums, whether a subtree is balanced. **Down**, as parameters: the remaining sum, the largest value on the path, the allowed range.",
    "Often the answer is not what you return. For the diameter, each node **returns** its height, because the parent needs that, but it **updates** a global best with left height plus right height. Returning one thing while recording another solves a whole family of hard problems.",
    "Depth-first search comes in three orders. **Preorder** visits the node first (copying, serialising). **Inorder** visits it in the middle (sorted order in a BST). **Postorder** visits it last (when you need the children's answers). **Level order** uses a queue and handles one row at a time."
  ],
  cues: [
    "\"Depth\", \"height\", \"balanced\", \"diameter\": postorder, return a number",
    "\"Path from the root\": preorder, pass values down",
    "\"Level\", \"row\", \"right side view\", \"shortest\": BFS",
    "\"Lowest common ancestor\": return what you found from each side"
  ],
  steps: [
    "Decide what the function returns for an empty node. That is the base case.",
    "Decide what a node needs from its children, and what they need from it.",
    "Write the node's work in terms of `left` and `right` results.",
    "If the answer can be at any node, keep a global best."
  ],
  cost: [['Any traversal', 'O(n)'], ['Recursion space', 'O(h)'], ['Height, balanced', 'O(log n)'], ['Height, worst case', 'O(n)']],
  traps: [
    "A node with one child is not a leaf. This breaks minimum depth and path sum.",
    "Calling a height function at every node gives `O(n²)`. Return height and answer together.",
    "In BFS, read the queue's size **before** the inner loop, since it changes inside."
  ],
  code: [{
    name: 'Return one thing, record another',
    note: 'Diameter in edges. Maximum path sum has exactly this shape.',
    py: String.raw`class TreeNode:
    def __init__(self, val, left=None, right=None):
        self.val, self.left, self.right = val, left, right

def diameter(root):
    best = 0

    def height(node):
        nonlocal best
        if not node:
            return 0
        l, r = height(node.left), height(node.right)
        best = max(best, l + r)          # the path that bends here
        return 1 + max(l, r)             # what the parent needs

    height(root)
    return best`
  }, {
    name: 'Level by level',
    note: 'The queue size at the start of a round is exactly one level.',
    py: String.raw`from collections import deque

def levels(root):
    out = []
    q = deque([root] if root else [])
    while q:
        row = []
        for _ in range(len(q)):
            node = q.popleft()
            row.append(node.val)
            if node.left:
                q.append(node.left)
            if node.right:
                q.append(node.right)
        out.append(row)
    return out`
  }],
  quiz: [
    ["Which traversal fits when a node needs its children's answers?", ["Preorder", "Inorder", "Postorder"], 2, "Children are finished before the node is handled."],
    ["For the diameter, what should each call return?", ["The diameter of its subtree", "The height of its subtree", "The number of nodes"], 1, "The parent can only extend a straight path down, which is the height. The diameter is recorded on the side."],
    ["How much memory does recursion use on a completely skewed tree with n nodes?", ["O(log n)", "O(1)", "O(n)"], 2, "The tree is a line, so all n calls wait on the stack."]
  ]
});

DR.lessons.push({
  id: 'bst', name: 'Binary search trees', min: 30, viz: ['bst'],
  line: 'Smaller to the left, larger to the right, for the whole subtree and not only the children.',
  idea: [
    "A binary search tree is binary search turned into a shape. At every node you can throw away one whole side. In a balanced tree, search, insert and delete take `O(log n)`.",
    "The most useful fact: an **inorder walk visits the values in sorted order**. Finding the k-th smallest, validating the tree, the smallest gap, repairing two swapped nodes: all of these are sorted-array questions once you walk inorder.",
    "The rule covers entire subtrees. A node deep on the left must still be smaller than the root. That is why validation passes down a range `(low, high)` and does not just compare a node with its children.",
    "Without balancing, inserting sorted data builds a line, and every operation becomes `O(n)`. Real libraries keep themselves balanced. Python has no such tree built in, but `SortedList` from `sortedcontainers` gives you order with fast updates, and LeetCode provides it."
  ],
  cues: [
    "\"BST\" together with \"k-th\", \"sorted\" or \"closest\": inorder",
    "You need order **and** fast updates: use the library's ordered map or set",
    "\"Validate\": pass a range down",
    "Lowest common ancestor in a BST: the first node where the targets split"
  ],
  steps: [
    "Ask whether the ordering lets you skip a side.",
    "If the question is about sorted order, write an inorder walk and keep the previous value.",
    "For updates, return the possibly new root of the subtree and reattach it."
  ],
  cost: [['Search, insert, delete (balanced)', 'O(log n)'], ['Same, worst case', 'O(n)'], ['Inorder walk', 'O(n)']],
  traps: [
    "Checking only parent against child when validating.",
    "Starting the range with made-up limits such as `-10**4`. Use `float('-inf')` and `float('inf')`.",
    "Deleting a node with two children: replace it with its successor, then delete the successor."
  ],
  code: [{
    name: 'Validate with a range',
    note: 'Each step down narrows the range that is allowed.',
    py: String.raw`class Node:
    def __init__(self, val, left=None, right=None):
        self.val, self.left, self.right = val, left, right

def is_bst(node, low=float('-inf'), high=float('inf')):
    if not node:
        return True
    if not low < node.val < high:
        return False
    return is_bst(node.left, low, node.val) and is_bst(node.right, node.val, high)`
  }, {
    name: 'Inorder with your own stack',
    note: 'You can stop at the k-th value, which plain recursion makes awkward.',
    py: String.raw`def kth_smallest(root, k):
    stack = []
    while root or stack:
        while root:                      # as far left as possible
            stack.append(root)
            root = root.left
        root = stack.pop()
        k -= 1
        if k == 0:
            return root.val
        root = root.right
    return -1`
  }],
  quiz: [
    ["Which traversal of a BST gives sorted values?", ["Preorder", "Inorder", "Level order"], 1, "Everything smaller, then the node, then everything larger."],
    ["Root 10, right child 15, and 15 has a left child 6. Is it a BST?", ["Yes, because 6 is less than 15", "No, because 6 is in the right part of 10", "It depends on the other nodes"], 1, "The rule applies to the whole subtree, so 6 must be greater than 10."],
    ["You insert 1, 2, 3, …, n in order into a plain BST. What is its height?", ["log n", "sqrt n", "n"], 2, "Every value goes to the right, so the tree is a line."]
  ]
});

DR.lessons.push({
  id: 'bits', name: 'Bit manipulation', min: 30, viz: ['xor'],
  line: 'An integer is a row of 32 switches, and you can flip or test all of them in one step.',
  idea: [
    "Four operators do most of the work. `&` keeps bits that are set in both, `|` in either, `^` where they differ, and shifts move everything left or right, which doubles or halves the value.",
    "**XOR cancels pairs**: `x ^ x = 0` and `x ^ 0 = x`, in any order. So XOR over an array where everything appears twice except one value leaves exactly that value, with no extra memory.",
    "`n & (n - 1)` **clears the lowest set bit**. Counting how often you can do that counts the set bits, and if the first try gives zero, `n` was a power of two. `n & -n` keeps only the lowest set bit.",
    "A number can also **be a set**. Bit `i` says whether item `i` is in it. Union is `|`, intersection is `&`, and looping `mask` from `0` to `2^n - 1` visits every subset. This is the door to bitmask DP."
  ],
  cues: [
    "\"Appears once while the others appear twice\": XOR",
    "\"Without + or -\" or \"constant extra space\": bit operators",
    "At most 20 items and you need subsets: masks",
    "Sums over all pairs of a bitwise quantity: handle each bit separately"
  ],
  steps: [
    "Write two or three small numbers in binary and do the operation by hand.",
    "Ask what happens to one bit position on its own.",
    "Use the standard tools: test, set, clear, and toggle bit `i`."
  ],
  cost: [['Any bit operation', 'O(1)'], ['Count set bits', 'O(set bits)'], ['Visit every subset', 'O(2^n)']],
  traps: [
    "Precedence: `a + b & c` means `(a + b) & c`, and `1 << n - 1` means `1 << (n - 1)`. When in doubt, add brackets.",
    "Python integers have no fixed size, so `~x` is `-x - 1` and never 32 bits long. For 32-bit tasks, cut the result with `& 0xffffffff`.",
    "To read a masked value as a signed number: if it is at least `2**31`, subtract `2**32`."
  ],
  code: [{
    name: 'The four everyday tools',
    note: 'Plus the two tricks worth memorising: cancel pairs, and clear the lowest bit.',
    py: String.raw`def test_bit(x, i):   return (x >> i) & 1 == 1
def set_bit(x, i):    return x | (1 << i)
def clear_bit(x, i):  return x & ~(1 << i)
def toggle_bit(x, i): return x ^ (1 << i)

def single_number(a):
    x = 0
    for v in a:
        x ^= v                           # pairs cancel
    return x

def count_bits(n):
    c = 0
    while n:
        n &= n - 1                       # clear the lowest set bit
        c += 1
    return c`
  }, {
    name: 'Every subset as a number',
    note: 'Bit i of the mask says whether item i is taken.',
    py: String.raw`def all_subsets(a):
    out = []
    for mask in range(1 << len(a)):
        out.append([a[i] for i in range(len(a)) if mask >> i & 1])
    return out`
  }],
  quiz: [
    ["What is 5 ^ 3 ^ 5?", ["3", "0", "13"], 0, "The two fives cancel and leave 3."],
    ["What does n & (n - 1) == 0 tell you, for n > 0?", ["n is even", "n is a power of two", "n is odd"], 1, "There was only one set bit, and it has just been cleared."],
    ["How many subsets does a set of 10 items have?", ["100", "1,024", "3,628,800"], 1, "Each item is in or out: 2^10."]
  ]
});

DR.lessons.push({
  id: 'greedy', name: 'Greedy', min: 30, viz: ['jump'],
  line: 'Take the best-looking step now, but only when you can argue it never hurts later.',
  idea: [
    "A greedy algorithm makes one choice at a time and never takes it back. It is short and fast. The danger is that it often **looks** right and is wrong, so the real work is the argument, not the code.",
    "The usual argument is an **exchange**: take any best solution, swap its first choice for the greedy one, and show the result is no worse. For choosing non-overlapping meetings, the one that ends first leaves the most room, so swapping it in can never hurt.",
    "Many greedy solutions start by **sorting**: by end time, by ratio, by the cost of changing your mind. Once the order is right, a single pass finishes the job.",
    "Another shape is to track a **frontier**. In Jump Game you do not plan jumps. You keep the furthest index you can reach, and that one number holds everything you need."
  ],
  cues: [
    "\"Maximum number of …\" or \"minimum number of …\" with simple local rules",
    "You can sort by something that makes the first choice obvious",
    "A large `n` (10^5) where DP over all states would be too slow",
    "Trying small cases by hand always leads to the same first move"
  ],
  steps: [
    "State the rule in one sentence.",
    "Try to break it with a tiny example. Three elements are usually enough.",
    "If it survives, make the exchange argument.",
    "If it breaks, you probably need DP."
  ],
  cost: [['Sort plus one pass', 'O(n log n)'], ['Frontier scan', 'O(n)'], ['Greedy with a heap', 'O(n log n)']],
  traps: [
    "Coin change with coins 1, 3, 4 and amount 6: greedy gives 4 + 1 + 1, but 3 + 3 is better.",
    "Sorting intervals by start when the argument needs the end.",
    "Stopping at \"it passed the samples\". Say why it is right."
  ],
  code: [{
    name: 'Track the frontier',
    note: 'Fewest jumps to the end. Think of each jump as a wave that covers everything within reach.',
    py: String.raw`def min_jumps(a):                         # the end is always reachable
    jumps = edge = far = 0
    for i in range(len(a) - 1):
        far = max(far, i + a[i])         # best reach from this wave
        if i == edge:                    # the wave is used up
            jumps += 1
            edge = far
    return jumps`
  }, {
    name: 'Restart after failure',
    note: 'Gas Station. If you run dry, no station in between could have worked either.',
    py: String.raw`def start_station(gas, cost):
    total = tank = start = 0
    for i in range(len(gas)):
        gain = gas[i] - cost[i]
        total += gain
        tank += gain
        if tank < 0:
            start, tank = i + 1, 0
    return start if total >= 0 else -1`
  }],
  quiz: [
    ["Coins are 1, 3 and 4. What does greedy give for 6, and what is best?", ["2 coins, best is 2", "3 coins, best is 2", "3 coins, best is 3"], 1, "Greedy takes 4 + 1 + 1. The best is 3 + 3."],
    ["To attend the most non-overlapping meetings, sort by…", ["Start time", "Duration", "End time"], 2, "The meeting that ends first leaves the most room for the rest."],
    ["What turns a greedy guess into a solution?", ["Passing the sample tests", "An argument that swapping in the greedy choice never makes things worse", "Sorting the input"], 1, "That is the exchange argument."]
  ]
});
