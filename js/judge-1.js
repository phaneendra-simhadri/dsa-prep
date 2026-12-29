/* Problems to solve inside Skyline: basics, arrays, hashing, strings. The notation is explained in js/judge.js. */
DR.judge(String.raw`
## running-sum-of-1d-array
@ runningSum(nums: List[int]) -> List[int]
> Return a list of the same length where position i holds the sum of nums[0] up to and including nums[i].
* [3, 1, 4, 1] => [3, 4, 8, 9]
* [2, -2, 6] => [2, 0, 6]
* [5] => [5]
% ints(1, 8, -9, 9)
! 100000: ints(n, n, -9, 9)
total = 0
out = []
for x in nums:
    total += x          # the sum of everything seen so far
    out.append(total)
return out

## number-of-steps-to-reduce-a-number-to-zero
@ numberOfSteps(num: int) -> int
> Count the steps until num is 0. In each step an even number is halved, and an odd number becomes one smaller.
* 14 => 6
* 8 => 4
* 0 => 0
% ri(0, 200)
steps = 0
while num:
    num = num - 1 if num % 2 else num // 2
    steps += 1
return steps

## fizz-buzz
@ fizzBuzz(n: int) -> List[str]
> Return a list of strings for the numbers 1 to n: "FizzBuzz" if the number divides by 3 and by 5, "Fizz" if only by 3, "Buzz" if only by 5, otherwise the number itself as a string.
* 5 => ["1", "2", "Fizz", "4", "Buzz"]
* 1 => ["1"]
* 15 => ["1", "2", "Fizz", "4", "Buzz", "Fizz", "7", "8", "Fizz", "Buzz", "11", "Fizz", "13", "14", "FizzBuzz"]
% ri(1, 40)
out = []
for i in range(1, n + 1):
    word = ''
    if i % 3 == 0: word += 'Fizz'
    if i % 5 == 0: word += 'Buzz'
    out.append(word or str(i))
return out

## palindrome-number
@ isPalindrome(x: int) -> bool
> Return True if the digits of x read the same from both ends. A negative number never does, because of its minus sign.
* 1331 => True
* -7 => False
* 120 => False
% pick([ri(-20, 200), ri(1000, 2100), int(str(ri(1, 99)) + pick(['', '0', '7']) + str(ri(1, 9)))])
if x < 0:
    return False
rest, back = x, 0
while rest:                 # build the number backwards, digit by digit
    back = back * 10 + rest % 10
    rest //= 10
return back == x

## count-odd-numbers-in-an-interval-range
@ countOdds(low: int, high: int) -> int
> Return how many odd numbers there are from low to high, both included.
* 3, 7 => 3
* 8, 10 => 1
* 4, 4 => 0
% v = sorted(ints(2, 2, 0, 40))
% v
! 1000000000: 5, n
return (high + 1) // 2 - low // 2      # odd numbers up to high, minus those below low

## max-consecutive-ones
@ findMaxConsecutiveOnes(nums: List[int]) -> int
> The list holds only 0 and 1. Return the length of the longest run of 1s.
* [1, 1, 0, 1, 1, 1] => 3
* [0, 0] => 0
* [1, 0, 1, 1, 0] => 2
% ints(1, 9, 0, 1)
! 100000: [1] * n
best = run = 0
for x in nums:
    run = run + 1 if x else 0
    best = max(best, run)
return best

## remove-duplicates-from-sorted-array
@ removeDuplicates(nums: List[int]) -> int
> nums is sorted. Move its different values to the front, in order, and return how many there are. What comes after them does not matter. The check looks at the first k elements of nums, where k is the number you return.
* [1, 1, 2] => [1, 2]
* [0, 0, 3, 3, 3, 8] => [0, 3, 8]
* [4] => [4]
% sorted(ints(1, 9, -4, 5))
! 100000: sorted(ints(n, n, 0, n))
$ (lambda v: v[:S.removeDuplicates(v)])(a[0])
write = 1
for read in range(1, len(nums)):
    if nums[read] != nums[write - 1]:      # a value we have not kept yet
        nums[write] = nums[read]
        write += 1
return write

## remove-element
@ removeElement(nums: List[int], val: int) -> int
> Remove every val from nums in place and return how many elements are left. The check looks at the first k elements of nums, in any order, where k is the number you return.
* [3, 2, 2, 5], 2 => [3, 5]
* [1, 1], 1 => []
* [4, 0, 4, 9], 7 => [4, 0, 4, 9]
% ints(0, 8, 0, 4), ri(0, 4)
! 100000: ints(n, n, 0, 3), 1
$ (lambda v: v[:S.removeElement(v, a[1])])(a[0])
~ any order
write = 0
for x in nums:
    if x != val:
        nums[write] = x
        write += 1
return write

## move-zeroes
@ moveZeroes(nums: List[int]) -> None
> Change nums in place so that all zeros stand at the end and the other numbers keep their order. Return nothing.
* [0, 4, 0, 7, 1] => [4, 7, 1, 0, 0]
* [0] => [0]
* [2, 5] => [2, 5]
% ints(1, 9, -1, 3)
! 100000: ints(n, n, 0, 3)
write = 0
for read in range(len(nums)):
    if nums[read] != 0:
        nums[write], nums[read] = nums[read], nums[write]
        write += 1

## plus-one
@ plusOne(digits: List[int]) -> List[int]
> The list holds the digits of a whole number, the most significant first. Return the digits of the number that is one larger.
* [1, 2, 9] => [1, 3, 0]
* [9, 9] => [1, 0, 0]
* [4, 0] => [4, 1]
% [ri(1, 9)] + [pick([9, 9, 0, 5]) for _ in range(ri(0, 5))]
for i in reversed(range(len(digits))):
    if digits[i] < 9:
        digits[i] += 1
        return digits
    digits[i] = 0               # a 9 turns into 0 and the carry goes on
return [1] + digits

## best-time-to-buy-and-sell-stock
@ maxProfit(prices: List[int]) -> int
> prices[i] is the price on day i. Buy on one day and sell on a later day. Return the largest profit, or 0 if no trade makes one.
* [6, 2, 5, 1, 4] => 3
* [9, 7, 3] => 0
* [2, 1, 2, 0, 1] => 1
% ints(1, 8, 0, 12)
! 100000: list(range(n, 0, -1))
best, low = 0, prices[0]
for p in prices:
    low = min(low, p)               # the cheapest day so far
    best = max(best, p - low)       # sell today
return best

## majority-element
@ majorityElement(nums: List[int]) -> int
> One value fills more than half of nums. Return it.
* [4, 1, 4] => 4
* [2, 2, 7, 7, 2] => 2
* [5] => 5
% k = ri(0, 4)
% mixed([ri(0, 3)] * (k + 1) + ints(0, k, 0, 3))
! 100000: mixed([7] * (n // 2 + 1) + list(range(n // 2)))
vote = count = 0
for x in nums:
    if count == 0:
        vote = x                    # everything before cancelled out
    count += 1 if x == vote else -1
return vote

## missing-number
@ missingNumber(nums: List[int]) -> int
> nums holds n different numbers from the range 0 to n, so exactly one of that range is missing. Return it.
* [3, 0, 1] => 2
* [0, 1] => 2
* [1] => 0
% mixed(range(ri(1, 8) + 1))[1:]
! 100000: mixed(range(n + 1))[1:]
n = len(nums)
return n * (n + 1) // 2 - sum(nums)

## find-all-numbers-disappeared-in-an-array
@ findDisappearedNumbers(nums: List[int]) -> List[int]
> nums has n numbers, each from 1 to n, and some appear more than once. Return all numbers from 1 to n that are not in it, in any order.
* [2, 2, 4, 4, 1] => [3, 5]
* [1, 1] => [2]
* [3, 1, 2] => []
% n = ri(1, 9)
% ints(n, n, 1, n)
! 100000: ints(n, n, 1, n)
~ any order
for x in nums:
    i = abs(x) - 1
    nums[i] = -abs(nums[i])         # a minus sign at i means: i + 1 was seen
return [i + 1 for i, x in enumerate(nums) if x > 0]

## rotate-array
@ rotate(nums: List[int], k: int) -> None
> Move every element k places to the right, in place. What falls off the end comes back at the front. k can be larger than the list. Return nothing.
* [1, 2, 3, 4, 5], 2 => [4, 5, 1, 2, 3]
* [1, 2], 3 => [2, 1]
* [7, 8, 9], 0 => [7, 8, 9]
% ints(1, 7, 0, 9), ri(0, 12)
! 100000: list(range(n)), n // 2
def flip(i, j):
    while i < j:
        nums[i], nums[j] = nums[j], nums[i]
        i, j = i + 1, j - 1

n = len(nums)
k %= n
flip(0, n - 1)                      # everything backwards
flip(0, k - 1)                      # then both parts back in order
flip(k, n - 1)

## maximum-subarray
@ maxSubArray(nums: List[int]) -> int
> Return the largest sum of a stretch of neighbouring elements. The stretch has at least one element.
* [2, -3, 4, 1, -2, 3] => 6
* [-5, -2, -9] => -2
* [3, 4] => 7
% ints(1, 9, -9, 9)
! 100000: ints(n, n, -9, 9)
best = here = nums[0]
for x in nums[1:]:
    here = max(x, here + x)         # start again at x, or go on
    best = max(best, here)
return best

## next-permutation
@ nextPermutation(nums: List[int]) -> None
> Change nums in place into the next larger order of the same numbers, as in a dictionary. If it is already the largest, turn it into the smallest. Return nothing.
* [1, 3, 2] => [2, 1, 3]
* [3, 2, 1] => [1, 2, 3]
* [2, 4, 4, 1] => [4, 1, 2, 4]
% ints(1, 6, 1, 5)
! 100000: [1] + list(range(n, 1, -1))
i = len(nums) - 2
while i >= 0 and nums[i] >= nums[i + 1]:      # the tail that only falls
    i -= 1
if i >= 0:
    j = len(nums) - 1
    while nums[j] <= nums[i]:                 # the smallest one that is larger
        j -= 1
    nums[i], nums[j] = nums[j], nums[i]
nums[i + 1:] = reversed(nums[i + 1:])

## rearrange-array-elements-by-sign
@ rearrangeArray(nums: List[int]) -> List[int]
> Half of nums is positive, half is negative. Return the numbers with alternating signs, starting with a positive one. The positive numbers keep their order among themselves, and so do the negative ones.
* [4, 1, -2, -6] => [4, -2, 1, -6]
* [-3, 5] => [5, -3]
* [-1, -2, 8, 9] => [8, -1, 9, -2]
% k = ri(1, 4)
% mixed(ints(k, k, 1, 9) + ints(k, k, -9, -1))
! 100000: [1, -1] * (n // 2)
out = [0] * len(nums)
plus, minus = 0, 1
for x in nums:
    if x > 0:
        out[plus] = x
        plus += 2
    else:
        out[minus] = x
        minus += 2
return out

## majority-element-ii
@ majorityElement(nums: List[int]) -> List[int]
> Return all values that appear in more than a third of the positions of nums, in any order.
* [3, 1, 3, 2] => [3]
* [1, 2] => [1, 2]
* [1, 2, 3] => []
% ints(1, 9, 1, 4)
! 100000: mixed([1] * (n // 2) + list(range(2, n // 2)))
~ any order
a = b = None                        # at most two values can do it
na = nb = 0
for x in nums:
    if x == a: na += 1
    elif x == b: nb += 1
    elif na == 0: a, na = x, 1
    elif nb == 0: b, nb = x, 1
    else: na, nb = na - 1, nb - 1   # three different values cancel out
return [x for x in {a, b} if x is not None and nums.count(x) > len(nums) // 3]

## increasing-triplet-subsequence
@ increasingTriplet(nums: List[int]) -> bool
> Return True if there are three positions i < j < k with nums[i] < nums[j] < nums[k]. They need not be neighbours.
* [5, 1, 6, 2, 7] => True
* [4, 3, 2, 1] => False
* [2, 4, 1, 5] => True
% ints(1, 7, 0, 9)
! 100000: list(range(n, 0, -1))
first = second = inf                # the smallest end of a rising pair, and of a single
for x in nums:
    if x <= first: first = x
    elif x <= second: second = x
    else: return True
return False

## contains-duplicate
@ containsDuplicate(nums: List[int]) -> bool
> Return True if any value appears at least twice.
* [4, 1, 9, 1] => True
* [1, 2, 3] => False
* [0, 0] => True
% ints(1, 6, 0, 12)
! 100000: list(range(n))
seen = set()
for x in nums:
    if x in seen:
        return True
    seen.add(x)
return False

## two-sum
@ twoSum(nums: List[int], target: int) -> List[int]
> Return the two positions whose values add up to target, in any order. There is exactly one such pair, and a position cannot be used twice.
* [8, 1, 5, 3], 6 => [1, 2]
* [3, 3], 6 => [0, 1]
* [-4, 2, 9], 5 => [0, 2]
% v = ints(2, 7, -9, 12)
% t = sum(R.sample(v, 2))
% need(sum(x + y == t for i, x in enumerate(v) for y in v[:i]) == 1)
% v, t
! 100000: list(range(n)), 2 * n - 3
~ any order
seen = {}                           # value -> position
for i, x in enumerate(nums):
    if target - x in seen:
        return [seen[target - x], i]
    seen[x] = i

## valid-anagram
@ isAnagram(s: str, t: str) -> bool
> Return True if t uses exactly the letters of s, each just as often.
* "listen", "silent" => True
* "aab", "abb" => False
* "ab", "abc" => False
% s = word(1, 6)
% s, pick([''.join(mixed(s)), word(1, 6)])
! 100000: word(n, n), word(n, n)
return Counter(s) == Counter(t)

## ransom-note
@ canConstruct(ransomNote: str, magazine: str) -> bool
> Return True if ransomNote can be put together from the letters of magazine. Every letter of the magazine can be used once.
* "aab", "baca" => True
* "zoo", "ozz" => False
* "a", "a" => True
% word(1, 5), word(1, 9)
! 100000: word(n, n), word(n, n)
have = Counter(magazine)
for c in ransomNote:
    if have[c] == 0:
        return False
    have[c] -= 1
return True

## intersection-of-two-arrays
@ intersection(nums1: List[int], nums2: List[int]) -> List[int]
> Return every value that is in both lists, once each, in any order.
* [4, 2, 2, 7], [2, 7, 9, 2] => [2, 7]
* [1, 3], [2] => []
* [5, 5], [5] => [5]
% ints(1, 7, 0, 9), ints(1, 7, 0, 9)
! 60000: list(range(n)), list(range(n, 2 * n))
~ any order
return list(set(nums1) & set(nums2))

## first-unique-character-in-a-string
@ firstUniqChar(s: str) -> int
> Return the position of the first letter that appears only once in s, or -1 if there is none.
* "swiss" => 1
* "aabb" => -1
* "x" => 0
% word(1, 8, 'abcd')
! 100000: 'ab' * (n // 2) + 'c'
count = Counter(s)
for i, c in enumerate(s):
    if count[c] == 1:
        return i
return -1

## isomorphic-strings
@ isIsomorphic(s: str, t: str) -> bool
> s and t have the same length. Return True if replacing every letter of s by some letter gives t. The same letter always gets the same replacement, and two different letters never share one.
* "noon", "peep" => True
* "abc", "xyx" => False
* "aba", "xyz" => False
% n = ri(1, 5)
% word(n, n), word(n, n, 'xyz')
! 100000: 'ab' * (n // 2), 'xy' * (n // 2)
there, back = {}, {}
for x, y in zip(s, t):
    if there.setdefault(x, y) != y or back.setdefault(y, x) != x:
        return False
return True

## word-pattern
@ wordPattern(pattern: str, s: str) -> bool
> s consists of words with one space between them. Return True if each letter of pattern stands for one word of s, in order: the same letter for the same word, and different letters for different words.
* "abba", "sun rain rain sun" => True
* "aa", "sun rain" => False
* "ab", "sun sun" => False
% n = ri(1, 5)
% word(n, n), ' '.join(words(max(1, n - chance(0.15)), n, 1, 1, 'xyz'))
words = s.split()
if len(words) != len(pattern):
    return False
there, back = {}, {}
for c, w in zip(pattern, words):
    if there.setdefault(c, w) != w or back.setdefault(w, c) != c:
        return False
return True

## happy-number
@ isHappy(n: int) -> bool
> Replace n by the sum of the squares of its digits, again and again. Return True if this reaches 1. Otherwise it runs in a circle forever, and the answer is False.
* 19 => True
* 2 => False
* 1 => True
% ri(1, 300)
seen = set()
while n != 1 and n not in seen:
    seen.add(n)
    n = sum(int(d) ** 2 for d in str(n))
return n == 1

## group-anagrams
@ groupAnagrams(strs: List[str]) -> List[List[str]]
> Put words that consist of the same letters into one group. Return the groups. Their order, and the order inside them, does not matter.
* ["tea", "tab", "eat", "bat", "ate"] => [["tea", "eat", "ate"], ["tab", "bat"]]
* [""] => [[""]]
* ["ab", "abb"] => [["ab"], ["abb"]]
% words(1, 7, 0, 3)
! 20000: words(n, n, 5, 8, 'abcdefgh')
~ any order deep
groups = defaultdict(list)
for w in strs:
    groups[''.join(sorted(w))].append(w)      # anagrams have the same key
return list(groups.values())

## longest-consecutive-sequence
@ longestConsecutive(nums: List[int]) -> int
> Return the length of the longest chain of values x, x + 1, x + 2 and so on that all appear in nums, in any place. Aim for O(n).
* [8, 3, 1, 2, 9, 4] => 4
* [] => 0
* [5, 5, 6] => 2
% ints(0, 9, 0, 14)
! 100000: mixed(range(n))
values = set(nums)
best = 0
for x in values:
    if x - 1 in values:             # not the start of a chain
        continue
    end = x
    while end + 1 in values:
        end += 1
    best = max(best, end - x + 1)
return best

## valid-sudoku
@ isValidSudoku(board: List[List[str]]) -> bool
> board is 9 by 9 and holds the digits "1" to "9" and "." for an empty cell. Return True if no digit appears twice in a row, in a column or in one of the nine 3 by 3 boxes. The puzzle need not have a solution.
* [["5",".",".",".","7",".",".",".","."],["6",".",".","1","9",".",".",".","."],[".","9",".",".",".",".",".","6","."],[".",".",".",".","6",".",".",".","3"],["4",".",".","8",".",".",".",".","1"],[".",".",".",".","2",".",".",".","6"],[".","6",".",".",".",".","2",".","."],[".",".",".","4",".",".",".",".","5"],[".",".",".",".","8",".",".","7","."]] => True
* [["5",".",".",".",".",".",".",".","."],[".",".",".",".",".",".",".",".","."],[".",".","5",".",".",".",".",".","."],[".",".",".",".",".",".",".",".","."],[".",".",".",".",".",".",".",".","."],[".",".",".",".",".",".",".",".","."],[".",".",".",".",".",".",".",".","."],[".",".",".",".",".",".",".",".","."],[".",".",".",".",".",".",".",".","."]] => False
% b = [[str((r * 3 + r // 3 + c) % 9 + 1) if chance(0.4) else '.' for c in range(9)] for r in range(9)]
% if chance(0.6): b[ri(0, 8)][ri(0, 8)] = str(ri(1, 9))
% b
seen = set()
for r in range(9):
    for c in range(9):
        d = board[r][c]
        if d == '.':
            continue
        marks = {('row', r, d), ('column', c, d), ('box', r // 3, c // 3, d)}
        if marks & seen:
            return False
        seen |= marks
return True

## 4sum-ii
@ fourSumCount(nums1: List[int], nums2: List[int], nums3: List[int], nums4: List[int]) -> int
> The four lists have the same length. Count the ways to take one position from each list so that the four values add up to 0.
* [1, 2], [-2, -1], [-1, 2], [0, 2] => 2
* [0], [0], [0], [0] => 1
* [1], [1], [1], [1] => 0
% n = ri(1, 4)
% [ints(n, n, -4, 4) for _ in range(4)]
! 300: [ints(n, n, -500, 500) for _ in range(4)]
pairs = Counter(x + y for x in nums1 for y in nums2)
return sum(pairs[-x - y] for x in nums3 for y in nums4)

## equal-row-and-column-pairs
@ equalPairs(grid: List[List[int]]) -> int
> The grid is n by n. Count the pairs of a row and a column that hold the same values in the same order.
* [[1, 2], [2, 5]] => 2
* [[3, 3], [3, 3]] => 4
* [[1, 2], [3, 4]] => 0
% n = ri(1, 4)
% grid(n, n, n, n, [1, 2])
! 250: [[1] * n for _ in range(n)]
rows = Counter(map(tuple, grid))
return sum(rows[column] for column in zip(*grid))

## reverse-string
@ reverseString(s: List[str]) -> None
> s is a list of single characters. Reverse it in place, with only a few extra variables. Return nothing.
* ["c", "o", "d", "e"] => ["e", "d", "o", "c"]
* ["a"] => ["a"]
* ["x", "y", "z"] => ["z", "y", "x"]
% list(word(1, 8, 'abcde'))
! 100000: list(word(n, n))
i, j = 0, len(s) - 1
while i < j:
    s[i], s[j] = s[j], s[i]
    i, j = i + 1, j - 1

## longest-common-prefix
@ longestCommonPrefix(strs: List[str]) -> str
> Return the longest text that every word starts with. If there is none, return "".
* ["plane", "planet", "plan"] => "plan"
* ["sun", "moon"] => ""
* ["one"] => "one"
% p = word(0, 3)
% [p + w for w in words(1, 4, 0, 3)]
for i, column in enumerate(zip(*strs)):       # the i-th letters of all words
    if len(set(column)) > 1:
        return strs[0][:i]
return min(strs, key=len)

## length-of-last-word
@ lengthOfLastWord(s: str) -> int
> s consists of words and spaces, with at least one word. Return the length of the last word.
* "learn in python" => 6
* "  two  words   " => 5
* "a" => 1
% s = word(1, 10, 'ab ')
% need(s.strip())
% s
i = len(s) - 1
while s[i] == ' ':                  # spaces at the end
    i -= 1
length = 0
while i >= 0 and s[i] != ' ':
    length += 1
    i -= 1
return length

## roman-to-integer
@ romanToInt(s: str) -> int
> Turn a valid Roman numeral into a number. I is 1, V 5, X 10, L 50, C 100, D 500 and M 1000. A smaller sign before a larger one is subtracted, as in IV for 4 and XC for 90.
* "XIV" => 14
* "MCMXCIV" => 1994
* "III" => 3
% n, out = ri(1, 3999), ''
% for v, r in [(1000, 'M'), (900, 'CM'), (500, 'D'), (400, 'CD'), (100, 'C'), (90, 'XC'), (50, 'L'), (40, 'XL'), (10, 'X'), (9, 'IX'), (5, 'V'), (4, 'IV'), (1, 'I')]:
%     out += r * (n // v); n %= v
% out
value = {'I': 1, 'V': 5, 'X': 10, 'L': 50, 'C': 100, 'D': 500, 'M': 1000}
total = 0
for i, c in enumerate(s):
    if i + 1 < len(s) and value[c] < value[s[i + 1]]:
        total -= value[c]
    else:
        total += value[c]
return total

## is-subsequence
@ isSubsequence(s: str, t: str) -> bool
> Return True if s is left when some letters of t are crossed out, without changing the order.
* "ace", "abcde" => True
* "aec", "abcde" => False
* "", "abc" => True
% word(0, 4), word(0, 8)
! 100000: 'b' * 50, 'a' * n
i = 0
for c in t:
    if i < len(s) and s[i] == c:
        i += 1
return i == len(s)

## merge-strings-alternately
@ mergeAlternately(word1: str, word2: str) -> str
> Take letters from both words in turn, starting with word1. When one word is used up, add the rest of the other.
* "abc", "xy" => "axbyc"
* "a", "pqr" => "apqr"
* "no", "ab" => "naob"
% word(1, 5), word(1, 5, 'xyz')
out = []
for i in range(max(len(word1), len(word2))):
    out.append(word1[i:i + 1] + word2[i:i + 1])      # a slice past the end is just empty
return ''.join(out)

## add-strings
@ addStrings(num1: str, num2: str) -> str
> Both strings are whole numbers without leading zeros. Return their sum as a string, by adding digit by digit instead of converting the whole numbers.
* "95", "7" => "102"
* "0", "0" => "0"
* "456", "77" => "533"
% str(pick([ri(0, 20), ri(0, 9999)])), str(pick([ri(0, 20), ri(0, 9999)]))
! 4000: '9' * n, '1'
i, j, carry = len(num1) - 1, len(num2) - 1, 0
out = []
while i >= 0 or j >= 0 or carry:
    if i >= 0: carry += int(num1[i])
    if j >= 0: carry += int(num2[j])
    out.append(str(carry % 10))
    carry //= 10
    i, j = i - 1, j - 1
return ''.join(reversed(out))

## find-the-index-of-the-first-occurrence-in-a-string
@ strStr(haystack: str, needle: str) -> int
> Return the first position at which needle appears in haystack, or -1 if it does not.
* "banana", "nan" => 2
* "abc", "d" => -1
* "aab", "ab" => 1
% word(1, 9, 'ab'), word(1, 3, 'ab')
n, m = len(haystack), len(needle)
for i in range(n - m + 1):
    if haystack[i:i + m] == needle:
        return i
return -1

## reverse-words-in-a-string
@ reverseWords(s: str) -> str
> Return the words of s in reverse order, with exactly one space between them and none at the ends. s has at least one word and may have extra spaces.
* "learn python daily" => "daily python learn"
* "  hi  there " => "there hi"
* "one" => "one"
% s = word(1, 12, 'abc  ')
% need(s.strip())
% s
return ' '.join(reversed(s.split()))

## string-to-integer-atoi
@ myAtoi(s: str) -> int
> Read a whole number at the start of s. Skip leading spaces, accept one sign (+ or -), then read digits until something else comes. Return 0 if there are no digits. Results below -2147483648 or above 2147483647 become that limit.
* "  -42abc" => -42
* "word 7" => 0
* "99999999999" => 2147483647
* "+-5" => 0
% word(0, 2, ' ') + word(0, 2, '+-') + word(0, 3, '0123456789') + pick(['', '9999999999', ' 1', 'a2', '.5', '-3'])
i, n = 0, len(s)
while i < n and s[i] == ' ':
    i += 1
sign = 1
if i < n and s[i] in '+-':
    sign = -1 if s[i] == '-' else 1
    i += 1
value = 0
while i < n and s[i].isdigit():
    value = value * 10 + int(s[i])
    i += 1
return max(-2 ** 31, min(2 ** 31 - 1, sign * value))

## string-compression
@ compress(chars: List[str]) -> int
> Replace every run of the same character by the character, followed by the length of the run if it is longer than 1. A length such as 12 takes one place per digit. Write into chars in place and return the new length. The check looks at that many first elements.
* ["a", "a", "b", "c", "c", "c"] => ["a", "2", "b", "c", "3"]
* ["x"] => ["x"]
* ["b", "b", "b", "b", "b", "b", "b", "b", "b", "b", "b"] => ["b", "1", "1"]
% [c for _ in range(ri(1, 4)) for c in pick('abc') * pick([1, 1, 2, 3, 11])]
! 100000: ['a'] * n
$ (lambda v: v[:S.compress(v)])(a[0])
write = read = 0
while read < len(chars):
    c, start = chars[read], read
    while read < len(chars) and chars[read] == c:
        read += 1
    chars[write] = c
    write += 1
    if read - start > 1:
        for d in str(read - start):
            chars[write] = d
            write += 1
return write

## zigzag-conversion
@ convert(s: str, numRows: int) -> str
> Write s in a zigzag: down over numRows rows, then diagonally up again, and so on. Return the text you get by reading row after row.
* "ABCDEFG", 3 => "AEBDFCG"
* "ABCD", 1 => "ABCD"
* "ABCDE", 2 => "ACEBD"
% ''.join('ABCDEFGHIJKLMNOP'[:ri(1, 14)]), ri(1, 6)
! 100000: word(n, n), 500
if numRows == 1:
    return s
rows = [[] for _ in range(numRows)]
row, step = 0, 1
for c in s:
    rows[row].append(c)
    if row == 0: step = 1
    elif row == numRows - 1: step = -1
    row += step
return ''.join(''.join(r) for r in rows)

## integer-to-roman
@ intToRoman(num: int) -> str
> Write num (1 to 3999) as a Roman numeral. I is 1, V 5, X 10, L 50, C 100, D 500 and M 1000. 4 and 9 are written by subtraction: IV, IX, XL, XC, CD, CM.
* 14 => "XIV"
* 1994 => "MCMXCIV"
* 3 => "III"
% ri(1, 3999)
signs = [(1000, 'M'), (900, 'CM'), (500, 'D'), (400, 'CD'), (100, 'C'), (90, 'XC'), (50, 'L'), (40, 'XL'), (10, 'X'), (9, 'IX'), (5, 'V'), (4, 'IV'), (1, 'I')]
out = ''
for value, sign in signs:           # always take the largest that fits
    out += sign * (num // value)
    num %= value
return out

## multiply-strings
@ multiply(num1: str, num2: str) -> str
> Both strings are whole numbers without leading zeros. Return their product as a string, digit by digit as on paper, without converting the whole numbers.
* "12", "34" => "408"
* "0", "52" => "0"
* "99", "99" => "9801"
% str(ri(0, 999)), str(ri(0, 999))
! 300: '9' * n, '9' * n
digits = [0] * (len(num1) + len(num2))
for i in reversed(range(len(num1))):
    for j in reversed(range(len(num2))):
        total = int(num1[i]) * int(num2[j]) + digits[i + j + 1]
        digits[i + j + 1] = total % 10
        digits[i + j] += total // 10
return ''.join(map(str, digits)).lstrip('0') or '0'

## compare-version-numbers
@ compareVersion(version1: str, version2: str) -> int
> A version is a list of numbers with dots between them. Compare the numbers from left to right, where a missing one counts as 0 and leading zeros mean nothing. Return -1 if version1 is smaller, 1 if it is larger, 0 if they are equal.
* "1.2", "1.10" => -1
* "1.01", "1.001" => 0
* "2.0.1", "2" => 1
% f = lambda: '.'.join(pick(['0', '1', '01', '2', '10']) for _ in range(ri(1, 3)))
% f(), f()
a = [int(x) for x in version1.split('.')]
b = [int(x) for x in version2.split('.')]
for x, y in zip_longest(a, b, fillvalue=0):
    if x != y:
        return -1 if x < y else 1
return 0
`);
