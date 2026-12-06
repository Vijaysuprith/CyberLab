// Data Structures & Algorithms challenges. Code lives in ./<slug>/starter.py, tests.py and solution.py.
import type { Challenge } from './challenges'

export const DSA_CHALLENGES: Challenge[] = [
  {
    slug: 'dsa-two-sum',
    title: 'Spend a gift card exactly (Two Sum)',
    domain: 'dsa',
    side: 'ds',
    kind: 'code',
    track: 'Arrays & hashing',
    level: 'Easy',
    points: 100,
    minutes: 15,
    live: true,
    visual: 'two-sum-hash',
    summary: 'Find the two items whose prices add up to exactly the gift card value, in one pass with a dictionary.',
    lesson: [
      'You won a 1,000 rupee gift card at the college fest and want two items that use it up exactly. The obvious way is to try every pair: item 1 with item 2, item 1 with item 3, and so on. With n items that is about n x n / 2 pairs, so 10,000 items means some 50 million checks.',
      'Flip the question around. When you look at an item that costs 700, you already know its partner must cost 300. If you have written down every price you have seen so far, you only need to ask "have I seen 300?". A dictionary answers that in roughly constant time.',
      'This trade, spending a little memory to avoid repeated searching, is the single most common trick in interview questions and in real code: caches, de-duplication and joins all use it.',
    ],
    hood: {
      text: [
        'A Python dict is a hash table. hash(key) turns the key into a large integer, and a few bits of that number pick a slot in an internal array. Looking up a key means hashing it and checking that slot, not scanning every entry, so "in" and [] take O(1) time on average.',
        'Two different keys can land in the same slot (a collision). CPython uses open addressing: it probes a sequence of other slots until it finds the key or an empty slot. It grows the table when it gets about two-thirds full, so probe chains stay short.',
        'Only hashable (immutable) values such as ints, strings and tuples can be keys, because a key whose hash changed after insertion would be lost in the wrong slot.',
      ],
    },
    task: {
      statement: [
        'Write two_sum(prices, budget). prices is a list of integers; budget is an integer.',
        'Return [i, j] with i < j such that prices[i] + prices[j] == budget.',
      ],
      example: 'two_sum([250, 700, 1100, 300], 1000)  ->  [1, 3]     # 700 + 300\ntwo_sum([3, 2, 4], 6)                 ->  [1, 2]     # not [0, 0]: one item, used once',
      rules: [
        'Exactly one valid pair exists in every test.',
        'You may not use the same position twice, but two positions can hold equal prices.',
        'Prices can be negative or zero; lists have up to a few thousand items.',
        'Standard library only.',
      ],
    },
    hints: [
      'For each price, you know exactly which other price would complete the budget.',
      'Walk through the list once. Keep a dict from price to the index where you saw it, and check it before adding the current item.',
      'need = budget - price; if need in seen: return [seen[need], j]; otherwise seen[price] = j.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Storing the current item before checking, so a price of 3 with budget 6 pairs with itself and returns [0, 0].',
        'Building the whole dict first with {price: index}: equal prices overwrite each other, so [500, 500] loses index 0 unless you are careful.',
        'Sorting first and using two pointers works, but sorting shuffles the positions, so you must remember the original indices.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Hash flooding attacks',
          year: '2011',
          text: 'Researchers showed at the 28C3 conference that many web frameworks could be frozen by sending form fields whose names all collide in the hash table, turning O(1) lookups into O(n). Python responded with hash randomisation, and since Python 3.4 hashes strings with SipHash (PEP 456).',
          url: 'https://peps.python.org/pep-0456/',
        },
      ],
      tools: ['Python dict and set', 'collections.Counter', 'Redis (an in-memory hash table server)', 'Hash joins in PostgreSQL and other databases'],
      refs: [
        { label: 'Python docs: dictionaries', url: 'https://docs.python.org/3/tutorial/datastructures.html#dictionaries' },
        { label: 'Python docs: time complexity of built-ins', url: 'https://wiki.python.org/moin/TimeComplexity' },
        { label: 'PEP 456: secure and interchangeable hash algorithm', url: 'https://peps.python.org/pep-0456/' },
      ],
    },
    editorial: [
      'One pass with a dict from price to index. For each position j, compute need = budget - prices[j]. If need is already in the dict, the answer is [seen[need], j]; the stored index is always smaller, so the order is right automatically. Otherwise record prices[j].',
      'Time O(n) on average, space O(n) for the dict. The nested-loop version is O(n^2) time and O(1) space: fine for 50 items, hopeless for a million.',
    ],
  },
  {
    slug: 'dsa-valid-brackets',
    title: 'Build a bracket checker for a linter',
    domain: 'dsa',
    side: 'ds',
    kind: 'code',
    track: 'Stacks & queues',
    level: 'Easy',
    points: 100,
    minutes: 15,
    live: true,
    visual: 'stack-brackets',
    summary: 'Check that every (, [ and { in a config file or code snippet is closed in the right order, using a stack.',
    lesson: [
      'Every code editor underlines a missing bracket the moment you type it, and every JSON or YAML parser refuses a file with a stray }. Underneath, they all answer the same question: does every opener have a matching closer, in the right order?',
      'Counting is not enough. "([)]" has one of each, yet the ( is closed by a ]. What matters is that the most recently opened bracket must be the first one closed: last in, first out. That is exactly what a stack does.',
      'Push each opener. When a closer arrives, it must match the opener on top of the stack, which you pop. At the end, the stack must be empty. Stacks also power undo buttons, the browser back button and the function call stack in every program you run.',
    ],
    hood: {
      text: [
        'A Python list makes a good stack. It is a dynamic array of pointers: append() writes into the next free slot and pop() removes the last one, both O(1) amortised. When the array fills up, CPython allocates a slightly larger one and copies the pointers, which happens rarely enough that the average cost stays constant.',
        'Never use pop(0) or insert(0, x) on a list as a stack: they shift every other element and cost O(n). For a queue, use collections.deque.',
        'A dict from closer to opener, {")": "(", "]": "[", "}": "{"}, turns three if-statements into one lookup.',
      ],
    },
    task: {
      statement: [
        'Write is_balanced(text). Return True if every (, [ and { is closed by the matching ), ] or }, with correct nesting.',
        'Every other character (letters, digits, quotes, spaces) is ignored.',
      ],
      example: 'is_balanced("{[()]}")                         ->  True\nis_balanced("([)]")                           ->  False\nis_balanced(\'cfg = {"ports": [22, 80]}\')    ->  True',
      rules: [
        'Return a real bool (True or False).',
        'An empty string is balanced.',
        'Inputs can be up to about 100,000 characters, nested deeply, so avoid recursion.',
        'You do not need to handle brackets inside quoted strings specially.',
        'Standard library only.',
      ],
    },
    hints: [
      'The bracket you must close next is always the one you opened most recently.',
      'Keep a list as a stack. Push openers; on a closer, check the top of the stack.',
      'On a closer: if the stack is empty or stack.pop() is not the matching opener, return False. After the loop, return not stack.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Counting each bracket type, which accepts "([)]" and ")(".',
        'Calling stack.pop() on an empty list when the text starts with a closer: it raises IndexError instead of returning False.',
        'Forgetting the final check, so "((" is reported as balanced.',
        'Solving it with repeated text.replace("()", ""), which works but is O(n^2) on deeply nested input.',
      ],
    },
    industry: {
      incidents: [],
      tools: ['Python\'s own parser (it reports unclosed brackets)', 'ESLint / Ruff / flake8', 'json.loads and YAML parsers', 'Bracket pair colouring in VS Code'],
      refs: [
        { label: 'Python docs: using lists as stacks', url: 'https://docs.python.org/3/tutorial/datastructures.html#using-lists-as-stacks' },
        { label: 'Python docs: collections.deque', url: 'https://docs.python.org/3/library/collections.html#collections.deque' },
      ],
    },
    editorial: [
      'Scan once. Push every opener onto a list. For every closer, the stack must be non-empty and its popped top must be the matching opener; otherwise return False. Ignore all other characters. At the end, return True only if the stack is empty.',
      'Time O(n), space O(n) in the worst case (all openers). Counting is O(n) too but wrong; repeatedly deleting "()" pairs is correct but O(n^2).',
    ],
  },
  {
    slug: 'dsa-binary-search',
    title: 'Find the first match with binary search',
    domain: 'dsa',
    side: 'algo',
    kind: 'code',
    track: 'Searching & sorting',
    level: 'Easy',
    points: 100,
    minutes: 20,
    live: true,
    visual: 'binary-search',
    summary: 'Return the first position of a value in a sorted list with duplicates, reading only about 20 items out of a million.',
    lesson: [
      'Think of finding a roll number in a sorted list of 10 lakh exam results. Reading from the top could take a million looks. Instead, open the middle: if the number there is too small, the answer is in the right half, so throw away the left half. Each look halves what is left, and 1,000,000 halves to 1 in about 20 steps.',
      'That is binary search, and it only works because the list is sorted. The tricky part is duplicates: if the value appears many times, which one do you return? Here you must return the first, which is called the lower bound.',
      'The clean way is to keep a range [lo, hi) that always contains the answer, and shrink it until lo == hi. Getting these boundaries exactly right is famously easy to get wrong, so this challenge is mostly about careful thinking, not typing.',
    ],
    hood: {
      text: [
        'Each step reads one item, sorted_nums[mid], and halves the search range. After k steps the range has n / 2^k items, so it runs out after about log2(n) steps: 20 for a million, 30 for a billion.',
        'Python\'s bisect module implements exactly this in C: bisect_left returns the lower bound, the first position where target could be inserted while keeping the list sorted.',
        'In Java or C, (lo + hi) / 2 can overflow when lo and hi are large, so they write lo + (hi - lo) / 2. Python integers never overflow, so (lo + hi) // 2 is safe here.',
      ],
    },
    task: {
      statement: [
        'Write first_index(sorted_nums, target). sorted_nums is sorted in ascending order and may contain repeated values.',
        'Return the index of the first occurrence of target, or -1 if it is not there.',
      ],
      example: 'first_index([1, 2, 2, 2, 2, 5, 9], 2)  ->  1\nfirst_index([10, 20, 30], 25)          ->  -1',
      rules: [
        'A hidden test passes a list of 1,000,000 items that counts every item you read: you may read at most 25. Scanning, "in", .index() and slicing all count every item they touch.',
        'The list can be empty.',
        'Do not sort or copy the list.',
        'Standard library only (bisect is allowed, but try writing the loop yourself first).',
      ],
    },
    hints: [
      'Look at the middle item. Which half can you throw away?',
      'Keep lo = 0 and hi = len(nums). If nums[mid] < target the first match is right of mid (lo = mid + 1); otherwise mid might be it, so keep it (hi = mid).',
      'Loop while lo < hi. When it ends, lo is the lower bound: return lo if lo < len(nums) and nums[lo] == target, else -1.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Returning as soon as nums[mid] == target: that finds a match, not the first one.',
        'Mixing up hi = len(nums) with hi = len(nums) - 1 and the matching loop condition, which causes infinite loops or skipped items.',
        'Reading nums[lo] after the loop without checking lo < len(nums), which crashes when the target is bigger than everything.',
        'Using "target in nums" as a quick pre-check: it scans the whole list and throws away the speed-up.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Nearly all binary searches are broken',
          year: '2006',
          text: 'Joshua Bloch wrote that the binary search in Java\'s standard library, and in many textbooks, computed (low + high) / 2, which overflows once arrays have more than about a billion elements. The bug had gone unnoticed for years.',
          url: 'https://research.google/blog/extra-extra-read-all-about-it-nearly-all-binary-searches-and-mergesorts-are-broken/',
        },
      ],
      tools: ['Python bisect module', 'git bisect (binary search over commits to find the one that broke a build)', 'Database B-tree indexes', 'C++ std::lower_bound'],
      refs: [
        { label: 'Python docs: bisect', url: 'https://docs.python.org/3/library/bisect.html' },
        { label: 'git bisect documentation', url: 'https://git-scm.com/docs/git-bisect' },
      ],
    },
    editorial: [
      'Maintain a half-open range [lo, hi) that always contains the first position whose value is >= target. If nums[mid] < target, that position is after mid, so lo = mid + 1; otherwise it is mid or earlier, so hi = mid. When lo == hi, check whether nums[lo] is actually the target.',
      'Time O(log n): 20 reads for a million items, against up to a million for a linear scan. Space O(1). The same loop with < replaced by <= gives the upper bound (bisect_right).',
    ],
  },
  {
    slug: 'dsa-merge-intervals',
    title: 'Merge overlapping room bookings',
    domain: 'dsa',
    side: 'algo',
    kind: 'code',
    track: 'Searching & sorting',
    level: 'Medium',
    points: 200,
    minutes: 25,
    live: true,
    visual: 'sorting',
    summary: 'Sort a jumble of meeting-room bookings and merge every overlapping or touching pair into one block.',
    lesson: [
      'The seminar hall booking sheet for fest week is a mess: [9, 11], [14, 16], [10, 12], entered in whatever order people asked. Before you can say when the hall is free, you need the busy time as a short list of non-overlapping blocks: [9, 12], [14, 16].',
      'Comparing every booking with every other booking is slow and awkward. Sorting by start time changes everything: after sorting, a booking can only overlap the block you are currently building, never an earlier one. One left-to-right pass is then enough.',
      'This "sort first, then sweep" pattern solves a huge family of problems: calendar free/busy checks, merging IP address ranges in firewall rules, and combining overlapping genome regions.',
    ],
    hood: {
      text: [
        'sorted() returns a new list and leaves the input alone; list.sort() sorts in place. Both use Timsort, a stable O(n log n) merge sort that finds runs of already-ordered data and merges them, so nearly sorted input sorts very fast.',
        'Lists and tuples compare element by element, so sorted(bookings) orders by start, and by end when starts are equal. No key function is needed.',
        'After sorting, keep merged[-1] as the block being built. A new booking either extends it (start <= current end) or starts a new block.',
      ],
    },
    task: {
      statement: [
        'Write merge_bookings(bookings). bookings is a list of [start, end] pairs with start <= end, in any order.',
        'Return a new list of [start, end] pairs, sorted by start, where overlapping or touching bookings have been merged.',
      ],
      example: 'merge_bookings([[15, 18], [1, 3], [8, 10], [2, 6]])  ->  [[1, 6], [8, 10], [15, 18]]\nmerge_bookings([[1, 3], [3, 5]])                      ->  [[1, 5]]   # touching merges',
      rules: [
        'Touching counts as overlapping: [1, 3] and [3, 5] become [1, 5].',
        'Do not modify the list you are given or the pairs inside it.',
        'Return lists, not tuples. An empty input returns [].',
        'Up to tens of thousands of bookings. Standard library only.',
      ],
    },
    hints: [
      'What becomes easy if the bookings are ordered by start time?',
      'Sort, then walk through, keeping the last merged block. Decide for each booking: extend that block or start a new one.',
      'If start <= merged[-1][1]: merged[-1][1] = max(merged[-1][1], end). Else merged.append([start, end]).',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Setting the end to the new booking\'s end instead of the max: [1, 10] followed by [2, 3] would shrink to [1, 3].',
        'Using < instead of <=, so touching bookings stay separate.',
        'Appending the input pair itself and then changing it, which silently edits the caller\'s data.',
        'Forgetting to sort, which only merges bookings that happen to be next to each other.',
      ],
    },
    industry: {
      incidents: [],
      tools: ['Calendar free/busy lookups (Google Calendar, Outlook)', 'Python ipaddress.collapse_addresses for IP ranges', 'bedtools merge for genome intervals', 'Interval trees in databases'],
      refs: [
        { label: 'Python docs: sorting HOWTO', url: 'https://docs.python.org/3/howto/sorting.html' },
        { label: 'Python docs: ipaddress.collapse_addresses', url: 'https://docs.python.org/3/library/ipaddress.html#ipaddress.collapse_addresses' },
      ],
    },
    editorial: [
      'Sort by start. Walk through: if the current booking starts at or before the end of the last merged block, extend that block\'s end to the larger of the two ends; otherwise append a fresh [start, end]. Building new lists keeps the input untouched.',
      'Time O(n log n) for the sort plus O(n) for the sweep; space O(n) for the output. Without sorting, you would need to compare pairs repeatedly until nothing changes, which is O(n^2) or worse.',
    ],
  },
  {
    slug: 'dsa-longest-unique-substring',
    title: 'Longest run without repeats (sliding window)',
    domain: 'dsa',
    side: 'algo',
    kind: 'code',
    track: 'Arrays & hashing',
    level: 'Medium',
    points: 200,
    minutes: 25,
    live: true,
    visual: 'sliding-window',
    summary: 'Find the length of the longest stretch of a string with no repeated character, by sliding a window in one pass.',
    lesson: [
      'Given "abcabcbb", the longest stretch with no repeated letter is "abc", length 3. The brute-force way checks every start and every end: about n^2 substrings, each checked for repeats. For a 10,000-character string that is tens of millions of steps.',
      'A sliding window does it in one pass. Keep two edges, left and right. Move right forward one character at a time. If the new character already appears inside the window, move left just past its earlier copy. The window between the edges is always repeat-free, so its largest size is the answer.',
      'The key insight is that left never needs to move backwards, so each edge moves at most n times. The same two-pointer idea appears in rate limiters, network flow control and "longest streak" analytics.',
    ],
    hood: {
      text: [
        'A dict from character to the last index where it was seen lets left jump straight past a repeat instead of stepping one character at a time.',
        'Old entries are never deleted from that dict. A stored index smaller than left belongs to a character that already slid out of the window, so you must ignore it; that is what the check last[ch] >= left is for.',
        'Python strings are sequences of Unicode code points, so "é", "₹" and Chinese characters are single characters like any other.',
      ],
    },
    task: {
      statement: [
        'Write longest_unique(s). Return the length of the longest substring (a contiguous run of characters) of s in which no character appears twice.',
      ],
      example: 'longest_unique("abcabcbb")  ->  3   # "abc"\nlongest_unique("pwwkew")    ->  3   # "wke"; "pwke" is not contiguous\nlongest_unique("")          ->  0',
      rules: [
        'Every character counts: capitals, spaces, digits and symbols are all distinct characters.',
        'Strings can be up to about 10,000 characters, so aim for O(n).',
        'Standard library only.',
      ],
    },
    hints: [
      'If you know the window s[left:right] has no repeats, what happens when you add s[right]?',
      'Keep a dict of where each character was last seen. When s[right] was seen inside the window, move left to one past that position.',
      'if ch in last and last[ch] >= left: left = last[ch] + 1. Then last[ch] = right and best = max(best, right - left + 1).',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Moving left to last[ch] + 1 even when that is behind the current left. In "abba", the second a would drag left backwards and report 3.',
        'Returning the number of distinct characters, which ignores the "contiguous" rule.',
        'Rebuilding a set for every possible start, which is O(n^2) and times out on long strings.',
        'Off-by-one in the window size: it is right - left + 1, not right - left.',
      ],
    },
    industry: {
      incidents: [],
      tools: ['Sliding-window rate limiters (API gateways, nginx limit_req)', 'TCP sliding window flow control', 'Streaming analytics windows (Apache Flink, Kafka Streams)'],
      refs: [
        { label: 'Python docs: mapping types (dict)', url: 'https://docs.python.org/3/library/stdtypes.html#mapping-types-dict' },
        { label: 'Python docs: enumerate', url: 'https://docs.python.org/3/library/functions.html#enumerate' },
      ],
    },
    editorial: [
      'Slide right across the string. Keep last[ch] = latest index of ch, and left = start of the current repeat-free window. When ch was last seen at or after left, set left = last[ch] + 1. Update last[ch] and the best length every step.',
      'Time O(n): each character is handled once and left only moves forward. Space O(k), where k is the number of distinct characters. Checking every substring is O(n^2) substrings times the work to check each, far too slow for long inputs.',
    ],
  },
  {
    slug: 'dsa-grid-shortest-path',
    title: 'Route a warehouse robot with BFS',
    domain: 'dsa',
    side: 'algo',
    kind: 'code',
    track: 'Graphs',
    level: 'Medium',
    points: 200,
    minutes: 30,
    live: true,
    visual: 'bfs-dfs',
    summary: 'Find the fewest moves for a delivery robot to reach its target in a warehouse grid full of shelves, using breadth-first search.',
    lesson: [
      'A delivery robot in a Bengaluru fulfilment centre starts at S and must reach the packing desk at G. Shelves (#) block the way, and it can move one cell up, down, left or right per step. What is the fewest number of steps?',
      'Breadth-first search (BFS) explores in rings: first every cell 1 step away, then every cell 2 steps away, and so on. So the first time it reaches G, it has found the shortest route. A queue makes this happen: cells found earlier are processed earlier.',
      'A grid is just a graph in disguise: each open cell is a node and each move to a neighbour is an edge. BFS gives shortest paths whenever every edge costs the same; when edges have different costs, you need Dijkstra\'s algorithm, the next challenge.',
    ],
    hood: {
      text: [
        'collections.deque is a double-ended queue built from linked blocks of slots, so append() and popleft() are both O(1). list.pop(0) would shift every remaining element, making BFS O(n^2) on large grids.',
        'The seen set stops the search revisiting cells. Mark a cell as seen when you add it to the queue, not when you pop it; otherwise the same cell can be queued many times by different neighbours.',
        'Depth-first search (going as deep as possible first) also visits every reachable cell, but the first path it finds to G is not necessarily the shortest.',
      ],
    },
    task: {
      statement: [
        'Write shortest_path(grid). grid is a list of equal-length strings using "S" (start), "G" (goal), "#" (shelf) and "." (open floor).',
        'Return the fewest steps from S to G moving up, down, left or right, or -1 if G cannot be reached.',
      ],
      example: 'grid = ["S.#.G",\n        "..#..",\n        "....."]\nshortest_path(grid)  ->  8   # down 2, right 4, up 2',
      rules: [
        'Every grid has exactly one S and one G, and they are different cells.',
        'No diagonal moves, and the robot cannot leave the grid.',
        'Grids can be up to 150 x 150. Standard library only.',
      ],
    },
    hints: [
      'Explore all cells 1 step away, then 2 steps away, and so on. What data structure processes things in the order they were found?',
      'Find S, then run BFS with a deque of (cell, steps) and a set of seen cells. For each popped cell, try the 4 neighbours.',
      'Skip a neighbour if it is off the grid, a "#" or already seen; otherwise add it to seen and append (neighbour, steps + 1). Return steps when you pop G; return -1 when the queue empties.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Using DFS or recursion: it finds a path, not the shortest, and deep recursion can hit Python\'s recursion limit on big grids.',
        'Marking cells as seen only when popped, so the queue fills with duplicates and large grids slow to a crawl.',
        'Mixing up rows and columns (grid[r][c] versus grid[c][r]) on non-square grids.',
        'Forgetting bounds checks, so index -1 silently wraps around to the last row or column in Python.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'The shortest path through a maze',
          year: '1959',
          text: 'Edward F. Moore described breadth-first search as a way to find the shortest path through a maze. C. Y. Lee later applied the same wave-expansion idea to routing wires on circuit boards, which is still known as Lee\'s algorithm.',
        },
      ],
      tools: ['Warehouse and robot navigation stacks (ROS Navigation)', 'Game pathfinding (BFS, A*)', 'PCB and chip routers (Lee\'s algorithm)', 'networkx shortest_path'],
      refs: [
        { label: 'Python docs: collections.deque', url: 'https://docs.python.org/3/library/collections.html#collections.deque' },
        { label: 'Red Blob Games: introduction to A* and BFS', url: 'https://www.redblobgames.com/pathfinding/a-star/introduction.html' },
        { label: 'Wikipedia: breadth-first search', url: 'https://en.wikipedia.org/wiki/Breadth-first_search' },
      ],
    },
    editorial: [
      'Locate S. Put (S, 0) on a deque and S in a seen set. Pop from the left; if it is G, return its step count. Otherwise push every open, in-bounds, unseen neighbour with steps + 1, marking it seen as you push. If the queue empties, G is unreachable: return -1.',
      'Each cell is queued at most once and checks 4 neighbours, so time and space are O(rows x cols). Trying every path with DFS can be exponential, and even DFS with a seen set gives no guarantee that the path it finds is shortest.',
    ],
  },
  {
    slug: 'dsa-network-dijkstra',
    title: 'Compute router latencies with Dijkstra',
    domain: 'dsa',
    side: 'algo',
    kind: 'code',
    track: 'Graphs',
    level: 'Hard',
    points: 300,
    minutes: 40,
    live: true,
    visual: 'dijkstra',
    summary: 'Given network links with latencies, find the lowest total latency from one router to every router it can reach, using Dijkstra\'s algorithm and heapq.',
    lesson: [
      'Routers in a network are connected by links, and each link has a latency in milliseconds. Bengaluru to Chennai might take 4 ms and Chennai to Hyderabad 6 ms. To send packets the fastest way, every router needs the lowest total latency to every other router. The direct link is not always the fastest; a route through two quick hops can beat one slow link.',
      'BFS cannot solve this because it counts hops, not milliseconds. Dijkstra\'s algorithm fixes that: it always settles the closest router not yet finalised. Once a router is taken out in order of distance, no later path can beat it, because every other path would have to go through something at least as far away. This is why edge weights must not be negative.',
      'This is not just a textbook idea. Link-state routing protocols such as OSPF run exactly this calculation on every router whenever the network changes.',
    ],
    hood: {
      text: [
        'heapq turns a plain Python list into a binary min-heap. heap[0] is always the smallest item, and for the item at index k its children sit at 2k + 1 and 2k + 2. heappush and heappop each restore order by moving one item up or down a single branch, so they cost O(log n).',
        'Push (latency, router) tuples so the heap orders by latency first. heapq has no "decrease key" operation, so when you find a faster route you push a new entry and leave the old one. When a stale entry is popped later, the router is already finalised and you skip it. This is called lazy deletion.',
        'Build an adjacency list first (a dict of lists of (neighbour, latency)). Scanning the whole link list for every router would cost O(V x E).',
      ],
    },
    task: {
      statement: [
        'Write shortest_latency(links, source). links is a list of (a, b, latency_ms) tuples; each is an undirected link between routers a and b.',
        'Return a dict mapping every router reachable from source to its lowest total latency from source. source itself maps to 0.',
      ],
      example: 'links = [("BLR", "MAA", 4), ("MAA", "HYD", 6), ("BLR", "BOM", 12), ("HYD", "BOM", 1)]\nshortest_latency(links, "BLR")\n# -> {"BLR": 0, "MAA": 4, "HYD": 10, "BOM": 11}',
      rules: [
        'Routers that cannot be reached from source are left out of the dict (no float("inf") entries).',
        'Latencies are non-negative integers; 0 is allowed.',
        'There can be two links between the same pair of routers; use the faster one.',
        'Router names can be strings or ints. Up to about 20,000 routers. Use heapq; standard library only.',
      ],
    },
    hints: [
      'Like BFS, but the next router to process is the closest one, not the one found earliest. Which data structure always hands you the smallest item?',
      'Build a dict of neighbour lists in both directions. Push (0, source) on a heap. Pop the smallest; if it is not finalised yet, record its distance and push each neighbour with d + latency.',
      'd, node = heappop(heap); if node in dist: continue; dist[node] = d; for nxt, ms in graph[node]: if nxt not in dist: heappush(heap, (d + ms, nxt)). Return dist.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Adding each link in only one direction, so routes that use a link "backwards" are missed.',
        'Recording a router\'s distance when it is pushed instead of when it is popped; the first push is not always the shortest.',
        'Not skipping stale heap entries, which overwrites a correct distance with a worse one or does far more work than needed.',
        'Using BFS (counts hops, ignores latency) or using Dijkstra with negative weights (it can give wrong answers; use Bellman-Ford there).',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Dijkstra publishes his shortest-path algorithm',
          year: '1959',
          text: 'Edsger W. Dijkstra described the algorithm in a three-page paper, "A note on two problems in connexion with graphs", in Numerische Mathematik.',
        },
        {
          name: 'OSPF version 2 standardised',
          year: '1998',
          text: 'RFC 2328 defines OSPF, a link-state routing protocol used inside many enterprise and ISP networks. Every router floods its link costs to the others, builds the same map, and runs Dijkstra\'s shortest path first calculation with itself as the source to build its routing table.',
          url: 'https://datatracker.ietf.org/doc/html/rfc2328',
        },
      ],
      tools: ['OSPF and IS-IS routing protocols', 'networkx dijkstra_path', 'Map routing engines (OSRM, GraphHopper)', 'scipy.sparse.csgraph.dijkstra'],
      refs: [
        { label: 'Python docs: heapq', url: 'https://docs.python.org/3/library/heapq.html' },
        { label: 'RFC 2328: OSPF version 2', url: 'https://datatracker.ietf.org/doc/html/rfc2328' },
        { label: 'Wikipedia: Dijkstra\'s algorithm', url: 'https://en.wikipedia.org/wiki/Dijkstra%27s_algorithm' },
      ],
    },
    editorial: [
      'Build an undirected adjacency list. Start a min-heap with (0, source) and an empty dist dict. Repeatedly pop the smallest (d, node); skip it if node is already in dist; otherwise set dist[node] = d and push (d + ms, nxt) for every neighbour not yet finalised. dist ends up holding exactly the reachable routers.',
      'With a binary heap and lazy deletion, time is O(E log E) (equivalently O(E log V)) and space O(V + E). The naive version that scans every router to find the closest unfinished one costs O(V^2), which is slow for 20,000 sparse routers. Checking only direct links, or counting hops with BFS, gives wrong answers.',
    ],
  },
  {
    slug: 'dsa-coin-change',
    title: 'Fewest coins with dynamic programming',
    domain: 'dsa',
    side: 'algo',
    kind: 'code',
    track: 'Dynamic programming',
    level: 'Medium',
    points: 200,
    minutes: 30,
    live: true,
    visual: 'coin-change',
    summary: 'Make an amount with as few coins as possible, see why the greedy shortcut fails, and build the answer bottom-up.',
    lesson: [
      'To give 18 rupees in change with coins of 1, 2, 5 and 10, you naturally grab the biggest coin that fits: 10, 5, 2, 1. That greedy habit works for real currencies because their denominations are designed for it. With coins of 1, 3 and 4, though, greedy makes 6 as 4 + 1 + 1 (three coins) when 3 + 3 (two coins) is better.',
      'Dynamic programming finds the true minimum. The fewest coins for 6 is 1 plus the best of: fewest for 6 - 1, fewest for 6 - 3, fewest for 6 - 4. Each of those is a smaller version of the same question. Plain recursion recomputes the same small amounts over and over, exponentially many times.',
      'The fix is to solve each amount once and remember it. Bottom-up, you fill a table best[0], best[1], ... best[amount] in order, so every answer you need is already there when you need it. That idea, solve small problems once and build up, is the heart of every DP problem.',
    ],
    hood: {
      text: [
        'best is a plain list of amount + 1 integers. Filling it takes amount x len(coins) steps: 30,000 steps for amount 10,000 and 3 coins, which takes milliseconds.',
        'Top-down recursion with functools.lru_cache gives the same answers, but every call adds a frame to Python\'s call stack. CPython\'s default recursion limit is 1,000 frames (sys.getrecursionlimit()), so a deep chain of amount - coin calls on 10,000 can raise RecursionError. The bottom-up loop has no recursion at all.',
        'Use a sentinel larger than any possible answer (amount + 1 works, since even 1-rupee coins need only amount coins) instead of float("inf"), so the list stays all ints.',
      ],
    },
    task: {
      statement: [
        'Write min_coins(coins, amount). coins is a list of distinct positive integers; each can be used any number of times.',
        'Return the fewest coins that add up to exactly amount, or -1 if no combination works.',
      ],
      example: 'min_coins([1, 2, 5, 10], 18)  ->  4    # 10 + 5 + 2 + 1\nmin_coins([1, 3, 4], 6)       ->  2    # 3 + 3, not greedy\'s 4 + 1 + 1\nmin_coins([2], 3)             ->  -1',
      rules: [
        'min_coins(coins, 0) is 0.',
        'amount can be up to 10,000 and there are at most a handful of coin types.',
        'Standard library only. Must finish well within the time limit.',
      ],
    },
    hints: [
      'If you knew the fewest coins for every smaller amount, how would you get the answer for this one?',
      'Make a list best of length amount + 1 with best[0] = 0 and every other entry "impossible". Fill it from 1 upwards.',
      'For x in 1..amount and each coin c <= x: best[x] = min(best[x], best[x - c] + 1). Return best[amount], or -1 if it is still "impossible".',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Trusting greedy: it fails on coin sets like [1, 3, 4], and on [5, 7] it gives up on 24 even though 5 + 5 + 7 + 7 works.',
        'Plain recursion without memoisation, which is exponential and never finishes for large amounts.',
        'Memoised recursion on a large amount, which can hit the recursion limit.',
        'Adding 1 to an "impossible" entry and treating the result as a real answer, or returning the sentinel instead of -1.',
      ],
    },
    industry: {
      incidents: [],
      tools: ['functools.lru_cache / functools.cache', 'Knapsack-style solvers in operations research (OR-Tools)', 'Diff tools and spell checkers (edit distance is another DP)', 'Sequence alignment in bioinformatics'],
      refs: [
        { label: 'Python docs: functools.lru_cache', url: 'https://docs.python.org/3/library/functools.html#functools.lru_cache' },
        { label: 'Python docs: sys.setrecursionlimit', url: 'https://docs.python.org/3/library/sys.html#sys.setrecursionlimit' },
        { label: 'Wikipedia: change-making problem', url: 'https://en.wikipedia.org/wiki/Change-making_problem' },
      ],
    },
    editorial: [
      'Let best[x] be the fewest coins that make x. best[0] = 0; every other entry starts at a sentinel amount + 1 meaning impossible. For each x from 1 to amount and each coin c <= x, best[x] = min(best[x], best[x - c] + 1). The answer is best[amount], or -1 if it is still the sentinel.',
      'Time O(amount x number of coins), space O(amount). Plain recursion explores every ordering of coins, which grows exponentially; greedy is fast but only correct for specially designed coin systems.',
    ],
  },
]
