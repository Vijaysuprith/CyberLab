import type { Challenge } from '../challenges'

// Batch 2, DSA: more arrays & hashing, and stacks (code in ../<slug>/*.py)
export default [
  {
    slug: 'dsa-longest-consecutive',
    title: 'Longest run of consecutive numbers',
    domain: 'dsa',
    side: 'ds',
    kind: 'code',
    track: 'Arrays & hashing',
    level: 'Medium',
    points: 200,
    minutes: 25,
    live: true,
    summary: 'Find your longest practice streak from an unsorted list of day numbers, in O(n) with a set.',
    lesson: [
      'You have been solving one problem a day before placement season. Your practice log is a list of day numbers on which you solved something, but it is in the order the entries were synced from your phone and laptop, so it looks like 100, 4, 200, 1, 3, 2, with some days appearing twice. You want your longest streak: the longest run d, d+1, d+2, ... with no gap.',
      'Sorting the list and walking it works, but it costs O(n log n), and the easy version has a trap: a repeated day (two problems on day 5) is not a gap, so it must not reset the count. The slow alternative, "for each day, search the list for the next day", is O(n^2) because every search walks the whole list.',
      'The fast idea: put all days in a set, so "is day x there?" is O(1). Then only start counting from a day d whose previous day d - 1 is missing; that day is the start of a run. Walk forward d+1, d+2, ... while the set has them. Every day is visited at most twice in total, so the whole thing is O(n).',
    ],
    hood: {
      text: [
        'set(days) builds a hash table of the distinct day numbers. Small Python ints hash to themselves, so day 5 goes to slot 5 mod the table size. Repeated days collapse into one entry, which is exactly what you want: a repeat adds nothing to a streak.',
        'The check "d - 1 in have" is what keeps the work linear. Without it, starting at every day of a run of length L walks L + (L-1) + ... + 1 steps, which is O(L^2). With it, each run is walked once from its first day, and the inner while loop runs n times in total across all runs.',
        'Sorting would also work in O(n log n): after sorted(set(days)), a run is a stretch where each value is one more than the previous. On real data the difference is small, but the set version shows the idea that a hash lookup can replace sorting when you only need "is the neighbour present?".',
      ],
    },
    task: {
      statement: [
        'Write longest_streak(days). days is a list of ints, in any order, possibly with repeats.',
        'Return the length of the longest run of consecutive integers that are all present, or 0 for an empty list.',
      ],
      example: 'longest_streak([100, 4, 200, 1, 3, 2])  ->  4      # 1, 2, 3, 4\nlongest_streak([5, 6, 6, 7, 5, 8])     ->  4      # repeats do not break it\nlongest_streak([])                      ->  0',
      rules: [
        'Repeated day numbers count once; they never break a streak.',
        'Day numbers can be negative.',
        'Up to 100,000 days. Read the list a few times at most; do not search the list for each day.',
        'Standard library only.',
      ],
    },
    hints: [
      'For a given day, the only thing you need to know is whether the next day is in the log.',
      'Put the days in a set. Only start counting at a day whose previous day is not in the set.',
      'have = set(days); for d in have: if d - 1 not in have: walk end = d upward while end + 1 in have, then best = max(best, end - d + 1).',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Resetting the count on a repeated day after sorting: [5, 5, 6] is a streak of 2, not 1.',
        'Starting the walk from every day, not only run starts: correct, but a single long run makes it O(n^2).',
        'Checking "d + 1 in days" on the list instead of a set: every check scans the list, so the loop is O(n^2) again.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'TCP selective acknowledgments (RFC 2018)',
          year: '1996',
          text: 'When TCP segments arrive out of order, the receiver can report which blocks of sequence numbers it already holds. Each SACK block is a run of received data that is contiguous and isolated, given by its first sequence number and the one just after its last: the same "runs of consecutive numbers" question, answered by the network stack.',
          url: 'https://www.rfc-editor.org/rfc/rfc2018',
        },
      ],
      tools: ['Python set and frozenset', 'SQL window functions for gaps-and-islands queries', 'pandas Series.diff with cumsum to label runs'],
      refs: [
        { label: 'RFC 2018: TCP Selective Acknowledgment Options', url: 'https://www.rfc-editor.org/rfc/rfc2018' },
        { label: 'Python wiki: time complexity of built-ins', url: 'https://wiki.python.org/moin/TimeComplexity' },
      ],
    },
    editorial: [
      'Build have = set(days). For each d in have, skip it if d - 1 is also in have (it is inside a run, not at the start). Otherwise walk end = d upward while end + 1 is in have, and update best with end - d + 1. Return best, which is 0 when the list is empty.',
      'Time O(n) on average: building the set is O(n), and each distinct day is looked at once by the outer loop and at most once by an inner walk. Space O(n) for the set. Sorting first is O(n log n) time and works too, as long as repeats are skipped rather than treated as gaps.',
    ],
    terms: ['hash-set', 'time-complexity', 'sorting'],
  },
  {
    slug: 'dsa-majority-element',
    title: 'Find the majority vote (Boyer-Moore)',
    domain: 'dsa',
    side: 'ds',
    kind: 'code',
    track: 'Arrays & hashing',
    level: 'Easy',
    points: 100,
    minutes: 15,
    live: true,
    summary: 'Decide whether any class rep candidate got more than half the votes, using two passes and O(1) extra memory.',
    lesson: [
      'Your section is electing a class rep and the votes come in as a list of names. The rule is strict: a candidate wins only with more than half of all votes; otherwise there is a second round. You need a quick check that says who won, or that nobody did.',
      'The obvious way is to count every candidate in a dict and look for a count above n / 2. That is O(n) time but needs memory for every distinct name. There is a neater trick that needs only two variables, and it is worth knowing because it works on data that streams past once and is too big to keep.',
      'Boyer and Moore\'s idea: pair off votes for different candidates and throw both away. A candidate with more than half the votes cannot be fully paired off, so whoever survives is the only possible winner. But if nobody has a majority, some candidate still survives, so a second pass must count that one candidate and confirm it really has more than half.',
    ],
    hood: {
      text: [
        'The first pass keeps a candidate and a count. When count is 0, the current vote becomes the new candidate. A vote for the candidate adds 1; any other vote subtracts 1, which is the "pair off and discard" step. Only two values live in memory no matter how many votes there are.',
        'Why the winner survives: if candidate X has more than n / 2 votes, every vote that cancels one of X\'s votes is a non-X vote, and there are fewer than n / 2 of those. So X cannot be cancelled to zero at the end, and it is the candidate left standing.',
        'Why the second pass is needed: for ["A", "A", "B", "B", "C"] the survivor is "C" with 1 vote out of 5. The first pass only says "if there is a majority, it is this one". Counting the survivor again and checking 2 * count > n turns that into a correct yes or no.',
      ],
    },
    task: {
      statement: [
        'Write majority(votes). votes is a list of candidate names (strings).',
        'Return the name with more than half of all votes, or None if no one has a majority (including an empty list).',
      ],
      example: 'majority(["Asha", "Ravi", "Asha", "Asha", "Meera", "Asha", "Ravi"])  ->  "Asha"   # 4 of 7\nmajority(["Ravi", "Asha", "Ravi", "Asha"])                          ->  None     # exactly half is not enough',
      rules: [
        'More than half means strictly more: 2 of 4 is not a majority, 3 of 5 is.',
        'Up to 100,000 votes. Read the list at most two or three times.',
        'Aim for O(1) extra memory with Boyer-Moore; a counting dict also passes but uses O(k) memory for k candidates.',
        'Standard library only.',
      ],
    },
    hints: [
      'If one candidate has more than half the votes, what happens when you cross out one of their votes together with one vote for somebody else?',
      'Keep a candidate and a counter: same vote adds 1, different vote subtracts 1, and at 0 the next vote becomes the candidate.',
      'After that pass, count how many votes the surviving candidate really has and return it only if 2 * count > len(votes).',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Skipping the second pass: the survivor of pass one is only a majority if one exists, so a vote with no winner returns a wrong name.',
        'Using >= n / 2 instead of > n / 2: a 2-2 tie is not a majority.',
        'Calling votes.count(name) for each distinct name: correct, but each call scans the whole list, which is O(n * k).',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'MJRTY: Boyer and Moore\'s majority vote algorithm',
          year: '1981',
          text: 'Robert S. Boyer and J Strother Moore invented the algorithm in 1980 and described it in a 1981 technical report; it was published in 1991 as "MJRTY - A Fast Majority Vote Algorithm" in a volume honouring Woody Bledsoe. It is now a standard first example of a streaming algorithm.',
          url: 'https://www.cs.utexas.edu/~moore/best-ideas/mjrty/',
        },
      ],
      tools: ['collections.Counter.most_common', 'statistics.mode', 'Streaming heavy-hitter sketches (Misra-Gries generalises this idea to the top-k items)'],
      refs: [
        { label: 'J Strother Moore: A Linear Time Majority Vote Algorithm', url: 'https://www.cs.utexas.edu/~moore/best-ideas/mjrty/' },
        { label: 'Wikipedia: Boyer-Moore majority vote algorithm', url: 'https://en.wikipedia.org/wiki/Boyer%E2%80%93Moore_majority_vote_algorithm' },
      ],
    },
    editorial: [
      'Pass one: candidate, count = None, 0; for each vote, if count == 0 make it the candidate, then add 1 if it equals the candidate and subtract 1 otherwise. Pass two: if there was any vote, count the candidate\'s votes and return it when 2 * count > len(votes); otherwise return None.',
      'Time O(n) for two passes, extra space O(1). A Counter gives the same answer in one pass and O(k) space for k distinct names, which is fine for a class election but not for a stream of millions of items you cannot store.',
    ],
    terms: ['array', 'space-complexity', 'time-complexity'],
  },
  {
    slug: 'dsa-rotate-array',
    title: 'Rotate an array in place',
    domain: 'dsa',
    side: 'ds',
    kind: 'code',
    track: 'Arrays & hashing',
    level: 'Medium',
    points: 200,
    minutes: 25,
    live: true,
    summary: 'Shift the hostel mess duty roster k places to the right, in place, with three reversals.',
    lesson: [
      'Your hostel mess committee keeps a duty roster as a list of names. Every week it rotates: the last k people move to the front and everyone else shifts back. The roster lives in a shared list that other code holds a reference to, so you must change that list itself, not build a new one.',
      'Moving one step at a time with pop() and insert(0, x) is the first idea, but insert(0, x) shifts every element in memory, so k steps on n names is O(n * k). Also note that rotating 7 names by 9 steps is the same as rotating by 2; k can be huge, so reduce it with k % n first (and watch out for an empty roster).',
      'The neat in-place trick uses reversal. Reverse the whole list, then reverse the first k items, then reverse the rest. For [1..7] and k = 3: 7654321, then 567 4321, then 567 1234. Each item is swapped a constant number of times: O(n) time, O(1) extra memory.',
    ],
    hood: {
      text: [
        'A Python list stores an array of pointers to objects. Reversing a range swaps pointers from both ends toward the middle; CPython\'s own list.reverse() does exactly this in C, in a small function called reverse_slice that walks lo up and hi down while lo < hi.',
        'Why three reversals rotate: write the list as A B, where B is the last k items. Reversing everything gives rev(B) rev(A). Reversing each part again turns rev(B) into B and rev(A) into A, leaving B A, which is the rotation.',
        'nums[:] = nums[-k:] + nums[:-k] is also correct and in place from the caller\'s point of view (the same list object is changed), but it builds two temporary lists, O(n) extra memory. collections.deque.rotate(k) rotates a deque directly; it is the right tool when you rotate often.',
      ],
    },
    task: {
      statement: [
        'Write rotate_right(nums, k). Rotate nums k steps to the right in place and return None.',
        'After the call, the last k % n items are at the front in their original order, followed by the rest.',
      ],
      example: 'roster = ["Anil", "Bhavna", "Chetan", "Divya", "Eshan", "Farah", "Gopal"]\nrotate_right(roster, 3)\nroster  ->  ["Eshan", "Farah", "Gopal", "Anil", "Bhavna", "Chetan", "Divya"]\n\nnums = [1, 2, 3, 4, 5, 6, 7]; rotate_right(nums, 9)   # same as k = 2\nnums  ->  [6, 7, 1, 2, 3, 4, 5]',
      rules: [
        'Change the given list; do not return a new one. Return None.',
        'k is 0 or more and can be much larger than len(nums). The list can be empty.',
        'Up to 100,000 items. Use a constant number of passes, not one pass per step.',
        'Standard library only.',
      ],
    },
    hints: [
      'Rotating n items by n steps changes nothing. What does that tell you about a large k?',
      'Reverse the whole list. Where did the last k items end up, and in what order?',
      'k %= n; then reverse(0, n-1), reverse(0, k-1), reverse(k, n-1) with a while lo < hi swap loop. Guard n == 0 before the modulo.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Forgetting k % n: with k > n, nums[-k:] is the whole list and nums[:-k] is empty, so nothing rotates.',
        'Writing nums = nums[-k:] + nums[:-k] inside the function: that rebinds the local name and leaves the caller\'s list unchanged.',
        'Doing k single steps with pop() and insert(0, x): each insert shifts the whole list, so it is O(n * k).',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Rotation by reversal in Programming Pearls',
          year: '1999',
          text: 'In Column 2 of Programming Pearls, Jon Bentley presents rotating a vector with three reversals as an example of an "aha!" solution: short, in place and linear time.',
          url: 'https://eli.thegreenplace.net/2008/08/29/space-efficient-list-rotation',
        },
        {
          name: 'CPython list.reverse()',
          year: 'Current',
          text: 'CPython reverses a list in place with reverse_slice, a loop that swaps the pointers at lo and hi and moves both inward until they meet. The rotation here is three calls of that same loop.',
          url: 'https://github.com/python/cpython/blob/main/Objects/listobject.c',
        },
      ],
      tools: ['collections.deque.rotate', 'C++ std::rotate', 'Python list slicing', 'NumPy numpy.roll'],
      refs: [
        { label: 'Eli Bendersky: space efficient list rotation', url: 'https://eli.thegreenplace.net/2008/08/29/space-efficient-list-rotation' },
        { label: 'Python docs: collections.deque.rotate', url: 'https://docs.python.org/3/library/collections.html#collections.deque.rotate' },
      ],
    },
    editorial: [
      'Let n = len(nums); return at once if n == 0. Set k %= n and return if k == 0. Then reverse the whole list, reverse nums[0..k-1] and reverse nums[k..n-1], each with a two-pointer swap loop.',
      'Time O(n): every item is swapped at most twice. Extra space O(1). The slicing version nums[:] = nums[-k:] + nums[:-k] is also O(n) time but uses O(n) temporary memory; the step-by-step version is O(n * k).',
    ],
    terms: ['array', 'two-pointers', 'space-complexity'],
  },
  {
    slug: 'dsa-move-zeroes',
    title: 'Move zeroes to the end',
    domain: 'dsa',
    side: 'ds',
    kind: 'code',
    track: 'Arrays & hashing',
    level: 'Easy',
    points: 100,
    minutes: 12,
    live: true,
    summary: 'Push failed (zero) UPI payments to the end of the list in place, keeping the rest in order, with a write pointer.',
    lesson: [
      'You are building a small expense tracker for your hostel room. It pulls UPI payments as a list of amounts, and failed payments show up as 0. Before showing the list, you want all real payments first, in the order they happened, and the failed ones at the end.',
      'Building a new list with [x for x in a if x != 0] plus the zeroes works, but often the list must be changed in place (other code holds it). Calling a.remove(0) and a.append(0) for each zero is in place, but every remove shifts everything after it, so many zeroes make it O(n^2). Swapping zeroes with items from the far end is fast but scrambles the order.',
      'The clean way is a write pointer. Walk the list with a read index; whenever you see a non-zero amount, put it at the write index and move write forward. When the walk ends, everything before write is the non-zero amounts in their original order, and the rest are zeroes. Swapping instead of copying fills the tail with zeroes automatically.',
    ],
    hood: {
      text: [
        'The invariant: after looking at items 0..read, positions 0..write-1 hold exactly the non-zero items seen so far, in order, and positions write..read hold zeroes. A non-zero item at read is swapped into position write; since the item at write is a zero (or the same item), the invariant holds again.',
        'Each item is read once and written at most once, so the loop is O(n) with two integer indexes as the only extra memory. Compare list.remove(0): it finds the first 0 and then shifts every later pointer one slot left with a memmove, O(n) per call.',
        'This is a stable partition: items keep their relative order within the "keep" group. C++ ships the same idea as std::remove, which moves the kept elements to the front, preserves their order, and returns the new logical end.',
      ],
    },
    task: {
      statement: [
        'Write move_zeroes(amounts). amounts is a list of ints; 0 marks a failed payment.',
        'Change the list in place so all non-zero amounts come first in their original order, followed by all the zeroes. Return None.',
      ],
      example: 'a = [250, 0, 40, 0, 1200, 99]\nmove_zeroes(a)\na  ->  [250, 40, 1200, 99, 0, 0]',
      rules: [
        'Change the given list and return None.',
        'Negative amounts (refunds) are not zero and stay in place relative to the others.',
        'Up to 100,000 amounts. One pass with a write pointer; no remove(0) in a loop.',
        'Standard library only.',
      ],
    },
    hints: [
      'You know where the next non-zero amount should go: right after the last one you placed.',
      'Keep an index write = 0. For each non-zero item, put it at amounts[write] and increase write.',
      'for read in range(len(a)): if a[read] != 0: a[write], a[read] = a[read], a[write]; write += 1.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Swapping each zero with the last non-zero item from the end: fast, but the payments come out in the wrong order.',
        'Removing from the list while iterating over it with for x in a: the loop skips the item after each removed one.',
        'Using a.remove(0) and a.append(0) per zero: correct and in place, but O(n) per zero, so O(n^2) overall.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'C++ std::remove and the erase-remove idiom',
          year: 'Current',
          text: 'std::remove does not shrink a container: it shifts the elements to keep to the front, keeps their relative order, and returns the new logical end, which the caller then passes to erase. That is this challenge\'s write pointer, in the C++ standard library.',
          url: 'https://en.cppreference.com/w/cpp/algorithm/remove',
        },
      ],
      tools: ['C++ std::remove and std::remove_if', 'C++20 std::erase and std::erase_if', 'Python list comprehensions', 'itertools.filterfalse'],
      refs: [
        { label: 'cppreference: std::remove, std::remove_if', url: 'https://en.cppreference.com/w/cpp/algorithm/remove' },
        { label: 'Python wiki: time complexity of list operations', url: 'https://wiki.python.org/moin/TimeComplexity' },
      ],
    },
    editorial: [
      'Keep write = 0. Walk read from 0 to n - 1; whenever amounts[read] != 0, swap amounts[read] with amounts[write] (skip the swap when they are the same index) and increase write. At the end, the first write slots hold the payments in order and the rest are zeroes.',
      'Time O(n), one pass; extra space O(1). The list-comprehension rebuild, amounts[:] = nonzero + zeroes, is also O(n) time but uses O(n) extra memory. The remove-and-append loop is O(n^2) when there are many zeroes.',
    ],
    terms: ['two-pointers', 'array', 'space-complexity'],
  },
  {
    slug: 'dsa-three-sum',
    title: 'Find all triples that sum to zero',
    domain: 'dsa',
    side: 'ds',
    kind: 'code',
    track: 'Arrays & hashing',
    level: 'Medium',
    points: 200,
    minutes: 35,
    live: true,
    summary: 'List every distinct triple of values that adds to zero, with sorting and two pointers in O(n^2).',
    lesson: [
      'The fest budget committee has a list of balance changes from the stalls: positive for money in, negative for money out. The treasurer wants every set of three entries that exactly cancels out (they are likely a transfer split across three stalls) and wants each such set listed once.',
      'Trying every triple is O(n^3): with 600 entries that is about 36 million triples. The bigger problem in practice is duplicates: the list has many equal values, and the same triple of values can be picked from different positions, so a naive answer repeats itself.',
      'Sort the list first. Fix the first value a = nums[i], then look for two values to its right that add to -a with two pointers: lo starts just after i, hi at the end. If the sum is too small, move lo right; too big, move hi left. Sorting also makes duplicates sit next to each other, so you can skip a repeated a, and after a hit skip repeated values at lo and hi.',
    ],
    hood: {
      text: [
        'After sorting, for a fixed i the pair search is a squeeze: nums[lo] + nums[hi] can only grow when lo moves right and only shrink when hi moves left. Each step discards one index for good, so one squeeze is O(n), and n of them make O(n^2). Sorting is O(n log n), which is cheaper.',
        'Dedup by skipping, not by a set of results: if nums[i] == nums[i-1], every triple starting with that value was already found, so skip i. After recording a triple, advance lo past equal values and hi past equal values. Because the outer loop goes in increasing a and lo increases, the triples come out already sorted.',
        'This problem is famous in theory too. 3SUM became the base of a family of "3SUM-hard" problems in computational geometry, problems believed to need about n^2 time. That belief was later refined: in 2014 Grønlund and Pettie showed slightly subquadratic algorithms, but nothing close to n log n is known.',
      ],
    },
    task: {
      statement: [
        'Write three_sum(nums). nums is a list of ints.',
        'Return every distinct triple [a, b, c] with a + b + c == 0, where a, b and c come from three different positions. Each triple is sorted (a <= b <= c) and the list of triples is sorted.',
      ],
      example: 'three_sum([-1, 0, 1, 2, -1, -4])  ->  [[-1, -1, 2], [-1, 0, 1]]\nthree_sum([-2, 0, 0, 2, 2])       ->  [[-2, 0, 2]]     # listed once\nthree_sum([0, 1, 1])              ->  []',
      rules: [
        'A value can appear in a triple as many times as it appears in nums, no more.',
        'No triple of values is listed twice.',
        'Up to a few hundred values; aim for O(n^2), not O(n^3).',
        'Standard library only.',
      ],
    },
    hints: [
      'If you fix the first number a, you need two numbers that add up to -a. You have solved that before on a sorted list.',
      'Sort, then for each i run two pointers lo = i + 1 and hi = n - 1, moving lo up when the sum is too small and hi down when it is too big.',
      'Skip i when nums[i] == nums[i - 1]. After a hit, move lo and hi inward and keep moving each while it equals the value it just left.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Not skipping repeats: [-2, 0, 0, 2, 2] gives [-2, 0, 2] twice.',
        'Removing duplicates with set(nums) first: then [-1, -1, 2] is lost, because -1 is needed twice.',
        'Putting results in a set of tuples to dedup: it works, but hides the real logic and you still must sort the output at the end.',
      ],
    },
    industry: {
      incidents: [
        {
          name: '3SUM-hard problems in computational geometry',
          year: '1995',
          text: 'Gajentaan and Overmars introduced 3SUM-hardness in "On a class of O(n^2) problems in computational geometry": many geometry questions, such as whether three of a set of lines in the plane meet in one point, are at least as hard as 3SUM.',
          url: 'https://people.csail.mit.edu/virgi/6.1420/papers/gajovermars.pdf',
        },
        {
          name: 'The 3SUM conjecture refuted',
          year: '2014',
          text: 'Allan Grønlund and Seth Pettie gave a deterministic algorithm slightly faster than n^2, refuting the original conjecture that 3SUM needs quadratic time. The sort-and-squeeze method here is still the practical choice.',
          url: 'https://en.wikipedia.org/wiki/3SUM',
        },
      ],
      tools: ['Python sorted and list.sort (Timsort)', 'bisect for searching sorted lists', 'itertools.combinations for brute-force checks on small inputs'],
      refs: [
        { label: 'Gajentaan and Overmars (1995), On a class of O(n^2) problems in computational geometry', url: 'https://people.csail.mit.edu/virgi/6.1420/papers/gajovermars.pdf' },
        { label: 'Wikipedia: 3SUM', url: 'https://en.wikipedia.org/wiki/3SUM' },
        { label: 'James King: A survey of 3SUM-hard problems', url: 'https://www.cs.mcgill.ca/~jking/papers/3sumhard.pdf' },
      ],
    },
    editorial: [
      'Sort nums. For i from 0 to n - 3: stop if nums[i] > 0, skip if nums[i] equals nums[i - 1]. Set lo = i + 1, hi = n - 1 and squeeze: move lo up if the sum is below zero, hi down if above, and on zero record the triple, step both inward and skip equal neighbours.',
      'Time O(n^2): n squeezes of O(n) each, plus O(n log n) for the sort. Space O(1) beyond the sorted copy and the output. A hash-set inner loop is also O(n^2) but needs more care to avoid duplicates; three nested loops are O(n^3).',
    ],
    terms: ['two-pointers', 'sorting', 'time-complexity'],
  },
  {
    slug: 'dsa-container-water',
    title: 'Container with the most water',
    domain: 'dsa',
    side: 'ds',
    kind: 'code',
    track: 'Arrays & hashing',
    level: 'Medium',
    points: 200,
    minutes: 25,
    live: true,
    summary: 'Pick two walls that hold the most water between them, in one inward sweep with two pointers.',
    lesson: [
      'The civil engineering club is building a rainwater harvesting demo for the college fest: a row of vertical boards of different heights, one unit apart. They will seal off the space between two boards and fill it. The water level is capped by the shorter board, so the volume (per unit depth) is min(h[i], h[j]) * (j - i). Which two boards hold the most?',
      'Trying every pair is O(n^2): fine for 10 boards, hopeless for 100,000 heights from a sensor log. Notice the trade-off: pairs far apart are wide, pairs of tall boards are high, and you want the best product.',
      'Start with the widest pair: the first and last boards. Now ask which side can be moved. The shorter board limits this pair; pairing it with any board closer in gives less width and no more height, so it can never beat what you just measured. Drop it and move that pointer inward. Repeat until the pointers meet.',
    ],
    hood: {
      text: [
        'The proof is an elimination argument. Say h[lo] <= h[hi]. Any pair (lo, j) with lo < j < hi has width j - lo < hi - lo and height min(h[lo], h[j]) <= h[lo]. So its area is less than h[lo] * (hi - lo), which you already computed. Every pair involving lo is now ruled out, and lo can move.',
        'Each step rules out one index for good, so after n - 1 steps every index has been ruled out and the best pair has been seen. That is O(n) time with two integers and a running best as the only memory.',
        'The walk itself is the classic inward two-pointer loop, while lo < hi with one side moving each step. CPython\'s list.reverse() uses the same shape of loop (it swaps instead of measuring). What changes from problem to problem is only the rule that decides which pointer moves.',
      ],
    },
    task: {
      statement: [
        'Write max_water(heights). heights is a list of non-negative ints; walls are 1 unit apart.',
        'Return the largest min(heights[i], heights[j]) * (j - i) over all i < j, or 0 if there are fewer than 2 walls.',
      ],
      example: 'max_water([1, 8, 6, 2, 5, 4, 8, 3, 7])  ->  49    # walls 8 (index 1) and 7 (index 8): 7 * 7\nmax_water([1, 1])                        ->  1\nmax_water([5])                           ->  0',
      rules: [
        'Water is limited by the shorter wall; walls in between do not matter.',
        'Up to 100,000 walls. One sweep, not every pair.',
        'Standard library only.',
      ],
    },
    hints: [
      'Start with the two walls that are farthest apart. Which one is holding the water level down?',
      'Pairing the shorter wall with any wall closer in can only lose width without gaining height. So that wall is done.',
      'lo, hi = 0, n - 1; while lo < hi: best = max(best, min(h[lo], h[hi]) * (hi - lo)); move lo up if h[lo] < h[hi], else move hi down.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Moving the taller wall: the shorter one still caps the level and the width shrinks, so you can skip the best pair.',
        'Picking the two tallest walls: they may be next to each other, giving a tiny width.',
        'Adding up the walls in between: this is not the "trapping rain water" problem; only the two chosen walls matter.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'The inward two-pointer loop in CPython',
          year: 'Current',
          text: 'CPython\'s list.reverse() is implemented by reverse_slice, which keeps a lo and a hi pointer, works on both, and moves them toward each other while lo < hi. The sweep in this challenge uses the same loop shape with a different rule for which pointer moves.',
          url: 'https://github.com/python/cpython/blob/main/Objects/listobject.c',
        },
      ],
      tools: ['Python while loops with two indexes', 'bisect for sorted-list searches', 'NumPy numpy.minimum for vectorised checks of small cases'],
      refs: [
        { label: 'CPython source: Objects/listobject.c (reverse_slice)', url: 'https://github.com/python/cpython/blob/main/Objects/listobject.c' },
        { label: 'Python wiki: time complexity of built-ins', url: 'https://wiki.python.org/moin/TimeComplexity' },
      ],
    },
    editorial: [
      'Set lo = 0, hi = n - 1, best = 0. While lo < hi, compute min(h[lo], h[hi]) * (hi - lo) and keep the best; then move the pointer at the shorter wall inward (either one when they are equal). Return best.',
      'Time O(n), one pass; space O(1). The all-pairs version is O(n^2). The key fact is that the shorter wall of the current pair can never be part of a better pair with anything between the pointers.',
    ],
    terms: ['two-pointers', 'greedy', 'time-complexity'],
  },
  {
    slug: 'dsa-min-stack',
    title: 'A stack that knows its minimum',
    domain: 'dsa',
    side: 'ds',
    kind: 'code',
    track: 'Stacks & queues',
    level: 'Easy',
    points: 100,
    minutes: 15,
    live: true,
    summary: 'Build a stack whose push, pop, top and get_min are all O(1), by storing the minimum so far with each item.',
    lesson: [
      'You are writing a fare tracker for the train ride home before Diwali. Each time the fare is checked it is pushed onto a history stack, and "undo" pops the last check. The screen always shows the lowest fare in the current history.',
      'Keeping one "lowest" variable works while you only push. The moment you pop the lowest fare, that variable is stale, and finding the new lowest means scanning the whole stack: O(n) per call. If the screen calls get_min after every operation, that becomes O(n^2).',
      'The fix is to remember, for every item, what the minimum was at the moment it was pushed. Push (x, min(x, previous min)). The top pair then always knows the minimum of everything on the stack, and popping restores the previous minimum for free, because it is stored in the pair below.',
    ],
    hood: {
      text: [
        'The stack is a Python list of (value, min_so_far) tuples. append and pop at the end of a list are amortised O(1): the list keeps spare capacity and only grows its buffer occasionally. Reading items[-1] is O(1).',
        'Each pair\'s min is the minimum of its own value and everything below it. Because a stack only ever changes at the top, everything below an item stays the same while that item is on the stack, so its stored minimum is always correct.',
        'Memory is two slots per item instead of one. A common saving is a second stack that only gets a push when x <= the current min, and a pop when the popped value equals it. Use <=, not <, or repeated minimums break.',
      ],
    },
    task: {
      statement: [
        'Write a class MinStack with push(x), pop() which returns the removed value, top() which returns the top value, and get_min() which returns the smallest value on the stack.',
        'All four must be O(1). pop, top and get_min on an empty stack raise IndexError.',
      ],
      example: 's = MinStack()\ns.push(4200); s.push(3900); s.push(5100)\ns.get_min()  ->  3900\ns.pop()      ->  5100\ns.pop()      ->  3900\ns.get_min()  ->  4200     # the minimum comes back',
      rules: [
        'Values are ints and can repeat.',
        'get_min must not scan the stack: the tests call it after every one of 30,000 operations.',
        'Raise IndexError for pop, top or get_min on an empty stack.',
        'Standard library only.',
      ],
    },
    hints: [
      'When you pop the current minimum, the new minimum is whatever the minimum was just before it was pushed.',
      'Store that "minimum so far" next to every value when you push it.',
      'push: low = x if empty or x < items[-1][1] else items[-1][1]; items.append((x, low)). get_min returns items[-1][1].',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'One self.min variable: correct until the minimum is popped, then it reports a value no longer on the stack.',
        'Calling min(self.items) in get_min: correct but O(n) per call.',
        'A separate min stack that only pushes on x < min: with two equal minimums, popping one leaves the min stack out of step. Use <=.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Two-Stacks sliding-window aggregation',
          year: '2020',
          text: 'In stream processing, a running aggregate such as the minimum over a sliding window can be kept with two stacks. Tangwongsan, Hirzel and Schneider describe the Two-Stacks algorithm, where each stack entry stores its value together with the aggregate of itself and everything below it, which is exactly this challenge\'s (value, min_so_far) pair.',
          url: 'https://arxiv.org/abs/2009.13768',
        },
      ],
      tools: ['Python list as a stack (append / pop)', 'collections.deque', 'Java ArrayDeque'],
      refs: [
        { label: 'Tangwongsan, Hirzel, Schneider: In-Order Sliding-Window Aggregation in Worst-Case Constant Time', url: 'https://arxiv.org/abs/2009.13768' },
        { label: 'Python docs: using lists as stacks', url: 'https://docs.python.org/3/tutorial/datastructures.html#using-lists-as-stacks' },
      ],
    },
    editorial: [
      'Keep a list of (value, low) pairs, where low is the minimum of value and the low of the pair below it. push appends a new pair; pop removes the top pair and returns its value; top returns items[-1][0]; get_min returns items[-1][1]. Each method checks for an empty list first and raises IndexError.',
      'Every operation is O(1) (append and pop amortised). Space is O(n), two slots per item. A second min stack that only grows on new minimums can use less memory when the minimum rarely changes.',
    ],
    terms: ['stack', 'amortised', 'time-complexity'],
  },
  {
    slug: 'dsa-eval-rpn',
    title: 'Evaluate reverse Polish notation',
    domain: 'dsa',
    side: 'ds',
    kind: 'code',
    track: 'Stacks & queues',
    level: 'Easy',
    points: 100,
    minutes: 15,
    live: true,
    summary: 'Evaluate an expression written operator-last, like "2 1 + 3 *", with a stack in one pass.',
    lesson: [
      'Your senior in the electronics lab hands you an old HP scientific calculator. There is no "=" key and no brackets: to work out (2 + 1) * 3 you type 2, ENTER, 1, +, 3, *. That is reverse Polish notation (RPN): operators come after their operands, so the order of operations is fixed by the order of keys and brackets are never needed.',
      'The rule to evaluate it is short. Read tokens left to right. A number goes onto a stack. An operator pops the top two numbers, applies itself, and pushes the result. At the end exactly one number is left: the answer.',
      'Two details matter. The first number popped is the right operand, so "5 3 -" is 5 - 3, not 3 - 5. And here division truncates toward zero (as in C and Java), so -7 / 2 is -3, while Python\'s // rounds down and gives -4.',
    ],
    hood: {
      text: [
        'This is how stack machines work. Python itself compiles a + b into bytecode that pushes a, pushes b and runs BINARY_OP, which pops the right operand, then the left, and pushes the result. dis.dis(lambda a, b: a + b) shows it.',
        'Why no brackets are needed: every operator applies to the two most recent values that have not been used yet, and those are exactly the top two of the stack. Infix (2 + 1) * 3 becomes 2 1 + 3 *; converting infix to RPN is Dijkstra\'s shunting-yard algorithm.',
        'Exact integer division matters because Python ints have no size limit. int(a / b) goes through a float, which keeps only about 15-17 significant digits, so big numbers come out wrong. abs(a) // abs(b) with the sign fixed afterwards stays exact.',
      ],
    },
    task: {
      statement: [
        'Write eval_rpn(tokens). tokens is a list of strings: integers (possibly negative, like "-3") and the operators "+", "-", "*", "/".',
        'Return the int value. Division truncates toward zero. Raise ValueError if an operator has fewer than two operands or if more than one value is left at the end (or none).',
      ],
      example: 'eval_rpn(["2", "1", "+", "3", "*"])        ->  9      # (2 + 1) * 3\neval_rpn(["4", "13", "5", "/", "+"])       ->  6      # 4 + 13 / 5\neval_rpn(["-7", "2", "/"])                 ->  -3     # toward zero, not -4\neval_rpn(["1", "+"])                       ->  ValueError',
      rules: [
        'No division by zero appears in the tests.',
        'Numbers can be far larger than 2^53; keep the maths in ints.',
        'Up to 80,000 tokens. One pass.',
        'Standard library only.',
      ],
    },
    hints: [
      'When you meet an operator, which two values does it apply to?',
      'Push numbers on a list. On an operator, b = pop(), a = pop(), push a op b. Check the stack has two values first.',
      'For "/": q = abs(a) // abs(b), negate it when exactly one of a and b is negative. At the end, the stack must hold exactly one value.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Popping a first and b second: "5 3 -" then gives -2 instead of 2.',
        'Using a // b: Python floors, so -7 // 2 is -4, not -3.',
        'Using int(a / b): correct for small numbers, wrong for big ones because the float loses digits.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'HP-35 pocket scientific calculator',
          year: '1972',
          text: 'Hewlett-Packard\'s HP-35, introduced in 1972 as the first handheld scientific calculator, used an operational stack and reverse Polish (Lukasiewicz) notation instead of an "=" key. It is an IEEE Milestone.',
          url: 'https://www.ethw.org/Milestones:Development_of_the_HP-35,_the_First_Handheld_Scientific_Calculator,_1972',
        },
        {
          name: 'CPython bytecode is a stack machine',
          year: 'Current',
          text: 'Python\'s dis documentation describes binary operations as removing the top two items of the interpreter stack, applying the operation and pushing the result; BINARY_OP pops rhs, then lhs, and pushes lhs op rhs. That is RPN evaluation.',
          url: 'https://docs.python.org/3/library/dis.html',
        },
      ],
      tools: ['Python dis module', 'Unix dc calculator', 'HP RPN calculators', 'Java Virtual Machine operand stack'],
      refs: [
        { label: 'ETHW: Development of the HP-35 (IEEE Milestone)', url: 'https://www.ethw.org/Milestones:Development_of_the_HP-35,_the_First_Handheld_Scientific_Calculator,_1972' },
        { label: 'Python docs: dis, the bytecode instructions', url: 'https://docs.python.org/3/library/dis.html' },
        { label: 'Museum of HP Calculators: RPN', url: 'https://hpmuseum.org/rpn.htm' },
      ],
    },
    editorial: [
      'Walk the tokens with a list as the stack. A number is pushed as int(tok). An operator checks there are at least two values, pops b then a, and pushes a + b, a - b, a * b or the truncated quotient. At the end raise ValueError unless exactly one value is left, and return it.',
      'Time O(n) for n tokens, each pushed and popped at most once. Space O(n) in the worst case, for an expression like 1 1 1 ... + + +. Keeping division in ints, abs(a) // abs(b) with the sign fixed, makes it exact for any size.',
    ],
    terms: ['stack', 'algorithm', 'time-complexity'],
  },
  {
    slug: 'dsa-daily-temperatures',
    title: 'Days until a warmer day (monotonic stack)',
    domain: 'dsa',
    side: 'ds',
    kind: 'code',
    track: 'Stacks & queues',
    level: 'Medium',
    points: 200,
    minutes: 30,
    live: true,
    summary: 'For each day of a forecast, count the days until a strictly warmer one, using a monotonic stack in O(n).',
    lesson: [
      'It is December in Delhi and your hostel group wants to plan an outdoor movie night on a day warmer than today. You have a long forecast of daily maximum temperatures. For each day, you want to know how many days you would wait for a strictly warmer one, or 0 if none comes.',
      'The direct way scans forward from every day until it finds a warmer one. When the weather keeps cooling for weeks, every scan runs to the end of the list, which is O(n^2). Most of that work repeats: the same cold days get looked at again and again.',
      'Flip it around: keep a stack of days that are still waiting for a warmer day. When a new day arrives, it answers every waiting day that is colder than it; pop those and record the gap. Then push the new day. The stack always holds temperatures that never rise from bottom to top, so it is called a monotonic stack.',
    ],
    hood: {
      text: [
        'The stack holds indexes, not temperatures, because the answer is a distance in days. Invariant: from bottom to top, temps[stack[k]] never increases. A new day i pops every index whose temperature is lower than temps[i], sets answer[j] = i - j for each, and is pushed on top, keeping the order.',
        'The while loop inside the for loop looks like O(n^2), but each index is pushed exactly once and popped at most once, so the total number of pops over the whole run is at most n. That is an amortised O(n) argument, the same one used for dynamic arrays.',
        'This is the "next greater element" problem, a close cousin of "all nearest smaller values". The same one-stack pass builds a Cartesian tree in linear time and solves the stock span and largest-rectangle-in-a-histogram problems.',
      ],
    },
    task: {
      statement: [
        'Write days_until_warmer(temps). temps is a list of ints (degrees, can be negative).',
        'Return a list answer of the same length where answer[i] is j - i for the first j > i with temps[j] > temps[i], or 0 if there is no such day.',
      ],
      example: 'days_until_warmer([73, 74, 75, 71, 69, 72, 76, 73])  ->  [1, 1, 4, 2, 1, 1, 0, 0]\ndays_until_warmer([30, 30, 31])                         ->  [2, 1, 0]   # equal is not warmer',
      rules: [
        'Strictly warmer: an equal temperature does not count.',
        'Up to 100,000 days. Read the temperatures a few times, not once per day.',
        'Standard library only.',
      ],
    },
    hints: [
      'When a warm day arrives, which earlier days does it answer at once?',
      'Keep a stack of indexes of days still waiting. A new day pops every waiting day colder than itself.',
      'for i, t in enumerate(temps): while stack and t > temps[stack[-1]]: j = stack.pop(); answer[j] = i - j. Then stack.append(i).',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Using >= when popping: an equal day then counts as warmer.',
        'Pushing temperatures instead of indexes: you lose the position you need for the gap.',
        'Scanning forward from each day: correct, but O(n^2) on a long cooling spell.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'All nearest smaller values',
          year: '1993',
          text: 'The one-stack pass that finds each element\'s nearest smaller (or larger) neighbour is the sequential algorithm for the "all nearest smaller values" problem. Berkman, Schieber and Vishkin studied it in 1993 as a building block for fast parallel algorithms, and it is used to build Cartesian trees in linear time.',
          url: 'https://en.wikipedia.org/wiki/All_nearest_smaller_values',
        },
      ],
      tools: ['Python list as a stack (append / pop)', 'collections.deque', 'Monotonic deques for sliding-window min and max'],
      refs: [
        { label: 'Wikipedia: All nearest smaller values', url: 'https://en.wikipedia.org/wiki/All_nearest_smaller_values' },
        { label: 'dblp: Berkman, Schieber, Vishkin (1993), J. Algorithms', url: 'https://dblp.org/rec/journals/jal/BerkmanSV93' },
      ],
    },
    editorial: [
      'answer = [0] * n and an empty stack of indexes. For each day i with temperature t, pop indexes j while the stack is not empty and t > temps[j], setting answer[j] = i - j; then push i. Days still on the stack at the end never see a warmer day and keep 0.',
      'Time O(n): each index is pushed once and popped at most once. Space O(n) for the stack in the worst case (a forecast that only cools). The forward scan is O(n^2) in that same worst case.',
    ],
    terms: ['stack', 'amortised', 'time-complexity'],
  },
] satisfies Challenge[]
