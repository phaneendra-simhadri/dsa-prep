/* Problems to solve inside Skyline: two pointers, sliding window, prefix sums, sorting, binary search. The notation is explained in js/judge.js. */
DR.judge(String.raw`
## valid-palindrome
@ isPalindrome(s: str) -> bool
> Look only at letters and digits, and treat capitals like small letters. Return True if s then reads the same from both ends.
* "Was it a car, or a cat I saw?" => True
* "race a car" => False
* " " => True
* "0P" => False
% s = word(0, 4, 'aAbB1')
% s + pick(['', ',', ' ', '!a']) + pick([s[::-1].swapcase(), word(0, 4, 'aAb ')])
! 100000: 'a,' * (n // 2)
i, j = 0, len(s) - 1
while i < j:
    if not s[i].isalnum(): i += 1
    elif not s[j].isalnum(): j -= 1
    elif s[i].lower() != s[j].lower(): return False
    else: i, j = i + 1, j - 1
return True

## two-sum-ii-input-array-is-sorted
@ twoSum(numbers: List[int], target: int) -> List[int]
> numbers is sorted from small to large. Exactly one pair adds up to target. Return its two positions, counted from 1, the smaller first. Use only a few extra variables.
* [1, 4, 6, 9], 10 => [1, 4]
* [2, 3, 4], 6 => [1, 3]
* [-3, 0], -3 => [1, 2]
% v = sorted(ints(2, 7, -9, 12))
% t = sum(R.sample(v, 2))
% need(sum(x + y == t for i, x in enumerate(v) for y in v[:i]) == 1)
% v, t
! 100000: list(range(n)), 2 * n - 3
i, j = 0, len(numbers) - 1
while i < j:
    total = numbers[i] + numbers[j]
    if total == target:
        return [i + 1, j + 1]
    if total < target:
        i += 1                      # only a larger left value can help
    else:
        j -= 1

## squares-of-a-sorted-array
@ sortedSquares(nums: List[int]) -> List[int]
> nums is sorted and may hold negative numbers. Return the squares of all numbers, sorted from small to large. Aim for O(n).
* [-5, -1, 0, 3] => [0, 1, 9, 25]
* [2, 4] => [4, 16]
* [-3, -2] => [4, 9]
% sorted(ints(1, 9, -9, 9))
! 100000: list(range(-n // 2, n // 2))
out = [0] * len(nums)
i, j = 0, len(nums) - 1
for k in reversed(range(len(nums))):      # the largest square stands at one of the ends
    if abs(nums[i]) > abs(nums[j]):
        out[k] = nums[i] ** 2
        i += 1
    else:
        out[k] = nums[j] ** 2
        j -= 1
return out

## merge-sorted-array
@ merge(nums1: List[int], m: int, nums2: List[int], n: int) -> None
> nums1 has room for m + n values: first m sorted numbers, then n zeros that only keep the place. nums2 has n sorted numbers. Merge both into nums1 so that it is sorted. Return nothing.
* [1, 5, 8, 0, 0], 3, [2, 9], 2 => [1, 2, 5, 8, 9]
* [0], 0, [4], 1 => [4]
* [3], 1, [], 0 => [3]
% a, b = sorted(ints(0, 5, -5, 9)), sorted(ints(0, 5, -5, 9))
% need(a or b)
% a + [0] * len(b), len(a), b, len(b)
! 100000: list(range(n)) + [0] * n, n, list(range(n)), n
i, j = m - 1, n - 1
for k in reversed(range(m + n)):          # fill from the back, so nothing is overwritten
    if j < 0:
        break
    if i >= 0 and nums1[i] > nums2[j]:
        nums1[k] = nums1[i]
        i -= 1
    else:
        nums1[k] = nums2[j]
        j -= 1

## reverse-vowels-of-a-string
@ reverseVowels(s: str) -> str
> Reverse the order of the vowels (a, e, i, o, u, small or capital) and leave every other character where it is.
* "algorithm" => "ilgorathm"
* "aA" => "Aa"
* "xyz" => "xyz"
% word(1, 9, 'aeiOUbc')
! 100000: 'ae' * (n // 2)
v = list(s)
i, j = 0, len(v) - 1
while i < j:
    if v[i] not in 'aeiouAEIOU': i += 1
    elif v[j] not in 'aeiouAEIOU': j -= 1
    else:
        v[i], v[j] = v[j], v[i]
        i, j = i + 1, j - 1
return ''.join(v)

## valid-palindrome-ii
@ validPalindrome(s: str) -> bool
> Return True if s is a palindrome, or becomes one when at most one letter is removed.
* "abca" => True
* "abc" => False
* "noon" => True
% s = word(1, 4)
% s + pick(['', 'a', 'b']) + pick([s[::-1], s[::-1][1:], word(0, 4)])
! 100000: 'a' * (n // 2) + 'b' + 'a' * (n // 2 - 1)
def good(i, j):
    while i < j:
        if s[i] != s[j]:
            return False
        i, j = i + 1, j - 1
    return True

i, j = 0, len(s) - 1
while i < j:
    if s[i] != s[j]:                # one of these two has to go
        return good(i + 1, j) or good(i, j - 1)
    i, j = i + 1, j - 1
return True

## container-with-most-water
@ maxArea(height: List[int]) -> int
> height[i] is a wall at position i. Choose two walls: they hold the lower height times their distance. Return the largest amount.
* [3, 1, 2, 4] => 9
* [1, 1] => 1
* [2, 8, 7, 1, 1] => 7
% ints(2, 8, 0, 9)
! 100000: list(range(n))
i, j, best = 0, len(height) - 1, 0
while i < j:
    best = max(best, (j - i) * min(height[i], height[j]))
    if height[i] < height[j]:       # only replacing the lower wall can help
        i += 1
    else:
        j -= 1
return best

## 3sum
@ threeSum(nums: List[int]) -> List[List[int]]
> Return all different groups of three values from three different positions that add up to 0. The order of the groups, and inside a group, does not matter, but no group may appear twice.
* [-2, 0, 1, 1, 2] => [[-2, 0, 2], [-2, 1, 1]]
* [0, 0, 0, 0] => [[0, 0, 0]]
* [1, 2, 3] => []
% ints(3, 9, -4, 4)
! 1200: ints(n, n, -10 ** 6, 10 ** 6)
~ any order deep
nums.sort()
out = []
for i, x in enumerate(nums):
    if i and x == nums[i - 1]:
        continue                    # the same first value again
    a, b = i + 1, len(nums) - 1
    while a < b:
        total = x + nums[a] + nums[b]
        if total < 0:
            a += 1
        elif total > 0:
            b -= 1
        else:
            out.append([x, nums[a], nums[b]])
            a += 1
            while a < b and nums[a] == nums[a - 1]:
                a += 1
return out

## sort-colors
@ sortColors(nums: List[int]) -> None
> nums holds only 0, 1 and 2. Sort it in place in one pass, without a sort function. Return nothing.
* [2, 0, 1, 0] => [0, 0, 1, 2]
* [1] => [1]
* [2, 2, 1] => [1, 2, 2]
% ints(1, 9, 0, 2)
! 100000: ints(n, n, 0, 2)
low, i, high = 0, 0, len(nums) - 1
while i <= high:
    if nums[i] == 0:
        nums[low], nums[i] = nums[i], nums[low]
        low, i = low + 1, i + 1
    elif nums[i] == 2:
        nums[high], nums[i] = nums[i], nums[high]
        high -= 1                   # what came from the back is still unknown
    else:
        i += 1

## 3sum-closest
@ threeSumClosest(nums: List[int], target: int) -> int
> Choose three different positions so that the sum of their values is as close to target as possible. Return that sum. Only one sum is the closest.
* [-1, 2, 1, -4], 1 => 2
* [0, 0, 0], 5 => 0
* [4, 0, 5, -5, 3], 10 => 9
% from itertools import combinations
% v, t = ints(3, 7, -9, 9), ri(-15, 15)
% s = sorted({sum(c) for c in combinations(v, 3)}, key=lambda x: abs(x - t))
% need(len(s) == 1 or abs(s[0] - t) < abs(s[1] - t))
% v, t
! 1000: ints(n, n, -10 ** 6, 10 ** 6), 4 * 10 ** 6
nums.sort()
best = nums[0] + nums[1] + nums[2]
for i in range(len(nums) - 2):
    a, b = i + 1, len(nums) - 1
    while a < b:
        total = nums[i] + nums[a] + nums[b]
        if abs(total - target) < abs(best - target):
            best = total
        if total < target:
            a += 1
        else:
            b -= 1
return best

## remove-duplicates-from-sorted-array-ii
@ removeDuplicates(nums: List[int]) -> int
> nums is sorted. Keep every value at most twice, move what stays to the front in order, and return how many there are. The check looks at the first k elements, where k is the number you return.
* [1, 1, 1, 2, 2, 3] => [1, 1, 2, 2, 3]
* [4, 4] => [4, 4]
* [0, 0, 0, 0] => [0, 0]
% sorted(ints(1, 10, 0, 3))
! 100000: sorted(ints(n, n, 0, n // 5))
$ (lambda v: v[:S.removeDuplicates(v)])(a[0])
write = 0
for x in nums:
    if write < 2 or x != nums[write - 2]:     # not a third copy
        nums[write] = x
        write += 1
return write

## boats-to-save-people
@ numRescueBoats(people: List[int], limit: int) -> int
> Every boat carries one or two people whose weights add up to at most limit. No single person is heavier than limit. Return the smallest number of boats.
* [3, 1, 2, 2], 3 => 3
* [5, 1], 6 => 1
* [3, 3, 3], 3 => 3
% ints(1, 7, 1, 6), ri(6, 9)
! 100000: ints(n, n, 1, 1000), 1000
people.sort()
i, j, boats = 0, len(people) - 1, 0
while i <= j:
    if people[i] + people[j] <= limit:
        i += 1                      # the lightest fits next to the heaviest
    j -= 1
    boats += 1
return boats

## 4sum
@ fourSum(nums: List[int], target: int) -> List[List[int]]
> Return all different groups of four values from four different positions that add up to target. The order does not matter, but no group may appear twice.
* [1, 0, -1, 0, -2, 2], 0 => [[-2, -1, 1, 2], [-2, 0, 0, 2], [-1, 0, 0, 1]]
* [3, 3, 3, 3, 3], 12 => [[3, 3, 3, 3]]
* [1, 2, 3, 4], 5 => []
% ints(4, 8, -4, 4), ri(-6, 6)
! 100: ints(n, n, -10 ** 6, 10 ** 6), 5
~ any order deep
nums.sort()
n, out = len(nums), []
for i in range(n - 3):
    if i and nums[i] == nums[i - 1]:
        continue
    for j in range(i + 1, n - 2):
        if j > i + 1 and nums[j] == nums[j - 1]:
            continue
        a, b, rest = j + 1, n - 1, target - nums[i] - nums[j]
        while a < b:
            if nums[a] + nums[b] < rest:
                a += 1
            elif nums[a] + nums[b] > rest:
                b -= 1
            else:
                out.append([nums[i], nums[j], nums[a], nums[b]])
                a += 1
                while a < b and nums[a] == nums[a - 1]:
                    a += 1
return out

## maximum-average-subarray-i
@ findMaxAverage(nums: List[int], k: int) -> float
> Look at every stretch of exactly k neighbouring numbers. Return the largest average.
* [1, 9, 3, 5], 2 => 6.0
* [4], 1 => 4.0
* [-1, -3, -2], 2 => -2.0
% v = ints(1, 8, -9, 9)
% v, ri(1, len(v))
! 100000: ints(n, n, -9, 9), n // 2
total = best = sum(nums[:k])
for i in range(k, len(nums)):
    total += nums[i] - nums[i - k]            # one number enters, one leaves
    best = max(best, total)
return best / k

## contains-duplicate-ii
@ containsNearbyDuplicate(nums: List[int], k: int) -> bool
> Return True if the same value stands at two different positions that are at most k apart.
* [4, 1, 4], 2 => True
* [4, 1, 2, 4], 2 => False
* [7, 7], 0 => False
% ints(1, 8, 0, 5), ri(0, 4)
! 100000: list(range(n)), n // 2
last = {}
for i, x in enumerate(nums):
    if x in last and i - last[x] <= k:
        return True
    last[x] = i
return False

## maximum-number-of-vowels-in-a-substring-of-given-length
@ maxVowels(s: str, k: int) -> int
> Return the largest number of vowels (a, e, i, o, u) in any stretch of k neighbouring letters.
* "tried", 3 => 2
* "xyz", 2 => 0
* "banana", 2 => 1
% s = word(1, 9, 'aeibcd')
% s, ri(1, len(s))
! 100000: word(n, n, 'aeibcd'), n // 2
count = best = sum(c in 'aeiou' for c in s[:k])
for i in range(k, len(s)):
    count += (s[i] in 'aeiou') - (s[i - k] in 'aeiou')
    best = max(best, count)
return best

## longest-substring-without-repeating-characters
@ lengthOfLongestSubstring(s: str) -> int
> Return the length of the longest stretch of neighbouring characters in which no character appears twice.
* "abcbd" => 3
* "aaa" => 1
* "" => 0
% word(0, 9, 'abcd')
! 60000: ''.join(chr(200 + i) for i in range(20000)) * 3
last = {}                           # character -> its latest position
start = best = 0
for i, c in enumerate(s):
    if last.get(c, -1) >= start:
        start = last[c] + 1         # jump behind the earlier copy
    last[c] = i
    best = max(best, i - start + 1)
return best

## minimum-size-subarray-sum
@ minSubArrayLen(target: int, nums: List[int]) -> int
> All numbers are positive. Return the length of the shortest stretch of neighbours whose sum is at least target, or 0 if there is none.
* 7, [2, 3, 1, 2, 4, 3] => 2
* 20, [1, 2, 3] => 0
* 4, [1, 4, 4] => 1
% ri(1, 20), ints(1, 8, 1, 9)
! 100000: n // 2, [1] * n
best, start, total = inf, 0, 0
for i, x in enumerate(nums):
    total += x
    while total >= target:          # as short as possible while it is still enough
        best = min(best, i - start + 1)
        total -= nums[start]
        start += 1
return 0 if best == inf else best

## max-consecutive-ones-iii
@ longestOnes(nums: List[int], k: int) -> int
> nums holds only 0 and 1. You may turn up to k zeros into ones. Return the length of the longest run of ones you can get.
* [1, 0, 1, 0, 0, 1], 1 => 3
* [0, 0], 0 => 0
* [1, 0, 0, 1, 1, 0, 1], 2 => 5
% ints(1, 10, 0, 1), ri(0, 3)
! 100000: [0] * n, n // 2
start = zeros = best = 0
for i, x in enumerate(nums):
    zeros += x == 0
    while zeros > k:
        zeros -= nums[start] == 0
        start += 1
    best = max(best, i - start + 1)
return best

## longest-repeating-character-replacement
@ characterReplacement(s: str, k: int) -> int
> s consists of capital letters. You may replace up to k letters by others. Return the length of the longest stretch with only one letter that you can get.
* "ABAB", 2 => 4
* "AABABBA", 1 => 4
* "ABC", 0 => 1
% word(1, 9, 'ABC'), ri(0, 3)
! 100000: word(n, n, 'AB'), 100
count, start, best, most = Counter(), 0, 0, 0
for i, c in enumerate(s):
    count[c] += 1
    most = max(most, count[c])              # the most frequent letter in a window so far
    if i - start + 1 - most > k:            # too many others: move the window on
        count[s[start]] -= 1
        start += 1
    best = max(best, i - start + 1)
return best

## permutation-in-string
@ checkInclusion(s1: str, s2: str) -> bool
> Return True if some stretch of neighbouring letters in s2 has exactly the letters of s1, in any order.
* "ab", "cdbae" => True
* "ab", "cadcb" => False
* "aa", "a" => False
% word(1, 3), word(1, 9)
! 60000: 'a' * (n // 2) + 'b', 'a' * n
if len(s1) > len(s2):
    return False
missing = Counter(s1)               # what the window still needs
for i, c in enumerate(s2):
    missing[c] -= 1
    if i >= len(s1):
        missing[s2[i - len(s1)]] += 1
    if i >= len(s1) - 1 and not any(missing.values()):
        return True
return False

## find-all-anagrams-in-a-string
@ findAnagrams(s: str, p: str) -> List[int]
> Return the start of every stretch in s that has exactly the letters of p, in any order. The order of the answer does not matter.
* "cbaebabacd", "abc" => [0, 6]
* "abab", "ab" => [0, 1, 2]
* "a", "aa" => []
% word(1, 10), word(1, 3)
! 60000: 'ab' * (n // 2), 'ab' * (n // 4)
~ any order
missing, out = Counter(p), []
for i, c in enumerate(s):
    missing[c] -= 1
    if i >= len(p):
        missing[s[i - len(p)]] += 1
    if i >= len(p) - 1 and not any(missing.values()):
        out.append(i - len(p) + 1)
return out

## fruit-into-baskets
@ totalFruit(fruits: List[int]) -> int
> fruits[i] is the kind of fruit on tree i. Return the length of the longest stretch of neighbouring trees with at most two different kinds.
* [1, 2, 1, 3] => 3
* [0, 1, 2, 2, 1] => 4
* [5] => 1
% ints(1, 10, 0, 3)
! 100000: [i % 2 for i in range(n)]
count, start, best = {}, 0, 0
for i, f in enumerate(fruits):
    count[f] = count.get(f, 0) + 1
    while len(count) > 2:
        count[fruits[start]] -= 1
        if count[fruits[start]] == 0:
            del count[fruits[start]]
        start += 1
    best = max(best, i - start + 1)
return best

## subarray-product-less-than-k
@ numSubarrayProductLessThanK(nums: List[int], k: int) -> int
> All numbers are positive. Count the stretches of neighbouring elements whose product is smaller than k.
* [10, 5, 2, 6], 100 => 8
* [1, 2, 3], 0 => 0
* [1, 1], 2 => 3
% ints(1, 8, 1, 6), ri(0, 60)
! 60000: [1] * n, 5
if k <= 1:
    return 0
product, start, count = 1, 0, 0
for i, x in enumerate(nums):
    product *= x
    while product >= k:
        product //= nums[start]
        start += 1
    count += i - start + 1          # all stretches that end at i
return count

## maximum-points-you-can-obtain-from-cards
@ maxScore(cardPoints: List[int], k: int) -> int
> Take exactly k cards, one after another, each time from the left end or from the right end of the row. Return the largest sum of points.
* [1, 2, 3, 4, 5, 6, 1], 3 => 12
* [2, 2, 2], 2 => 4
* [9, 1, 1, 9], 2 => 18
% v = ints(1, 8, 1, 9)
% v, ri(1, len(v))
! 100000: ints(n, n, 1, 99), n // 2
total = best = sum(cardPoints[:k])            # all from the left
for i in range(1, k + 1):                     # give one back, take one from the right
    total += cardPoints[-i] - cardPoints[k - i]
    best = max(best, total)
return best

## find-the-highest-altitude
@ largestAltitude(gain: List[int]) -> int
> A tour starts at height 0. gain[i] is the change in height on part i. Return the greatest height reached, the start included.
* [-5, 1, 5, 0, -7] => 1
* [-1, -2] => 0
* [3, 4, -9] => 7
% ints(1, 8, -9, 9)
! 100000: ints(n, n, -9, 9)
height = best = 0
for g in gain:
    height += g
    best = max(best, height)
return best

## find-pivot-index
@ pivotIndex(nums: List[int]) -> int
> Return the first position where the sum of everything to its left equals the sum of everything to its right. An empty side counts as 0. Return -1 if there is no such position.
* [1, 7, 3, 6, 5, 6] => 3
* [1, 2, 3] => -1
* [2, 1, -1] => 0
% v = ints(0, 3, -4, 4)
% v + [ri(-4, 4)] + pick([mixed(v), ints(0, 4, -4, 4)])
! 100000: [1] * n
total, left = sum(nums), 0
for i, x in enumerate(nums):
    if left == total - left - x:
        return i
    left += x
return -1

## range-sum-query-immutable
@ class NumArray
> NumArray(nums) keeps a list of numbers. sumRange(left, right) returns the sum of the elements from position left to right, both included. There are many calls of sumRange, so each one should be fast.
* ["NumArray", "sumRange", "sumRange"], [[[3, -1, 4, 2]], [0, 2], [1, 1]] => [None, 6, -1]
* ["NumArray", "sumRange"], [[[5]], [0, 0]] => [None, 5]
% v = ints(1, 7, -9, 9)
% q = [sorted(ints(2, 2, 0, len(v) - 1)) for _ in range(ri(1, 4))]
% ['NumArray'] + ['sumRange'] * len(q), [[v]] + q
! 20000: ['NumArray'] + ['sumRange'] * n, [[ints(n, n, -9, 9)]] + [[0, n - 1]] * n
class NumArray:
    def __init__(self, nums: List[int]):
        self.sums = [0]                       # sums[i]: the sum of the first i numbers
        for x in nums:
            self.sums.append(self.sums[-1] + x)

    def sumRange(self, left: int, right: int) -> int:
        return self.sums[right + 1] - self.sums[left]

## product-of-array-except-self
@ productExceptSelf(nums: List[int]) -> List[int]
> Return a list where position i holds the product of all numbers except nums[i]. Do it in O(n) and without dividing.
* [2, 3, 4] => [12, 8, 6]
* [5, 0, 2] => [0, 10, 0]
* [-1, 1] => [1, -1]
% ints(2, 7, -4, 4)
! 50000: [1, -1] * (n // 2)
out, left = [], 1
for x in nums:                      # everything to the left of i
    out.append(left)
    left *= x
right = 1
for i in reversed(range(len(nums))):          # times everything to the right
    out[i] *= right
    right *= nums[i]
return out

## subarray-sum-equals-k
@ subarraySum(nums: List[int], k: int) -> int
> Count the stretches of neighbouring elements whose sum is exactly k. Numbers can be negative.
* [1, 1, 1], 2 => 2
* [3, -3, 3], 0 => 2
* [1, 2], 5 => 0
% ints(1, 9, -3, 3), ri(-3, 5)
! 60000: ints(n, n, -3, 3), 2
seen = Counter([0])                 # how often each sum of a beginning came up
total = count = 0
for x in nums:
    total += x
    count += seen[total - k]
    seen[total] += 1
return count

## contiguous-array
@ findMaxLength(nums: List[int]) -> int
> nums holds only 0 and 1. Return the length of the longest stretch with as many zeros as ones.
* [0, 1, 1, 0, 1] => 4
* [1, 1] => 0
* [0, 0, 1, 0, 0, 0, 1, 1] => 6
% ints(1, 10, 0, 1)
! 60000: ints(n, n, 0, 1)
first = {0: -1}                     # balance -> where it was reached first
balance = best = 0
for i, x in enumerate(nums):
    balance += 1 if x else -1
    if balance in first:
        best = max(best, i - first[balance])
    else:
        first[balance] = i
return best

## subarray-sums-divisible-by-k
@ subarraysDivByK(nums: List[int], k: int) -> int
> Count the stretches of neighbouring elements whose sum can be divided by k without a remainder. Numbers can be negative.
* [4, 5, 0, -2, -3, 1], 5 => 7
* [5], 9 => 0
* [2, -2], 6 => 1
% ints(1, 8, -9, 9), ri(2, 6)
! 60000: ints(n, n, -99, 99), 7
seen = Counter([0])
total = count = 0
for x in nums:
    total = (total + x) % k
    count += seen[total]            # two equal remainders: the part between them divides by k
    seen[total] += 1
return count

## range-sum-query-2d-immutable
@ class NumMatrix
> NumMatrix(matrix) keeps a table of numbers. sumRegion(row1, col1, row2, col2) returns the sum of the rectangle between these two corners, both included. Every call should take the same short time.
* ["NumMatrix", "sumRegion", "sumRegion"], [[[[1, 2, 3], [4, 5, 6]]], [0, 1, 1, 2], [1, 0, 1, 0]] => [None, 16, 4]
* ["NumMatrix", "sumRegion"], [[[[7]]], [0, 0, 0, 0]] => [None, 7]
% g = grid(1, 4, 1, 4, range(-5, 6))
% q = [[r[0], c[0], r[1], c[1]] for r, c in [(sorted(ints(2, 2, 0, len(g) - 1)), sorted(ints(2, 2, 0, len(g[0]) - 1))) for _ in range(3)]]
% ['NumMatrix'] + ['sumRegion'] * 3, [[g]] + q
! 200: ['NumMatrix'] + ['sumRegion'] * 10000, [[grid(n, n, n, n, [1, 2])]] + [[0, 0, n - 1, n - 1]] * 10000
class NumMatrix:
    def __init__(self, matrix: List[List[int]]):
        rows, cols = len(matrix), len(matrix[0])
        self.s = [[0] * (cols + 1) for _ in range(rows + 1)]      # s[r][c]: the r by c corner at the top left
        for r in range(rows):
            for c in range(cols):
                self.s[r + 1][c + 1] = matrix[r][c] + self.s[r][c + 1] + self.s[r + 1][c] - self.s[r][c]

    def sumRegion(self, row1: int, col1: int, row2: int, col2: int) -> int:
        s = self.s
        return s[row2 + 1][col2 + 1] - s[row1][col2 + 1] - s[row2 + 1][col1] + s[row1][col1]

## car-pooling
@ carPooling(trips: List[List[int]], capacity: int) -> bool
> A trip [n, a, b] takes n passengers from kilometre a to kilometre b. The car drives in one direction and has room for capacity passengers. Return True if all trips fit. Passengers who leave at a place make room for those who get in there.
* [[2, 1, 5], [3, 3, 7]], 4 => False
* [[2, 1, 5], [3, 5, 7]], 3 => True
* [[4, 0, 2]], 4 => True
% [[ri(1, 4)] + s for s in spans(1, 5, 0, 10, 1)], ri(3, 9)
! 100000: [[1, i % 900, i % 900 + 50] for i in range(n)], n
change = [0] * 1001
for n, a, b in trips:
    change[a] += n
    change[b] -= n
return max(accumulate(change)) <= capacity

## corporate-flight-bookings
@ corpFlightBookings(bookings: List[List[int]], n: int) -> List[int]
> There are n flights, numbered from 1. A booking [first, last, seats] reserves seats on every flight from first to last. Return the number of reserved seats for each flight.
* [[1, 2, 10], [2, 3, 20]], 3 => [10, 30, 20]
* [[1, 1, 5]], 2 => [5, 0]
* [[2, 2, 1], [1, 2, 4]], 2 => [4, 5]
% n = ri(1, 7)
% [s + [ri(1, 9)] for s in spans(1, 5, 1, n)], n
! 20000: [[1, n, 1]] * n, n
change = [0] * (n + 1)
for first, last, seats in bookings:
    change[first - 1] += seats      # starts here
    change[last] -= seats           # and is over after last
return list(accumulate(change[:n]))

## sort-array-by-parity
@ sortArrayByParity(nums: List[int]) -> List[int]
> Return the numbers with all even ones before all odd ones. The order inside these two parts does not matter.
* [3, 1, 2, 4] => [2, 4, 3, 1]
* [0] => [0]
* [5, 6] => [6, 5]
% ints(1, 8, 0, 9)
! 100000: ints(n, n, 0, 99)
~ isinstance(got, list) and sorted(got) == sorted(a[0]) and [x % 2 for x in got] == sorted(x % 2 for x in got)
i = 0                               # the next place for an even number
for j in range(len(nums)):
    if nums[j] % 2 == 0:
        nums[i], nums[j] = nums[j], nums[i]
        i += 1
return nums

## how-many-numbers-are-smaller-than-the-current-number
@ smallerNumbersThanCurrent(nums: List[int]) -> List[int]
> For every number, count how many numbers in the list are smaller than it. Return the counts in the order of nums.
* [8, 1, 2, 2, 3] => [4, 0, 1, 1, 3]
* [7, 7] => [0, 0]
* [6, 5, 4] => [2, 1, 0]
% ints(2, 8, 0, 9)
! 60000: ints(n, n, 0, n)
place = {}
for i, x in enumerate(sorted(nums)):
    place.setdefault(x, i)          # the first place of x: that many are smaller
return [place[x] for x in nums]

## relative-sort-array
@ relativeSortArray(arr1: List[int], arr2: List[int]) -> List[int]
> arr2 has different values that all appear in arr1. Sort arr1 so that these values come first, in the order of arr2. All other values follow, from small to large.
* [2, 3, 1, 3, 7, 4, 2], [3, 2] => [3, 3, 2, 2, 1, 4, 7]
* [5, 1], [] => [1, 5]
* [9, 8, 9], [8, 9] => [8, 9, 9]
% v = ints(1, 9, 0, 6)
% v, R.sample(sorted(set(v)), ri(0, len(set(v))))
! 50000: ints(n, n, 0, n), []
rank = {x: i for i, x in enumerate(arr2)}
return sorted(arr1, key=lambda x: (rank.get(x, len(arr2)), x))

## sort-an-array
@ sortArray(nums: List[int]) -> List[int]
> Return nums sorted from small to large. Write the sorting yourself, in O(n log n), without a built-in sort.
* [5, 2, 3, 1] => [1, 2, 3, 5]
* [0, -1, 0] => [-1, 0, 0]
* [7] => [7]
% ints(1, 9, -9, 9)
! 30000: list(range(n, 0, -1))
if len(nums) < 2:
    return nums
mid = len(nums) // 2                # merge sort: sort both halves, then merge them
a, b = self.sortArray(nums[:mid]), self.sortArray(nums[mid:])
out, i, j = [], 0, 0
while i < len(a) and j < len(b):
    if a[i] <= b[j]:
        out.append(a[i])
        i += 1
    else:
        out.append(b[j])
        j += 1
return out + a[i:] + b[j:]

## largest-number
@ largestNumber(nums: List[int]) -> str
> Put the numbers one behind the other, in the order that gives the largest number. Return it as a string, without extra zeros at the start.
* [10, 2] => "210"
* [3, 30, 34, 5] => "534330"
* [0, 0] => "0"
% ints(1, 5, 0, pick([9, 40, 120]))
! 10000: ints(n, n, 0, 10 ** 6)
words = [str(x) for x in nums]
words.sort(key=cmp_to_key(lambda a, b: 1 if a + b < b + a else -1))      # which order gives more?
return ''.join(words).lstrip('0') or '0'

## sort-characters-by-frequency
@ frequencySort(s: str) -> str
> Return the characters of s with the most frequent first. Equal characters stand together. Characters that are equally frequent can come in any order.
* "tree" => "eetr"
* "cccaaa" => "cccaaa"
* "x" => "x"
% word(1, 9, 'abAB')
! 100000: word(n, n, 'abcdef')
~ isinstance(got, str) and sorted(got) == sorted(a[0]) and sum(x != y for x, y in zip(got, got[1:])) == len(set(got)) - 1 and all(got.count(x) >= got.count(y) for x, y in zip(got, got[1:]) if x != y)
return ''.join(c * n for c, n in Counter(s).most_common())

## h-index
@ hIndex(citations: List[int]) -> int
> citations[i] tells how often paper i was cited. Return the largest h for which at least h papers were cited at least h times each.
* [3, 0, 6, 1, 5] => 3
* [0] => 0
* [9, 9] => 2
% ints(1, 8, 0, 9)
! 100000: ints(n, n, 0, n)
citations.sort(reverse=True)
h = 0
while h < len(citations) and citations[h] >= h + 1:
    h += 1
return h

## custom-sort-string
@ customSortString(order: str, s: str) -> str
> order has different letters. Rearrange s so that its letters follow that order. Letters of s that are not in order can stand anywhere.
* "cba", "abcd" => "cbad"
* "xy", "ab" => "ab"
* "ba", "aabb" => "bbaa"
% word(1, 1) + pick(['', 'd', 'de']), word(1, 8, 'abcde')
! 100000: 'zyxabc', word(n, n, 'abcxyz')
~ isinstance(got, str) and sorted(got) == sorted(a[1]) and [c for c in got if c in a[0]] == [c for o in a[0] for c in a[1] if c == o]
rank = {c: i for i, c in enumerate(order)}
return ''.join(sorted(s, key=lambda c: rank.get(c, len(order))))

## binary-search
@ search(nums: List[int], target: int) -> int
> nums is sorted and has no value twice. Return the position of target, or -1 if it is not there. Aim for O(log n).
* [-1, 0, 3, 5, 9], 9 => 4
* [2, 5], 3 => -1
* [4], 4 => 0
% sorted(some(1, 8, -9, 9)), ri(-10, 10)
low, high = 0, len(nums) - 1
while low <= high:
    mid = (low + high) // 2
    if nums[mid] == target:
        return mid
    if nums[mid] < target:
        low = mid + 1
    else:
        high = mid - 1
return -1

## search-insert-position
@ searchInsert(nums: List[int], target: int) -> int
> nums is sorted and has no value twice. Return the position of target. If it is missing, return the position where it would have to be inserted. Aim for O(log n).
* [1, 3, 5, 6], 5 => 2
* [1, 3, 5, 6], 2 => 1
* [1, 3], 9 => 2
% sorted(some(1, 8, -9, 9)), ri(-10, 10)
low, high = 0, len(nums)
while low < high:                   # the first position with a value of at least target
    mid = (low + high) // 2
    if nums[mid] < target:
        low = mid + 1
    else:
        high = mid
return low

## first-bad-version
@ firstBadVersion(n: int) -> int
> Versions 1 to n were built one after another. From some version on, all are bad. The function isBadVersion(v) is given and tells whether version v is bad. Return the first bad version, with few calls.
& n, bad
* 5, 4 => 4
* 1, 1 => 1
* 9, 2 => 2
% n = ri(1, 20)
% n, ri(1, n)
! 1000000000: n, n - 5
+ BAD = [0]
+ def isBadVersion(v): return v >= BAD[0]
$ (BAD.__setitem__(0, a[1]), S.firstBadVersion(a[0]))[1]
low, high = 1, n
while low < high:
    mid = (low + high) // 2
    if isBadVersion(mid):
        high = mid                  # mid could be the first one
    else:
        low = mid + 1
return low

## guess-number-higher-or-lower
@ guessNumber(n: int) -> int
> A number from 1 to n was chosen. The function guess(x) is given: it returns 0 if x is right, -1 if the chosen number is lower than x, and 1 if it is higher. Return the chosen number, with few calls.
& n, chosen
* 10, 6 => 6
* 1, 1 => 1
* 8, 8 => 8
% n = ri(1, 20)
% n, ri(1, n)
! 1000000000: n, n - 5
+ CHOSEN = [0]
+ def guess(x): return (CHOSEN[0] > x) - (CHOSEN[0] < x)
$ (CHOSEN.__setitem__(0, a[1]), S.guessNumber(a[0]))[1]
low, high = 1, n
while low <= high:
    mid = (low + high) // 2
    answer = guess(mid)
    if answer == 0:
        return mid
    if answer > 0:
        low = mid + 1
    else:
        high = mid - 1

## sqrtx
@ mySqrt(x: int) -> int
> Return the square root of x without the part behind the point. Do not use a power or a root function.
* 8 => 2
* 25 => 5
* 0 => 0
% ri(0, 130)
! 1000000000000000: n
low, high = 0, x
while low < high:                   # the last number whose square is at most x
    mid = (low + high + 1) // 2
    if mid * mid <= x:
        low = mid
    else:
        high = mid - 1
return low

## valid-perfect-square
@ isPerfectSquare(num: int) -> bool
> num is at least 1. Return True if it is the square of a whole number. Do not use a root function.
* 49 => True
* 50 => False
* 1 => True
% pick([ri(1, 150), ri(1, 12) ** 2])
! 1000000000000000: n + 1
low, high = 1, num
while low <= high:
    mid = (low + high) // 2
    if mid * mid == num:
        return True
    if mid * mid < num:
        low = mid + 1
    else:
        high = mid - 1
return False

## find-first-and-last-position-of-element-in-sorted-array
@ searchRange(nums: List[int], target: int) -> List[int]
> nums is sorted. Return the first and the last position of target, or [-1, -1] if it is not there. Aim for O(log n).
* [2, 4, 4, 4, 7], 4 => [1, 3]
* [2, 4], 3 => [-1, -1]
* [], 0 => [-1, -1]
% sorted(ints(0, 9, 0, 5)), ri(0, 5)
def first(x):                       # the first position with a value of at least x
    low, high = 0, len(nums)
    while low < high:
        mid = (low + high) // 2
        if nums[mid] < x:
            low = mid + 1
        else:
            high = mid
    return low

start, end = first(target), first(target + 1) - 1
return [start, end] if start <= end else [-1, -1]

## search-a-2d-matrix
@ searchMatrix(matrix: List[List[int]], target: int) -> bool
> Every row is sorted, and each row starts with a number larger than the last one of the row above. Return True if target is in the matrix. Aim for O(log(m * n)).
* [[1, 3, 5], [7, 9, 11]], 9 => True
* [[1, 3, 5], [7, 9, 11]], 6 => False
* [[4]], 4 => True
% r, c = ri(1, 4), ri(1, 4)
% v = sorted(R.sample(range(30), r * c))
% [v[i * c:i * c + c] for i in range(r)], pick([ri(0, 30), pick(v)])
rows, cols = len(matrix), len(matrix[0])
low, high = 0, rows * cols - 1      # read the rows as one long sorted list
while low <= high:
    mid = (low + high) // 2
    x = matrix[mid // cols][mid % cols]
    if x == target:
        return True
    if x < target:
        low = mid + 1
    else:
        high = mid - 1
return False

## search-in-rotated-sorted-array
@ search(nums: List[int], target: int) -> int
> A sorted list without equal values was cut at some place and its two parts were swapped. Return the position of target, or -1. Aim for O(log n).
* [6, 8, 1, 3, 4], 1 => 2
* [6, 8, 1, 3, 4], 5 => -1
* [1], 1 => 0
% v = sorted(some(1, 8, 0, 14))
% k = ri(0, len(v) - 1)
% v[k:] + v[:k], pick([ri(0, 14), pick(v)])
low, high = 0, len(nums) - 1
while low <= high:
    mid = (low + high) // 2
    if nums[mid] == target:
        return mid
    if nums[low] <= nums[mid]:                # the left half is in order
        if nums[low] <= target < nums[mid]:
            high = mid - 1
        else:
            low = mid + 1
    else:                                     # the right half is
        if nums[mid] < target <= nums[high]:
            low = mid + 1
        else:
            high = mid - 1
return -1

## find-minimum-in-rotated-sorted-array
@ findMin(nums: List[int]) -> int
> A sorted list without equal values was cut at some place and its two parts were swapped. Return its smallest value. Aim for O(log n).
* [5, 7, 1, 2, 4] => 1
* [1, 2, 3] => 1
* [2, 1] => 1
% v = sorted(some(1, 8, 0, 14))
% k = ri(0, len(v) - 1)
% v[k:] + v[:k]
low, high = 0, len(nums) - 1
while low < high:
    mid = (low + high) // 2
    if nums[mid] > nums[high]:      # the smallest one is further right
        low = mid + 1
    else:
        high = mid
return nums[low]

## find-peak-element
@ findPeakElement(nums: List[int]) -> int
> Neighbours are never equal. Return a position whose value is larger than its neighbours. Outside the list everything counts as lower. If there are several, any of them is right. Aim for O(log n).
* [1, 2, 3, 1] => 2
* [5, 4] => 0
* [1, 3, 2, 4, 1] => 1
% v = ints(1, 9, 0, 9)
% need(all(x != y for x, y in zip(v, v[1:])))
% v
~ type(got) is int and 0 <= got < len(a[0]) and all(a[0][got] > a[0][i] for i in (got - 1, got + 1) if 0 <= i < len(a[0]))
low, high = 0, len(nums) - 1
while low < high:
    mid = (low + high) // 2
    if nums[mid] < nums[mid + 1]:   # it goes up here, so a peak lies to the right
        low = mid + 1
    else:
        high = mid
return low

## single-element-in-a-sorted-array
@ singleNonDuplicate(nums: List[int]) -> int
> nums is sorted. Every value appears exactly twice, except one that appears once. Return that one. Aim for O(log n).
* [1, 1, 2, 3, 3] => 2
* [7] => 7
* [4, 4, 6, 6, 9] => 9
% v = sorted(some(1, 6, 0, 12))
% k = pick(v)
% sorted(v + [x for x in v if x != k])
low, high = 0, len(nums) - 1
while low < high:
    mid = (low + high) // 2
    mid -= mid % 2                  # the first place of a pair
    if nums[mid] == nums[mid + 1]:
        low = mid + 2               # up to here all pairs are complete
    else:
        high = mid
return nums[low]

## koko-eating-bananas
@ minEatingSpeed(piles: List[int], h: int) -> int
> With speed k, you eat k bananas an hour from one pile. If the pile has fewer, you finish it and wait for the next hour. Return the smallest whole k with which all piles are gone within h hours. h is at least the number of piles.
* [3, 6, 7, 11], 8 => 4
* [30, 11, 23], 3 => 30
* [5], 5 => 1
% v = ints(1, 6, 1, 20)
% v, ri(len(v), len(v) * 4)
! 10000: ints(n, n, 10 ** 6, 10 ** 9), 3 * n
low, high = 1, max(piles)
while low < high:
    k = (low + high) // 2
    if sum((p + k - 1) // k for p in piles) <= h:      # fast enough: try slower
        high = k
    else:
        low = k + 1
return low

## capacity-to-ship-packages-within-d-days
@ shipWithinDays(weights: List[int], days: int) -> int
> The packages are loaded in the given order, and each day the ship leaves once. Return the smallest capacity with which everything is shipped within days days.
* [1, 2, 3, 1, 1], 4 => 3
* [3, 2, 2, 4, 1, 4], 3 => 6
* [9], 2 => 9
% v = ints(1, 8, 1, 9)
% v, ri(1, 6)
! 10000: ints(n, n, 1, 500), 50
def needed(capacity):
    count, load = 1, 0
    for w in weights:
        if load + w > capacity:     # goes on the next day's ship
            count, load = count + 1, 0
        load += w
    return count

low, high = max(weights), sum(weights)
while low < high:
    mid = (low + high) // 2
    if needed(mid) <= days:
        high = mid
    else:
        low = mid + 1
return low

## minimum-number-of-days-to-make-m-bouquets
@ minDays(bloomDay: List[int], m: int, k: int) -> int
> Flower i blooms on day bloomDay[i]. A bouquet needs k flowers that stand next to each other. Return the first day on which m bouquets can be made, or -1 if that never happens.
* [1, 10, 3, 10, 2], 3, 1 => 3
* [1, 10, 3, 10, 2], 3, 2 => -1
* [7, 7, 7, 7, 12, 7, 7], 2, 3 => 12
% ints(1, 9, 1, 9), ri(1, 3), ri(1, 3)
! 10000: ints(n, n, 1, 10 ** 9), 20, 4
if m * k > len(bloomDay):
    return -1

def bouquets(day):
    count = run = 0
    for b in bloomDay:
        run = run + 1 if b <= day else 0
        if run == k:
            count, run = count + 1, 0
    return count

low, high = min(bloomDay), max(bloomDay)
while low < high:
    mid = (low + high) // 2
    if bouquets(mid) >= m:
        high = mid
    else:
        low = mid + 1
return low

## successful-pairs-of-spells-and-potions
@ successfulPairs(spells: List[int], potions: List[int], success: int) -> List[int]
> A spell and a potion work together if the product of their strengths is at least success. For each spell, return the number of potions that work with it.
* [5, 1, 3], [1, 2, 3, 4, 5], 7 => [4, 0, 3]
* [3], [1, 2], 9 => [0]
* [2, 2], [4], 8 => [1, 1]
% ints(1, 6, 1, 9), ints(1, 6, 1, 9), ri(1, 40)
! 30000: ints(n, n, 1, 10 ** 5), ints(n, n, 1, 10 ** 5), 10 ** 9
potions.sort()
out = []
for s in spells:
    weakest = (success + s - 1) // s          # the least strength that is enough
    out.append(len(potions) - bisect_left(potions, weakest))
return out
`);
