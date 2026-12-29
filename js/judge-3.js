/* Problems to solve inside Skyline: stacks and queues, linked lists, recursion, trees, search trees. The notation is explained in js/judge.js. */
DR.judge(String.raw`
## valid-parentheses
@ isValid(s: str) -> bool
> s consists of the brackets ( ) [ ] { }. Return True if every bracket is closed by one of the same kind and in the right order.
* "([]{})" => True
* "(]" => False
* "([)]" => False
* "((" => False
% pick([word(1, 6, '()[]{}'), '([])' + word(0, 2, '()'), '{' + word(0, 4, '()') + '}'])
! 100000: '(' * (n // 2) + ')' * (n // 2)
opener = {')': '(', ']': '[', '}': '{'}
stack = []
for c in s:
    if c not in opener:
        stack.append(c)
    elif not stack or stack.pop() != opener[c]:
        return False
return not stack

## implement-queue-using-stacks
@ class MyQueue
> Build a queue (first in, first out) that keeps its values only in stacks: use append and pop at the end of a list. push(x) adds a value, pop() removes and returns the oldest one, peek() only returns it, empty() tells whether there is none. pop and peek are never called on an empty queue.
* ["MyQueue", "push", "push", "peek", "pop", "empty"], [[], [1], [2], [], [], []] => [None, None, None, 1, 1, False]
* ["MyQueue", "empty"], [[], []] => [None, True]
% ops, args, size = ['MyQueue'], [[]], 0
% for _ in range(ri(1, 10)):
%     f = pick(['push', 'push', 'pop', 'peek', 'empty'] if size else ['push', 'empty'])
%     ops.append(f); args.append([ri(1, 9)] if f == 'push' else []); size += (f == 'push') - (f == 'pop')
% ops, args
! 60000: ['MyQueue'] + ['push'] * n + ['pop'] * n, [[]] + [[i] for i in range(n)] + [[]] * n
class MyQueue:
    def __init__(self):
        self.new = []               # push goes here
        self.old = []               # pop comes from here, the oldest on top

    def push(self, x: int) -> None:
        self.new.append(x)

    def pop(self) -> int:
        self.peek()
        return self.old.pop()

    def peek(self) -> int:
        if not self.old:            # turn the new values around
            while self.new:
                self.old.append(self.new.pop())
        return self.old[-1]

    def empty(self) -> bool:
        return not self.new and not self.old

## implement-stack-using-queues
@ class MyStack
> Build a stack (last in, first out) that keeps its values only in queues: use append and popleft of a deque. push(x) adds a value, pop() removes and returns the newest one, top() only returns it, empty() tells whether there is none. pop and top are never called on an empty stack.
* ["MyStack", "push", "push", "top", "pop", "empty"], [[], [1], [2], [], [], []] => [None, None, None, 2, 2, False]
* ["MyStack", "empty"], [[], []] => [None, True]
% ops, args, size = ['MyStack'], [[]], 0
% for _ in range(ri(1, 10)):
%     f = pick(['push', 'push', 'pop', 'top', 'empty'] if size else ['push', 'empty'])
%     ops.append(f); args.append([ri(1, 9)] if f == 'push' else []); size += (f == 'push') - (f == 'pop')
% ops, args
class MyStack:
    def __init__(self):
        self.q = deque()

    def push(self, x: int) -> None:
        self.q.append(x)
        for _ in range(len(self.q) - 1):      # bring the new value to the front
            self.q.append(self.q.popleft())

    def pop(self) -> int:
        return self.q.popleft()

    def top(self) -> int:
        return self.q[0]

    def empty(self) -> bool:
        return not self.q

## baseball-game
@ calPoints(operations: List[str]) -> int
> Keep a list of scores. A number adds that score, "+" adds the sum of the last two scores, "D" adds twice the last score, "C" removes the last score. Return the sum of all scores at the end.
* ["5", "2", "C", "D", "+"] => 30
* ["1", "C"] => 0
* ["3", "-4", "+"] => -2
% v, size = [], 0
% for _ in range(ri(1, 8)):
%     f = pick(['7', '-2', '10'] + ['D', 'C'] * (size > 0) + ['+', '+'] * (size > 1)); v.append(f); size += -1 if f == 'C' else 1
% v
stack = []
for x in operations:
    if x == '+': stack.append(stack[-1] + stack[-2])
    elif x == 'D': stack.append(2 * stack[-1])
    elif x == 'C': stack.pop()
    else: stack.append(int(x))
return sum(stack)

## number-of-recent-calls
@ class RecentCounter
> ping(t) records a call at time t, in milliseconds, and returns how many calls came between t - 3000 and t, both included. Every t is larger than the one before.
* ["RecentCounter", "ping", "ping", "ping", "ping"], [[], [1], [100], [3001], [3002]] => [None, 1, 2, 3, 3]
* ["RecentCounter", "ping"], [[], [50]] => [None, 1]
% t = sorted(some(1, 8, 1, 7000))
% ['RecentCounter'] + ['ping'] * len(t), [[]] + [[x] for x in t]
! 20000: ['RecentCounter'] + ['ping'] * n, [[]] + [[x] for x in range(1, n + 1)]
class RecentCounter:
    def __init__(self):
        self.calls = deque()

    def ping(self, t: int) -> int:
        self.calls.append(t)
        while self.calls[0] < t - 3000:       # too old now
            self.calls.popleft()
        return len(self.calls)

## remove-all-adjacent-duplicates-in-string
@ removeDuplicates(s: str) -> str
> Remove two equal letters that stand next to each other, and repeat this until there are none left. Return what remains.
* "abbaca" => "ca"
* "aaa" => "a"
* "abba" => ""
% word(1, 9, 'ab') + word(0, 3)
! 100000: 'a' * (n // 2) + 'b' * (n // 2)
stack = []
for c in s:
    if stack and stack[-1] == c:
        stack.pop()
    else:
        stack.append(c)
return ''.join(stack)

## min-stack
@ class MinStack
> Build a stack with push(val), pop(), top(), which returns the newest value, and getMin(), which returns the smallest value in the stack. Every call should take constant time. pop, top and getMin are never called on an empty stack.
* ["MinStack", "push", "push", "getMin", "pop", "getMin", "top"], [[], [3], [1], [], [], [], []] => [None, None, None, 1, None, 3, 3]
* ["MinStack", "push", "push", "pop", "getMin"], [[], [0], [0], [], []] => [None, None, None, None, 0]
% ops, args, size = ['MinStack'], [[]], 0
% for _ in range(ri(2, 12)):
%     f = pick(['push', 'push', 'pop', 'top', 'getMin', 'getMin'] if size else ['push']); ops.append(f); args.append([ri(-5, 5)] if f == 'push' else []); size += (f == 'push') - (f == 'pop')
% ops, args
! 20000: ['MinStack'] + ['push', 'getMin'] * n, [[]] + [x for i in range(n) for x in ([i], [])]
class MinStack:
    def __init__(self):
        self.stack = []             # pairs: value, smallest value up to here

    def push(self, val: int) -> None:
        low = min(val, self.stack[-1][1]) if self.stack else val
        self.stack.append((val, low))

    def pop(self) -> None:
        self.stack.pop()

    def top(self) -> int:
        return self.stack[-1][0]

    def getMin(self) -> int:
        return self.stack[-1][1]

## evaluate-reverse-polish-notation
@ evalRPN(tokens: List[str]) -> int
> In this notation, an operator (+, -, *, /) stands behind its two operands. Return the value of the expression. Division drops everything behind the point, so -7 / 2 is -3. There is no division by zero.
* ["2", "1", "+", "3", "*"] => 9
* ["-7", "2", "/"] => -3
* ["5"] => 5
% f = lambda d: [str(ri(-9, 9))] if d == 0 or chance(0.3) else f(d - 1) + f(d - 1) + [pick('+-*/')]
% v, st = f(3), []
% for t in v:
%     if t in '+-*/':
%         y, x = st.pop(), st.pop(); need(t != '/' or y); st.append({'+': x + y, '-': x - y, '*': x * y, '/': int(x / (y or 1))}[t])
%     else: st.append(int(t))
% v
stack = []
for t in tokens:
    if t not in '+-*/':
        stack.append(int(t))
        continue
    b, a = stack.pop(), stack.pop()           # the second operand lies on top
    if t == '+': stack.append(a + b)
    elif t == '-': stack.append(a - b)
    elif t == '*': stack.append(a * b)
    else: stack.append(int(a / b))            # int() cuts towards zero, // does not
return stack[0]

## decode-string
@ decodeString(s: str) -> str
> A part such as 3[ab] means that ab is repeated 3 times. Such parts can stand inside each other. Return the text written out.
* "3[a]2[bc]" => "aaabcbc"
* "2[a2[c]]" => "accacc"
* "xy" => "xy"
% f = lambda d: ''.join(pick([word(1, 2), str(pick([1, 2, 3, 10])) + '[' + f(d - 1) + ']']) if d else word(1, 2) for _ in range(ri(1, 2)))
% f(2)
stack, text, count = [], '', 0
for c in s:
    if c.isdigit():
        count = count * 10 + int(c)
    elif c == '[':
        stack.append((text, count))           # remember what to go on with
        text, count = '', 0
    elif c == ']':
        before, times = stack.pop()
        text = before + text * times
    else:
        text += c
return text

## asteroid-collision
@ asteroidCollision(asteroids: List[int]) -> List[int]
> Each number is an asteroid: its size, and its direction by the sign, positive to the right and negative to the left. All move at the same speed. When two meet, the smaller one disappears, and two of equal size both do. Return what is left, in order.
* [5, 10, -5] => [5, 10]
* [8, -8] => []
* [-2, -1, 1, 2] => [-2, -1, 1, 2]
* [10, 2, -5] => [10]
% [pick([-1, 1]) * x for x in ints(1, 8, 1, 6)]
! 100000: list(range(1, n // 2 + 1)) + [-n] * (n // 2)
stack = []
for a in asteroids:
    alive = True
    while alive and a < 0 and stack and stack[-1] > 0:
        alive = stack[-1] < -a                # does the new one survive?
        if stack[-1] <= -a:
            stack.pop()
    if alive:
        stack.append(a)
return stack

## minimum-remove-to-make-valid-parentheses
@ minRemoveToMakeValid(s: str) -> str
> s has letters and round brackets. Remove as few brackets as possible so that the rest is correctly paired, and return the result. If there are several ways, any of them is right.
* "a(b)c)" => "a(b)c"
* "))((" => ""
* "(ab" => "ab"
% word(1, 9, '(()))ab')
! 100000: '(' * n
+ def fits(got, s):
+     rest, depth = iter(s), 0
+     for c in got:
+         if c not in rest: return False
+         depth += (c == '(') - (c == ')')
+         if depth < 0: return False
+     return depth == 0 and [c for c in got if c not in '()'] == [c for c in s if c not in '()']
~ isinstance(got, str) and len(got) == len(want) and fits(got, a[0])
drop, stack = set(), []
for i, c in enumerate(s):
    if c == '(':
        stack.append(i)
    elif c == ')':
        if stack:
            stack.pop()
        else:
            drop.add(i)             # closes nothing
drop.update(stack)                  # never closed
return ''.join(c for i, c in enumerate(s) if i not in drop)

## simplify-path
@ simplifyPath(path: str) -> str
> path starts with "/" and names a place in a file system. "." is the folder itself, ".." the folder above, and several slashes count as one. Anything else, also "...", is a name. Return the shortest form: one slash before each name and none at the end. The top folder is "/", and there is nothing above it.
* "/home//docs/../pics/" => "/home/pics"
* "/../" => "/"
* "/a/./b/..." => "/a/b/..."
% '/' + '/'.join(pick(['a', 'b', '..', '..', '.', '', '...']) for _ in range(ri(1, 7)))
stack = []
for part in path.split('/'):
    if part == '..':
        if stack:
            stack.pop()
    elif part and part != '.':
        stack.append(part)
return '/' + '/'.join(stack)

## validate-stack-sequences
@ validateStackSequences(pushed: List[int], popped: List[int]) -> bool
> The values of pushed, all different, go onto an empty stack in this order, and pops can happen in between. Return True if the values can come off in the order of popped. Both lists hold the same values.
* [1, 2, 3, 4], [2, 4, 3, 1] => True
* [1, 2, 3], [3, 1, 2] => False
* [7], [7] => True
% v = some(1, 5, 0, 9)
% v, mixed(v)
! 100000: list(range(n)), list(range(n - 1, -1, -1))
stack, i = [], 0
for x in pushed:
    stack.append(x)
    while stack and stack[-1] == popped[i]:   # pop as soon as possible
        stack.pop()
        i += 1
return not stack

## reverse-linked-list
@ reverseList(head: Optional[ListNode]) -> Optional[ListNode]
> Turn the list around and return its new first node.
* [1, 2, 3] => [3, 2, 1]
* [] => []
* [4, 9] => [9, 4]
% ints(0, 7, 0, 9)
before = None
while head:
    head.next, before, head = before, head, head.next      # turn one arrow around
return before

## middle-of-the-linked-list
@ middleNode(head: Optional[ListNode]) -> Optional[ListNode]
> Return the middle node. If there are two, return the second of them. The answer is shown as the list that starts there.
* [1, 2, 3, 4, 5] => [3, 4, 5]
* [1, 2, 3, 4] => [3, 4]
* [6] => [6]
% ints(1, 8, 0, 9)
slow = fast = head
while fast and fast.next:
    slow = slow.next                # one step
    fast = fast.next.next           # two steps
return slow

## merge-two-sorted-lists
@ mergeTwoLists(list1: Optional[ListNode], list2: Optional[ListNode]) -> Optional[ListNode]
> Both lists are sorted. Join them into one sorted list, made of the nodes that are already there, and return its first node.
* [1, 4], [2, 3, 5] => [1, 2, 3, 4, 5]
* [], [] => []
* [], [0] => [0]
% sorted(ints(0, 5, 0, 9)), sorted(ints(0, 5, 0, 9))
start = end = ListNode()            # a helper node in front saves special cases
while list1 and list2:
    if list1.val <= list2.val:
        end.next, list1 = list1, list1.next
    else:
        end.next, list2 = list2, list2.next
    end = end.next
end.next = list1 or list2
return start.next

## linked-list-cycle
@ hasCycle(head: Optional[ListNode]) -> bool
> Return True if following next from head runs in a circle. In the input, pos is the position that the last node points back to, and -1 means that there is no circle. Your function only gets head.
& head, pos
* [3, 2, 0, 4], 1 => True
* [1, 2], -1 => False
* [], -1 => False
$ S.hasCycle(loop(a[0], a[1]))
% v = ints(0, 7, 0, 3)
% v, ri(-1, len(v) - 1) if chance(0.6) else -1
slow = fast = head
while fast and fast.next:
    slow = slow.next
    fast = fast.next.next
    if slow is fast:                # the fast one has caught up from behind
        return True
return False

## remove-duplicates-from-sorted-list
@ deleteDuplicates(head: Optional[ListNode]) -> Optional[ListNode]
> The list is sorted. Remove nodes until every value appears once, and return the first node.
* [1, 1, 2] => [1, 2]
* [3, 3, 3] => [3]
* [] => []
% sorted(ints(0, 8, 0, 5))
node = head
while node and node.next:
    if node.next.val == node.val:
        node.next = node.next.next
    else:
        node = node.next
return head

## remove-linked-list-elements
@ removeElements(head: Optional[ListNode], val: int) -> Optional[ListNode]
> Remove every node with the value val and return the first node of what is left.
* [1, 6, 3, 6], 6 => [1, 3]
* [7, 7], 7 => []
* [], 1 => []
% ints(0, 8, 0, 3), ri(0, 3)
start = ListNode(0, head)           # the first node may have to go as well
node = start
while node.next:
    if node.next.val == val:
        node.next = node.next.next
    else:
        node = node.next
return start.next

## palindrome-linked-list
@ isPalindrome(head: Optional[ListNode]) -> bool
> Return True if the values read the same from both ends.
* [1, 2, 2, 1] => True
* [1, 2] => False
* [5] => True
% v = ints(1, 4, 0, 2)
% v + pick([v[::-1], v[::-1][1:], ints(0, 3, 0, 2)])
slow = fast = head
while fast and fast.next:
    slow, fast = slow.next, fast.next.next
back = None
while slow:                         # turn the second half around
    slow.next, back, slow = back, slow, slow.next
while back:
    if head.val != back.val:
        return False
    head, back = head.next, back.next
return True

## intersection-of-two-linked-lists
@ getIntersectionNode(headA: ListNode, headB: ListNode) -> Optional[ListNode]
> Two lists may share their last nodes: from some node on they are the same nodes, not just equal values. Return the first shared node, or None. In the input, a and b are the separate beginnings and common is the shared rest. The answer is shown as the list from the returned node on.
& a, b, common
* [4, 1], [5, 6, 1], [8, 4] => [8, 4]
* [2, 6], [1, 5], [] => []
* [], [3], [7] => [7]
+ def meet(S, a, b, common):
+     def chain(v, end):
+         for x in reversed(v): end = ListNode(x, end)
+         return end
+     rest = chain(common, None); r = S.getIntersectionNode(chain(a, rest), chain(b, rest)); out = []
+     if r is rest: return common
+     while r and len(out) < 9999: out.append(r.val); r = r.next
+     return 'other nodes with the same values' if out == common else out
$ meet(S, *a)
% a, b, c = ints(0, 4, 0, 3), ints(0, 4, 0, 3), ints(0, 3, 0, 3)
% need((a or c) and (b or c))
% a, b, c
x, y = headA, headB
while x is not y:                   # both walk a + b nodes and so arrive together
    x = x.next if x else headB
    y = y.next if y else headA
return x

## remove-nth-node-from-end-of-list
@ removeNthFromEnd(head: Optional[ListNode], n: int) -> Optional[ListNode]
> Remove the n-th node, counted from the end, and return the first node. n is at least 1 and at most the length of the list.
* [1, 2, 3, 4, 5], 2 => [1, 2, 3, 5]
* [1], 1 => []
* [1, 2], 2 => [2]
% v = ints(1, 7, 0, 9)
% v, ri(1, len(v))
start = ListNode(0, head)
front = back = start
for _ in range(n):
    front = front.next
while front.next:                   # the gap of n nodes stays the same
    front, back = front.next, back.next
back.next = back.next.next
return start.next

## add-two-numbers
@ addTwoNumbers(l1: Optional[ListNode], l2: Optional[ListNode]) -> Optional[ListNode]
> Each list is a number with its last digit first, so [2, 4, 3] is 342. Return the sum in the same form.
* [2, 4, 3], [5, 6, 4] => [7, 0, 8]
* [0], [0] => [0]
* [9, 9], [1] => [0, 0, 1]
% f = lambda: [int(c) for c in reversed(str(pick([ri(0, 20), ri(0, 9999), 999])))]
% f(), f()
start = end = ListNode()
carry = 0
while l1 or l2 or carry:
    if l1: carry, l1 = carry + l1.val, l1.next
    if l2: carry, l2 = carry + l2.val, l2.next
    end.next = ListNode(carry % 10)
    end, carry = end.next, carry // 10
return start.next

## linked-list-cycle-ii
@ detectCycle(head: Optional[ListNode]) -> Optional[ListNode]
> If following next runs in a circle, return the node where the circle begins, otherwise None. In the input, pos is the position that the last node points back to, or -1. Your function only gets head. The answer is shown as the position of the returned node, or -1 for None.
& head, pos
* [3, 2, 0, 4], 1 => 1
* [1, 2], 0 => 0
* [1], -1 => -1
$ (lambda h: at(h, S.detectCycle(h)))(loop(a[0], a[1]))
% v = ints(0, 7, 0, 3)
% v, ri(-1, len(v) - 1)
slow = fast = head
while fast and fast.next:
    slow, fast = slow.next, fast.next.next
    if slow is fast:                # from here it is as far to the entry as from head
        while head is not slow:
            head, slow = head.next, slow.next
        return head
return None

## reorder-list
@ reorderList(head: Optional[ListNode]) -> None
> Change the order of the nodes to: first, last, second, second to last, and so on. Return nothing.
* [1, 2, 3, 4] => [1, 4, 2, 3]
* [1, 2, 3, 4, 5] => [1, 5, 2, 4, 3]
* [7] => [7]
% ints(1, 8, 0, 9)
slow = fast = head
while fast.next and fast.next.next:
    slow, fast = slow.next, fast.next.next
node, slow.next, back = slow.next, None, None
while node:                         # turn the second half around
    node.next, back, node = back, node, node.next
while back:                         # and put its nodes in between
    after = head.next
    head.next, back = back, back.next
    head.next.next = after
    head = after

## copy-list-with-random-pointer
@ copyRandomList(head: 'Optional[Node]') -> 'Optional[Node]'
> Every node has val, next and random, which points to any node of the list or to None. Return a complete copy made only of new nodes (create one with Node(val)). In the input, each node is written as [value, position of its random node].
* [[7, None], [3, 0], [1, 2]] => [[7, None], [3, 0], [1, 2]]
* [] => []
* [[4, 0]] => [[4, 0]]
+ class Node:
+     def __init__(self, x: int, next: 'Node' = None, random: 'Node' = None):
+         self.val = int(x)
+         self.next = next
+         self.random = random
+ def row(n):
+     out = []
+     while n and len(out) < 9999: out.append(n); n = n.next
+     return out
+ def compare(S, v):
+     old = [Node(x) for x, r in v]
+     for i, (x, r) in enumerate(v): old[i].next = old[i + 1] if i + 1 < len(v) else None; old[i].random = None if r is None else old[r]
+     new = row(S.copyRandomList(old[0] if old else None)); place = {id(n): i for i, n in enumerate(new)}
+     if {id(n) for n in old} & set(place): return 'a node of the old list is part of the copy'
+     return [[n.val, None if n.random is None else place.get(id(n.random), 'outside the copy')] for n in new]
$ compare(S, a[0])
% n = ri(0, 6)
% [[ri(0, 3), pick([None, ri(0, n - 1)])] for _ in range(n)]
copy = {None: None}                 # old node -> new node
node = head
while node:
    copy[node] = Node(node.val)
    node = node.next
node = head
while node:
    copy[node].next = copy[node.next]
    copy[node].random = copy[node.random]
    node = node.next
return copy[head]

## reverse-linked-list-ii
@ reverseBetween(head: Optional[ListNode], left: int, right: int) -> Optional[ListNode]
> Turn around only the nodes from position left to position right, counted from 1, and return the first node.
* [1, 2, 3, 4, 5], 2, 4 => [1, 4, 3, 2, 5]
* [5], 1, 1 => [5]
* [3, 5], 1, 2 => [5, 3]
% v = ints(1, 7, 0, 9)
% [v] + sorted(ints(2, 2, 1, len(v)))
start = ListNode(0, head)
before = start
for _ in range(left - 1):
    before = before.next
node = before.next
for _ in range(right - left):       # take the next node out and put it in front of the part
    moved = node.next
    node.next = moved.next
    moved.next = before.next
    before.next = moved
return start.next

## swap-nodes-in-pairs
@ swapPairs(head: Optional[ListNode]) -> Optional[ListNode]
> Swap the first node with the second, the third with the fourth, and so on. Move the nodes, not the values. A last single node stays. Return the first node.
* [1, 2, 3, 4] => [2, 1, 4, 3]
* [1, 2, 3] => [2, 1, 3]
* [] => []
% ints(0, 8, 0, 9)
start = ListNode(0, head)
before = start
while before.next and before.next.next:
    a = before.next
    b = a.next
    a.next, b.next, before.next = b.next, a, b
    before = a
return start.next

## odd-even-linked-list
@ oddEvenList(head: Optional[ListNode]) -> Optional[ListNode]
> Put all nodes at odd positions (the first, the third, ...) in front of those at even positions. Both groups keep their order. Return the first node.
* [1, 2, 3, 4, 5] => [1, 3, 5, 2, 4]
* [2, 1] => [2, 1]
* [] => []
% ints(0, 8, 0, 9)
if not head:
    return None
odd, even, first_even = head, head.next, head.next
while even and even.next:
    odd.next = even.next
    odd = odd.next
    even.next = odd.next
    even = even.next
odd.next = first_even
return head

## rotate-list
@ rotateRight(head: Optional[ListNode], k: int) -> Optional[ListNode]
> Move the last node to the front, k times, and return the first node. k can be much larger than the list.
* [1, 2, 3, 4, 5], 2 => [4, 5, 1, 2, 3]
* [0, 1, 2], 4 => [2, 0, 1]
* [], 1 => []
% ints(0, 6, 0, 9), ri(0, 14)
! 1000000000: [1, 2, 3], n
if not head:
    return None
length, last = 1, head
while last.next:
    length, last = length + 1, last.next
last.next = head                    # close the circle and cut it somewhere else
for _ in range(length - k % length):
    last = last.next
head, last.next = last.next, None
return head

## sort-list
@ sortList(head: Optional[ListNode]) -> Optional[ListNode]
> Sort the list from small to large and return its first node. Aim for O(n log n).
* [4, 2, 1, 3] => [1, 2, 3, 4]
* [-1, 5, 0, 5] => [-1, 0, 5, 5]
* [] => []
% ints(0, 8, -9, 9)
! 20000: list(range(n, 0, -1))
if not head or not head.next:
    return head
slow, fast = head, head.next
while fast and fast.next:
    slow, fast = slow.next, fast.next.next
half, slow.next = slow.next, None             # cut in the middle
a, b = self.sortList(head), self.sortList(half)
start = end = ListNode()
while a and b:                                # merge the sorted halves
    if a.val <= b.val:
        end.next, a = a, a.next
    else:
        end.next, b = b, b.next
    end = end.next
end.next = a or b
return start.next

## find-the-duplicate-number
@ findDuplicate(nums: List[int]) -> int
> nums has n + 1 numbers, each from 1 to n. Exactly one value appears more than once, perhaps several times. Return it. Do not change nums, and use only a few extra variables.
* [1, 3, 4, 2, 2] => 2
* [3, 1, 3, 4, 2] => 3
* [2, 2, 2] => 2
% n = ri(1, 7)
% x = ri(1, n)
% rest = R.sample([y for y in range(1, n + 1) if y != x], ri(0, n - 1))
% mixed(rest + [x] * (n + 1 - len(rest)))
! 100000: mixed(list(range(1, n)) + [77])
slow = fast = nums[0]               # read nums[i] as an arrow from i to nums[i]
while True:
    slow, fast = nums[slow], nums[nums[fast]]
    if slow == fast:
        break
slow = nums[0]
while slow != fast:                 # the circle begins at the duplicate
    slow, fast = nums[slow], nums[fast]
return slow

## fibonacci-number
@ fib(n: int) -> int
> The numbers start with fib(0) = 0 and fib(1) = 1, and every later one is the sum of the two before it. Return fib(n). n can be up to 90.
* 6 => 8
* 0 => 0
* 1 => 1
% ri(0, 20)
! 90: n
a, b = 0, 1
for _ in range(n):
    a, b = b, a + b
return a

## n-th-tribonacci-number
@ tribonacci(n: int) -> int
> The numbers start with 0, 1, 1, and every later one is the sum of the three before it. Return number n, where the first one is number 0. n can be up to 70.
* 4 => 4
* 0 => 0
* 7 => 24
% ri(0, 18)
! 70: n
a, b, c = 0, 1, 1
for _ in range(n):
    a, b, c = b, c, a + b + c
return a

## pascals-triangle
@ generate(numRows: int) -> List[List[int]]
> Return the first numRows rows of Pascal's triangle. Every row starts and ends with 1, and every other number is the sum of the two above it.
* 4 => [[1], [1, 1], [1, 2, 1], [1, 3, 3, 1]]
* 1 => [[1]]
* 2 => [[1], [1, 1]]
% ri(1, 12)
rows = [[1]]
while len(rows) < numRows:
    above = rows[-1]
    rows.append([1] + [a + b for a, b in zip(above, above[1:])] + [1])
return rows

## powx-n
@ myPow(x: float, n: int) -> float
> Return x to the power of n. n can be negative and very large. Do not use ** or pow.
* 2.0, 10 => 1024.0
* 2.0, -2 => 0.25
* 1.5, 3 => 3.375
% pick([0.5, 2.0, -1.5, 3.0, 1.0]), ri(-7, 9)
! 1000000000: 1.00000001, n
if n < 0:
    x, n = 1 / x, -n
result = 1.0
while n:
    if n % 2:                       # this power of two is part of n
        result *= x
    x *= x
    n //= 2
return result

## k-th-symbol-in-grammar
@ kthGrammar(n: int, k: int) -> int
> Row 1 is 0. Each next row replaces every 0 by 01 and every 1 by 10, so row 2 is 01 and row 3 is 0110. Return the k-th symbol of row n, counted from 1.
* 1, 1 => 0
* 3, 3 => 1
* 4, 4 => 0
% n = ri(1, 7)
% n, ri(1, 2 ** (n - 1))
! 30: n, 434991989
if n == 1:
    return 0
above = self.kthGrammar(n - 1, (k + 1) // 2)  # the symbol this one was made from
return above if k % 2 else 1 - above          # the second of a pair is the opposite

## find-the-winner-of-the-circular-game
@ findTheWinner(n: int, k: int) -> int
> Friends 1 to n sit in a circle. Counting starts at friend 1 and includes the friend you start with. The k-th friend leaves, and counting goes on with the next one. Return the last friend who is left.
* 5, 2 => 3
* 6, 5 => 1
* 1, 1 => 1
% ri(1, 12), ri(1, 9)
! 100000: n, n // 2
place = 0                           # with one friend, the winner sits at place 0
for size in range(2, n + 1):
    place = (place + k) % size      # the same friend, seen from a circle one larger
return place + 1

## different-ways-to-add-parentheses
@ diffWaysToCompute(expression: str) -> List[int]
> expression has numbers and the signs +, - and *. Return the results of all ways to set brackets, in any order. A result that comes up several times is listed several times.
* "2-1-1" => [0, 2]
* "2*3-4*5" => [-34, -14, -10, -10, 10]
* "7" => [7]
% str(ri(0, 12)) + ''.join(pick('+-*') + str(ri(0, 12)) for _ in range(ri(0, 4)))
~ any order
if expression.isdigit():
    return [int(expression)]
out = []
for i, c in enumerate(expression):
    if c in '+-*':                  # this sign is calculated last
        for a in self.diffWaysToCompute(expression[:i]):
            for b in self.diffWaysToCompute(expression[i + 1:]):
                out.append(a + b if c == '+' else a - b if c == '-' else a * b)
return out

## binary-tree-inorder-traversal
@ inorderTraversal(root: Optional[TreeNode]) -> List[int]
> Return the values in this order: left subtree, node, right subtree.
* [1, None, 2, 3] => [1, 3, 2]
* [4, 2, 5] => [2, 4, 5]
* [] => []
% rtree(0, 8)
out, stack, node = [], [], root
while stack or node:
    while node:                     # as far left as possible
        stack.append(node)
        node = node.left
    node = stack.pop()
    out.append(node.val)
    node = node.right
return out

## binary-tree-preorder-traversal
@ preorderTraversal(root: Optional[TreeNode]) -> List[int]
> Return the values in this order: node, left subtree, right subtree.
* [1, None, 2, 3] => [1, 2, 3]
* [4, 2, 5] => [4, 2, 5]
* [] => []
% rtree(0, 8)
out, stack = [], [root]
while stack:
    node = stack.pop()
    if node:
        out.append(node.val)
        stack.append(node.right)
        stack.append(node.left)     # on top, so it comes first
return out

## binary-tree-postorder-traversal
@ postorderTraversal(root: Optional[TreeNode]) -> List[int]
> Return the values in this order: left subtree, right subtree, node.
* [1, None, 2, 3] => [3, 2, 1]
* [4, 2, 5] => [2, 5, 4]
* [] => []
% rtree(0, 8)
out = []

def visit(node):
    if node:
        visit(node.left)
        visit(node.right)
        out.append(node.val)

visit(root)
return out

## maximum-depth-of-binary-tree
@ maxDepth(root: Optional[TreeNode]) -> int
> Return the number of nodes on the longest way from the root down to a leaf. An empty tree has depth 0.
* [3, 9, 20, None, None, 15, 7] => 3
* [1, None, 2] => 2
* [] => 0
% rtree(0, 9)
if not root:
    return 0
return 1 + max(self.maxDepth(root.left), self.maxDepth(root.right))

## invert-binary-tree
@ invertTree(root: Optional[TreeNode]) -> Optional[TreeNode]
> Mirror the tree: swap the left and the right child of every node. Return the root.
* [4, 2, 7, 1, 3] => [4, 7, 2, None, None, 3, 1]
* [1, 2] => [1, None, 2]
* [] => []
% rtree(0, 8)
if root:
    root.left, root.right = self.invertTree(root.right), self.invertTree(root.left)
return root

## same-tree
@ isSameTree(p: Optional[TreeNode], q: Optional[TreeNode]) -> bool
> Return True if both trees have the same shape and the same values.
* [1, 2, 3], [1, 2, 3] => True
* [1, 2], [1, None, 2] => False
* [], [] => True
% t = rtree(0, 6, 0, 2)
% t, pick([t, rtree(0, 6, 0, 1)])
if not p or not q:
    return p is q                   # equal only if both are empty
return p.val == q.val and self.isSameTree(p.left, q.left) and self.isSameTree(p.right, q.right)

## symmetric-tree
@ isSymmetric(root: Optional[TreeNode]) -> bool
> Return True if the left half of the tree is the mirror image of the right half.
* [1, 2, 2, 3, None, None, 3] => True
* [1, 2, 2, None, 3, None, 3] => False
* [1] => True
% def flip(n):
%     return TreeNode(n.val, flip(n.right), flip(n.left)) if n else None
% t = rtree(0, 4, 0, 1)
% untree(TreeNode(ri(0, 9), tree(t), pick([flip(tree(t)), tree(rtree(0, 4, 0, 1))])))
def mirror(a, b):
    if not a or not b:
        return a is b
    return a.val == b.val and mirror(a.left, b.right) and mirror(a.right, b.left)

return mirror(root.left, root.right)

## path-sum
@ hasPathSum(root: Optional[TreeNode], targetSum: int) -> bool
> Return True if some way from the root down to a leaf has values that add up to targetSum. A leaf is a node without children.
* [5, 4, 8, 11], 20 => True
* [1, 2], 1 => False
* [], 0 => False
% rtree(0, 7, -3, 5), ri(-3, 12)
if not root:
    return False
rest = targetSum - root.val
if not root.left and not root.right:
    return rest == 0
return self.hasPathSum(root.left, rest) or self.hasPathSum(root.right, rest)

## diameter-of-binary-tree
@ diameterOfBinaryTree(root: Optional[TreeNode]) -> int
> Return the number of edges on the longest way between any two nodes. It need not go through the root.
* [1, 2, 3, 4, 5] => 3
* [1, 2] => 1
* [1] => 0
% rtree(1, 10)
! 1500: [1] + [x for i in range(n) for x in (2, None)]
best = 0

def depth(node):
    nonlocal best
    if not node:
        return 0
    left, right = depth(node.left), depth(node.right)
    best = max(best, left + right)            # the longest way with its top here
    return 1 + max(left, right)

depth(root)
return best

## balanced-binary-tree
@ isBalanced(root: Optional[TreeNode]) -> bool
> Return True if, at every node, the depths of the left and the right subtree differ by at most 1.
* [3, 9, 20, None, None, 15, 7] => True
* [1, 2, None, 3] => False
* [] => True
% rtree(0, 8)
def depth(node):                    # -1 means: not balanced somewhere below
    if not node:
        return 0
    left, right = depth(node.left), depth(node.right)
    if left < 0 or right < 0 or abs(left - right) > 1:
        return -1
    return 1 + max(left, right)

return depth(root) >= 0

## minimum-depth-of-binary-tree
@ minDepth(root: Optional[TreeNode]) -> int
> Return the number of nodes on the shortest way from the root down to a leaf. A leaf is a node without children. An empty tree has depth 0.
* [3, 9, 20, None, None, 15, 7] => 2
* [1, 2] => 2
* [] => 0
% rtree(0, 9)
if not root:
    return 0
queue = deque([(root, 1)])
while queue:
    node, depth = queue.popleft()
    if not node.left and not node.right:
        return depth                # level by level: the first leaf is the nearest
    if node.left: queue.append((node.left, depth + 1))
    if node.right: queue.append((node.right, depth + 1))

## subtree-of-another-tree
@ isSubtree(root: Optional[TreeNode], subRoot: Optional[TreeNode]) -> bool
> Return True if some node of the first tree, together with everything below it, equals the second tree.
* [3, 4, 5, 1, 2], [4, 1, 2] => True
* [3, 4, 5, 1, 2, None, None, None, None, 0], [4, 1, 2] => False
* [1], [1] => True
% rtree(1, 7, 0, 1), rtree(1, 3, 0, 1)
def same(a, b):
    if not a or not b:
        return a is b
    return a.val == b.val and same(a.left, b.left) and same(a.right, b.right)

if not root:
    return False
return same(root, subRoot) or self.isSubtree(root.left, subRoot) or self.isSubtree(root.right, subRoot)

## binary-tree-level-order-traversal
@ levelOrder(root: Optional[TreeNode]) -> List[List[int]]
> Return the values level by level, from top to bottom, each level from left to right.
* [3, 9, 20, None, None, 15, 7] => [[3], [9, 20], [15, 7]]
* [1] => [[1]]
* [] => []
% rtree(0, 9)
out, level = [], [root] if root else []
while level:
    out.append([node.val for node in level])
    level = [child for node in level for child in (node.left, node.right) if child]
return out

## binary-tree-right-side-view
@ rightSideView(root: Optional[TreeNode]) -> List[int]
> Look at the tree from its right side. Return the values you see from top to bottom, which are the last ones of each level.
* [1, 2, 3, None, 5] => [1, 3, 5]
* [1, 2] => [1, 2]
* [] => []
% rtree(0, 9)
out, level = [], [root] if root else []
while level:
    out.append(level[-1].val)
    level = [child for node in level for child in (node.left, node.right) if child]
return out

## binary-tree-zigzag-level-order-traversal
@ zigzagLevelOrder(root: Optional[TreeNode]) -> List[List[int]]
> Return the values level by level. The first level goes from left to right, the next one from right to left, and so on in turn.
* [3, 9, 20, None, None, 15, 7] => [[3], [20, 9], [15, 7]]
* [1] => [[1]]
* [] => []
% rtree(0, 9)
out, level = [], [root] if root else []
while level:
    row = [node.val for node in level]
    out.append(row[::-1] if len(out) % 2 else row)
    level = [child for node in level for child in (node.left, node.right) if child]
return out

## lowest-common-ancestor-of-a-binary-tree
@ lowestCommonAncestor(root: 'TreeNode', p: 'TreeNode', q: 'TreeNode') -> 'TreeNode'
> p and q are two nodes of the tree. Return the lowest node that has both of them in its subtree. A node counts as part of its own subtree. All values are different, and the input and the answer show nodes by their value.
& root, p, q
* [3, 5, 1, 6, 2, 0, 8], 5, 1 => 3
* [3, 5, 1, 6, 2, 0, 8], 5, 2 => 5
* [1, 2], 1, 2 => 1
$ (lambda r: val(S.lowestCommonAncestor(r, find(r, a[1]), find(r, a[2]))))(tree(a[0]))
% t = rtree(2, 9, 0, 20, True)
% [t] + R.sample([x for x in t if x is not None], 2)
if root is None or root is p or root is q:
    return root
left = self.lowestCommonAncestor(root.left, p, q)
right = self.lowestCommonAncestor(root.right, p, q)
if left and right:                  # one on each side: this node joins them
    return root
return left or right

## construct-binary-tree-from-preorder-and-inorder-traversal
@ buildTree(preorder: List[int], inorder: List[int]) -> Optional[TreeNode]
> preorder lists the values as node, left, right, and inorder as left, node, right. All values are different. Build the tree and return its root.
* [3, 9, 20, 15, 7], [9, 3, 15, 20, 7] => [3, 9, 20, None, None, 15, 7]
* [1, 2], [2, 1] => [1, 2]
* [5], [5] => [5]
% t = tree(rtree(1, 8, 0, 20, True))
% pre = lambda n: [n.val] + pre(n.left) + pre(n.right) if n else []
% mid = lambda n: mid(n.left) + [n.val] + mid(n.right) if n else []
% pre(t), mid(t)
place = {x: i for i, x in enumerate(inorder)}
values = iter(preorder)

def build(low, high):               # the subtree that fills inorder[low..high]
    if low > high:
        return None
    root = TreeNode(next(values))
    i = place[root.val]
    root.left = build(low, i - 1)
    root.right = build(i + 1, high)
    return root

return build(0, len(inorder) - 1)

## count-good-nodes-in-binary-tree
@ goodNodes(root: TreeNode) -> int
> A node is good if no node on the way from the root to it has a larger value. Count the good nodes, the root included.
& root
* [3, 1, 4, 3, None, 1, 5] => 4
* [3, 3, None, 4, 2] => 3
* [1] => 1
$ S.goodNodes(tree(a[0]))
% rtree(1, 9, -4, 5)
def count(node, top):
    if not node:
        return 0
    top_now = max(top, node.val)
    return (node.val >= top) + count(node.left, top_now) + count(node.right, top_now)

return count(root, -inf)

## path-sum-ii
@ pathSum(root: Optional[TreeNode], targetSum: int) -> List[List[int]]
> Return every way from the root down to a leaf whose values add up to targetSum, as a list of values. The order of the ways does not matter.
* [5, 4, 8, 11, None, 7], 20 => [[5, 4, 11], [5, 8, 7]]
* [1, 2], 1 => []
* [], 0 => []
% rtree(0, 9, 0, 3), ri(0, 8)
~ any order
out, way = [], []

def visit(node, rest):
    if not node:
        return
    way.append(node.val)
    rest -= node.val
    if rest == 0 and not node.left and not node.right:
        out.append(way[:])
    visit(node.left, rest)
    visit(node.right, rest)
    way.pop()

visit(root, targetSum)
return out

## path-sum-iii
@ pathSum(root: Optional[TreeNode], targetSum: int) -> int
> Count the ways whose values add up to targetSum. A way goes only downwards, from parent to child, and can start and end at any node. It has at least one node.
* [10, 5, -3, 3, 2, None, 11], 8 => 2
* [1, -1, 0], 0 => 2
* [], 0 => 0
% rtree(0, 9, -2, 3), ri(-2, 4)
seen = Counter([0])                 # sums of the ways from the root to the nodes above

def visit(node, total):
    if not node:
        return 0
    total += node.val
    count = seen[total - targetSum]
    seen[total] += 1
    count += visit(node.left, total) + visit(node.right, total)
    seen[total] -= 1                # leaving this node again
    return count

return visit(root, 0)

## flatten-binary-tree-to-linked-list
@ flatten(root: Optional[TreeNode]) -> None
> Change the tree into a chain in place: every left child is None, and the right children follow each other in the order node, left subtree, right subtree. Return nothing.
* [1, 2, 5, 3, 4] => [1, None, 2, None, 3, None, 4, None, 5]
* [] => []
* [0, 1] => [0, None, 1]
% rtree(0, 8)
node = root
while node:
    if node.left:
        last = node.left            # the last node of the left part
        while last.right:
            last = last.right
        last.right = node.right     # the right part follows it
        node.left, node.right = None, node.left
    node = node.right

## populating-next-right-pointers-in-each-node
@ connect(root: 'Optional[Node]') -> 'Optional[Node]'
> Every node has val, left, right and next, and all levels of the tree are full. Set next to the node on its right in the same level, or to None at the end of a level, and return the root. The answer is shown as the rows you get by following next from the first node of each level.
* [1, 2, 3, 4, 5, 6, 7] => [[1], [2, 3], [4, 5, 6, 7]]
* [] => []
* [5, 8, 9] => [[5], [8, 9]]
+ class Node:
+     def __init__(self, val: int = 0, left: 'Node' = None, right: 'Node' = None, next: 'Node' = None):
+         self.val = val
+         self.left = left
+         self.right = right
+         self.next = next
+ def build(v, i=0): return Node(v[i], build(v, 2 * i + 1), build(v, 2 * i + 2)) if i < len(v) else None
+ def rows(n):
+     out = []
+     while n:
+         out.append([]); m = n
+         while m and len(out[-1]) < 9999: out[-1].append(m.val); m = m.next
+         n = n.left
+     return out
$ rows(S.connect(build(a[0])))
% n = 2 ** ri(0, 4) - 1
% ints(n, n, 0, 9)
first = root
while first and first.left:
    node = first
    while node:                     # walk along this level and connect the one below
        node.left.next = node.right
        if node.next:
            node.right.next = node.next.left
        node = node.next
    first = first.left
return root

## maximum-width-of-binary-tree
@ widthOfBinaryTree(root: Optional[TreeNode]) -> int
> The width of a level is the distance from its first to its last node, both counted, and the empty places between them count too. Return the largest width.
* [1, 3, 2, 5, 3, None, 9] => 4
* [1, 3, 2, 5] => 2
* [1] => 1
% rtree(1, 10)
best, level = 0, [(root, 0)]
while level:
    best = max(best, level[-1][1] - level[0][1] + 1)
    below = []
    for node, i in level:           # the children of place i are at 2i and 2i + 1
        if node.left: below.append((node.left, 2 * i))
        if node.right: below.append((node.right, 2 * i + 1))
    level = below
return best

## all-nodes-distance-k-in-binary-tree
@ distanceK(root: TreeNode, target: TreeNode, k: int) -> List[int]
> target is a node of the tree. Return the values of all nodes that are exactly k edges away from it, upwards or downwards, in any order. All values are different, and the input shows target by its value.
& root, target, k
* [3, 5, 1, 6, 2, 0, 8, None, None, 7, 4], 5, 2 => [7, 4, 1]
* [1], 1, 3 => []
* [1, 2, 3], 2, 2 => [3]
$ (lambda r: S.distanceK(r, find(r, a[1]), a[2]))(tree(a[0]))
% t = rtree(1, 10, 0, 20, True)
% t, pick([x for x in t if x is not None]), ri(0, 4)
~ any order
near = defaultdict(list)            # the tree as a graph with ways in both directions

def link(node, parent):
    if node:
        if parent:
            near[node].append(parent)
            near[parent].append(node)
        link(node.left, node)
        link(node.right, node)

link(root, None)
level, seen = [target], {target}
for _ in range(k):
    level = [n for node in level for n in near[node] if n not in seen]
    seen.update(level)
return [node.val for node in level]

## search-in-a-binary-search-tree
@ searchBST(root: Optional[TreeNode], val: int) -> Optional[TreeNode]
> Return the node with the value val, or None. The answer is shown as the tree that starts there.
* [4, 2, 7, 1, 3], 2 => [2, 1, 3]
* [4, 2, 7], 5 => []
* [1], 1 => [1]
% rbst(1, 9), ri(0, 20)
while root and root.val != val:
    root = root.left if val < root.val else root.right
return root

## range-sum-of-bst
@ rangeSumBST(root: Optional[TreeNode], low: int, high: int) -> int
> Return the sum of all values in the search tree that lie between low and high, both included.
* [10, 5, 15, 3, 7, None, 18], 7, 15 => 32
* [4], 5, 6 => 0
* [2, 1, 3], 1, 3 => 6
% [rbst(1, 9)] + sorted(ints(2, 2, 0, 20))
if not root:
    return 0
if root.val < low:                  # everything on the left is even smaller
    return self.rangeSumBST(root.right, low, high)
if root.val > high:
    return self.rangeSumBST(root.left, low, high)
return root.val + self.rangeSumBST(root.left, low, high) + self.rangeSumBST(root.right, low, high)

## minimum-absolute-difference-in-bst
@ getMinimumDifference(root: Optional[TreeNode]) -> int
> Return the smallest difference between the values of any two nodes of the search tree. It has at least two nodes.
* [4, 2, 6, 1, 3] => 1
* [10, 3, 18] => 7
* [5, None, 9] => 4
% rbst(2, 7, 0, 40)
best, last = inf, -inf

def visit(node):                    # left, node, right: the values come sorted
    nonlocal best, last
    if node:
        visit(node.left)
        best, last = min(best, node.val - last), node.val
        visit(node.right)

visit(root)
return best

## convert-sorted-array-to-binary-search-tree
@ sortedArrayToBST(nums: List[int]) -> Optional[TreeNode]
> nums is sorted and has no value twice. Build a search tree from it in which, at every node, the depths of both sides differ by at most 1. Any such tree is right.
* [1, 2, 3] => [2, 1, 3]
* [-5, 4] => [4, -5]
* [7] => [7]
% sorted(some(1, 9, -9, 20))
~ isinstance(got, list) and inorder(got) == a[0] and balanced(got)
if not nums:
    return None
mid = len(nums) // 2                # the middle value becomes the root
return TreeNode(nums[mid], self.sortedArrayToBST(nums[:mid]), self.sortedArrayToBST(nums[mid + 1:]))

## insert-into-a-binary-search-tree
@ insertIntoBST(root: Optional[TreeNode], val: int) -> Optional[TreeNode]
> Add val, which is not in the search tree yet, and return the root. Any search tree with all these values is right.
* [4, 2, 7, 1, 3], 5 => [4, 2, 7, 1, 3, 5]
* [], 5 => [5]
* [2], 1 => [2, 1]
% t = rbst(0, 8)
% t, pick([x for x in range(-1, 22) if x not in t])
~ isinstance(got, list) and inorder(got) == sorted(inorder(a[0]) + [a[1]])
if not root:
    return TreeNode(val)
if val < root.val:
    root.left = self.insertIntoBST(root.left, val)
else:
    root.right = self.insertIntoBST(root.right, val)
return root

## validate-binary-search-tree
@ isValidBST(root: Optional[TreeNode]) -> bool
> Return True if this is a search tree: everything in the left subtree of a node is smaller than the node, everything in the right subtree is larger, and equal values are not allowed.
* [2, 1, 3] => True
* [5, 1, 7, None, None, 4, 8] => False
* [2, 2] => False
% t = rbst(1, 7, 0, 12)
% i = pick([i for i, x in enumerate(t) if x is not None])
% if chance(0.6): t[i] = ri(0, 12)
% t
def valid(node, low, high):         # every value must lie between low and high
    if not node:
        return True
    if not low < node.val < high:
        return False
    return valid(node.left, low, node.val) and valid(node.right, node.val, high)

return valid(root, -inf, inf)

## kth-smallest-element-in-a-bst
@ kthSmallest(root: Optional[TreeNode], k: int) -> int
> Return the k-th smallest value of the search tree. k is at least 1 and at most the number of nodes.
* [3, 1, 4, None, 2], 1 => 1
* [5, 3, 6, 2, 4, None, None, 1], 3 => 3
* [2, 1], 2 => 2
% t = rbst(1, 9)
% t, ri(1, len(inorder(t)))
stack, node = [], root
while True:
    while node:
        stack.append(node)
        node = node.left
    node = stack.pop()              # the values come from small to large
    k -= 1
    if k == 0:
        return node.val
    node = node.right

## lowest-common-ancestor-of-a-binary-search-tree
@ lowestCommonAncestor(root: 'TreeNode', p: 'TreeNode', q: 'TreeNode') -> 'TreeNode'
> p and q are two nodes of the search tree. Return the lowest node that has both of them in its subtree. A node counts as part of its own subtree. The input and the answer show nodes by their value.
& root, p, q
* [6, 2, 8, 0, 4, 7, 9], 2, 8 => 6
* [6, 2, 8, 0, 4, 7, 9], 2, 4 => 2
* [2, 1], 2, 1 => 2
$ (lambda r: val(S.lowestCommonAncestor(r, find(r, a[1]), find(r, a[2]))))(tree(a[0]))
% t = rbst(2, 9)
% [t] + R.sample(inorder(t), 2)
node = root
while True:
    if p.val < node.val and q.val < node.val:
        node = node.left
    elif p.val > node.val and q.val > node.val:
        node = node.right
    else:                           # here the ways to p and q part
        return node

## delete-node-in-a-bst
@ deleteNode(root: Optional[TreeNode], key: int) -> Optional[TreeNode]
> Remove the node with the value key, if there is one, and return the root. Any search tree with the remaining values is right.
* [5, 3, 6, 2, 4, None, 7], 3 => [5, 4, 6, 2, None, None, 7]
* [5, 3, 6], 0 => [5, 3, 6]
* [1], 1 => []
% t = rbst(0, 9)
% t, pick(inorder(t) + [ri(0, 20)] * 2)
~ isinstance(got, list) and inorder(got) == [x for x in inorder(a[0]) if x != a[1]]
if not root:
    return None
if key < root.val:
    root.left = self.deleteNode(root.left, key)
elif key > root.val:
    root.right = self.deleteNode(root.right, key)
elif not root.left:
    return root.right
elif not root.right:
    return root.left
else:                               # two children: take the next larger value instead
    node = root.right
    while node.left:
        node = node.left
    root.val = node.val
    root.right = self.deleteNode(root.right, node.val)
return root

## binary-search-tree-iterator
@ class BSTIterator
> BSTIterator(root) walks through the values of a search tree from small to large. next() returns the next value, and hasNext() tells whether there is one. next is only called when there is a value left. Aim for memory in the order of the depth of the tree.
* ["BSTIterator", "next", "next", "hasNext"], [[[7, 3, 15]], [], [], []] => [None, 3, 7, True]
* ["BSTIterator", "next", "hasNext"], [[[1]], [], []] => [None, 1, False]
$ [tree(p[0])]
% t = rbst(1, 7)
% left, ops = len(inorder(t)), []
% for _ in range(ri(1, 9)): ops.append(pick(['next', 'next', 'hasNext']) if left else 'hasNext'); left -= ops[-1] == 'next'
% ['BSTIterator'] + ops, [[t]] + [[] for _ in ops]
class BSTIterator:
    def __init__(self, root: Optional[TreeNode]):
        self.stack = []
        self._down(root)

    def _down(self, node):          # as far left as possible
        while node:
            self.stack.append(node)
            node = node.left

    def next(self) -> int:
        node = self.stack.pop()
        self._down(node.right)
        return node.val

    def hasNext(self) -> bool:
        return bool(self.stack)

## convert-bst-to-greater-tree
@ convertBST(root: Optional[TreeNode]) -> Optional[TreeNode]
> Add to the value of every node the sum of all larger values in the search tree, and return the root.
* [2, 1, 3] => [5, 6, 3]
* [0, None, 1] => [1, None, 1]
* [] => []
% rbst(0, 9)
total = 0

def visit(node):                    # right, node, left: from large to small
    nonlocal total
    if node:
        visit(node.right)
        total += node.val
        node.val = total
        visit(node.left)

visit(root)
return root
`);
