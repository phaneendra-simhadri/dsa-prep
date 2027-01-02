/* Problems with tests, part 6: the classics every interview list has. The notation is explained in js/judge.js. */
DR.judge(String.raw`
## trapping-rain-water
@ trap(height: List[int]) -> int
> height[i] is the height of a bar at position i, and every bar is 1 wide. Return how much rain stays between the bars.
* [3, 0, 1, 0, 2] => 5
* [1, 2, 3] => 0
* [2, 0, 2] => 2
% ints(1, 9, 0, 6)
! 100000: [n - i if i % 2 else 0 for i in range(n)]
i, j = 0, len(height) - 1
left = right = water = 0            # the highest bar so far on each side
while i <= j:
    if left <= right:               # the left side decides here
        left = max(left, height[i])
        water += left - height[i]
        i += 1
    else:
        right = max(right, height[j])
        water += right - height[j]
        j -= 1
return water

## minimum-window-substring
@ minWindow(s: str, t: str) -> str
> Return the shortest stretch of s that contains every letter of t. A letter that t has twice is needed twice. Return "" if there is none. If several are equally short, each of them counts as right.
* "xaybcxy", "abc" => "aybc"
* "aab", "aa" => "aa"
* "ab", "aa" => ""
~ isinstance(got, str) and len(got) == len(want) and got in a[0] and (not want or not Counter(a[1]) - Counter(got))
% word(1, 10, 'abcd'), word(1, 4, 'abc')
! 50000: 'a' * n + 'b' + 'a' * n + 'c', 'abc'
need, missing = Counter(t), len(t)
start, best = 0, ''
for end, c in enumerate(s):
    if need[c] > 0:
        missing -= 1
    need[c] -= 1                    # below 0: more than we need
    while missing == 0:             # complete, so try to make it shorter
        if not best or end - start + 1 < len(best):
            best = s[start:end + 1]
        need[s[start]] += 1
        if need[s[start]] > 0:
            missing += 1
        start += 1
return best

## binary-tree-maximum-path-sum
@ maxPathSum(root: Optional[TreeNode]) -> int
> A path goes from node to node along the edges and uses no node twice. It may begin and end anywhere and has at least one node. Return the largest sum of values that a path can have.
* [1, 2, 3] => 6
* [-5, 4, 6] => 6
* [-3] => -3
% rtree(1, 10, -9, 9)
! 1500: [1] + [x for i in range(n) for x in (1, None)]
best = -inf

def down(node):
    nonlocal best
    if not node:
        return 0
    left, right = max(0, down(node.left)), max(0, down(node.right))    # a negative side is left out
    best = max(best, node.val + left + right)                          # the path that turns here
    return node.val + max(left, right)

down(root)
return best

## serialize-and-deserialize-binary-tree
@ class Codec
> serialize(root) turns a tree into a text, and deserialize(data) builds the same tree from that text again. You choose what the text looks like. The test turns a tree into text and back, and compares the two trees. TreeNode is ready to use.
& root
* [1, 2, 3, None, None, 4, 5] => [1, 2, 3, None, None, 4, 5]
* [-7, None, 12] => [-7, None, 12]
* [] => []
$ (lambda text: untree(Codec().deserialize(text)) if isinstance(text, str) else 'serialize has to return a text')(Codec().serialize(tree(a[0])))
% rtree(0, 10, -20, 20)
! 10000: list(range(n))
class Codec:
    def serialize(self, root):
        out = []

        def walk(node):
            if not node:
                out.append('#')     # says that nothing is here
                return
            out.append(str(node.val))
            walk(node.left)
            walk(node.right)

        walk(root)
        return ' '.join(out)

    def deserialize(self, data):
        parts = iter(data.split(' '))

        def build():
            part = next(parts)
            if part == '#':
                return None
            node = TreeNode(int(part))
            node.left = build()     # the same order as in walk
            node.right = build()
            return node

        return build()

## find-median-from-data-stream
@ class MedianFinder
> addNum(num) adds a number. findMedian() returns the one in the middle when all numbers so far are sorted, or the average of the two in the middle. It is only called when there is a number.
* ["MedianFinder", "addNum", "addNum", "findMedian", "addNum", "findMedian"], [[], [5], [2], [], [9], []] => [None, None, None, 3.5, None, 5.0]
* ["MedianFinder", "addNum", "findMedian"], [[], [-1], []] => [None, None, -1.0]
% ops = ['addNum'] + [pick(['addNum', 'findMedian']) for _ in range(ri(1, 11))]
% ['MedianFinder'] + ops, [[]] + [[ri(-9, 9)] if f == 'addNum' else [] for f in ops]
! 20000: ['MedianFinder'] + ['addNum', 'findMedian'] * n, [[]] + [v for i in range(n) for v in ([i * 7919 % n], [])]
class MedianFinder:
    def __init__(self):
        self.low = []               # the smaller half, negated: the largest of it is in front
        self.high = []              # the larger half: the smallest of it is in front

    def addNum(self, num: int) -> None:
        heappush(self.high, -heappushpop(self.low, -num))
        if len(self.high) > len(self.low):
            heappush(self.low, -heappop(self.high))

    def findMedian(self) -> float:
        if len(self.low) > len(self.high):
            return float(-self.low[0])
        return (self.high[0] - self.low[0]) / 2

## merge-k-sorted-lists
@ mergeKLists(lists: List[Optional[ListNode]]) -> Optional[ListNode]
> Every list is sorted. Join all of them into one sorted list. There may be no list at all, and lists may be empty.
* [[1, 4], [2, 3, 9], [0]] => [0, 1, 2, 3, 4, 9]
* [] => []
* [[], [5]] => [5]
% [sorted(ints(0, 4, -5, 9)) for _ in range(ri(0, 5))]
! 5000: [[i, i + n] for i in range(n)]
start = end = ListNode()
heap = [(node.val, i, node) for i, node in enumerate(lists) if node]   # i decides between equal values
heapify(heap)
while heap:
    _, i, node = heappop(heap)
    end.next = end = node
    if node.next:
        heappush(heap, (node.next.val, i, node.next))
return start.next

## word-ladder
@ ladderLength(beginWord: str, endWord: str, wordList: List[str]) -> int
> In one step you change exactly one letter, and every new word must be in wordList. Return how many words the shortest chain from beginWord to endWord has, both included, or 0 if there is none. All words have the same length.
* "cat", "dog", ["cot", "cog", "dog", "car"] => 4
* "ab", "cd", ["ad", "cb"] => 0
* "a", "c", ["a", "b", "c"] => 2
% n = ri(2, 3)
% v = list(dict.fromkeys(words(2, 12, n, n, 'abc')))
% a, b = pick(v), word(n, n, 'abc') if chance(0.2) else pick(v)
% need(a != b)
% a, b, [w for w in v if w != a or chance(0.5)]
! 4096: (lambda v: (v[0], v[-1], v))([x + y + z for x in 'abcdefghijklmnop' for y in 'abcdefghijklmnop' for z in 'abcdefghijklmnop'][:n])
near = defaultdict(list)            # c*t -> cat, cot, cut
for w in wordList:
    for i in range(len(w)):
        near[w[:i] + '*' + w[i + 1:]].append(w)
seen, queue = {beginWord}, deque([(beginWord, 1)])
while queue:
    w, n = queue.popleft()
    if w == endWord:
        return n
    for i in range(len(w)):
        for v in near.pop(w[:i] + '*' + w[i + 1:], []):                # each group is needed only once
            if v not in seen:
                seen.add(v)
                queue.append((v, n + 1))
return 0

## implement-trie-prefix-tree
@ class Trie
> insert(word) stores a word. search(word) returns True if exactly this word was stored. startsWith(prefix) returns True if a stored word begins with prefix.
* ["Trie", "insert", "search", "search", "startsWith"], [[], ["apple"], ["apple"], ["app"], ["app"]] => [None, None, True, False, True]
* ["Trie", "search", "insert", "startsWith"], [[], ["a"], ["b"], ["ba"]] => [None, False, None, False]
% ops = [pick(['insert', 'search', 'startsWith']) for _ in range(ri(2, 12))]
% ['Trie'] + ops, [[]] + [[word(1, 4, 'ab')] for _ in ops]
! 5000: ['Trie'] + ['insert'] * n + ['startsWith'] * n, [[]] + [['a' * (i % 40) + 'b' + str(i)] for i in range(n)] + [['a' * (i % 40) + 'c'] for i in range(n)]
class Trie:
    def __init__(self):
        self.root = {}

    def insert(self, word: str) -> None:
        node = self.root
        for c in word:
            node = node.setdefault(c, {})
        node['end'] = True          # a word stops here

    def _walk(self, text):
        node = self.root
        for c in text:
            if c not in node:
                return None
            node = node[c]
        return node

    def search(self, word: str) -> bool:
        node = self._walk(word)
        return node is not None and 'end' in node

    def startsWith(self, prefix: str) -> bool:
        return self._walk(prefix) is not None

## design-add-and-search-words-data-structure
@ class WordDictionary
> addWord(word) stores a word. search(word) returns True if a stored word fits. A dot in the searched word stands for any one letter.
* ["WordDictionary", "addWord", "search", "search", "search"], [[], ["bad"], ["b.d"], ["ba"], ["..."]] => [None, None, True, False, True]
* ["WordDictionary", "search", "addWord", "search"], [[], ["."], ["a"], ["."]] => [None, False, None, True]
% ops = [pick(['addWord', 'search', 'search']) for _ in range(ri(2, 12))]
% ['WordDictionary'] + ops, [[]] + [[word(1, 4, 'ab') if f == 'addWord' else word(1, 4, 'ab.')] for f in ops]
! 5000: ['WordDictionary'] + ['addWord'] * n + ['search'] * n, [[]] + [['ab' * (i % 9) + 'c' + chr(97 + i % 26) * 3] for i in range(n)] + [['ab' * (i % 9) + 'd.z'] for i in range(n)]
class WordDictionary:
    def __init__(self):
        self.root = {}

    def addWord(self, word: str) -> None:
        node = self.root
        for c in word:
            node = node.setdefault(c, {})
        node['end'] = {}            # a word stops here

    def search(self, word: str) -> bool:
        def go(node, i):
            if i == len(word):
                return 'end' in node
            if word[i] != '.':
                return word[i] in node and go(node[word[i]], i + 1)
            return any(go(child, i + 1) for c, child in node.items() if c != 'end')

        return go(self.root, 0)

## word-search-ii
@ findWords(board: List[List[str]], words: List[str]) -> List[str]
> Return all words that can be read in the grid by going from one cell to a neighbour above, below, left or right, without using a cell twice in the same word. All words are different, and the order of the answer does not matter.
* [["c", "a"], ["t", "r"]], ["cat", "car", "act", "tc"] => ["car", "act", "tc"]
* [["a", "b"]], ["ba", "aba"] => ["ba"]
* [["x"]], ["y"] => []
~ any order
% grid(1, 3, 1, 4, 'abc'), list(dict.fromkeys(words(1, 6, 1, 5, 'abc')))
! 400: [['a'] * 8 for _ in range(8)], ['aaaaaa' + chr(98 + i // 20) + chr(98 + i % 20) for i in range(n)] + ['aaa']
trie = {}
for w in words:
    node = trie
    for c in w:
        node = node.setdefault(c, {})
    node['word'] = w
rows, cols, found = len(board), len(board[0]), []

def go(r, c, node):
    if not (0 <= r < rows and 0 <= c < cols) or board[r][c] not in node:
        return
    letter = board[r][c]
    child = node[letter]
    if 'word' in child:
        found.append(child.pop('word'))         # only once
    board[r][c] = ''                            # in use for now
    for y, x in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
        go(y, x, child)
    board[r][c] = letter
    if not child:                               # nothing left to find down here
        del node[letter]

for r in range(rows):
    for c in range(cols):
        go(r, c, trie)
return found
`);
