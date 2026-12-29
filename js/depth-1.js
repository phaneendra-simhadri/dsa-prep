/*
 * The way to each idea, for every lesson. js/lessons-*.js says what the idea is, this says how you get there:
 *
 *   ask    the question, small enough to do by hand
 *   py     the first thing most people would write. It is correct, but slow
 *   run    one call of it (tests/depth.mjs runs it and compares it with the lesson's own code on random inputs)
 *   cost   what it costs, and `fast` what the lesson's way costs
 *   waste  what the slow way does again and again
 *   turn   the thought that leads to the fast way
 *   why    why that is correct
 *   talk   what interviewers ask next: [question, a good answer]
 */
(function (DR) {
  'use strict';
  Object.assign(DR.depth = DR.depth || {}, {
    'bigo': {
      ask: "You get a list of numbers and want to know whether any value appears twice. How many comparisons does your first idea need for 100,000 numbers?",
      py: `def has_twice(nums):
    for i in range(len(nums)):
        for j in range(i + 1, len(nums)):
            if nums[i] == nums[j]:
                return True
    return False`,
      run: 'has_twice([4, 9, 2, 9]), has_twice([4, 9, 2, 7])', out: '(True, False)', cost: 'O(n^2)', fast: 'O(n)',
      waste: "For 100,000 numbers that is about five billion comparisons. At ten million simple steps a second it takes more than eight minutes. Each number is compared with all the others again, although nothing about them has changed.",
      turn: "Keep the numbers you have seen in a set. Then each new number needs one question instead of thousands: is it in there? One pass, a small part of a second. You pay with memory: the set can hold all `n` numbers.",
      why: "Big-O is a statement about growth. Constants do not matter, because for a large enough input the slower growth always wins: `100n` is more than `n²` only until `n` is 100. And in a sum only the fastest growing part counts: in `n² + 50n` with n = 100,000, the second part is 0.05% of the total.",
      talk: [
        ["What is the difference between worst case, average and amortised cost?", "Worst case is the most expensive single input. Average is the mean over typical inputs, as with a hash map lookup in `O(1)`. Amortised is the total of many operations divided by their number: `append` sometimes copies the whole list, but so rarely that `n` appends cost `O(n)` together, so `O(1)` each."],
        ["Your solution needs O(n) memory. Can you do with less?", "For duplicates I can sort first: `O(n log n)` time and almost no extra memory, if I may change the input. I would say which one I choose and why. Usually speed, unless memory is tight."],
        ["Is an O(n log n) solution always slower than an O(n) one?", "No. Big-O hides the constants. For small inputs sorting can be faster in practice, because Python's sort runs in C, while my loop does not. For large enough inputs the linear one wins."]
      ]
    },
    'arrays': {
      ask: "A list of daily gains and losses. Which block of neighbouring days has the largest total? In `[-2, 4, -1, 3, -5, 2]` it is `4, -1, 3` with a total of 6.",
      py: `def best_block(nums):
    best = nums[0]
    for i in range(len(nums)):
        total = 0
        for j in range(i, len(nums)):
            total += nums[j]
            best = max(best, total)
    return best`,
      run: 'best_block([-2, 4, -1, 3, -5, 2])', out: '6', cost: 'O(n^2)', fast: 'O(n)',
      waste: "For each start you add up the rest of the list again. The blocks from day 1 to 5 and from day 2 to 5 share almost everything, but you begin at zero each time.",
      turn: "Turn it around: fix the end, not the start. What is the best block that ends exactly here? Either this number alone, or this number added to the best block that ended one step earlier. That is one comparison for each number: `here = max(x, here + x)`.",
      why: "Every block ends somewhere, so the best over all ends is the best of all blocks. And a longer block that ends at `i` contains a block that ends at `i - 1`. If that part were not the best one with this end, you could swap it for a better one and improve the whole. So the best one is all you have to remember.",
      talk: [
        ["What if all numbers are negative?", "Then the answer is the largest single number. That is why `best` starts with the first element and not with 0. If an empty block is allowed, the answer would be 0, so I would ask."],
        ["How would you also return where the block is?", "When I start a new block, I remember its start. Whenever `best` improves, I save that start and the current index. The cost stays the same."],
        ["What if the array is a circle?", "The best block either does not go over the end, which is the same algorithm, or it does. Then it is everything except a middle part, so I take the total minus the smallest block. If all numbers are negative only the first case counts, because the second would leave nothing."]
      ]
    },
    'hashing': {
      ask: "Which two numbers in `[8, 1, 5, 3]` add up to 6? Return their positions. The list is not sorted.",
      py: `def two_sum_pairs(nums, target):
    for i in range(len(nums)):
        for j in range(i + 1, len(nums)):
            if nums[i] + nums[j] == target:
                return [i, j]
    return []`,
      run: 'two_sum_pairs([8, 1, 5, 3], 6)', out: '[1, 2]', cost: 'O(n^2)', fast: 'O(n)',
      waste: "For each number you know exactly which partner you need: `target - x`. Still you look at everyone, one after the other. The inner loop is a search, and you search `n` times.",
      turn: "A dictionary answers “where is the value v?” in one step. Walk once. Ask whether your partner is already in the dictionary, and if not, put yourself in. The order matters: ask first, then add, so that a number never finds itself.",
      why: "Take the pair that is the answer, at positions `i < j`. When the walk reaches `j`, the value at `i` is already in the dictionary, so the question at `j` finds it. No pair is missed. And nothing false is found, because only numbers on the left are inside.",
      talk: [
        ["What happens inside when two keys land in the same box?", "That is a collision. Python tries further places in the table until it finds the key or an empty place. With a good hash and enough free room that takes a constant number of steps on average. If everything collides, one lookup costs `O(n)`."],
        ["What can be a key, and why not a list?", "Anything that does not change: numbers, strings, and tuples of those. A list can change, and then its hash would no longer fit the place where it is stored. So I turn it into a tuple."],
        ["What if the list is already sorted?", "Then I do not need the dictionary. Two pointers from both ends find the pair in `O(n)` with `O(1)` extra memory."]
      ]
    },
    'strings': {
      ask: "Are two words made of the same letters? `listen` and `silent` are, `aab` and `abb` are not.",
      py: `def same_letters(a, b):
    rest = list(b)
    for c in a:
        if c not in rest:
            return False
        rest.remove(c)
    return not rest`,
      run: "same_letters('listen', 'silent'), same_letters('aab', 'abb')", out: '(True, False)', cost: 'O(n^2)', fast: 'O(n)',
      waste: "`c not in rest` and `rest.remove(c)` both walk through the list, for each letter. You search for the place of a letter, but places do not matter here. Only how many there are does.",
      turn: "Count. One pass over the first word adds one for each letter, one pass over the second takes one away. If all counts are zero at the end, the words have the same letters. There are at most 26 counts, so the memory does not grow with the words.",
      why: "Two words are rearrangements of each other exactly when each letter appears equally often in both. The counts keep everything that matters and leave out the one thing that does not, the order. Look for such a short description whenever different inputs should count as the same.",
      talk: [
        ["What if the text can contain any Unicode character?", "An array of 26 is too small. I use a dictionary (`Counter`), which only stores characters that appear. I would also ask whether capitals and accents count as the same letter."],
        ["Why not just sort both words?", "That works and is one line: `sorted(a) == sorted(b)`. It costs `O(n log n)` instead of `O(n)`. For short words I would write that and mention the counting version."],
        ["Why can building a string with += be a problem?", "Strings cannot change, so each `+=` may copy everything written so far: 1 + 2 + … + n letters, which is `O(n²)`. I append to a list and call `''.join` once at the end."]
      ]
    },
    'two-pointers': {
      ask: "The list is sorted this time: `[1, 3, 4, 7, 11]`. Which two numbers add up to 11? Try it without extra memory.",
      py: `def pair_by_trying(a, target):
    for i in range(len(a)):
        for j in range(i + 1, len(a)):
            if a[i] + a[j] == target:
                return [i, j]
    return []`,
      run: 'pair_by_trying([1, 3, 4, 7, 11], 11)', out: '[2, 3]', cost: 'O(n^2)', fast: 'O(n)',
      waste: "The list is sorted, and this code makes no use of it. If `1 + 11` is already too large, then `3 + 11` and `4 + 11` are too. You try them anyway.",
      turn: "Start with the smallest and the largest number. Is the sum too large? Then the largest does not even fit with the smallest, so it fits with nobody: move the right pointer in. Too small? Then the smallest is useless: move the left one. Each comparison removes one number for good.",
      why: "The pointers never step past the answer. Say the answer is at `i < j`, and the left pointer reaches `i` first. The right pointer is then still to the right of `j`, so the sum is too large, and only the right pointer moves until it stands on `j`. The other case is the mirror image.",
      talk: [
        ["How do you know that you may move this pointer?", "I say what I throw away. If the sum is too large, `a[right]` plus the smallest number that is left is already too much, so no pair with `a[right]` can work. That sentence is the proof."],
        ["In 3Sum, how do you avoid finding the same triple twice?", "After sorting, equal values are neighbours. I skip a first number that equals the one before it, and after a hit I move the left pointer past equal values. So each triple appears once, without a set."],
        ["The list is not sorted. Is sorting worth it?", "If I need the values, yes: `O(n log n)` for sorting and `O(n)` for the walk. If I need the original positions, a dictionary is simpler, because sorting loses them unless I sort pairs of value and index."]
      ]
    },
    'sliding-window': {
      ask: "How long is the longest piece of `abcabd` in which no letter appears twice?",
      py: `def longest_piece(s):
    best = 0
    for i in range(len(s)):
        for j in range(i, len(s)):
            piece = s[i:j + 1]
            if len(set(piece)) == len(piece):
                best = max(best, len(piece))
    return best`,
      run: "longest_piece('abcabd')", out: '4', cost: 'O(n^3)', fast: 'O(n)',
      waste: "Each piece is checked from its first letter again. But a piece differs from the one before by a single letter. And once a letter is inside twice, every longer piece with the same start has it twice as well.",
      turn: "Keep one window and remember what is inside. Move the right edge one step and add the letter. If a letter is now inside twice, move the left edge until it is not. Both edges only ever move to the right, so together they make at most `2n` steps.",
      why: "For each right edge, the window is as long as it can be while it is still valid. The left edge never has to go back: if a start is invalid for this right edge, it is invalid for every later one, because adding letters does not remove a repeated one. So all starts that were passed can be forgotten.",
      talk: [
        ["When does a sliding window not work?", "When a longer window can be better or worse, without a rule. Example: blocks with the sum `k` when there are negative numbers. The sum can go down when I add something, so I do not know which edge to move. Then I use prefix sums and a dictionary."],
        ["How do you count all valid windows instead of finding the longest?", "If the window that ends at `r` is valid from `l` on, every start from `l` to `r` is valid. So I add `r - l + 1` for each `r`. For “exactly k different” I count “at most k” minus “at most k - 1”."],
        ["There is a while inside a for. Is that not O(n²)?", "No, `O(n)`. The inner loop moves the left edge, and that can happen `n` times in the whole run, not `n` times for each step."]
      ]
    },
    'prefix-sums': {
      ask: "How many blocks of neighbouring numbers in `[1, 2, 3, -3, 3]` add up to 3?",
      py: `def count_blocks(nums, k):
    count = 0
    for i in range(len(nums)):
        total = 0
        for j in range(i, len(nums)):
            total += nums[j]
            if total == k:
                count += 1
    return count`,
      run: 'count_blocks([1, 2, 3, -3, 3], 3)', out: '5', cost: 'O(n^2)', fast: 'O(n)',
      waste: "The sums overlap. The block from position 2 to 4 is the block from 0 to 4 without the first two numbers, and you had both of those sums already.",
      turn: "Write `P` for the sum of everything up to here. A block that ends here has the sum `P` minus an earlier `P`. So “which start gives k?” becomes “which earlier prefix equals `P - k`?”. That is a lookup. Count the prefixes in a dictionary while you walk.",
      why: "Each block belongs to exactly one pair of prefixes: the one before its start and the one at its end. Counting the pairs with difference `k` therefore counts each block once. The empty prefix 0 must be in the dictionary from the beginning, or every block that starts at the first number is lost.",
      talk: [
        ["Why not a sliding window?", "The numbers can be negative, so a longer window can have a smaller sum, and there is no rule for which edge to move. With positive numbers only, a window works and saves the memory."],
        ["How do you find the longest block with sum k?", "For each prefix sum I store the first index where it appeared, and I never overwrite it. The length is the current index minus that one."],
        ["What if the numbers change between the questions?", "One change alters all later prefixes, which is `O(n)`. With many changes and many questions I use a Fenwick tree: `O(log n)` for each. If all questions come at the end, a difference array is enough."]
      ]
    },
    'sorting': {
      ask: "How do you put a hand of cards in order? Most people take one card after the other and slide it into its place.",
      py: `def insertion_sort(a):
    a = a[:]
    for i in range(1, len(a)):
        x, j = a[i], i
        while j > 0 and a[j - 1] > x:
            a[j] = a[j - 1]
            j -= 1
        a[j] = x
    return a`,
      run: 'insertion_sort([5, 2, 8, 1])', out: '[1, 2, 5, 8]', cost: 'O(n^2)', fast: 'O(n log n)',
      waste: "Each step moves a card by one place only. A small number at the far end has to pass all the others, one by one. With 100,000 numbers in reverse order that is about five billion moves.",
      turn: "Two piles that are already sorted are easy to join: compare the two top cards, take the smaller one, repeat. That is one step for each card. Where do sorted piles come from? Cut the pile in half and sort the halves the same way. After 17 rounds of cutting, 100,000 cards are single cards, and those are sorted.",
      why: "When two sorted piles are joined, the smallest card that is left is always on top of one of them. So taking the smaller top is always right. The rest is induction: a single card is sorted, and sorted halves give a sorted whole. Each round of cutting costs `n` steps to join again, and there are `log n` rounds.",
      talk: [
        ["What does stable mean, and when do you need it?", "Equal items keep their order. I need it when I sort by two things one after the other: first by name, then by grade, and people with the same grade are still in the order of their names. Merge sort and Python's own sort are stable. Quicksort and heapsort usually are not."],
        ["Which algorithm does Python use?", "Timsort: a merge sort that finds parts which are already in order and uses insertion sort for short pieces. `O(n log n)` in the worst case, `O(n)` if the list is already sorted, and stable."],
        ["Can you sort faster than n log n?", "Not by comparing. There are `n!` possible orders, and each comparison halves them at best, so about `n log n` comparisons are needed. With small whole numbers I can count instead: `O(n + range)`."]
      ]
    }
  });
})(globalThis.DR = globalThis.DR || {});
