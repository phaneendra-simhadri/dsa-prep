/* Level 1 lessons. Text uses `code` and **bold**. Every template is run by tests/templates.mjs. */
globalThis.DR = globalThis.DR || {};
DR.lessons = DR.lessons || [];

DR.lessons.push({
  id: 'bigo', name: 'Big-O and constraints', min: 30, viz: ['growth'],
  line: 'The size of the input tells you which algorithms are allowed, before you have any idea how to solve it.',
  idea: [
    "Big-O describes how the work **grows** when the input grows. It ignores constants: `3n` steps and `n` steps both double when `n` doubles, so both are `O(n)`.",
    "Python gets through very roughly ten million simple steps in a second. So read the limits first. If `n` can be 100,000, then `n²` is ten billion steps and will time out, while `n log n` is under two million and will fly.",
    "To find the cost of code, count loops and not lines. One loop over the input is `n`. A loop inside a loop is `n²`. A loop that throws away half of what is left is `log n`. Recursion costs the number of calls times the work in each call.",
    "Space counts too. Most speed-ups in this course are a trade: you spend some memory to remember an answer so you never compute it twice."
  ],
  cues: [
    "`n ≤ 11`: trying every ordering, `O(n!)`, is fine",
    "`n ≤ 20`: every subset, `O(2^n · n)`",
    "`n ≤ 300`: three nested loops, `O(n³)`",
    "`n ≤ 3,000`: two nested loops, `O(n²)`",
    "`n ≤ 10^6`: sorting, heaps, or a single pass, `O(n log n)` or `O(n)`",
    "`n ≤ 10^18`: binary search or maths, `O(log n)` or `O(1)`"
  ],
  steps: [
    "Read the constraints and write down the cost you can afford.",
    "Say the brute force out loud, with its cost. It is never a waste: it proves you understood the problem.",
    "Ask which work is being repeated. That is the thing to remember, sort away, or skip.",
    "Check the improved cost against the budget before you write code."
  ],
  cost: [['Array read or write', 'O(1)'], ['Binary search', 'O(log n)'], ['One pass', 'O(n)'], ['Sorting', 'O(n log n)'], ['Every pair', 'O(n²)'], ['Every subset', 'O(2^n)']],
  traps: [
    "Hidden loops: `s = s + c` in a loop, `list.remove(0)` or `x in list` are each `O(n)` on their own.",
    "Two loops one after the other are `n + n`, which is still `O(n)`. Only nested loops multiply.",
    "Average and worst case differ. A hash map is `O(1)` on average, not always."
  ],
  code: [{
    name: 'The same question at two speeds',
    note: 'Is there a pair that adds up to the target? The second version remembers what it has seen, so it never looks back.',
    py: String.raw`def has_pair_slow(a, target):      # O(n^2) time, O(1) space
    for i in range(len(a)):
        for j in range(i + 1, len(a)):
            if a[i] + a[j] == target:
                return True
    return False

def has_pair_fast(a, target):      # O(n) time, O(n) space
    seen = set()
    for x in a:
        if target - x in seen:
            return True
        seen.add(x)
    return False`
  }],
  quiz: [
    ["n can be 100,000. What is the slowest cost that still passes comfortably?", ["O(n²)", "O(n log n)", "O(2^n)"], 1, "n log n is about 1.7 million steps. n² would be ten billion."],
    ["A loop runs n times. Inside it, j starts at n and is halved until it reaches 0. What is the total cost?", ["O(n)", "O(n log n)", "O(n²)"], 1, "Halving takes log n steps, and that happens n times."],
    ["Two separate loops over n, one after the other, cost…", ["O(n)", "O(n²)", "O(log n)"], 0, "n + n is 2n, and constants are dropped. Only nesting multiplies."]
  ]
});

DR.lessons.push({
  id: 'arrays', name: 'Arrays', min: 35, viz: ['writeIndex', 'kadane'],
  line: 'A row of numbered boxes: opening any one of them takes the same time.',
  idea: [
    "An array sits in one unbroken stretch of memory, so the address of box `i` is simple arithmetic. That is why reading or writing `a[i]` is `O(1)`. The price is paid when you insert or delete in the middle: everything after it has to shift, which is `O(n)`.",
    "Most array questions are solved by **one pass that remembers something small**: the lowest price so far, the current run, the best sum ending here. Before coding, ask: if I stand at index `i`, what single fact about the past do I need?",
    "The second big idea is the **write index**. One index reads every element, another marks where the next good element goes. It lets you filter or compact an array in place, without extra memory.",
    "The third is **Kadane's algorithm** for the best contiguous block. At each element there are only two options: extend the block that ends just before, or start again here. You start again exactly when the old block has become a burden."
  ],
  cues: [
    "\"In place\" or \"without extra space\": think write index or swapping",
    "\"Contiguous subarray\" with a best or longest: Kadane, sliding window or prefix sums",
    "Values lie between 1 and n: the array itself can act as a hash map",
    "\"Rotate\" or \"shift\": try reversing parts"
  ],
  steps: [
    "Decide what to remember from the left (or from the right).",
    "Set its starting value carefully. For a maximum use the first element, not 0, if negatives are allowed.",
    "Update the answer and the memory in the right order.",
    "Test with one element, with all equal elements, and with everything negative."
  ],
  cost: [['Read or write a[i]', 'O(1)'], ['Append (amortised)', 'O(1)'], ['Insert or delete in the middle', 'O(n)'], ['Search, unsorted', 'O(n)']],
  traps: [
    "Starting the best answer at 0 breaks when every number is negative.",
    "Off by one: the last valid index is `n - 1`, and a loop using `a[i + 1]` must stop one earlier.",
    "When rotating by `k`, take `k % n` first, since `k` may be larger than the array."
  ],
  code: [{
    name: 'Write index',
    note: 'Keep what you want at the front. The same shape solves Remove Element, Remove Duplicates and Move Zeroes.',
    py: String.raw`def move_zeroes(a):
    write = 0                            # where the next non-zero goes
    for read in range(len(a)):
        if a[read] != 0:
            a[write], a[read] = a[read], a[write]
            write += 1`
  }, {
    name: "Kadane's algorithm",
    note: 'The best block ending here is either this element alone or this element added to the best block before it.',
    py: String.raw`def max_sub_array(a):
    here = best = a[0]
    for x in a[1:]:
        here = max(x, here + x)          # start fresh or extend
        best = max(best, here)
    return best`
  }],
  quiz: [
    ["Why is inserting at the front of an array O(n)?", ["Every other element must shift by one", "The array must be sorted again", "The address has to be searched for"], 0, "The boxes are fixed in place, so each value has to move one box to the right."],
    ["In Kadane, when do you start a new block at x?", ["When x is negative", "When the best block ending before x is negative", "When x is larger than the best so far"], 1, "A negative running sum can only drag x down, so dropping it is always better."],
    ["Values are 1 to n and you may not use extra memory. What is a good first thought?", ["Sort the array", "Use the values as indices and mark visited positions", "Use a hash set"], 1, "Each value points at a box. Marking that box records that the value exists."]
  ]
});

DR.lessons.push({
  id: 'hashing', name: 'Hash maps and sets', min: 30, viz: ['twoSum'],
  line: 'Trade a little memory for the power to ask "have I seen this?" in one step.',
  idea: [
    "A hash function turns a key into a box number. To look something up you compute the number and open that box, so you never scan. On average, insert, find and delete are all `O(1)`.",
    "A **set** remembers which things exist. A **map** remembers a fact about each thing: how often it appeared, where it was last seen, which group it belongs to.",
    "The classic move is to turn a search into a lookup. Two Sum with two loops asks, for each number, \"is my partner anywhere in the array?\". A map answers that at once, because everything seen so far is already filed away.",
    "The creative part is choosing the **key**. For anagrams, the key is the sorted word or its letter counts. For cells in one Sudoku box, it is `(r // 3, c // 3)`. Whenever several things should be treated as equal, invent a key that makes them equal."
  ],
  cues: [
    "\"Appears twice\", \"unique\", \"first non-repeating\": set or counts",
    "\"Find a pair or partner\": map from value to index",
    "\"Group things that are the same in some way\": map from key to list",
    "Your brute force has an inner loop that only searches"
  ],
  steps: [
    "Say what you are looking up. That is the key.",
    "Say what you need to know about it. That is the value.",
    "Decide whether to look before you insert. For pairs, look first, so an element never pairs with itself.",
    "If keys are small integers or letters, a plain array is a faster map."
  ],
  cost: [['Insert, find, delete (average)', 'O(1)'], ['Same, worst case', 'O(n)'], ['Building from n items', 'O(n)'], ['Memory', 'O(n)']],
  traps: [
    "Reading a missing key from a `defaultdict` **creates** it. Use `key in d` when you only want to check.",
    "Lists and sets cannot be keys, because they can change. Use a `tuple` or a `frozenset`.",
    "A `dict` keeps insertion order, not sorted order. For sorted keys use `SortedDict` from `sortedcontainers`, which LeetCode provides."
  ],
  code: [{
    name: 'Look up the partner, then insert',
    note: 'One pass. The map always holds exactly the elements to the left.',
    py: String.raw`def two_sum(a, target):
    at = {}                              # value -> index
    for i, x in enumerate(a):
        if target - x in at:
            return [at[target - x], i]
        at[x] = i
    return []`
  }, {
    name: 'Group by an invented key',
    note: 'Everything that should count as equal gets the same key.',
    py: String.raw`from collections import defaultdict

def group_anagrams(words):
    groups = defaultdict(list)
    for w in words:
        groups[''.join(sorted(w))].append(w)
    return list(groups.values())`
  }],
  quiz: [
    ["In Two Sum, why look for the partner before inserting the current number?", ["It is faster", "So a number cannot pair with itself", "So the map stays sorted"], 1, "With target 6 and a single 3, inserting first would wrongly find 3 + 3."],
    ["Which key groups anagrams together?", ["The word's length", "The word's letters in sorted order", "The word's first letter"], 1, "All anagrams share the same sorted letters, and no other word does."],
    ["The keys are lowercase letters. What is the best counter?", ["A list of 26 counters", "A sorted dictionary", "A sorted list"], 0, "A fixed array needs no hashing and has no worst case."]
  ]
});

DR.lessons.push({
  id: 'strings', name: 'Strings', min: 30, viz: ['anagram'],
  line: 'A string is an array of characters with a small alphabet, and that small alphabet is a gift.',
  idea: [
    "Everything you know about arrays works on strings. What is new is that there are usually only 26 or 128 different characters, so an array of counts is tiny and takes constant space.",
    "Python strings **cannot be changed**. Every `s += c` may copy the whole string, so building one letter by letter in a loop can cost `O(n²)`. Collect the pieces in a list and join them once with `''.join(parts)`.",
    "Many string tasks are arithmetic in disguise. `ord(c) - ord('a')` turns a letter into 0 to 25, and `int(c)` turns a digit character into its value. Adding two long numbers as strings is exactly the sum you do on paper, from right to left with a carry.",
    "When parsing, write the stages down first (skip spaces, read the sign, read digits). Then each stage becomes a small loop, and the edge cases have an obvious home."
  ],
  cues: [
    "\"Anagram\", \"permutation\", \"rearrange\": only letter counts matter",
    "\"Palindrome\": two pointers from the ends, or outwards from a centre",
    "\"Prefix\": compare column by column, or use a trie",
    "Numbers given as strings: simulate paper arithmetic"
  ],
  steps: [
    "Ask which characters can appear, and whether case matters.",
    "Decide if order matters. If it does not, reduce the string to counts.",
    "Build output in a list or builder, never by repeated concatenation.",
    "Test the empty string, one character, and all equal characters."
  ],
  cost: [['Read s[i]', 'O(1)'], ['Compare two strings', 'O(n)'], ['Concatenate two strings', 'O(n) copy'], ['Slice s[i:i+k]', 'O(k)']],
  traps: [
    "A slice is a **copy**. `s[1:]` inside a loop turns `O(n)` into `O(n²)`. Move an index instead.",
    "You cannot assign to `s[i]`. Turn the string into a list first, change it, and join it at the end.",
    "Leading zeroes, a lone sign and trailing spaces are where parsing bugs live."
  ],
  code: [{
    name: 'Letter counts',
    note: 'Up for one string, down for the other. Equal letters means every count returns to zero.',
    py: String.raw`def is_anagram(s, t):
    if len(s) != len(t):
        return False
    cnt = [0] * 26
    for c in s:
        cnt[ord(c) - ord('a')] += 1
    for c in t:
        cnt[ord(c) - ord('a')] -= 1
        if cnt[ord(c) - ord('a')] < 0:
            return False
    return True`
  }, {
    name: 'Paper addition',
    note: 'Right to left with a carry. The loop runs while anything is left, including the last carry.',
    py: String.raw`def add_strings(a, b):
    out = []
    i, j, carry = len(a) - 1, len(b) - 1, 0
    while i >= 0 or j >= 0 or carry:
        total = carry
        if i >= 0:
            total += ord(a[i]) - ord('0')
            i -= 1
        if j >= 0:
            total += ord(b[j]) - ord('0')
            j -= 1
        out.append(str(total % 10))
        carry = total // 10
    return ''.join(reversed(out))`
  }],
  quiz: [
    ["Building a string of length n with s += c in a loop can cost…", ["O(n)", "O(n log n)", "O(n²)"], 2, "Each step copies everything built so far: 1 + 2 + … + n. (Python sometimes optimises this, but do not rely on it.)"],
    ["Which question can be answered from letter counts alone?", ["Are these anagrams?", "Is this a palindrome?", "Does s contain t in order?"], 0, "Anagrams ignore order completely. The other two depend on it."],
    ["What is ord('d') - ord('a')?", ["100", "3", "4"], 1, "Letters have consecutive codes, so the difference is the position in the alphabet, counted from 0."]
  ]
});

DR.lessons.push({
  id: 'two-pointers', name: 'Two pointers', min: 30, viz: ['twoPointer', 'water'],
  line: 'Two indices move with a reason, and every move rules out many pairs at once.',
  idea: [
    "Checking every pair costs `n²`. Two pointers bring that down to `n` when you can **prove** that a move never skips the answer.",
    "Take a sorted array with one index at each end. If the sum is too small, the left value is hopeless: even with the largest partner it falls short. So move left up and discard all of its pairs in one step. If the sum is too large, the same logic removes the right value.",
    "There are three common shapes. **Opposite ends** moving inward, for sorted pairs and palindromes. **Same direction**, one reading and one writing, for compacting. **One per sequence**, for merging two sorted lists.",
    "For 3Sum, fix one number and run two pointers on the rest. Sorting first makes the movement meaningful, and it puts duplicates next to each other so they are easy to skip."
  ],
  cues: [
    "A sorted array, or one you are allowed to sort",
    "\"Pair\" or \"triplet\" with a target sum",
    "Palindrome checks",
    "Merging or comparing two sorted sequences"
  ],
  steps: [
    "Sort if the original order does not matter.",
    "Place the pointers and state what each one means.",
    "For each case, say which pointer can be discarded and **why** it cannot be part of a better answer.",
    "Move at least one pointer every time round, or the loop never ends."
  ],
  cost: [['Pair in a sorted array', 'O(n)'], ['3Sum', 'O(n²)'], ['Merge two sorted arrays', 'O(n + m)'], ['Extra space', 'O(1)']],
  traps: [
    "Using `left <= right` where a pair needs two different positions. Use `left < right`.",
    "Forgetting to skip duplicates in 3Sum at all three positions.",
    "Sorting when the question wants original indices. Then use a hash map."
  ],
  code: [{
    name: 'Opposite ends',
    note: 'Each step removes one candidate for good, so there are at most n steps.',
    py: String.raw`def pair_in_sorted(a, target):
    l, r = 0, len(a) - 1
    while l < r:
        total = a[l] + a[r]
        if total == target:
            return [l, r]
        if total < target:
            l += 1                       # a[l] is too small for any partner
        else:
            r -= 1                       # a[r] is too big for any partner
    return []`
  }, {
    name: '3Sum',
    note: 'Fix one, solve the pair problem on the rest, and skip equal neighbours.',
    py: String.raw`def three_sum(a):
    a.sort()
    out = []
    for i in range(len(a) - 2):
        if i > 0 and a[i] == a[i - 1]:
            continue
        l, r = i + 1, len(a) - 1
        while l < r:
            total = a[i] + a[l] + a[r]
            if total < 0:
                l += 1
            elif total > 0:
                r -= 1
            else:
                out.append([a[i], a[l], a[r]])
                while l < r and a[l] == a[l + 1]:
                    l += 1
                l += 1
                r -= 1
    return out`
  }],
  quiz: [
    ["Sorted array, the sum of both ends is below the target. Which pointer moves?", ["Left, to the right", "Right, to the left", "Both"], 0, "The left value already had its largest possible partner and still fell short."],
    ["When is two pointers from the ends the wrong tool for a pair sum?", ["When the array is long", "When you need the original indices of an unsorted array", "When there are negative numbers"], 1, "Sorting destroys the positions. A hash map keeps them."],
    ["Why does the loop take at most n steps?", ["Each step removes one element for good", "The array is halved each time", "Each pair is visited once"], 0, "The pointers only move towards each other, so together they make at most n moves."]
  ]
});

DR.lessons.push({
  id: 'sliding-window', name: 'Sliding window', min: 35, viz: ['window'],
  line: 'Keep a stretch of the array and update it at the edges, not from scratch.',
  idea: [
    "Many questions ask for the best **contiguous** stretch: the longest without repeats, the shortest with a big enough sum. Trying every stretch costs `n²` or worse. But neighbouring stretches overlap almost completely, so only the edges need work.",
    "A **fixed** window of size `k` moves one step at a time: add the element that enters, remove the one that leaves.",
    "A **variable** window breathes. Push the right edge forward to take in a new element. If the window has become invalid, pull the left edge in until it is valid again. Each element enters once and leaves once, so the total is `O(n)` even though there is a loop inside a loop.",
    "It works only if shrinking moves you towards validity. With negative numbers a longer window can have a smaller sum, so the logic collapses. That is when you use prefix sums."
  ],
  cues: [
    "\"Longest\", \"shortest\" or \"number of\" with \"substring\" or \"subarray\"",
    "A condition that gets worse as the window grows: at most k zeroes, no repeats",
    "\"Every window of size k\"",
    "\"Exactly k\": count at most k, minus at most k - 1"
  ],
  steps: [
    "Say in one sentence what makes a window valid.",
    "Choose the smallest state that tells you: a sum, a count map, a number of zeroes.",
    "Loop the right edge: add the element. While invalid, remove from the left.",
    "Record the answer at the right moment: after shrinking for \"longest\", while shrinking for \"shortest\"."
  ],
  cost: [['Fixed window', 'O(n)'], ['Variable window', 'O(n)'], ['Space', 'O(window state)']],
  traps: [
    "Negative numbers break sum-based windows.",
    "The window length is `right - left + 1`.",
    "For the shortest valid window, record the answer **inside** the shrinking loop."
  ],
  code: [{
    name: 'Longest valid window',
    note: 'The shape for every "longest … such that" question. Only the state and the test for validity change.',
    py: String.raw`from collections import Counter

def longest_unique(s):
    cnt = Counter()
    left = best = 0
    for right, c in enumerate(s):
        cnt[c] += 1                      # take in the new letter
        while cnt[c] > 1:                # invalid: shrink
            cnt[s[left]] -= 1
            left += 1
        best = max(best, right - left + 1)
    return best`
  }, {
    name: 'Shortest valid window',
    note: 'Here you record while shrinking, because every smaller valid window is a better answer.',
    py: String.raw`def shortest_with_sum(target, a):       # all values positive
    left = total = 0
    best = len(a) + 1
    for right, x in enumerate(a):
        total += x
        while total >= target:
            best = min(best, right - left + 1)
            total -= a[left]
            left += 1
    return 0 if best > len(a) else best`
  }],
  quiz: [
    ["Why is a variable window O(n) although it has a loop inside a loop?", ["The inner loop is short", "Each element enters once and leaves once", "The array is sorted"], 1, "Over the whole run the left edge moves at most n times."],
    ["Why does the sum window fail with negative numbers?", ["Sums get too large", "Growing the window may lower the sum, so shrinking is no longer justified", "The window can be empty"], 1, "The method needs the sum to move in one direction as the window grows."],
    ["How do you count windows with exactly k distinct values?", ["Shrink until exactly k remain", "atMost(k) - atMost(k - 1)", "Use a fixed window of size k"], 1, "At most k is easy to maintain, and the difference leaves exactly k."]
  ]
});

DR.lessons.push({
  id: 'prefix-sums', name: 'Prefix sums', min: 30, viz: ['prefixMap'],
  line: 'Add everything up once, and any range is a single subtraction.',
  idea: [
    "Let `P[i]` be the sum of the first `i` numbers, with `P[0] = 0`. The sum from `l` to `r` is then `P[r + 1] - P[l]`: everything up to `r`, minus everything before `l`. One pass of preparation makes every query `O(1)`.",
    "The powerful step is to combine this with a **hash map**. A block ending here sums to `k` exactly when some earlier prefix equals `P - k`. So while walking, count the prefixes you have seen and ask how many match. This handles negative numbers, where a sliding window cannot.",
    "The reverse trick is the **difference array**. To add `x` to a whole range, write `+x` at the start and `-x` just after the end. After all the updates, one prefix sum turns the notes into the final values.",
    "The same idea works on grids with inclusion and exclusion, and with other operations that can be undone, such as XOR."
  ],
  cues: [
    "Many range-sum questions on data that does not change",
    "\"Subarray with sum k\", \"divisible by k\", \"equal numbers of 0 and 1\"",
    "Many \"add to a range\" updates and one final read",
    "A window problem, but with negative numbers"
  ],
  steps: [
    "Define the prefix with a leading zero. It removes the special case at index 0.",
    "Rewrite the condition in terms of two prefixes.",
    "Fix the later prefix and look up the earlier one in a map.",
    "Start the map with prefix 0: count 1 when counting, or index -1 when you want lengths."
  ],
  cost: [['Build', 'O(n)'], ['Range sum', 'O(1)'], ['Change one value', 'O(n)'], ['Count blocks with sum k', 'O(n)']],
  traps: [
    "Forgetting the starting entry `{0: 1}`, which loses all blocks that begin at index 0.",
    "Python's `%` never gives a negative result for a positive `k`, so `-1 % 5` is `4`. Exactly what remainder tricks need, but other languages differ.",
    "`sum(a[l:r])` inside a loop is a hidden `O(n)`. Build the prefix once with `itertools.accumulate`."
  ],
  code: [{
    name: 'Count blocks that sum to k',
    note: 'Works with negatives, because it never relies on the sum growing.',
    py: String.raw`def subarray_sum(a, k):
    seen = {0: 1}                        # the empty prefix
    prefix = count = 0
    for x in a:
        prefix += x
        count += seen.get(prefix - k, 0)
        seen[prefix] = seen.get(prefix, 0) + 1
    return count`
  }, {
    name: 'Difference array',
    note: 'Each update is (left, right, amount). Many range updates, one sweep at the end.',
    py: String.raw`def apply_updates(n, updates):
    d = [0] * (n + 1)
    for left, right, amount in updates:
        d[left] += amount                # starts here
        d[right + 1] -= amount           # stops after here
    for i in range(1, n):
        d[i] += d[i - 1]
    return d[:n]`
  }],
  quiz: [
    ["With P[0] = 0, what is the sum of a[2..5]?", ["P[5] - P[2]", "P[6] - P[2]", "P[5] - P[1]"], 1, "P[6] covers indices 0 to 5, and P[2] covers 0 and 1."],
    ["Why does the map start with {0: 1}?", ["To avoid division by zero", "So blocks that start at index 0 are counted", "To keep the map non-empty"], 1, "If the whole prefix equals k, the earlier prefix it needs is the empty one."],
    ["You must add 5 to a[3..7]. What do you write in the difference array?", ["+5 at 3 and -5 at 7", "+5 at 3 and -5 at 8", "+5 at every index 3 to 7"], 1, "The effect has to stop just after index 7."]
  ]
});

DR.lessons.push({
  id: 'sorting', name: 'Sorting', min: 40, viz: ['sort'],
  line: 'Sorting puts related things next to each other, and that is often half the solution.',
  idea: [
    "You will rarely write a sort at work, but you will use what sorting **gives** you constantly: equal values become neighbours, the nearest value is next door, and binary search and two pointers become possible.",
    "**Merge sort** splits in half, sorts both halves and merges them. There are `log n` levels with `n` work each, so it is always `O(n log n)`. It is stable, works on linked lists, and its merge step can count things such as inversions on the way.",
    "**Quicksort** picks a pivot, moves smaller values left and larger ones right, and recurses. It needs no extra array and is fast in practice, but a bad pivot every time gives `O(n²)`. A random pivot makes that extremely unlikely.",
    "No method that only compares elements can beat `n log n`. But if values are small integers, **counting sort** does not compare at all: it counts, and runs in `O(n + range)`."
  ],
  cues: [
    "Order in the input does not matter, but closeness of values does",
    "\"Group\", \"merge\" or \"closest\"",
    "Values are in a small range: counting or bucket sort",
    "\"Arrange so that … is largest\": a custom comparator"
  ],
  steps: [
    "Ask whether you may lose the original positions. If not, sort indices or pairs.",
    "Pick the sort key: start, end, ratio, or a comparison of two concatenations.",
    "Prefer `key=` over a comparator. For several criteria return a tuple: `key=lambda p: (-p.score, p.name)`.",
    "After sorting, look for a single pass that finishes the job."
  ],
  cost: [['Merge sort', 'O(n log n), O(n) space'], ['Quicksort (random pivot)', 'O(n log n) expected'], ['Heap sort', 'O(n log n), O(1) space'], ['Insertion sort', 'O(n²), O(n) if nearly sorted'], ['Counting sort', 'O(n + range)']],
  traps: [
    "`a.sort()` changes the list and returns `None`. `sorted(a)` returns a new list. Writing `a = a.sort()` loses your data.",
    "If you really need to compare two items at a time, wrap the function: `key=functools.cmp_to_key(f)`.",
    "Quicksort with the first element as pivot is quadratic on sorted input."
  ],
  code: [{
    name: 'Merge sort',
    note: 'Learn this one by heart. Counting inversions and sorting linked lists both reuse it.',
    py: String.raw`def merge_sort(a):
    if len(a) <= 1:
        return a
    mid = len(a) // 2
    left, right = merge_sort(a[:mid]), merge_sort(a[mid:])
    out = []
    i = j = 0
    while i < len(left) and j < len(right):
        if left[i] <= right[j]:
            out.append(left[i])
            i += 1
        else:
            out.append(right[j])
            j += 1
    return out + left[i:] + right[j:]`
  }, {
    name: 'Quicksort with a random pivot',
    note: 'Three zones: smaller, equal, larger. The equal zone keeps it fast when values repeat.',
    py: String.raw`import random

def quick_sort(a, l, r):
    if l >= r:
        return
    pivot = a[random.randint(l, r)]
    lt, i, gt = l, l, r                  # a[l..lt-1] < pivot, a[gt+1..r] > pivot
    while i <= gt:
        if a[i] < pivot:
            a[lt], a[i] = a[i], a[lt]
            lt += 1
            i += 1
        elif a[i] > pivot:
            a[gt], a[i] = a[i], a[gt]
            gt -= 1
        else:
            i += 1
    quick_sort(a, l, lt - 1)
    quick_sort(a, gt + 1, r)`
  }],
  quiz: [
    ["Which sort guarantees O(n log n) in the worst case?", ["Quicksort", "Merge sort", "Insertion sort"], 1, "It always splits in half, whatever the data looks like."],
    ["You sort 10 million ages between 0 and 120. What is best?", ["Quicksort", "Counting sort", "Heap sort"], 1, "The range is tiny, so counting is linear."],
    ["What does a stable sort promise?", ["It never uses extra memory", "Equal items keep their original order", "It is never quadratic"], 1, "That matters when you sort by one key after another."]
  ]
});
