/* Problems to solve inside Skyline: bits, greedy, matrix, monotonic stack, backtracking, heaps, intervals. The notation is explained in js/judge.js. */
DR.judge(String.raw`
## single-number
@ singleNumber(nums: List[int]) -> int
> Every value appears exactly twice, except one that appears once. Return that one. Use only a few extra variables.
* [4, 1, 2, 1, 2] => 4
* [7] => 7
* [-1, -1, -2] => -2
% v = some(1, 5, -9, 9)
% mixed(v + v[1:])
! 100000: list(range(n)) + list(range(1, n))
out = 0
for x in nums:
    out ^= x                        # equal numbers cancel each other
return out

## number-of-1-bits
@ hammingWeight(n: int) -> int
> Return how many ones the binary form of n has.
* 11 => 3
* 128 => 1
* 0 => 0
% ri(0, 300)
count = 0
while n:
    n &= n - 1                      # removes the lowest one
    count += 1
return count

## counting-bits
@ countBits(n: int) -> List[int]
> For every number i from 0 to n, count the ones in its binary form. Return the counts as a list. Aim for O(n).
* 5 => [0, 1, 1, 2, 1, 2]
* 0 => [0]
* 2 => [0, 1, 1]
% ri(0, 40)
out = [0]
for i in range(1, n + 1):
    out.append(out[i // 2] + i % 2)           # i without its last bit, plus that bit
return out

## power-of-two
@ isPowerOfTwo(n: int) -> bool
> Return True if n is 1, 2, 4, 8 and so on. n can be 0 or negative.
* 16 => True
* 6 => False
* 0 => False
% pick([ri(-5, 70), 2 ** ri(0, 12)])
return n > 0 and n & (n - 1) == 0   # exactly one bit is set

## hamming-distance
@ hammingDistance(x: int, y: int) -> int
> Return the number of places in which the binary forms of x and y differ.
* 1, 4 => 2
* 3, 1 => 1
* 7, 7 => 0
% ri(0, 100), ri(0, 100)
different = x ^ y
count = 0
while different:
    count += different & 1
    different >>= 1
return count

## reverse-bits
@ reverseBits(n: int) -> int
> Write n with exactly 32 binary digits, reverse their order, and return the number you get.
* 1 => 2147483648
* 43261596 => 964176192
* 0 => 0
% pick([ri(0, 20), ri(0, 2 ** 32 - 1)])
out = 0
for _ in range(32):
    out = out << 1 | n & 1          # the last digit of n becomes the next one of out
    n >>= 1
return out

## add-binary
@ addBinary(a: str, b: str) -> str
> Both strings are binary numbers without leading zeros. Return their sum as a binary string.
* "11", "1" => "100"
* "1010", "1011" => "10101"
* "0", "0" => "0"
% bin(ri(0, 40))[2:], bin(ri(0, 40))[2:]
i, j, carry, out = len(a) - 1, len(b) - 1, 0, []
while i >= 0 or j >= 0 or carry:
    if i >= 0: carry += int(a[i])
    if j >= 0: carry += int(b[j])
    out.append(str(carry % 2))
    carry //= 2
    i, j = i - 1, j - 1
return ''.join(reversed(out))

## sum-of-two-integers
@ getSum(a: int, b: int) -> int
> Return a + b without using + or -. Both numbers and the sum fit into 32 bits, and they can be negative.
* 2, 3 => 5
* -4, 7 => 3
* -1, -1 => -2
% ri(-50, 50), ri(-50, 50)
mask = 0xFFFFFFFF                   # Python numbers have no end, so keep 32 bits
a, b = a & mask, b & mask
while b:
    a, b = a ^ b, (a & b) << 1 & mask         # sum without carries, and the carries
return a if a <= 0x7FFFFFFF else ~(a ^ mask)

## single-number-iii
@ singleNumber(nums: List[int]) -> List[int]
> Every value appears exactly twice, except two that appear once. Return these two, in any order.
* [1, 2, 1, 3, 2, 5] => [3, 5]
* [0, 1] => [0, 1]
* [-1, 4, 4, 6] => [-1, 6]
% v = some(2, 6, -9, 9)
% mixed(v + v[2:])
! 100000: list(range(n)) + list(range(2, n))
~ any order
both = 0
for x in nums:
    both ^= x                       # the xor of the two we look for
bit = both & -both                  # a place where they differ
a = b = 0
for x in nums:
    if x & bit: a ^= x
    else: b ^= x
return [a, b]

## single-number-ii
@ singleNumber(nums: List[int]) -> int
> Every value appears exactly three times, except one that appears once. Return that one.
* [2, 2, 3, 2] => 3
* [0, 1, 0, 1, 0, 1, 99] => 99
* [-4] => -4
% v = some(1, 4, -9, 9)
% mixed(v + v[1:] + v[1:])
! 30000: list(range(n)) + list(range(1, n)) + list(range(1, n))
ones = twos = 0                     # bits seen once, and bits seen twice
for x in nums:
    ones = (ones ^ x) & ~twos
    twos = (twos ^ x) & ~ones
return ones

## bitwise-and-of-numbers-range
@ rangeBitwiseAnd(left: int, right: int) -> int
> Combine all numbers from left to right, both included, with the bitwise AND and return the result.
* 5, 7 => 4
* 0, 0 => 0
* 1, 9 => 0
% v = sorted(ints(2, 2, 0, 70))
% v
! 2000000000: 1, n
shift = 0
while left != right:                # only the common beginning of both survives
    left, right = left >> 1, right >> 1
    shift += 1
return left << shift

## divide-two-integers
@ divide(dividend: int, divisor: int) -> int
> Return dividend divided by divisor without using *, / or %. Drop everything behind the point, so -7 divided by 2 is -3. If the result is larger than 2147483647, return 2147483647.
* 10, 3 => 3
* -7, 2 => -3
* -2147483648, -1 => 2147483647
% ri(-60, 60), pick([-7, -3, -2, -1, 1, 2, 3, 5, 9])
! 2000000000: n, 1
rest, d, out = abs(dividend), abs(divisor), 0
for i in reversed(range(32)):
    if d << i <= rest:              # d times 2^i still fits
        rest -= d << i
        out += 1 << i
if (dividend < 0) != (divisor < 0):
    out = -out
return min(out, 2 ** 31 - 1)

## assign-cookies
@ findContentChildren(g: List[int], s: List[int]) -> int
> Child i is happy with a cookie of size g[i] or more. Each child gets at most one cookie, and s holds the sizes. Return the largest number of happy children.
* [1, 2, 3], [1, 1] => 1
* [1, 2], [1, 2, 3] => 2
* [5], [] => 0
% ints(1, 6, 1, 7), ints(0, 6, 1, 7)
! 50000: ints(n, n, 1, n), ints(n, n, 1, n)
g.sort()
s.sort()
happy = 0
for size in s:
    if happy < len(g) and size >= g[happy]:
        happy += 1                  # the smallest cookie that is enough
return happy

## lemonade-change
@ lemonadeChange(bills: List[int]) -> bool
> Each customer buys a drink for 5 and pays with a note of 5, 10 or 20, in the given order. You start without any money. Return True if you can always give the right change.
* [5, 5, 5, 10, 20] => True
* [5, 5, 10, 10, 20] => False
* [10] => False
% [5] + [pick([5, 5, 10, 20]) for _ in range(ri(0, 8))]
five = ten = 0
for b in bills:
    if b == 5: five += 1
    elif b == 10: five, ten = five - 1, ten + 1
    elif ten: five, ten = five - 1, ten - 1   # better keep the fives
    else: five -= 3
    if five < 0:
        return False
return True

## can-place-flowers
@ canPlaceFlowers(flowerbed: List[int], n: int) -> bool
> In flowerbed, 1 is a place with a flower and 0 an empty one. Flowers may not stand next to each other. Return True if n more flowers can be planted.
* [1, 0, 0, 0, 1], 1 => True
* [1, 0, 0, 0, 1], 2 => False
* [0], 1 => True
% v = ints(1, 9, 0, 1)
% need(all(x + y < 2 for x, y in zip(v, v[1:])))
% v, ri(0, 4)
! 50000: [0] * n, n // 2
bed = [0] + flowerbed + [0]
for i in range(1, len(bed) - 1):
    if bed[i - 1] == bed[i] == bed[i + 1] == 0:
        bed[i] = 1                  # planting early never hurts
        n -= 1
return n <= 0

## best-time-to-buy-and-sell-stock-ii
@ maxProfit(prices: List[int]) -> int
> prices[i] is the price on day i. You can buy and sell as often as you like, also on the same day, but own at most one share at a time. Return the largest profit.
* [7, 1, 5, 3, 6] => 7
* [1, 2, 3] => 2
* [5, 4] => 0
% ints(1, 8, 0, 9)
! 100000: ints(n, n, 0, 999)
return sum(max(0, b - a) for a, b in zip(prices, prices[1:]))        # take every rise

## maximum-units-on-a-truck
@ maximumUnits(boxTypes: List[List[int]], truckSize: int) -> int
> [count, units] means that there are count boxes with units units in each. The truck carries at most truckSize boxes. Return the largest number of units it can carry.
* [[1, 3], [2, 2], [3, 1]], 4 => 8
* [[5, 10]], 3 => 30
* [[1, 1]], 9 => 1
% [[ri(1, 4), ri(1, 9)] for _ in range(ri(1, 5))], ri(1, 10)
total = 0
for count, units in sorted(boxTypes, key=lambda b: -b[1]):
    take = min(count, truckSize)
    total += take * units
    truckSize -= take
return total

## jump-game
@ canJump(nums: List[int]) -> bool
> You start at position 0. From position i you can jump up to nums[i] places forward. Return True if you can reach the last position.
* [2, 3, 1, 1, 4] => True
* [3, 2, 1, 0, 4] => False
* [0] => True
% ints(1, 8, 0, 3)
! 20000: [n] * (n - 2) + [0, 0, 0]
far = 0
for i, x in enumerate(nums):
    if i > far:
        return False                # nobody gets here
    far = max(far, i + x)
return True

## jump-game-ii
@ jump(nums: List[int]) -> int
> You start at position 0. From position i you can jump up to nums[i] places forward. Return the smallest number of jumps to the last position. It can always be reached.
* [2, 3, 1, 1, 4] => 2
* [0] => 0
* [1, 1, 1] => 2
% ints(1, 7, 1, 3) + [ri(0, 3)]
! 20000: [n] * n
jumps = edge = far = 0
for i in range(len(nums) - 1):
    far = max(far, i + nums[i])
    if i == edge:                   # the end of what this many jumps reach
        jumps, edge = jumps + 1, far
return jumps

## gas-station
@ canCompleteCircuit(gas: List[int], cost: List[int]) -> int
> Stations stand in a circle. At station i you get gas[i], and driving to the next station uses cost[i]. You start with an empty tank. Return the station from which you can drive once around, or -1. There is never more than one such station.
* [1, 2, 3, 4, 5], [3, 4, 5, 1, 2] => 3
* [2, 3, 4], [3, 4, 3] => -1
* [5], [4] => 0
% n = ri(1, 5)
% g, c = ints(n, n, 0, 6), ints(n, n, 0, 6)
% good = [s for s in range(n) if all(sum(g[(s + j) % n] - c[(s + j) % n] for j in range(k + 1)) >= 0 for k in range(n))]
% need(len(good) < 2)
% g, c
! 50000: [1] * (n - 1) + [n], [2] * (n - 1) + [1]
if sum(gas) < sum(cost):
    return -1
start = tank = 0
for i in range(len(gas)):
    tank += gas[i] - cost[i]
    if tank < 0:                    # no station up to here can be the start
        start, tank = i + 1, 0
return start

## partition-labels
@ partitionLabels(s: str) -> List[int]
> Cut s into as many parts as possible so that every letter appears in only one part. Return the lengths of the parts, in order.
* "ababcdc" => [4, 3]
* "abc" => [1, 1, 1]
* "abca" => [4]
% word(1, 6, 'abc') + word(0, 5, 'cde')
! 100000: 'a' * (n // 2) + 'b' * (n // 2)
last = {c: i for i, c in enumerate(s)}
out, start, end = [], 0, 0
for i, c in enumerate(s):
    end = max(end, last[c])         # the part must reach the last copy of c
    if i == end:
        out.append(end - start + 1)
        start = i + 1
return out

## valid-parenthesis-string
@ checkValidString(s: str) -> bool
> s has the characters (, ) and *. A star can be an opening bracket, a closing bracket or nothing. Return True if the brackets can be correctly paired.
* "(*))" => True
* "*(" => False
* "(*" => True
% word(1, 8, '()*')
! 100: '(' * 40 + '*' * 60
low = high = 0                      # how many brackets can be open, at least and at most
for c in s:
    low += 1 if c == '(' else -1
    high += -1 if c == ')' else 1
    if high < 0:
        return False
    low = max(low, 0)
return low == 0

## hand-of-straights
@ isNStraightHand(hand: List[int], groupSize: int) -> bool
> Return True if all cards can be put into groups of exactly groupSize cards with numbers that follow each other, such as 4, 5, 6.
* [1, 2, 3, 6, 2, 3, 4, 7, 8], 3 => True
* [1, 2, 3, 4], 3 => False
* [5], 1 => True
% k = ri(1, 3)
% v = [x + i for x in ints(1, 3, 1, 5) for i in range(k)]
% if chance(0.4): v[ri(0, len(v) - 1)] = ri(1, 7)
% mixed(v), k
! 30000: list(range(n)), 3
count = Counter(hand)
for x in sorted(count):
    n = count[x]
    if n:                           # the smallest card left must start n groups
        for y in range(x, x + groupSize):
            if count[y] < n:
                return False
            count[y] -= n
return True

## two-city-scheduling
@ twoCitySchedCost(costs: List[List[int]]) -> int
> There are 2n people. Person i costs costs[i][0] in city A and costs[i][1] in city B. Exactly n people go to each city. Return the lowest total cost.
* [[10, 20], [30, 200], [400, 50], [30, 20]] => 110
* [[5, 1], [1, 5]] => 2
* [[3, 1], [9, 1]] => 4
% [ints(2, 2, 1, 20) for _ in range(2 * ri(1, 4))]
! 1000: [ints(2, 2, 1, 999) for _ in range(n)]
costs.sort(key=lambda c: c[0] - c[1])         # who saves most by going to A comes first
n = len(costs) // 2
return sum(c[0] for c in costs[:n]) + sum(c[1] for c in costs[n:])

## queue-reconstruction-by-height
@ reconstructQueue(people: List[List[int]]) -> List[List[int]]
> People stood in a queue. [h, k] is a person of height h with exactly k people in front who are at least that tall. The list is mixed up. Return the people in the right order.
* [[7, 0], [4, 1], [7, 1], [5, 0]] => [[5, 0], [4, 1], [7, 0], [7, 1]]
* [[6, 0]] => [[6, 0]]
* [[2, 1], [3, 0]] => [[3, 0], [2, 1]]
% h = ints(1, 7, 1, 7)
% mixed([[x, sum(y >= x for y in h[:i])] for i, x in enumerate(h)])
people.sort(key=lambda p: (-p[0], p[1]))
queue = []
for p in people:                    # the tall ones first: later people do not disturb them
    queue.insert(p[1], p)
return queue

## transpose-matrix
@ transpose(matrix: List[List[int]]) -> List[List[int]]
> Return the matrix with rows and columns exchanged.
* [[1, 2, 3], [4, 5, 6]] => [[1, 4], [2, 5], [3, 6]]
* [[7]] => [[7]]
* [[1, 2]] => [[1], [2]]
% grid(1, 4, 1, 4, range(10))
rows, cols = len(matrix), len(matrix[0])
return [[matrix[r][c] for r in range(rows)] for c in range(cols)]

## set-matrix-zeroes
@ setZeroes(matrix: List[List[int]]) -> None
> Wherever the matrix has a 0 at the start, fill its whole row and its whole column with 0. Change the matrix in place and return nothing.
* [[1, 1, 1], [1, 0, 1], [1, 1, 1]] => [[1, 0, 1], [0, 0, 0], [1, 0, 1]]
* [[0, 1], [3, 4]] => [[0, 0], [0, 4]]
* [[5]] => [[5]]
% grid(1, 4, 1, 4, [0, 1, 2, 3, 4, 5, 6])
rows = {r for r, row in enumerate(matrix) if 0 in row}
cols = {c for c, col in enumerate(zip(*matrix)) if 0 in col}
for r in range(len(matrix)):
    for c in range(len(matrix[0])):
        if r in rows or c in cols:
            matrix[r][c] = 0

## spiral-matrix
@ spiralOrder(matrix: List[List[int]]) -> List[int]
> Walk through the matrix in a spiral: along the top row to the right, down the right side, back along the bottom, up the left side, and on inwards. Return the values in this order.
* [[1, 2, 3], [4, 5, 6], [7, 8, 9]] => [1, 2, 3, 6, 9, 8, 7, 4, 5]
* [[1, 2, 3, 4]] => [1, 2, 3, 4]
* [[1], [2]] => [1, 2]
% grid(1, 5, 1, 5, range(10))
top, bottom, left, right = 0, len(matrix) - 1, 0, len(matrix[0]) - 1
out = []
while top <= bottom and left <= right:
    out += matrix[top][left:right + 1]
    top += 1
    out += [matrix[r][right] for r in range(top, bottom + 1)]
    right -= 1
    if top <= bottom:
        out += [matrix[bottom][c] for c in range(right, left - 1, -1)]
        bottom -= 1
    if left <= right:
        out += [matrix[r][left] for r in range(bottom, top - 1, -1)]
        left += 1
return out

## rotate-image
@ rotate(matrix: List[List[int]]) -> None
> The matrix has as many rows as columns. Turn it by 90 degrees clockwise, in place. Return nothing.
* [[1, 2], [3, 4]] => [[3, 1], [4, 2]]
* [[1, 2, 3], [4, 5, 6], [7, 8, 9]] => [[7, 4, 1], [8, 5, 2], [9, 6, 3]]
* [[5]] => [[5]]
% n = ri(1, 4)
% grid(n, n, n, n, range(10))
n = len(matrix)
for r in range(n):                  # exchange rows and columns
    for c in range(r):
        matrix[r][c], matrix[c][r] = matrix[c][r], matrix[r][c]
for row in matrix:                  # then turn every row around
    row.reverse()

## spiral-matrix-ii
@ generateMatrix(n: int) -> List[List[int]]
> Return an n by n matrix filled with 1, 2, 3 and so on in a spiral: right, down, left, up, and on inwards.
* 3 => [[1, 2, 3], [8, 9, 4], [7, 6, 5]]
* 1 => [[1]]
* 2 => [[1, 2], [4, 3]]
% ri(1, 7)
grid = [[0] * n for _ in range(n)]
r, c, dr, dc = 0, 0, 0, 1
for x in range(1, n * n + 1):
    grid[r][c] = x
    if grid[(r + dr) % n][(c + dc) % n]:      # taken, or over the edge onto a taken one
        dr, dc = dc, -dr            # turn right
    r, c = r + dr, c + dc
return grid

## search-a-2d-matrix-ii
@ searchMatrix(matrix: List[List[int]], target: int) -> bool
> Every row is sorted from left to right and every column from top to bottom. Return True if target is in the matrix. Aim for O(m + n).
* [[1, 4, 7], [2, 5, 8], [3, 6, 9]], 6 => True
* [[1, 4], [2, 5]], 3 => False
* [[1]], 1 => True
% g = [sorted(r) for r in grid(1, 4, 1, 4, range(16))]
% g = [list(r) for r in zip(*[sorted(c) for c in zip(*g)])]
% g, ri(0, 15)
r, c = 0, len(matrix[0]) - 1        # start at the top right corner
while r < len(matrix) and c >= 0:
    if matrix[r][c] == target:
        return True
    if matrix[r][c] > target:
        c -= 1                      # everything below is even larger
    else:
        r += 1
return False

## game-of-life
@ gameOfLife(board: List[List[int]]) -> None
> 1 is a living cell and 0 a dead one, and every cell has up to eight neighbours. In the next state, a living cell stays alive with 2 or 3 living neighbours, and a dead cell comes alive with exactly 3. All cells change at the same moment. Change board in place and return nothing.
* [[0, 1, 0], [0, 1, 0], [0, 1, 0]] => [[0, 0, 0], [1, 1, 1], [0, 0, 0]]
* [[1, 1], [1, 0]] => [[1, 1], [1, 1]]
* [[1]] => [[0]]
% grid(1, 5, 1, 5, [0, 0, 1])
rows, cols = len(board), len(board[0])
for r in range(rows):
    for c in range(cols):
        alive = 0
        for y in range(max(0, r - 1), min(rows, r + 2)):
            for x in range(max(0, c - 1), min(cols, c + 2)):
                alive += board[y][x] & 1
        alive -= board[r][c]
        if alive == 3 or alive == 2 and board[r][c]:
            board[r][c] |= 2        # the second bit keeps the next state
for row in board:
    for c in range(cols):
        row[c] >>= 1

## next-greater-element-i
@ nextGreaterElement(nums1: List[int], nums2: List[int]) -> List[int]
> nums2 has different values, and nums1 holds some of them. For each value of nums1, find it in nums2 and return the first larger value to its right there, or -1 if there is none.
* [4, 1, 2], [1, 3, 4, 2] => [-1, 3, -1]
* [2], [2, 9] => [9]
* [5], [5] => [-1]
% v = some(1, 8, 0, 15)
% R.sample(v, ri(1, len(v))), v
! 30000: list(range(n, 0, -1)), list(range(n, 0, -1))
larger, stack = {}, []
for x in nums2:
    while stack and stack[-1] < x:            # x is what these were waiting for
        larger[stack.pop()] = x
    stack.append(x)
return [larger.get(x, -1) for x in nums1]

## daily-temperatures
@ dailyTemperatures(temperatures: List[int]) -> List[int]
> For each day, return how many days you have to wait for a warmer one, or 0 if none follows.
* [73, 74, 71, 72, 76] => [1, 3, 1, 1, 0]
* [50, 40] => [0, 0]
* [30, 30, 31] => [2, 1, 0]
% ints(1, 9, 30, 38)
! 60000: list(range(n, 0, -1))
out, stack = [0] * len(temperatures), []      # days that still wait
for i, t in enumerate(temperatures):
    while stack and temperatures[stack[-1]] < t:
        j = stack.pop()
        out[j] = i - j
    stack.append(i)
return out

## next-greater-element-ii
@ nextGreaterElements(nums: List[int]) -> List[int]
> The list is a circle: after the last element comes the first. For each element, return the first larger value that follows, or -1 if there is none.
* [1, 2, 1] => [2, -1, 2]
* [3, 3] => [-1, -1]
* [5, 4, 6, 1] => [6, 6, -1, 5]
% ints(1, 8, 0, 6)
! 30000: list(range(n, 0, -1))
n = len(nums)
out, stack = [-1] * n, []
for i in range(2 * n):              # go around twice
    x = nums[i % n]
    while stack and nums[stack[-1]] < x:
        out[stack.pop()] = x
    if i < n:
        stack.append(i)
return out

## online-stock-span
@ class StockSpanner
> next(price) takes the price of the next day. It returns for how many days in a row, up to and including this one, the price was at most today's price.
* ["StockSpanner", "next", "next", "next", "next"], [[], [70], [60], [65], [80]] => [None, 1, 1, 2, 4]
* ["StockSpanner", "next", "next"], [[], [5], [5]] => [None, 1, 2]
% v = ints(1, 9, 1, 9)
% ['StockSpanner'] + ['next'] * len(v), [[]] + [[x] for x in v]
! 20000: ['StockSpanner'] + ['next'] * n, [[]] + [[x] for x in range(n)]
class StockSpanner:
    def __init__(self):
        self.stack = []             # pairs: price, its span

    def next(self, price: int) -> int:
        span = 1
        while self.stack and self.stack[-1][0] <= price:
            span += self.stack.pop()[1]       # take over the days it covers
        self.stack.append((price, span))
        return span

## remove-k-digits
@ removeKdigits(num: str, k: int) -> str
> Remove exactly k digits from num so that the number that remains is as small as possible. Return it without leading zeros, and "0" if nothing is left.
* "1432219", 3 => "1219"
* "10200", 1 => "200"
* "10", 2 => "0"
% s = str(ri(1, 9)) + word(0, 6, '0123459')
% s, ri(1, len(s))
! 100000: '9' * n, n // 2
stack = []
for d in num:
    while k and stack and stack[-1] > d:      # a smaller digit further in front is worth more
        stack.pop()
        k -= 1
    stack.append(d)
if k:
    stack = stack[:-k]              # the digits only rise: drop the last ones
return ''.join(stack).lstrip('0') or '0'

## car-fleet
@ carFleet(target: int, position: List[int], speed: List[int]) -> int
> Cars drive to target on one road. Car i starts at position[i], all starts are different, and drives at speed[i]. Nobody can overtake: a car that catches up with another one drives on right behind it, and both form a fleet. Catching up exactly at the target counts. Return how many fleets arrive. A single car is a fleet too.
* 12, [10, 8, 0, 5, 3], [2, 4, 1, 1, 3] => 3
* 10, [3], [3] => 1
* 100, [0, 2, 4], [4, 2, 1] => 1
% v = some(1, 6, 0, 14)
% 15, v, ints(len(v), len(v), 1, 5)
! 30000: n, list(range(n)), ints(n, n, 1, 1000)
fleets, slowest = 0, 0              # time of the fleet in front
for p, v in sorted(zip(position, speed), reverse=True):
    time = (target - p) / v
    if time > slowest:              # too slow to catch up: a new fleet
        fleets, slowest = fleets + 1, time
return fleets

## subsets
@ subsets(nums: List[int]) -> List[List[int]]
> All values are different. Return every selection of them, from the empty one to the complete one, in any order.
* [1, 2] => [[], [1], [2], [1, 2]]
* [7] => [[], [7]]
* [0, 3, 5] => [[], [0], [3], [5], [0, 3], [0, 5], [3, 5], [0, 3, 5]]
% some(1, 5, -9, 9)
~ any order deep
out, chosen = [], []

def go(i):
    if i == len(nums):
        out.append(chosen[:])       # a copy, because chosen changes again
        return
    go(i + 1)                       # without nums[i]
    chosen.append(nums[i])
    go(i + 1)                       # with it
    chosen.pop()

go(0)
return out

## permutations
@ permute(nums: List[int]) -> List[List[int]]
> All values are different. Return every order in which they can stand. The order of the answers does not matter.
* [1, 2, 3] => [[1, 2, 3], [1, 3, 2], [2, 1, 3], [2, 3, 1], [3, 1, 2], [3, 2, 1]]
* [4] => [[4]]
* [0, 1] => [[0, 1], [1, 0]]
% some(1, 5, -9, 9)
~ any order
out, order = [], []

def go():
    if len(order) == len(nums):
        out.append(order[:])
        return
    for x in nums:
        if x not in order:
            order.append(x)
            go()
            order.pop()

go()
return out

## combination-sum
@ combinationSum(candidates: List[int], target: int) -> List[List[int]]
> All candidates are different and positive. Return all combinations that add up to target. Each number can be used as often as you like. Two combinations are different if some number is used a different number of times. Any order is right.
* [2, 3, 6, 7], 7 => [[2, 2, 3], [7]]
* [2], 1 => []
* [2, 3, 5], 8 => [[2, 2, 2, 2], [2, 3, 3], [3, 5]]
% some(1, 5, 2, 10), ri(1, 14)
~ any order deep
out, chosen = [], []

def go(i, rest):
    if rest == 0:
        out.append(chosen[:])
        return
    for j in range(i, len(candidates)):       # never go back, so no combination comes twice
        if candidates[j] <= rest:
            chosen.append(candidates[j])
            go(j, rest - candidates[j])
            chosen.pop()

go(0, target)
return out

## letter-combinations-of-a-phone-number
@ letterCombinations(digits: str) -> List[str]
> On a phone, 2 stands for abc, 3 for def, 4 for ghi, 5 for jkl, 6 for mno, 7 for pqrs, 8 for tuv and 9 for wxyz. Return all words that the digits can stand for, in any order.
* "23" => ["ad", "ae", "af", "bd", "be", "bf", "cd", "ce", "cf"]
* "7" => ["p", "q", "r", "s"]
* "9" => ["w", "x", "y", "z"]
% word(1, 4, '23456789')
~ any order
keys = {'2': 'abc', '3': 'def', '4': 'ghi', '5': 'jkl', '6': 'mno', '7': 'pqrs', '8': 'tuv', '9': 'wxyz'}
out = ['']
for d in digits:
    out = [w + c for w in out for c in keys[d]]
return out

## generate-parentheses
@ generateParenthesis(n: int) -> List[str]
> Return all correct ways to write n pairs of round brackets, in any order.
* 3 => ["((()))", "(()())", "(())()", "()(())", "()()()"]
* 1 => ["()"]
* 2 => ["(())", "()()"]
% ri(1, 6)
~ any order
out = []

def go(text, opened, closed):
    if closed == n:
        out.append(text)
        return
    if opened < n:
        go(text + '(', opened + 1, closed)
    if closed < opened:             # only close what is open
        go(text + ')', opened, closed + 1)

go('', 0, 0)
return out

## subsets-ii
@ subsetsWithDup(nums: List[int]) -> List[List[int]]
> nums can hold equal values. Return every different selection, also the empty one. Two selections with the same values count as one. Any order is right.
* [1, 2, 2] => [[], [1], [2], [1, 2], [2, 2], [1, 2, 2]]
* [0] => [[], [0]]
* [3, 3] => [[], [3], [3, 3]]
% ints(1, 6, 0, 3)
~ any order deep
nums.sort()
out, chosen = [], []

def go(start):
    out.append(chosen[:])
    for i in range(start, len(nums)):
        if i > start and nums[i] == nums[i - 1]:
            continue                # the same choice at the same place
        chosen.append(nums[i])
        go(i + 1)
        chosen.pop()

go(0)
return out

## combination-sum-ii
@ combinationSum2(candidates: List[int], target: int) -> List[List[int]]
> candidates can hold equal values, and each position can be used once. Return all different combinations that add up to target, in any order.
* [10, 1, 2, 7, 6, 1, 5], 8 => [[1, 1, 6], [1, 2, 5], [1, 7], [2, 6]]
* [2, 2, 2], 4 => [[2, 2]]
* [3], 5 => []
% ints(1, 8, 1, 6), ri(1, 14)
! 26: [1] * n, 13
~ any order deep
candidates.sort()
out, chosen = [], []

def go(start, rest):
    if rest == 0:
        out.append(chosen[:])
        return
    for i in range(start, len(candidates)):
        if candidates[i] > rest:
            break
        if i > start and candidates[i] == candidates[i - 1]:
            continue
        chosen.append(candidates[i])
        go(i + 1, rest - candidates[i])
        chosen.pop()

go(0, target)
return out

## combinations
@ combine(n: int, k: int) -> List[List[int]]
> Return every way to choose k different numbers from 1 to n. The order does not matter, neither inside a choice nor between them.
* 4, 2 => [[1, 2], [1, 3], [1, 4], [2, 3], [2, 4], [3, 4]]
* 1, 1 => [[1]]
* 3, 3 => [[1, 2, 3]]
% n = ri(1, 6)
% n, ri(1, n)
~ any order deep
out, chosen = [], []

def go(start):
    if len(chosen) == k:
        out.append(chosen[:])
        return
    for x in range(start, n + 1):
        chosen.append(x)
        go(x + 1)
        chosen.pop()

go(1)
return out

## permutations-ii
@ permuteUnique(nums: List[int]) -> List[List[int]]
> nums can hold equal values. Return every different order of them once. The order of the answers does not matter.
* [1, 1, 2] => [[1, 1, 2], [1, 2, 1], [2, 1, 1]]
* [3] => [[3]]
* [0, 0] => [[0, 0]]
% ints(1, 5, 0, 2)
~ any order
count, out, order = Counter(nums), [], []

def go():
    if len(order) == len(nums):
        out.append(order[:])
        return
    for x in count:                 # each value only once per place
        if count[x]:
            count[x] -= 1
            order.append(x)
            go()
            order.pop()
            count[x] += 1

go()
return out

## word-search
@ exist(board: List[List[str]], word: str) -> bool
> Return True if word can be read in the grid by going from one cell to a neighbour above, below, left or right. No cell can be used twice.
* [["a", "b", "c"], ["s", "f", "e"]], "abfs" => True
* [["a", "b"], ["c", "d"]], "abcd" => False
* [["x"]], "x" => True
% grid(1, 3, 1, 4, 'ab'), word(1, 5, 'ab')
rows, cols = len(board), len(board[0])

def go(r, c, i):
    if i == len(word):
        return True
    if not (0 <= r < rows and 0 <= c < cols) or board[r][c] != word[i]:
        return False
    board[r][c] = ''                # in use for now
    found = go(r + 1, c, i + 1) or go(r - 1, c, i + 1) or go(r, c + 1, i + 1) or go(r, c - 1, i + 1)
    board[r][c] = word[i]
    return found

return any(go(r, c, 0) for r in range(rows) for c in range(cols))

## palindrome-partitioning
@ partition(s: str) -> List[List[str]]
> Cut s into parts that are all palindromes, which means that they read the same from both ends. Return all ways to do it. The order of the ways does not matter.
* "aab" => [["a", "a", "b"], ["aa", "b"]]
* "a" => [["a"]]
* "aba" => [["a", "b", "a"], ["aba"]]
% word(1, 7, 'ab')
~ any order
out, parts = [], []

def go(start):
    if start == len(s):
        out.append(parts[:])
        return
    for end in range(start + 1, len(s) + 1):
        part = s[start:end]
        if part == part[::-1]:
            parts.append(part)
            go(end)
            parts.pop()

go(0)
return out

## kth-largest-element-in-a-stream
@ class KthLargest
> KthLargest(k, nums) starts with the numbers in nums. add(val) adds a number and returns the k-th largest one of all so far, where equal numbers count separately. There are always at least k numbers when the answer is needed.
* ["KthLargest", "add", "add", "add"], [[3, [4, 5, 8, 2]], [3], [5], [10]] => [None, 4, 5, 5]
* ["KthLargest", "add"], [[1, []], [-3]] => [None, -3]
% v = ints(0, 5, -9, 9)
% q = ints(1, 6, -9, 9)
% ['KthLargest'] + ['add'] * len(q), [[ri(1, len(v) + 1), v]] + [[x] for x in q]
! 10000: ['KthLargest'] + ['add'] * n, [[n, list(range(n))]] + [[x] for x in range(n)]
class KthLargest:
    def __init__(self, k: int, nums: List[int]):
        self.k = k
        self.heap = nums            # the k largest, the smallest of them in front
        heapify(self.heap)
        while len(self.heap) > k:
            heappop(self.heap)

    def add(self, val: int) -> int:
        heappush(self.heap, val)
        if len(self.heap) > self.k:
            heappop(self.heap)
        return self.heap[0]

## last-stone-weight
@ lastStoneWeight(stones: List[int]) -> int
> Again and again, take the two heaviest stones and smash them together. Equal stones both disappear. Otherwise the difference of their weights remains as a new stone. Return the weight of the last stone, or 0 if none is left.
* [2, 7, 4, 1, 8, 1] => 1
* [3, 3] => 0
* [5] => 5
% ints(1, 8, 1, 9)
! 20000: ints(n, n, 1, 10 ** 6)
heap = [-s for s in stones]         # heapq gives the smallest, so use negative weights
heapify(heap)
while len(heap) > 1:
    a, b = -heappop(heap), -heappop(heap)
    if a > b:
        heappush(heap, b - a)
return -heap[0] if heap else 0

## kth-largest-element-in-an-array
@ findKthLargest(nums: List[int], k: int) -> int
> Return the k-th largest element of nums. Equal numbers count separately. Try it without sorting the whole list.
* [3, 2, 1, 5, 6, 4], 2 => 5
* [3, 3, 1], 2 => 3
* [1], 1 => 1
% v = ints(1, 9, -9, 9)
% v, ri(1, len(v))
! 100000: ints(n, n, -9999, 9999), 50
heap = []                           # the k largest so far, the smallest of them in front
for x in nums:
    heappush(heap, x)
    if len(heap) > k:
        heappop(heap)
return heap[0]

## top-k-frequent-elements
@ topKFrequent(nums: List[int], k: int) -> List[int]
> Return the k values that appear most often, in any order. The input is chosen so that there is only one right set.
* [1, 1, 1, 2, 2, 3], 2 => [1, 2]
* [4], 1 => [4]
* [5, 5, 7, 7, 7], 1 => [7]
% v = ints(1, 10, 0, 5)
% k = ri(1, len(set(v)))
% c = sorted((v.count(x) for x in set(v)), reverse=True) + [0]
% need(c[k - 1] > c[k])
% v, k
! 100000: mixed(list(range(n - 5)) + [1] * 5), 1
~ any order
count = Counter(nums)
buckets = [[] for _ in range(len(nums) + 1)]  # buckets[c]: the values that appear c times
for x, c in count.items():
    buckets[c].append(x)
out = []
for bucket in reversed(buckets):
    out += bucket
    if len(out) >= k:
        return out

## k-closest-points-to-origin
@ kClosest(points: List[List[int]], k: int) -> List[List[int]]
> Return the k points [x, y] with the smallest distance to [0, 0], in any order. The input is chosen so that there is only one right set.
* [[1, 3], [-2, 2]], 1 => [[-2, 2]]
* [[3, 3], [5, -1], [-2, 4]], 2 => [[3, 3], [-2, 4]]
* [[0, 0]], 1 => [[0, 0]]
% v = [ints(2, 2, -6, 6) for _ in range(ri(1, 6))]
% k = ri(1, len(v))
% d = sorted(x * x + y * y for x, y in v) + [10 ** 9]
% need(d[k - 1] < d[k])
% v, k
! 50000: [[i, 0] for i in range(n)], 40
~ any order
return nsmallest(k, points, key=lambda p: p[0] ** 2 + p[1] ** 2)

## task-scheduler
@ leastInterval(tasks: List[str], n: int) -> int
> Every task takes one unit of time and is named by a capital letter. Between two tasks with the same letter there must be at least n other units, filled with other tasks or with waiting. The order is up to you. Return the shortest total time.
* ["A", "A", "A", "B", "B", "B"], 2 => 8
* ["A", "C", "A", "B"], 1 => 4
* ["A", "A"], 3 => 5
% list(word(1, 7, 'ABC')), ri(0, 3)
count = Counter(tasks).values()
most = max(count)
last = sum(c == most for c in count)          # letters that also stand in the last block
return max(len(tasks), (most - 1) * (n + 1) + last)

## top-k-frequent-words
@ topKFrequent(words: List[str], k: int) -> List[str]
> Return the k most frequent words, the most frequent one first. Words that appear equally often follow the alphabet.
* ["to", "be", "or", "not", "to", "be"], 2 => ["be", "to"]
* ["b", "a", "b"], 2 => ["b", "a"]
* ["x"], 1 => ["x"]
% v = words(1, 9, 1, 2, 'ab')
% v, ri(1, len(set(v)))
count = Counter(words)
return sorted(count, key=lambda w: (-count[w], w))[:k]

## reorganize-string
@ reorganizeString(s: str) -> str
> Change the order of the letters so that no two equal ones stand next to each other. If there are several ways, any of them is right. If there is none, return "".
* "aab" => "aba"
* "aaab" => ""
* "z" => "z"
% word(1, 8)
! 50000: word(n, n, 'abcdef')
~ got == '' if want == '' else isinstance(got, str) and sorted(got) == sorted(a[0]) and all(x != y for x, y in zip(got, got[1:]))
heap = [(-n, c) for c, n in Counter(s).items()]
heapify(heap)
out, held = [], None                # held: the letter used last, it has to wait a turn
while heap:
    n, c = heappop(heap)
    out.append(c)
    if held:
        heappush(heap, held)
    held = (n + 1, c) if n + 1 else None
return '' if held else ''.join(out)

## ugly-number-ii
@ nthUglyNumber(n: int) -> int
> The ugly numbers are 1 and all numbers that can be divided only by 2, 3 and 5: 1, 2, 3, 4, 5, 6, 8, 9, 10, 12 and so on. Return the n-th one.
* 10 => 12
* 1 => 1
* 7 => 8
% ri(1, 60)
! 1690: n
ugly = [1]
i = j = k = 0                       # the next one to multiply by 2, by 3 and by 5
while len(ugly) < n:
    x = min(ugly[i] * 2, ugly[j] * 3, ugly[k] * 5)
    ugly.append(x)
    if x == ugly[i] * 2: i += 1
    if x == ugly[j] * 3: j += 1
    if x == ugly[k] * 5: k += 1
return ugly[-1]

## summary-ranges
@ summaryRanges(nums: List[int]) -> List[str]
> nums is sorted and has no value twice. Join numbers that follow each other to ranges such as "4->7", and write a single number as "9". Return all of them in order.
* [0, 1, 2, 4, 5, 7] => ["0->2", "4->5", "7"]
* [] => []
* [-1] => ["-1"]
% sorted(some(0, 9, -3, 12))
out, i = [], 0
while i < len(nums):
    start = nums[i]
    while i + 1 < len(nums) and nums[i + 1] == nums[i] + 1:
        i += 1
    out.append(str(start) if nums[i] == start else f'{start}->{nums[i]}')
    i += 1
return out

## merge-intervals
@ merge(intervals: List[List[int]]) -> List[List[int]]
> Join all intervals [start, end] that overlap or touch, and return the ones that remain, in any order.
* [[1, 3], [2, 6], [8, 10]] => [[1, 6], [8, 10]]
* [[1, 4], [4, 5]] => [[1, 5]]
* [[5, 9], [1, 2]] => [[1, 2], [5, 9]]
% spans(1, 6, 0, 14)
! 20000: mixed([[3 * i, 3 * i + 1] for i in range(n)])
~ any order
intervals.sort()
out = [intervals[0]]
for start, end in intervals[1:]:
    if start <= out[-1][1]:
        out[-1][1] = max(out[-1][1], end)
    else:
        out.append([start, end])
return out

## insert-interval
@ insert(intervals: List[List[int]], newInterval: List[int]) -> List[List[int]]
> The intervals are sorted and do not overlap or touch. Add newInterval and join everything that overlaps or touches it. Return the new list, sorted as well.
* [[1, 3], [6, 9]], [2, 5] => [[1, 5], [6, 9]]
* [], [5, 7] => [[5, 7]]
* [[1, 2], [8, 9]], [4, 5] => [[1, 2], [4, 5], [8, 9]]
% p = sorted(some(0, 8, 0, 20))
% p = p[:len(p) // 2 * 2]
% [p[i:i + 2] for i in range(0, len(p), 2)], sorted(ints(2, 2, 0, 20))
start, end = newInterval
before = [x for x in intervals if x[1] < start]
after = [x for x in intervals if x[0] > end]
for x in intervals[len(before):len(intervals) - len(after)]:         # all that meet the new one
    start, end = min(start, x[0]), max(end, x[1])
return before + [[start, end]] + after

## non-overlapping-intervals
@ eraseOverlapIntervals(intervals: List[List[int]]) -> int
> Remove as few intervals as possible so that the others do not overlap. Intervals that only touch are fine. Return how many you remove.
* [[1, 2], [2, 3], [3, 4], [1, 3]] => 1
* [[1, 2], [1, 2], [1, 2]] => 2
* [[1, 2], [2, 3]] => 0
% spans(1, 7, 0, 10, 1)
! 20000: [[i, i + 5] for i in range(n)]
intervals.sort(key=lambda x: x[1])            # what ends first leaves the most room
kept, end = 0, -inf
for a, b in intervals:
    if a >= end:
        kept, end = kept + 1, b
return len(intervals) - kept

## minimum-number-of-arrows-to-burst-balloons
@ findMinArrowShots(points: List[List[int]]) -> int
> A balloon covers the places from start to end, both included. An arrow shot straight up at place x bursts every balloon with start <= x <= end. Return the smallest number of arrows that burst all balloons.
* [[10, 16], [2, 8], [1, 6], [7, 12]] => 2
* [[1, 2], [3, 4]] => 2
* [[1, 2], [2, 3]] => 1
% spans(1, 7, 0, 12)
! 20000: [[2 * i, 2 * i + 1] for i in range(n)]
points.sort(key=lambda p: p[1])
arrows, last = 0, -inf
for start, end in points:
    if start > last:                # not hit yet: shoot as far right as possible
        arrows, last = arrows + 1, end
return arrows

## interval-list-intersections
@ intervalIntersection(firstList: List[List[int]], secondList: List[List[int]]) -> List[List[int]]
> Both lists are sorted, and the intervals inside each of them do not overlap or touch. Return all parts that are covered by both lists, sorted. A single common point counts as [x, x].
* [[0, 2], [5, 10]], [[1, 5], [8, 12]] => [[1, 2], [5, 5], [8, 10]]
* [[1, 3]], [] => []
* [[1, 7]], [[3, 4]] => [[3, 4]]
% f = lambda: (lambda p: [p[i:i + 2] for i in range(0, len(p) - 1, 2)])(sorted(some(0, 8, 0, 20)))
% f(), f()
i = j = 0
out = []
while i < len(firstList) and j < len(secondList):
    start = max(firstList[i][0], secondList[j][0])
    end = min(firstList[i][1], secondList[j][1])
    if start <= end:
        out.append([start, end])
    if firstList[i][1] < secondList[j][1]:    # the one that ends first is done
        i += 1
    else:
        j += 1
return out

## my-calendar-i
@ class MyCalendar
> book(start, end) enters an event that lasts from start up to, but not including, end. If it overlaps an earlier event, it is not entered and the result is False, otherwise True.
* ["MyCalendar", "book", "book", "book"], [[], [10, 20], [15, 25], [20, 30]] => [None, True, False, True]
* ["MyCalendar", "book", "book"], [[], [1, 2], [0, 1]] => [None, True, True]
% v = spans(1, 7, 0, 20, 1)
% ['MyCalendar'] + ['book'] * len(v), [[]] + v
class MyCalendar:
    def __init__(self):
        self.events = []            # sorted, without overlaps

    def book(self, start: int, end: int) -> bool:
        i = bisect_left(self.events, (start, end))
        if i > 0 and self.events[i - 1][1] > start:
            return False
        if i < len(self.events) and self.events[i][0] < end:
            return False
        self.events.insert(i, (start, end))
        return True
`);
