import type { Challenge } from '../challenges'

// Batch 3, DSA: heaps, and searching & sorting (code in ../<slug>/*.py)
export default [
  {
    slug: 'dsa-median-stream',
    title: 'Running median with two heaps',
    domain: 'dsa',
    side: 'ds',
    kind: 'code',
    track: 'Heaps',
    level: 'Hard',
    points: 300,
    minutes: 45,
    live: true,
    summary: 'Keep the median of a stream of numbers up to date after every new value, with a max-heap and a min-heap.',
    lesson: [
      'During placement season a group of friends tracks the CTC of every offer announced on campus, one message at a time. Someone always asks "what is the median offer so far?", because the average is pulled up by one or two huge packages. The list keeps growing, and the question keeps coming after every new offer.',
      'Re-sorting the whole list every time is O(n log n) per question. Keeping a sorted list and inserting each new value in place is better, but inserting into the middle of a Python list still shifts up to n items. You want something that takes O(log n) per new value and answers the median instantly.',
      'The trick is to split the numbers into two halves. The smaller half sits in a max-heap, so its largest value is on top; the larger half sits in a min-heap, so its smallest value is on top. If the halves stay balanced, the median is either the top of the bigger half or the average of the two tops.',
    ],
    hood: {
      text: [
        'Python\'s heapq gives only a min-heap: a list where a[k] <= a[2k+1] and a[k] <= a[2k+2], so a[0] is the smallest. The usual way to get a max-heap is to store negated values: push -x, and -low[0] is the largest of the small half.',
        'Two rules must hold after every add. Order: every value in low is <= every value in high. Size: len(low) is equal to len(high) or one more. A neat way to keep the order rule is to push the new value into low, pop low\'s largest and push it into high; then, if high became bigger, move high\'s smallest back to low. That is a constant number of heap operations, each O(log n).',
        'median() only reads the two tops, so it is O(1). Memory is O(n): every value is stored once, in one of the two heaps. Compared with a sorted list, the heaps never shift a long run of items in memory; a push or pop moves an item at most about log2(n) levels up or down the tree.',
      ],
    },
    task: {
      statement: [
        'Write a class MedianFinder with add(x) and median().',
        'median() returns the median of everything added so far: the middle value for an odd count, the average of the two middle values (x + y) / 2 for an even count, and None if nothing has been added.',
      ],
      example: 'm = MedianFinder()\nm.add(5);  m.median()   ->  5\nm.add(15); m.median()   ->  10.0\nm.add(1);  m.median()   ->  5\nm.add(3);  m.median()   ->  4.0',
      rules: [
        'Values are ints, possibly negative or repeated.',
        'median() can be called any number of times, between any adds, and must not change the data.',
        'Aim for O(log n) per add and O(1) per median with two heaps (heapq is allowed). Up to 40,000 adds.',
        'Standard library only.',
      ],
    },
    hints: [
      'You never need the whole order of the numbers, only the values on either side of the middle.',
      'Keep the smaller half in a max-heap (store negatives in heapq) and the larger half in a min-heap, with the small half allowed one extra item.',
      'add: heappush(high, -heappushpop(low, -x)); if len(high) > len(low): heappush(low, -heappop(high)). median: -low[0] if low is bigger, else (-low[0] + high[0]) / 2.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Forgetting to negate on the way out of the max-heap, so the median comes back as a negative number.',
        'Balancing the sizes but not the order: pushing x straight into the smaller heap can leave a value in low that is bigger than high[0].',
        'For an even count, returning one of the two middle values instead of their average.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 't-digest for streaming quantiles',
          year: '2019',
          text: 'Exact running medians need every value in memory, which is too much for monitoring systems that see millions of measurements. Ted Dunning and Otmar Ertl\'s paper "Computing Extremely Accurate Quantiles Using t-Digests" describes online algorithms that estimate medians and other quantiles from a small sketch; implementations exist in Apache Arrow, Redis Stack and Facebook\'s Folly.',
          url: 'https://github.com/tdunning/t-digest',
        },
      ],
      tools: ['Python heapq', 'statistics.median for a one-off median of a full list', 't-digest (Redis Stack, Apache Arrow, Folly)'],
      refs: [
        { label: 'Python docs: heapq, heap queue algorithm', url: 'https://docs.python.org/3/library/heapq.html' },
        { label: 'Dunning and Ertl: Computing Extremely Accurate Quantiles Using t-Digests (arXiv 1902.04023)', url: 'https://arxiv.org/abs/1902.04023' },
        { label: 't-digest on GitHub', url: 'https://github.com/tdunning/t-digest' },
      ],
    },
    editorial: [
      'Keep low (a max-heap of negatives) and high (a min-heap). To add x, push -x into low, pop low\'s top and push its value into high, then if high has more items than low, move high\'s smallest back into low. Now low holds the smaller half, plus the middle item when the count is odd. median() returns None when low is empty, -low[0] when low is bigger, and (-low[0] + high[0]) / 2 otherwise.',
      'Each add does at most three pushes and two pops, so it is O(log n); median() is O(1). Space is O(n) for the stored values. A sorted list with bisect.insort gives the same answers but each insert shifts O(n) items, and re-sorting on each median() call is O(n log n) per call.',
    ],
    terms: ['heap', 'mean-median', 'time-complexity'],
  },
  {
    slug: 'dsa-task-scheduler',
    title: 'Schedule CPU tasks with cooldowns',
    domain: 'dsa',
    side: 'ds',
    kind: 'code',
    track: 'Heaps',
    level: 'Medium',
    points: 200,
    minutes: 30,
    live: true,
    summary: 'Find the fewest time slots to run a list of tasks when the same task must wait a cooldown before it runs again.',
    lesson: [
      'The tech team for your college fest runs jobs on one shared build machine: rebuild the website, regenerate the schedule PDF, resend the registration mails. Each job takes one time slot, but the same job cannot run again until a few slots have passed (the mail server rate-limits you, the PDF tool locks a file). Anything else, or an idle slot, can fill the gap.',
      'The order matters. If you run all the mail jobs first, the machine sits idle between them. If you mix jobs well, other work fills the waiting time. The question is the smallest total number of slots, idle ones included.',
      'A greedy rule works: in each window of cooldown + 1 slots, run the distinct jobs that have the most runs left. The job with the most runs left is the one that will force idle time later, so it should never wait when it does not have to. A max-heap of remaining counts gives you those jobs quickly.',
    ],
    hood: {
      text: [
        'Count each task with collections.Counter, then heapify the negated counts so the largest count is on top. Each round pops up to cooldown + 1 different tasks, runs each once (count minus one), and pushes back the ones that still have runs left. A round costs cooldown + 1 slots if work remains afterwards, otherwise only the slots actually used.',
        'There is also a closed form. If the busiest task runs top times and t tasks tie for that count, the busiest tasks alone need (top - 1) * (cooldown + 1) + t slots: top - 1 full windows plus a last partial window holding the tied tasks. If there are so many different tasks that every gap fills up, the answer is just len(tasks). The answer is the larger of the two.',
        'The heap version costs O(T log k) for T tasks of k kinds; the formula is O(T) for counting. Operating-system schedulers face the same shape of question at a larger scale: the Linux CFS scheduler, for example, keeps runnable tasks in a red-black tree ordered by virtual runtime and picks the task that has had the least.',
      ],
    },
    task: {
      statement: [
        'Write least_slots(tasks, cooldown). tasks is a list of task names (strings); each run takes one slot.',
        'Two runs of the same task need at least cooldown slots between them. Return the fewest slots needed to run every task, idle slots included.',
      ],
      example: 'least_slots(["A", "A", "A", "B", "B", "B"], 2)  ->  8    # A B _ A B _ A B\nleast_slots(["A", "A", "A", "B", "B", "B"], 0)  ->  6\nleast_slots(list("AABBCCDDEEFF"), 2)           ->  12   # no idle slot needed',
      rules: [
        'Tasks can run in any order; only runs of the same name must be cooldown slots apart.',
        'An empty list needs 0 slots. A cooldown only matters between two runs of the same task.',
        'Up to 32,000 tasks and a cooldown of up to 100.',
        'Standard library only (heapq and collections are fine).',
      ],
    },
    hints: [
      'Only the counts matter, not the names. Which task is most likely to force the machine to sit idle?',
      'Fill each window of cooldown + 1 slots with the tasks that have the most runs left: a max-heap of counts (negated in heapq) hands them to you.',
      'Or skip the simulation: with top = the largest count and t = how many tasks have it, the answer is max(len(tasks), (top - 1) * (cooldown + 1) + t).',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Ignoring ties for the top count: with A and B both 3 times and cooldown 2, the last window holds A and B, so the answer is 8, not 7.',
        'Forgetting that the formula can undercount: with many kinds of task there is no idle time and the answer is simply len(tasks).',
        'In a simulation, charging a full cooldown + 1 window for the final round even when it runs fewer tasks.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Linux 2.6.23 ships the Completely Fair Scheduler',
          year: '2007',
          text: 'Linux 2.6.23, released on 9 October 2007, replaced the old O(1) scheduler with CFS. CFS keeps runnable tasks in a time-ordered red-black tree keyed by each task\'s virtual runtime and runs the one that has had the least CPU so far; newer kernels are moving to the EEVDF scheduler.',
          url: 'https://kernelnewbies.org/Linux_2_6_23',
        },
        {
          name: 'asyncio and sched keep their timers in a heap',
          year: 'Python 3.12',
          text: 'CPython\'s asyncio event loop pushes every call_later / call_at timer onto a heap (heapq.heappush(self._scheduled, timer) in Lib/asyncio/base_events.py) and pops the earliest when it is due; the sched module does the same with its event queue. The heapq docs note that a heap is a good structure for implementing schedulers.',
          url: 'https://github.com/python/cpython/blob/3.12/Lib/asyncio/base_events.py',
        },
      ],
      tools: ['Python heapq', 'Python sched module', 'asyncio event loop timers', 'Linux CFS scheduler'],
      refs: [
        { label: 'Python docs: heapq (theory section on schedulers)', url: 'https://docs.python.org/3/library/heapq.html' },
        { label: 'Python docs: sched, event scheduler', url: 'https://docs.python.org/3/library/sched.html' },
        { label: 'Linux kernel docs: CFS Scheduler', url: 'https://kernel.org/doc/html/v6.18/scheduler/sched-design-CFS.html' },
      ],
    },
    editorial: [
      'Simulation: heap = negated counts, heapified. While the heap is not empty, pop up to cooldown + 1 tasks, add one to each (one run), push back those still below zero, and add cooldown + 1 to the time if the heap is not empty or else the number of tasks run in this last round. The formula gives the same number: max(len(tasks), (top - 1) * (cooldown + 1) + t) where t tasks share the top count.',
      'Counting is O(T). The simulation does O(T) pops and pushes on a heap of at most k kinds, so O(T log k) time and O(k) space. The formula is O(T) time and O(k) space, and is what you would ship; the heap version is the one that still works when tasks have different lengths or priorities.',
    ],
    terms: ['heap', 'greedy', 'hash-map'],
  },
  {
    slug: 'dsa-heap-from-scratch',
    title: 'Write a binary heap from scratch',
    domain: 'dsa',
    side: 'ds',
    kind: 'code',
    track: 'Heaps',
    level: 'Medium',
    points: 200,
    minutes: 35,
    live: true,
    summary: 'Build a min-heap in a plain list: sift up on push, sift down on pop, and heapify a whole list in O(n).',
    lesson: [
      'At the railway reservation counter or the hostel mess, the "next" person is simply whoever came first. A hospital emergency desk is different: the most urgent case goes next, whenever it arrived. A priority queue is that second kind of line, and a binary heap is the usual way to build one.',
      'You have used heapq. This time you write it: a list where every parent is <= its children, so the smallest item is always at index 0. Push adds at the end and lets the item climb; pop takes the root, moves the last item to the top and lets it sink.',
      'There is also a fast way to turn an existing list into a heap. Pushing n items one by one costs O(n log n), but fixing the tree from the bottom up costs only O(n). That is how heapq.heapify works, and it is a classic interview follow-up.',
    ],
    hood: {
      text: [
        'The tree lives in the list with no pointers: the children of index i are 2i + 1 and 2i + 2, and its parent is (i - 1) // 2. A complete binary tree of n items has height about log2(n), so climbing or sinking takes at most that many swaps.',
        'Sift up (after push): while the item is smaller than its parent, swap them. Sift down (after pop, or while building): look at both children, pick the smaller, and swap if it is smaller than the item; stop when neither child is smaller or there are no children.',
        'Bottom-up heapify calls sift down on every parent from n // 2 - 1 down to 0. Half the items are leaves and do nothing, a quarter sink at most one level, an eighth at most two, and so on; the total work is n/4 * 1 + n/8 * 2 + ... which is less than n swaps, about 2n comparisons. The Python docs for heapq.heapify promise exactly this linear time.',
      ],
    },
    task: {
      statement: [
        'Write a class MinHeap storing its items in self.data, a list with data[i] <= data[2i+1] and data[i] <= data[2i+2].',
        'MinHeap(items=()) builds from an iterable in O(n); push(x); pop() and peek() return the smallest item (pop removes it) and raise IndexError when empty; len(h) is the item count.',
      ],
      example: 'h = MinHeap([9, 4, 7, 1])\nh.peek()          ->  1\nh.push(0)\n[h.pop() for _ in range(len(h))]  ->  [0, 1, 4, 7, 9]',
      rules: [
        'No heapq and no sorting; only < comparisons between items are needed.',
        'Building from n items must use O(n) comparisons (the test counts them on 16,384 items).',
        'Items can be any comparable values: ints, tuples, duplicates.',
        'Standard library only.',
      ],
    },
    hints: [
      'Draw the list [1, 3, 2, 7, 4] as a tree using the 2i + 1 / 2i + 2 rule, and check that every parent is <= its children.',
      'push: append, then swap with the parent while smaller. pop: save data[0], move the last item to index 0, then sink it by swapping with its smaller child.',
      'To build, copy the items into the list and call your sink function on i = n // 2 - 1, n // 2 - 2, ..., 0.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Swapping with the left child by default when sinking: you must swap with the smaller child, or the other child ends up above a bigger value.',
        'Popping from an empty list, or moving the last item to the top when it was the only item (the pop then puts it back).',
        'Building by pushing one at a time: correct, but O(n log n) instead of O(n).',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Python 3.14 adds max-heap functions to heapq',
          year: '2025',
          text: 'Python\'s heapq stores heaps in plain lists with zero-based indexing and the invariant heap[k] <= heap[2k+1] and heap[k] <= heap[2k+2]; heapify works in place in linear time, and Lib/heapq.py has _siftdown and _siftup functions that do the same jobs as the ones you write here. Python 3.14, released on 7 October 2025, added max-heap versions: heapify_max, heappush_max, heappop_max, heapreplace_max and heappushpop_max.',
          url: 'https://docs.python.org/3/library/heapq.html',
        },
      ],
      tools: ['Python heapq', 'java.util.PriorityQueue', 'C++ std::priority_queue'],
      refs: [
        { label: 'Python docs: heapq, heap queue algorithm', url: 'https://docs.python.org/3/library/heapq.html' },
        { label: 'CPython source: Lib/heapq.py', url: 'https://github.com/python/cpython/blob/3.12/Lib/heapq.py' },
        { label: 'What\'s new in Python 3.14 (heapq max-heaps)', url: 'https://docs.python.org/3/whatsnew/3.14.html' },
      ],
    },
    editorial: [
      'Keep self.data. push appends and sifts up: while i > 0 and data[i] < data[(i - 1) // 2], swap and move up. pop raises IndexError on an empty heap, saves data[0], pops the last item, and if the list is not empty puts that item at index 0 and sifts it down (pick the smaller child, swap while it is smaller). The constructor copies the items and sifts down every parent from n // 2 - 1 to 0.',
      'push and pop are O(log n) time, peek and len are O(1), and building is O(n) because most items are near the bottom and barely move. Space is O(n) for the list and O(1) extra.',
    ],
    terms: ['heap', 'binary-tree', 'array', 'time-complexity'],
  },
  {
    slug: 'dsa-merge-sort',
    title: 'Merge sort and counting inversions',
    domain: 'dsa',
    side: 'algo',
    kind: 'code',
    track: 'Searching & sorting',
    level: 'Medium',
    points: 200,
    minutes: 30,
    live: true,
    summary: 'Sort a list with merge sort and, in the same pass, count how many pairs were out of order.',
    lesson: [
      'Two friends each rank the same ten food stalls at the college fest. How different are their lists? A natural measure is the number of pairs of stalls they disagree on: you put stall X above Y, your friend put Y above X. In a list of numbers, such an out-of-order pair is called an inversion.',
      'Checking every pair is O(n^2), which is fine for ten stalls and hopeless for a million rows. Merge sort can count them for free. When it merges two sorted halves and takes an item from the right half, that item is smaller than every item still waiting in the left half, and each of those is one inversion.',
      'So the count is just one addition per merge step: len(left) - i. You also get the sorted list, in O(n log n), with no extra passes.',
    ],
    hood: {
      text: [
        'Merge sort splits the list in half, sorts each half recursively, then merges: two pointers walk the halves and repeatedly append the smaller front item. The recursion is log2(n) levels deep and each level does O(n) work in total, so O(n log n) time; the merged lists need O(n) extra memory.',
        'Every inversion (i, j) is counted exactly once: at the merge where i and j first end up in different halves, i is in the left half, j in the right, and j is taken while i is still waiting. Taking left[i] when left[i] <= right[j] keeps equal items in their original order (a stable sort) and does not count equal values as inversions.',
        'Python\'s own sort is Timsort, a merge sort that first looks for runs that are already in order and merges those. Its notes in the CPython source describe it as an adaptive, stable, natural mergesort that can need as few as n - 1 comparisons on data that is already sorted.',
      ],
    },
    task: {
      statement: [
        'Write sort_and_count(nums). nums is a list of numbers.',
        'Return a tuple (sorted_list, inversions): a new ascending list and the number of index pairs i < j with nums[i] > nums[j].',
      ],
      example: 'sort_and_count([2, 4, 1, 3, 5])  ->  ([1, 2, 3, 4, 5], 3)   # (2,1) (4,1) (4,3)\nsort_and_count([5, 4, 3, 2, 1])  ->  ([1, 2, 3, 4, 5], 10)\nsort_and_count([3, 1, 3, 1])     ->  ([1, 1, 3, 3], 3)      # equal values are not inversions',
      rules: [
        'Do not change the list you are given.',
        'No sorted() or list.sort(): write the merge yourself.',
        'Up to 30,000 numbers, so O(n^2) pair checks are too slow.',
        'Standard library only.',
      ],
    },
    hints: [
      'If both halves are already sorted, what do you know when the next item you take comes from the right half?',
      'In the merge, when right[j] < left[i], all of left[i:], len(left) - i items, are bigger than right[j].',
      'Return (merged, a + b + count) where a and b come from the recursive calls and count is the sum of len(left) - i over every right-side take. Use <= so equal items come from the left first.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Adding 1 instead of len(left) - i when a right item is taken: it undercounts whenever more than one left item is waiting.',
        'Using < instead of <= when comparing left[i] with right[j]: equal values get counted as inversions and the sort stops being stable.',
        'Forgetting the inversions from the recursive calls and returning only the ones found in the top-level merge.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Knight\'s algorithm for Kendall\'s tau',
          year: '1966',
          text: 'Kendall\'s rank correlation compares two rankings by counting the pairs they disagree on, which is an inversion count. W. R. Knight published a merge sort based O(n log n) method in the Journal of the American Statistical Association in 1966; SciPy\'s scipy.stats.weightedtau documents its mergesort-based algorithm as a weighted extension of Knight\'s.',
          url: 'https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.weightedtau.html',
        },
        {
          name: 'Timsort becomes Python\'s sort',
          year: '2002',
          text: 'Tim Peters wrote Timsort for Python in 2002, a hybrid of merge sort and insertion sort. Java SE 7 adopted it for sorting arrays of objects. In 2015 researchers using formal verification found that its run-stack invariant was only checked for the top runs, which could overflow the stack on some inputs; the bug was fixed in Python, Java and Android.',
          url: 'https://en.wikipedia.org/wiki/Timsort',
        },
      ],
      tools: ['Python sorted() and list.sort() (Timsort)', 'scipy.stats.kendalltau and weightedtau', 'heapq.merge for merging already-sorted streams'],
      refs: [
        { label: 'CPython source: Objects/listsort.txt (Timsort notes)', url: 'https://github.com/python/cpython/blob/3.12/Objects/listsort.txt' },
        { label: 'SciPy docs: scipy.stats.weightedtau', url: 'https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.weightedtau.html' },
        { label: 'Wikipedia: Timsort', url: 'https://en.wikipedia.org/wiki/Timsort' },
      ],
    },
    editorial: [
      'Recursively: a list of length 0 or 1 is sorted with 0 inversions. Otherwise split at mid, get (left, a) and (right, b) from the two halves, and merge with pointers i and j. Take left[i] when left[i] <= right[j]; otherwise take right[j] and add len(left) - i to the count. Append what is left over and return (merged, a + b + count).',
      'Time O(n log n): log2(n) levels, O(n) merging per level. Space O(n) for the merged lists plus O(log n) recursion depth. The slicing nums[:mid] copies, which is fine here; an in-place version passes index ranges and one shared buffer instead.',
    ],
    terms: ['merge-sort', 'divide-and-conquer', 'recursion', 'sorting'],
  },
  {
    slug: 'dsa-quickselect',
    title: 'Find the median fast with quickselect',
    domain: 'dsa',
    side: 'algo',
    kind: 'code',
    track: 'Searching & sorting',
    level: 'Medium',
    points: 200,
    minutes: 30,
    live: true,
    summary: 'Find the k-th smallest value without sorting, by partitioning around a random pivot and keeping only one side.',
    lesson: [
      'Your department wants the median score from an internal coding contest with tens of thousands of entries, and maybe the 90th percentile too. Sorting everything works, but it does far more than asked: it puts every single score in order when you only need the one that lands in position k.',
      'Quickselect is quicksort that only recurses into one side. Pick a pivot, split the values into "less than", "equal to" and "greater than", and look at the sizes. If k falls among the smaller values, search there; if it falls among the equal ones, the pivot is the answer; otherwise search the larger values with k reduced.',
      'Each step throws away a big chunk of the list on average, so the expected total work is n + n/2 + n/4 + ... = O(n), not O(n log n). The catch is the pivot: always taking the first item turns a sorted list into the worst case.',
    ],
    hood: {
      text: [
        'With a random pivot, the expected size of the side you keep is about 3/4 of the list, so the work shrinks geometrically and adds up to a small multiple of n. A pivot that is always the smallest value removes only one item per step and gives O(n^2); a random pivot makes that vanishingly unlikely on any fixed input.',
        'Duplicates need a three-way split. With only "less" and "greater or equal", a list of 50,000 equal values never gets smaller. Counting the values equal to the pivot and answering when k lands among them handles that in one step.',
        'Libraries go further. NumPy\'s np.partition places the k-th value at index k with smaller values before it and larger after, using kind="introselect", which its docs list with an O(n) worst case. C++\'s std::nth_element does the same job with O(n) comparisons on average, and cppreference notes the algorithm used is typically introselect.',
      ],
    },
    task: {
      statement: [
        'Write kth_smallest(nums, k). nums is a list of numbers and k is 1-based: k = 1 is the minimum, k = len(nums) the maximum.',
        'Return the k-th smallest value. Raise ValueError if k is outside 1..len(nums).',
      ],
      example: 'kth_smallest([71, 45, 88, 62, 95, 50, 77], 4)  ->  71   # the median\nkth_smallest([3, 1, 3, 3, 2, 3], 2)             ->  2\nkth_smallest([7] * 50000, 25000)                ->  7',
      rules: [
        'Do not change nums.',
        'No sorted(), list.sort(), heapq or statistics: partition yourself.',
        'Expected O(n) time on any input, including sorted lists and lists of equal values. Up to 150,000 numbers.',
        'Standard library only (random is fine for the pivot).',
      ],
    },
    hints: [
      'After splitting around a pivot, you can tell which part holds the k-th smallest just from the sizes of the parts.',
      'Make three lists: lows (< pivot), the count of values equal to the pivot, and highs (> pivot). Pick the pivot at random.',
      'Loop: if k <= len(lows), continue in lows; elif k <= len(lows) + equal, return the pivot; else k -= len(lows) + equal and continue in highs.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Dropping copies of the pivot: with lows and highs only, repeated values vanish and the counts no longer add up.',
        'Always choosing nums[0] as the pivot: a sorted list then removes one item per step, O(n^2) time and deep recursion.',
        'Mixing up 0-based and 1-based k: kth_smallest(nums, 1) is the minimum.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Hoare\'s Algorithm 65, "Find"',
          year: '1961',
          text: 'Tony Hoare published Partition, Quicksort and Find as Algorithms 63, 64 and 65 in Communications of the ACM, volume 4, July 1961. Find is the selection algorithm now called quickselect.',
          url: 'https://www.cs.ox.ac.uk/publications/publication8194-abstract.html',
        },
        {
          name: 'Introselect',
          year: '1997',
          text: 'David Musser\'s paper "Introspective Sorting and Selection Algorithms" introduced introselect: start with quickselect and switch to a guaranteed method if it recurses too long without progress. NumPy\'s partition uses kind="introselect" by default.',
          url: 'https://en.wikipedia.org/wiki/Introselect',
        },
      ],
      tools: ['numpy.partition and numpy.argpartition', 'C++ std::nth_element', 'heapq.nsmallest for a small k'],
      refs: [
        { label: 'NumPy docs: numpy.partition', url: 'https://numpy.org/doc/2.2/reference/generated/numpy.partition.html' },
        { label: 'cppreference: std::nth_element', url: 'https://en.cppreference.com/w/cpp/algorithm/nth_element' },
        { label: 'Oxford CS: Hoare, Algorithms 63, 64 and 65 (CACM 1961)', url: 'https://www.cs.ox.ac.uk/publications/publication8194-abstract.html' },
      ],
    },
    editorial: [
      'Check 1 <= k <= len(nums). Then loop on items = nums: pick a random pivot, build lows = [x < pivot] and count equal = number of x == pivot. If k <= len(lows), set items = lows. If k <= len(lows) + equal, return the pivot. Otherwise subtract len(lows) + equal from k and set items = [x > pivot]. Building new lists never touches the caller\'s list.',
      'Expected time O(n): each round is linear in the current size and the size shrinks by a constant factor on average. Worst case O(n^2) with very bad luck. Extra space O(n) for the new lists; an in-place version (Lomuto or Hoare partition on a copy) brings that down to O(1) beyond the copy.',
    ],
    terms: ['quicksort', 'divide-and-conquer', 'mean-median', 'time-complexity'],
  },
  {
    slug: 'dsa-search-rotated',
    title: 'Search a rotated sorted array',
    domain: 'dsa',
    side: 'algo',
    kind: 'code',
    track: 'Searching & sorting',
    level: 'Medium',
    points: 200,
    minutes: 25,
    live: true,
    summary: 'Binary search a sorted list that was rotated at an unknown point, in O(log n) reads.',
    lesson: [
      'A BMTC route display lists stop numbers in order, but it starts from wherever the bus currently is: 40, 50, 60, 10, 20, 30. The numbers are sorted, just rotated. You want to find stop 20 on a list with a million entries, without reading them all.',
      'Plain binary search breaks: it looks at the middle, sees 10 < 20, and jumps right, which is wrong whenever the rotation point sits in the way. Scanning the list works but costs O(n), and the whole point of a sorted list is that you should not need that.',
      'The key fact: if you cut a rotated sorted list in the middle, at least one of the two halves is fully sorted, and you can tell which by comparing its ends. In the sorted half, a simple range check tells you whether the target can be there. If yes, go there; if not, go to the other half.',
    ],
    hood: {
      text: [
        'At each step compare nums[lo] with nums[mid]. If nums[lo] <= nums[mid], the left half lo..mid has no break in it, so target is there exactly when nums[lo] <= target < nums[mid]. Otherwise the right half mid..hi is sorted, and target is there exactly when nums[mid] < target <= nums[hi]. Every step halves the range: about 20 steps for a million items, each reading two or three values.',
        'The rule needs distinct values. With repeats, [1, 1, 1, 2, 1] gives nums[lo] == nums[mid] == nums[hi] and you cannot tell which half is sorted; the best you can do is shrink by one, and the worst case becomes O(n).',
        'In Python, (lo + hi) // 2 is always safe because ints never overflow. In Java or C with 32-bit ints, lo + hi can overflow on huge arrays; that is the bug Joshua Bloch wrote about in 2006, and lo + (hi - lo) / 2 avoids it.',
      ],
    },
    task: {
      statement: [
        'Write search_rotated(nums, target). nums is a list of distinct ints, sorted ascending and then rotated by an unknown amount (possibly 0).',
        'Return the index of target in nums, or -1 if it is not there.',
      ],
      example: 'search_rotated([40, 50, 60, 10, 20, 30], 20)  ->  4\nsearch_rotated([40, 50, 60, 10, 20, 30], 35)  ->  -1\nsearch_rotated([10, 20, 30], 30)              ->  2',
      rules: [
        'All values are distinct. The list may be empty.',
        'O(log n) reads: the test uses a list of about a million items and stops after 200 item reads. No scanning, no nums.index, no min(nums).',
        'Standard library only.',
      ],
    },
    hints: [
      'Cut the list in the middle. Is one of the two halves guaranteed to be in sorted order?',
      'If nums[lo] <= nums[mid], the left half is sorted; otherwise the right half is. Check whether the target falls inside the sorted half\'s range.',
      'Left sorted: if nums[lo] <= target < nums[mid], hi = mid - 1, else lo = mid + 1. Right sorted: if nums[mid] < target <= nums[hi], lo = mid + 1, else hi = mid - 1.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Using < instead of <= in nums[lo] <= nums[mid]: when lo == mid the one-item left half is sorted, and getting this wrong breaks two-item lists.',
        'Leaving out an end of the range check, such as nums[lo] < target instead of <=, so the target at nums[lo] or nums[hi] is never found.',
        'Finding the rotation point with min(nums) or a scan first: correct, but O(n).',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Nearly all binary searches are broken',
          year: '2006',
          text: 'Joshua Bloch wrote on the Google Research blog that the binary search he had written for java.util.Arrays, and the one in Jon Bentley\'s Programming Pearls, computed mid = (low + high) / 2, which overflows for arrays of about 2^30 elements or more. The bug had waited about nine years before it broke someone\'s program; the fixes he gave were low + ((high - low) / 2) or (low + high) >>> 1.',
          url: 'https://research.google/blog/extra-extra-read-all-about-it-nearly-all-binary-searches-and-mergesorts-are-broken/',
        },
      ],
      tools: ['Python bisect module', 'java.util.Arrays.binarySearch', 'C++ std::lower_bound', 'git bisect'],
      refs: [
        { label: 'Google Research blog: Nearly All Binary Searches and Mergesorts are Broken', url: 'https://research.google/blog/extra-extra-read-all-about-it-nearly-all-binary-searches-and-mergesorts-are-broken/' },
        { label: 'Python docs: bisect, array bisection algorithm', url: 'https://docs.python.org/3/library/bisect.html' },
      ],
    },
    editorial: [
      'Keep lo = 0 and hi = len(nums) - 1. While lo <= hi: mid = (lo + hi) // 2; return mid if nums[mid] == target. If nums[lo] <= nums[mid], the left half is sorted: go left when nums[lo] <= target < nums[mid], else go right. Otherwise the right half is sorted: go right when nums[mid] < target <= nums[hi], else go left. Return -1 when the range is empty.',
      'Each step halves the range, so O(log n) time with a constant number of reads per step, and O(1) extra space. A two-pass version (binary search for the smallest value, then ordinary binary search on the right part) is also O(log n) and some people find it easier to get right.',
    ],
    terms: ['binary-search', 'array', 'time-complexity'],
  },
  {
    slug: 'dsa-first-last-position',
    title: 'First and last position of a value',
    domain: 'dsa',
    side: 'algo',
    kind: 'code',
    track: 'Searching & sorting',
    level: 'Medium',
    points: 200,
    minutes: 20,
    live: true,
    summary: 'Find where a repeated value starts and ends in a sorted list with two binary searches, never walking the run.',
    lesson: [
      'Your UPI app stores a month of transactions sorted by date, a few thousand of them, and the date filter needs every payment made on the 14th. Since the list is sorted, all of those sit next to each other. The question is where that block starts and where it ends.',
      'The tempting fix is to binary search for any transaction on the 14th and then walk left and right until the date changes. That is fast when a day has three payments and slow when a "day" has a million records, as on a log server. The walk is O(n) in the worst case.',
      'Instead, do two binary searches that never stop early. One finds the first index whose value is >= target; the other finds the first index whose value is > target. The block is everything between them. Each search takes O(log n) reads, however long the block is.',
    ],
    hood: {
      text: [
        'A lower-bound search keeps the range [lo, hi) with the invariant: everything before lo is < target, everything from hi on is >= target. While lo < hi, look at mid: if nums[mid] < target, lo = mid + 1, else hi = mid. When they meet, lo is the first index with nums[lo] >= target, or len(nums) if there is none.',
        'This is exactly what Python\'s bisect.bisect_left returns; bisect.bisect_right gives the first index with a value > target. So first = bisect_left(nums, t), and last = bisect_right(nums, t) - 1, after checking that nums[first] == t. For ints, the first value > t is also the first value >= t + 1, so one lower-bound function is enough.',
        'Both searches read about log2(n) + 1 items: 21 for a million. The walking version reads every copy of the value. Half-open ranges [lo, hi) are worth getting used to: an empty range is lo == hi, the size is hi - lo, and off-by-one bugs get rarer.',
      ],
    },
    task: {
      statement: [
        'Write search_range(nums, target). nums is a list of ints sorted ascending, possibly with repeats.',
        'Return [first, last], the first and last index where target appears, or [-1, -1] if it does not appear.',
      ],
      example: 'search_range([3, 5, 7, 7, 7, 8, 10], 7)   ->  [2, 4]\nsearch_range([3, 5, 7, 7, 7, 8, 10], 6)   ->  [-1, -1]\nsearch_range([2, 2, 2, 2], 2)             ->  [0, 3]',
      rules: [
        'Write the binary searches yourself: no bisect module.',
        'O(log n) reads even when the value fills almost the whole list (the test stops after 150 reads on a list of a million).',
        'The list may be empty.',
        'Standard library only.',
      ],
    },
    hints: [
      'Finding "some 7" and then walking is the slow part. Can a binary search find the leftmost 7 directly?',
      'Write lower_bound(nums, t): with lo, hi = 0, len(nums), move lo = mid + 1 when nums[mid] < t, else hi = mid. It returns the first index with a value >= t.',
      'first = lower_bound(nums, target); if first == len(nums) or nums[first] != target return [-1, -1]; last = lower_bound(nums, target + 1) - 1.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Returning as soon as nums[mid] == target: that finds a copy, not the first or last one.',
        'Reading nums[first] without checking first < len(nums) first, which crashes when target is bigger than every value.',
        'Mixing closed [lo, hi] and half-open [lo, hi) ranges in one loop, which gives infinite loops or skipped items.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Python\'s bisect module adds key=',
          year: '2021',
          text: 'bisect_left returns the insertion point before any equal entries and bisect_right the one after them, which is exactly the first index and one past the last index of a value. Python 3.10, released in 2021, added a key parameter so the same functions can search sorted records, such as transactions sorted by date.',
          url: 'https://docs.python.org/3/library/bisect.html',
        },
      ],
      tools: ['bisect.bisect_left and bisect.bisect_right', 'C++ std::equal_range', 'numpy.searchsorted with side="left" and side="right"'],
      refs: [
        { label: 'Python docs: bisect, array bisection algorithm', url: 'https://docs.python.org/3/library/bisect.html' },
        { label: 'Google Research blog: Nearly All Binary Searches and Mergesorts are Broken (2006)', url: 'https://research.google/blog/extra-extra-read-all-about-it-nearly-all-binary-searches-and-mergesorts-are-broken/' },
      ],
    },
    editorial: [
      'Write lower_bound(nums, t) on the half-open range [0, len(nums)): while lo < hi, mid = (lo + hi) // 2, then lo = mid + 1 if nums[mid] < t else hi = mid; return lo. first = lower_bound(nums, target); if it is past the end or nums[first] != target, return [-1, -1]. Otherwise last = lower_bound(nums, target + 1) - 1.',
      'Two binary searches: O(log n) time and O(1) space, independent of how many copies there are. The find-then-walk version is O(log n + c) for c copies, which is O(n) when one value fills the list.',
    ],
    terms: ['binary-search', 'array', 'two-pointers'],
  },
  {
    slug: 'dsa-integer-sqrt',
    title: 'Integer square root by binary search',
    domain: 'dsa',
    side: 'algo',
    kind: 'code',
    track: 'Searching & sorting',
    level: 'Easy',
    points: 100,
    minutes: 15,
    live: true,
    summary: 'Find the floor of the square root of a huge integer exactly, with binary search and integer arithmetic only.',
    lesson: [
      'You are laying out chairs for a seminar in the college auditorium and want the biggest square block that fits n chairs: the largest r with r * r <= n. For n = 50 that is 7, since 7 * 7 = 49 and 8 * 8 = 64. That number is the integer square root.',
      'int(n ** 0.5) looks right and works for small numbers. But a Python float carries only 53 bits of precision, about 16 significant digits. For a 40-digit number the float cannot even represent n exactly, and the answer can be off by a lot. Cryptography and number theory code works with numbers far bigger than that.',
      'Binary search fixes it with integers only. The answer r is somewhere between 0 and n, and the test "is mid * mid <= n?" is true for every value up to r and false after it. That yes-then-no shape is all binary search needs.',
    ],
    hood: {
      text: [
        'Keep lo and hi with lo * lo <= n < hi * hi. Start with lo = 0 and grow hi by doubling until hi * hi > n. Then halve: mid = (lo + hi) // 2, and move lo or hi to mid depending on mid * mid <= n. When hi = lo + 1, lo is the answer.',
        'For a d-digit n the answer has about d/2 digits, so the search takes about 1.7 * d steps (log2 of 10^(d/2)), and each step multiplies two big ints. That is fast for any n you will meet here.',
        'Python has had math.isqrt since 3.8; its docs define it as the greatest a with a squared <= n. CPython does not binary search: the comments in Modules/mathmodule.c describe an adaptive-precision, pure-integer version of Newton\'s iteration, which doubles the number of correct bits per step.',
      ],
    },
    task: {
      statement: [
        'Write int_sqrt(n) for an int n >= 0.',
        'Return the largest int r with r * r <= n. Raise ValueError for a negative n.',
      ],
      example: 'int_sqrt(50)         ->  7\nint_sqrt(16)         ->  4\nint_sqrt(10**40)     ->  100000000000000000000\nint_sqrt(-1)         ->  ValueError',
      rules: [
        'Integers only: no math.isqrt, math.sqrt, decimal, pow() or ** 0.5 (the test checks your code for these).',
        'n can have 50 digits, where floats give wrong answers.',
        'Use binary search; counting up from 0 never finishes for big n.',
        'Standard library only.',
      ],
    },
    hints: [
      'For which values of r is r * r <= n true, and for which is it false? Is there a single switch point?',
      'Binary search for the last r where r * r <= n. Find a starting hi by doubling until hi * hi > n.',
      'lo, hi = 0, 1; while hi * hi <= n: hi *= 2. Then while hi - lo > 1: mid = (lo + hi) // 2; lo = mid if mid * mid <= n else hi = mid. Return lo.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Using int(n ** 0.5) or round(math.sqrt(n)): floats lose precision beyond about 16 digits, so big inputs get wrong answers.',
        'Off-by-one at the end: returning hi, or mid from the last step, instead of the last value whose square fits.',
        'In languages with fixed-size ints, mid * mid can overflow; there you compare mid <= n // mid instead.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'math.isqrt arrives in Python 3.8',
          year: '2019',
          text: 'Python 3.8 added math.isqrt, documented as the floor of the exact square root of n. Its C implementation uses an adaptive-precision integer Newton iteration, and the source comments link to a Lean proof of the algorithm.',
          url: 'https://docs.python.org/3/library/math.html#math.isqrt',
        },
      ],
      tools: ['math.isqrt', 'gmpy2.isqrt', 'Python big ints (arbitrary precision)'],
      refs: [
        { label: 'Python docs: math.isqrt', url: 'https://docs.python.org/3/library/math.html#math.isqrt' },
        { label: 'CPython source: Modules/mathmodule.c (isqrt notes)', url: 'https://github.com/python/cpython/blob/3.12/Modules/mathmodule.c' },
      ],
    },
    editorial: [
      'Raise ValueError if n < 0. Set lo, hi = 0, 1 and double hi while hi * hi <= n, so lo * lo <= n < hi * hi. Then binary search: mid = (lo + hi) // 2; if mid * mid <= n, lo = mid, else hi = mid; stop when hi - lo == 1 and return lo.',
      'O(log n) steps, each one big-int multiplication, so about O(d) multiplications for a d-digit n; O(1) extra space apart from the ints themselves. Newton\'s method converges much faster (quadratically) and is what real libraries use.',
    ],
    terms: ['binary-search', 'algorithm', 'time-complexity'],
  },
  {
    slug: 'dsa-min-speed',
    title: 'Minimum speed to finish on time (binary search the answer)',
    domain: 'dsa',
    side: 'algo',
    kind: 'code',
    track: 'Searching & sorting',
    level: 'Medium',
    points: 200,
    minutes: 30,
    live: true,
    summary: 'Find the slowest pace that still finishes every practice set in time, by binary searching over the pace itself.',
    lesson: [
      'Placement season starts in a few days and you have several practice sets of different sizes: 3 problems, 6, 7, 11. You have 8 study hours. In each hour you work on one set and solve up to k problems; if a set runs out partway through the hour you take a break instead of starting the next one. What is the slowest pace k that still gets everything done?',
      'You could try k = 1, 2, 3, ... until the plan fits. That works, but with sets of a billion problems you would try a billion speeds. Notice something about the question though: if pace k finishes in time, any faster pace does too. The answers look like no, no, no, yes, yes, yes.',
      'Whenever the yes/no answer flips only once like that, you can binary search on the answer itself, not on a list. Each guess costs one pass over the sets to add up the hours, and about 30 guesses cover every pace up to a billion.',
    ],
    hood: {
      text: [
        'For a pace k, set p takes ceil(p / k) hours, and the total is the sum over all sets. In integers, ceil(p / k) is (p + k - 1) // k, or -(-p // k); no floats are needed. The total can only go down as k goes up, which is the monotone property binary search needs.',
        'The search range is 1 to max(sets): at pace max(sets) every set takes exactly one hour, which is the best possible, so if that does not fit (more sets than hours) nothing will. Search for the first k where hours_at(k) <= hours, with lo = 1, hi = max(sets), moving hi = k on a yes and lo = k + 1 on a no.',
        'The cost is O(n log M) for n sets and a largest set of M: about 30 passes for M = 10^9. This "binary search the answer" pattern shows up whenever you can check a guess more easily than compute the answer directly: the smallest ship capacity for a delivery schedule, the largest minimum gap between placed items, or git bisect, which finds the first bad commit by testing good/bad on a history.',
      ],
    },
    task: {
      statement: [
        'Write min_speed(sets, hours). sets is a non-empty list of positive ints (problems per set), hours is a positive int.',
        'Return the smallest int k >= 1 such that sum(ceil(p / k) for p in sets) <= hours, or -1 if hours < len(sets).',
      ],
      example: 'min_speed([3, 6, 7, 11], 8)         ->  4    # 1 + 2 + 2 + 3 = 8 hours\nmin_speed([30, 11, 23, 4, 20], 5)    ->  30\nmin_speed([30, 11, 23, 4, 20], 6)    ->  23\nmin_speed([5, 5], 1)                 ->  -1',
      rules: [
        'Set sizes go up to 10^9 and there can be 20,000 sets.',
        'Binary search on k: the test counts list reads and stops after about 45 passes over the sets.',
        'Use integer arithmetic for the ceiling; floats can round wrongly on big numbers.',
        'Standard library only.',
      ],
    },
    hints: [
      'If pace k is fast enough, is pace k + 1 also fast enough? What does that say about the list of yes/no answers?',
      'Write hours_at(k) = sum((p + k - 1) // k for p in sets), then binary search k between 1 and max(sets) for the first yes.',
      'Return -1 if hours < len(sets). lo, hi = 1, max(sets); while lo < hi: k = (lo + hi) // 2; if hours_at(k) <= hours: hi = k else: lo = k + 1. Return lo.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Using p // k instead of a ceiling: a set of 7 at pace 3 takes 3 hours, not 2, so the answer comes out too small.',
        'Searching up from 1 one pace at a time: correct, but up to a billion passes.',
        'Getting the boundary wrong: with "while lo <= hi" and "hi = k - 1" you must remember the last yes, or you return a pace that is one too slow.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Fighting regressions with git bisect',
          year: '2009',
          text: 'The git-bisect-lk2009 paper, written for Linux-Kongress, describes how kernel developers find the commit that broke something by binary searching over history with a good/bad test, the same monotone yes/no idea. It quotes Ingo Molnar: in the best case he gets a roughly 15-step kernel bisection done in 20 to 30 minutes, with a fully automated script based on git bisect run.',
          url: 'https://git-scm.com/docs/git-bisect-lk2009',
        },
      ],
      tools: ['git bisect run', 'bisect.bisect_left with key= on a range', 'Python big ints for exact ceilings'],
      refs: [
        { label: 'Git docs: git-bisect', url: 'https://git-scm.com/docs/git-bisect' },
        { label: 'Git docs: Fighting regressions with git bisect (lk2009)', url: 'https://git-scm.com/docs/git-bisect-lk2009' },
        { label: 'Python docs: bisect, array bisection algorithm', url: 'https://docs.python.org/3/library/bisect.html' },
      ],
    },
    editorial: [
      'If hours < len(sets), return -1. Define hours_at(k) as the sum of (p + k - 1) // k. Binary search for the first k in [1, max(sets)] with hours_at(k) <= hours: while lo < hi, test the middle, set hi = k on a yes and lo = k + 1 on a no. Return lo.',
      'Each check is O(n) and the search makes O(log M) checks, so O(n log M) time for the largest set M, and O(1) extra space. Trying every pace from 1 is O(n * M), which is hopeless when M is a billion.',
    ],
    terms: ['binary-search', 'algorithm', 'time-complexity'],
  },
] satisfies Challenge[]
