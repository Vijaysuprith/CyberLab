// Stacks & queues, linked lists and trees, batch 2: queue from two stacks, sliding window maximum,
// largest rectangle, simplify path, decode string, palindrome list, add two numbers, BST insert/search, LCA.
// Code lives in ../<slug>/starter.py, tests.py and solution.py.
import type { Challenge } from '../challenges'

export default [
  {
    slug: 'dsa-queue-two-stacks',
    title: 'Build a queue from two stacks',
    domain: 'dsa',
    side: 'ds',
    kind: 'code',
    track: 'Stacks & queues',
    level: 'Easy',
    points: 100,
    minutes: 15,
    live: true,
    summary: 'Serve a canteen line in first-come order using only two stacks, and see why each item moves at most twice.',
    lesson: [
      'The college canteen hands out tokens at the counter, and the person who has waited longest should be served first. That is a queue: first in, first out. But suppose the only containers you are allowed are stacks of plates, where you can only add or take from the top.',
      'One stack on its own serves the newest person first, which is the opposite of fair. The trick is a second stack. People join on the first stack (the inbox). When the counter needs the next person and the second stack (the outbox) is empty, you tip the whole inbox over into it. Tipping reverses the order, so the oldest person ends up on top of the outbox.',
      'This looks like a puzzle, but it is how purely functional languages build queues out of immutable lists, and it is a favourite warm-up question in placement interviews because it tests whether you understand amortised cost.',
    ],
    hood: {
      text: [
        'A Python list used as a stack only touches its end: append and pop() are O(1) because nothing else in the array has to move. pop(0) on a list, by contrast, shifts every remaining element one slot left. The two-stack queue gets first-in-first-out behaviour while only ever touching list ends.',
        'Each item is pushed onto the inbox once, moved to the outbox at most once, and popped from the outbox once. So n operations do at most about 3n stack steps in total, even though a single pop that triggers a refill can move many items. That is amortised O(1) per operation.',
        'The one rule that keeps it correct: only refill when the outbox is empty. If you pour new arrivals on top of items already waiting in the outbox, the newcomers jump the queue.',
      ],
    },
    task: {
      statement: [
        'Complete the class TwoStackQueue with push(x), pop(), peek() and size().',
        'pop() removes and returns the front (oldest) item; peek() returns it without removing. Both return None on an empty queue. size() is the number of items waiting.',
      ],
      example: 'q = TwoStackQueue()\nq.push("Aarav"); q.push("Diya"); q.push("Kabir")\nq.pop()    ->  "Aarav"\nq.peek()   ->  "Diya"\nq.size()   ->  2\n\nTwoStackQueue().pop()  ->  None',
      rules: [
        'Store items only in the two lists self.inbox and self.outbox, using append() and pop() from the end.',
        'Items can be falsy values such as 0 or ""; only an empty queue returns None.',
        'Hidden tests run up to 100,000 operations, so each one should be amortised O(1).',
        'Standard library only.',
      ],
    },
    hints: [
      'A stack reverses order. What happens if you reverse a reversed order?',
      'push always goes to inbox. pop and peek read from outbox; if outbox is empty, first move every item from inbox to outbox.',
      'Write a helper: if not self.outbox: while self.inbox: self.outbox.append(self.inbox.pop()). Call it at the start of pop and peek.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Moving items from inbox to outbox on every pop, even when outbox still has items, which lets newer items overtake older ones.',
        'Moving everything back to inbox after each pop. It works, but every operation becomes O(n).',
        'Testing "if self.outbox[-1]:" instead of checking emptiness, so a stored 0 or "" looks like an empty queue.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Erlang\'s standard queue module',
          year: 'Ongoing',
          text: 'Erlang/OTP\'s queue module stores a queue as a pair {RearList, FrontList}: new items go on the head of the rear list, items leave from the head of the front list, and the rear list is reversed when the front runs out. Its documentation promises amortised O(1) for most operations.',
          url: 'https://github.com/erlang/otp/blob/master/lib/stdlib/src/queue.erl',
        },
        {
          name: 'Minimum queue on cp-algorithms',
          year: 'Ongoing',
          text: 'The cp-algorithms guide builds a queue that also reports its minimum in O(1) by simulating the queue with two stacks, moving everything from the push stack to the pop stack only when the pop stack is empty.',
          url: 'https://cp-algorithms.com/data_structures/stack_queue_modification.html',
        },
      ],
      tools: ['Erlang/OTP queue module', 'Python collections.deque', 'Python list append/pop'],
      refs: [
        { label: 'Erlang/OTP docs: queue module (amortised O(1) operations)', url: 'https://www.erlang.org/doc/man/queue' },
        { label: 'Erlang/OTP source: queue.erl ({RearList, FrontList})', url: 'https://github.com/erlang/otp/blob/master/lib/stdlib/src/queue.erl' },
        { label: 'cp-algorithms: Minimum stack / Minimum queue (method 3)', url: 'https://cp-algorithms.com/data_structures/stack_queue_modification.html' },
      ],
    },
    editorial: [
      'Keep two lists. push appends to inbox. pop and peek first check outbox; if it is empty, pop every item off inbox and append it to outbox, which puts the oldest item on top. Then pop or read outbox[-1], returning None if both lists are empty. size is len(inbox) + len(outbox).',
      'A single pop can cost O(n) when it triggers a refill, but every item crosses from inbox to outbox at most once, so any sequence of n operations costs O(n) in total: amortised O(1) per operation. Space is O(n) for the items themselves.',
    ],
    terms: ['queue', 'stack', 'amortised'],
  },
  {
    slug: 'dsa-sliding-window-max',
    title: 'Sliding window maximum with a deque',
    domain: 'dsa',
    side: 'ds',
    kind: 'code',
    track: 'Stacks & queues',
    level: 'Hard',
    points: 300,
    minutes: 40,
    live: true,
    summary: 'Report the peak reading in every window of k seconds in one pass, using a deque that throws away readings that can never win.',
    lesson: [
      'The campus Wi-Fi dashboard shows "peak bandwidth in the last 60 seconds", refreshed every second. The obvious way is to look at all 60 readings each second and take the max. With a window of 50,000 readings and a long stream, that is billions of comparisons.',
      'The insight is that some readings are hopeless. If a newer reading is bigger than an older one, the older one can never be the window maximum again: it will leave the window first, and until then the newer, bigger one beats it. So you can throw it away the moment the bigger one arrives.',
      'What remains is a short list of candidates whose values go down from oldest to newest. The oldest candidate is always the current maximum. This structure, a monotonic deque, is the core of many streaming "max over the last N" and "min over the last N" calculations.',
    ],
    hood: {
      text: [
        'A collections.deque is a doubly linked list of fixed-size blocks, so appending and popping at either end is O(1). The deque holds indices, not values, so you can tell when the front candidate has slid out of the window (its index is i - k or less).',
        'For each new reading x at index i: pop from the back while the value there is <= x, then append i. If the front index has left the window, pop it from the front. Once i >= k - 1, the value at the front index is the answer for the window ending at i.',
        'Every index is appended once and popped at most once, so the whole pass is O(n) no matter how large k is. The deque never holds more than k indices.',
      ],
    },
    task: {
      statement: [
        'Write max_sliding_window(nums, k). nums is a list of numbers and 1 <= k <= len(nums).',
        'Return a list of len(nums) - k + 1 maximums: of nums[0:k], nums[1:k+1], and so on. An empty nums returns [].',
      ],
      example: 'max_sliding_window([1, 3, -1, -3, 5, 3, 6, 7], 3)\n->  [3, 3, 5, 5, 6, 7]\n\nmax_sliding_window([90, 80, 70, 60, 50], 2)\n->  [90, 80, 70, 60]',
      rules: [
        'Readings can be negative and can repeat.',
        'A hidden test has 200,000 readings and k = 50,000, so O(n * k) is too slow. Aim for O(n).',
        'Standard library only (collections.deque is allowed).',
      ],
    },
    hints: [
      'When a bigger reading arrives, every smaller reading that came before it is useless from now on.',
      'Keep a deque of indices whose values strictly decrease from front to back. The front is the current maximum.',
      'For each i: while dq and nums[dq[-1]] <= nums[i]: dq.pop(). Append i. If dq[0] <= i - k: dq.popleft(). If i >= k - 1, record nums[dq[0]].',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Keeping a single running maximum, which never forgets a big value after it slides out of the window.',
        'Storing values instead of indices in the deque, so you cannot tell when the front has left the window.',
        'Calling max(nums[i:i+k]) for every window: correct, but O(n * k), which times out on big windows.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Windowed max filter in the Linux kernel (TCP BBR)',
          year: 'Ongoing',
          text: 'Linux\'s lib/win_minmax.c implements Kathleen Nichols\' algorithm for tracking the minimum or maximum of a data stream over a fixed time window in constant space. The BBR congestion control module uses it to keep a windowed maximum of recent delivery-rate (bandwidth) samples.',
          url: 'https://github.com/torvalds/linux/blob/master/lib/win_minmax.c',
        },
        {
          name: 'Sliding window minimum on cp-algorithms',
          year: 'Ongoing',
          text: 'The cp-algorithms guide shows how a queue that tracks its minimum, built on a deque, finds the minimum of every fixed-length subarray in O(n) total.',
          url: 'https://cp-algorithms.com/data_structures/stack_queue_modification.html',
        },
      ],
      tools: ['Python collections.deque', 'Linux win_minmax (minmax_running_max)', 'Prometheus max_over_time'],
      refs: [
        { label: 'Linux source: lib/win_minmax.c (windowed min/max tracker)', url: 'https://github.com/torvalds/linux/blob/master/lib/win_minmax.c' },
        { label: 'Linux source: net/ipv4/tcp_bbr.c (windowed max bandwidth)', url: 'https://github.com/torvalds/linux/blob/master/net/ipv4/tcp_bbr.c' },
        { label: 'cp-algorithms: Minimum stack / Minimum queue', url: 'https://cp-algorithms.com/data_structures/stack_queue_modification.html' },
        { label: 'Prometheus docs: max_over_time', url: 'https://prometheus.io/docs/prometheus/latest/querying/functions/' },
      ],
    },
    editorial: [
      'Walk through nums once with a deque of indices whose values decrease from front to back. For each index i, pop indices off the back while their value is <= nums[i] (they can never be the maximum again), append i, and drop the front index if it is now outside the window (dq[0] <= i - k). From i = k - 1 onwards, nums[dq[0]] is the maximum of the window ending at i.',
      'Each index enters and leaves the deque at most once, so the time is O(n) regardless of k, and the deque uses O(k) extra space. The brute force max over each slice is O(n * k).',
    ],
    terms: ['sliding-window', 'queue', 'amortised'],
  },
  {
    slug: 'dsa-largest-rectangle',
    title: 'Largest rectangle in a histogram',
    domain: 'dsa',
    side: 'ds',
    kind: 'code',
    track: 'Stacks & queues',
    level: 'Hard',
    points: 300,
    minutes: 45,
    live: true,
    summary: 'Find the biggest rectangular banner that fits under a skyline of bars in one pass with a monotonic stack.',
    lesson: [
      'For the college fest, the decoration team wants to hang the biggest possible rectangular banner along a wall of stalls. Each stall has a different height, every stall is one metre wide, and the banner must not stick out above any stall it covers. How big can it be?',
      'A banner that covers stalls i to j can be only as tall as the shortest stall in that range. Trying every pair (i, j) works but is O(n squared). The better question is: for each stall, if the banner is exactly as tall as this stall, how far can it stretch left and right before it hits a shorter one?',
      'A stack of stalls with increasing heights answers that for every stall in one pass. The same idea, applied row by row, finds the largest all-ones rectangle in a grid of 0s and 1s.',
    ],
    hood: {
      text: [
        'Keep a stack of indices whose heights increase from bottom to top. When a new bar at index i is shorter than the bar on top, that top bar has found its right boundary: it cannot extend to i. Pop it. Its left boundary is the index now on top of the stack (the nearest shorter bar to its left), so its rectangle spans from that index + 1 to i - 1.',
        'Appending an imaginary bar of height 0 at the end forces every remaining bar off the stack, so no special clean-up loop is needed.',
        'Each index is pushed once and popped once, so the pass is O(n). The stack holds at most n indices (when the bars only rise).',
      ],
    },
    task: {
      statement: [
        'Write largest_rectangle(heights). heights is a list of non-negative integers, one per bar, each bar 1 unit wide.',
        'Return the largest area of a rectangle made of consecutive bars, as tall as the shortest bar it covers. An empty list returns 0.',
      ],
      example: 'largest_rectangle([2, 1, 5, 6, 2, 3])  ->  10    (bars 5 and 6: height 5, width 2)\nlargest_rectangle([3, 3, 3, 3])        ->  12\nlargest_rectangle([])                  ->  0',
      rules: [
        'Heights can be 0.',
        'Hidden tests have 100,000 bars, so O(n squared) is too slow. Aim for O(n).',
        'Standard library only.',
      ],
    },
    hints: [
      'For each bar, the best rectangle that is exactly its height stretches until the first shorter bar on each side.',
      'Keep a stack of indices with increasing heights. When a shorter bar arrives, the bars you pop now know their right edge.',
      'For i in range(n + 1) with h = 0 at i == n: while stack and heights[stack[-1]] >= h, pop top; width = i - (stack[-1] + 1 if stack else 0); best = max(best, heights[top] * width). Then push i.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Measuring width from the popped index instead of from the new stack top, which misses the bars to the left that are at least as tall.',
        'Forgetting to empty the stack at the end, so rising bars at the right edge are never measured.',
        'Only checking rectangles one bar wide, or only adjacent pairs.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'The Maximal Rectangle Problem in Dr. Dobb\'s Journal',
          year: '1998',
          text: 'David Vandevoorde\'s Dr. Dobb\'s article (April 1998) develops an O(M x N) algorithm for the largest all-ones rectangle in a grid, by keeping a count of consecutive ones per column (a histogram for each row) and a stack of where the profile widened.',
          url: 'https://jacobfilipp.com/DrDobbs/articles/DDJ/1998/9804/9804b/9804b.htm',
        },
      ],
      tools: ['Python list used as a stack', 'collections.deque', 'NumPy (row-by-row histograms of a 0/1 grid)'],
      refs: [
        { label: 'Dr. Dobb\'s Journal: The Maximal Rectangle Problem (April 1998)', url: 'https://jacobfilipp.com/DrDobbs/articles/DDJ/1998/9804/9804b/9804b.htm' },
        { label: 'cp-algorithms: Finding the largest zero submatrix', url: 'https://cp-algorithms.com/dynamic_programming/zero_matrix.html' },
      ],
    },
    editorial: [
      'Scan the bars left to right with a stack of indices of increasing height, plus a sentinel bar of height 0 after the last one. Whenever the current bar is not taller than the bar on top, pop the top: its height is the rectangle height, the current index is one past its right edge and the new stack top is one before its left edge (or -1 if the stack is empty). Track the largest height * width.',
      'Every index is pushed and popped once, so the time is O(n), and the stack uses O(n) space in the worst case. The brute force over all pairs of edges is O(n squared).',
    ],
    terms: ['stack', 'array', 'time-complexity'],
  },
  {
    slug: 'dsa-simplify-path',
    title: 'Simplify a Unix file path',
    domain: 'dsa',
    side: 'ds',
    kind: 'code',
    track: 'Stacks & queues',
    level: 'Medium',
    points: 200,
    minutes: 20,
    live: true,
    summary: 'Turn a messy absolute path full of //, . and .. into its clean canonical form with a stack of folder names.',
    lesson: [
      'You type cd /home/priya/../rahul/./docs/ in the lab terminal and land in /home/rahul/docs. The shell did not visit priya and come back; it worked out the clean path first. Web servers, upload handlers and build tools all need the same tidy-up before they compare or check paths.',
      'Read the path folder by folder. A normal name means "go into this folder", so push it. A single dot means "stay here", so ignore it. Two dots mean "go back up", so pop the last folder, unless you are already at the root, where going up keeps you at the root. Empty pieces from double slashes are ignored.',
      'Whatever is left on the stack, joined with slashes, is the answer. Security folks care about this too: a path like /var/www/../../etc/passwd is how path traversal attacks escape a web folder, and checking a path before simplifying it is a classic bug.',
    ],
    hood: {
      text: [
        'On Unix, every directory has entries "." (itself) and ".." (its parent), and the root\'s ".." is the root itself, so "/.." is the same as "/". Multiple slashes in a row count as one. That is why splitting on "/" and dropping empty pieces is safe.',
        'This challenge is purely textual. Real path resolution in the kernel walks the actual directories and follows symbolic links, so if docs is a symlink, /home/docs/.. may not be /home. Python\'s os.path.normpath does the same textual clean-up as this challenge and its documentation warns that it can change the meaning of a path that contains symlinks; os.path.realpath resolves the links.',
        'A Python list is the stack: append for a folder, pop for "..". Splitting is O(n) in the length of the path and each folder is pushed and popped at most once.',
      ],
    },
    task: {
      statement: [
        'Write simplify_path(path). path is an absolute Unix path (it starts with "/").',
        'Return the canonical path: a single leading "/", folder names joined by single "/", no trailing "/" (unless the answer is just "/"), no "." or ".." parts.',
      ],
      example: 'simplify_path("/home//priya/./notes")        ->  "/home/priya/notes"\nsimplify_path("/home/priya/../rahul/docs")   ->  "/home/rahul/docs"\nsimplify_path("/../")                        ->  "/"\nsimplify_path("/home/.../files")             ->  "/home/.../files"',
      rules: [
        '"..." and names such as "..hidden" or "b.." are ordinary folder names.',
        '".." at the root stays at the root.',
        'Do not use os.path or pathlib; build it yourself with a stack.',
      ],
    },
    hints: [
      'Split on "/" and look at each piece on its own.',
      'Use a list as a stack of folder names. Skip "" and ".". For "..", pop if the stack is not empty.',
      'At the end, return "/" + "/".join(stack). An empty stack gives "/".',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Treating ".." as noise and dropping it, so /a/b/.. stays /a/b.',
        'Popping on ".." when the stack is empty and crashing with IndexError, instead of staying at the root.',
        'Matching anything that starts with a dot, so "..." or ".hidden" is wrongly removed.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Path traversal (CWE-22)',
          year: 'Ongoing',
          text: 'MITRE\'s CWE-22 describes software that builds a file path from user input but does not stop ".." sequences from escaping the intended directory. Its mitigations include converting the path to canonical form (for example with realpath() in C) before checking it.',
          url: 'https://cwe.mitre.org/data/definitions/22.html',
        },
        {
          name: 'Python os.path.normpath',
          year: 'Ongoing',
          text: 'Python\'s os.path.normpath collapses redundant separators and up-level references so that A//B, A/B/, A/./B and A/foo/../B all become A/B, using the same push-and-pop loop over path components. Its docs warn it can change the meaning of paths containing symbolic links.',
          url: 'https://docs.python.org/3/library/os.path.html#os.path.normpath',
        },
      ],
      tools: ['Python os.path.normpath', 'Python os.path.realpath', 'realpath(1) / realpath(3)', 'pathlib.Path.resolve'],
      refs: [
        { label: 'Linux man-pages: path_resolution(7)', url: 'https://man7.org/linux/man-pages/man7/path_resolution.7.html' },
        { label: 'Python docs: os.path.normpath', url: 'https://docs.python.org/3/library/os.path.html#os.path.normpath' },
        { label: 'MITRE CWE-22: Path Traversal', url: 'https://cwe.mitre.org/data/definitions/22.html' },
      ],
    },
    editorial: [
      'Split the path on "/" and walk the pieces with a list as a stack. Skip empty pieces and ".". On "..", pop the last folder if there is one. Push everything else. Join the stack with "/" and put a single "/" in front.',
      'Splitting and the loop are O(n) in the length of the path, and the stack holds at most O(n) characters of names. A recursive or regex-replace approach that removes one "x/.." pair at a time can be O(n squared) on deep paths.',
    ],
    terms: ['stack', 'linux-shell'],
  },
  {
    slug: 'dsa-decode-string',
    title: 'Decode a nested repeat string',
    domain: 'dsa',
    side: 'ds',
    kind: 'code',
    track: 'Stacks & queues',
    level: 'Medium',
    points: 200,
    minutes: 25,
    live: true,
    summary: 'Expand strings like 3[a2[c]] into accaccacc, keeping the half-built text and the repeat count on a stack at every [.',
    lesson: [
      'A friend sends a compressed cheer for the college fest group: 2[hip ]hooray. You read it as "hip hip hooray". Now try 3[go2[!]]: three times "go!!". The brackets nest, so you cannot just expand from left to right in one go without remembering where you were.',
      'Each [ starts a new, inner piece of text, and you have to finish that inner piece before you know what to repeat. When you meet the matching ], you repeat the inner piece and glue it onto whatever you had been building just before the [. That "pause the outer job, do the inner one, resume" pattern is exactly what a stack is for.',
      'Counts can have several digits (12[ab]), and text can appear before, between and after groups. Web developers meet the same idea in Emmet abbreviations, where ul>li*5 expands to five list items and brackets group parts to repeat.',
    ],
    hood: {
      text: [
        'Keep two things while scanning: current, the text inside the innermost open bracket, and count, the number being read. A digit updates count = count * 10 + digit. A [ pushes (current, count) onto the stack and starts fresh. A ] pops (before, k) and sets current = before + current * k. A letter is appended to current.',
        'Building current as a list of pieces and joining only when needed avoids creating many partial strings. Python strings are immutable, so repeated s += piece can copy the whole string each time.',
        'The stack depth equals the nesting depth. An explicit stack is safer than recursion in Python, where each nested call adds a frame and the default limit is about 1,000.',
      ],
    },
    task: {
      statement: [
        'Write decode(s). In s, k[text] means text repeated k times, where k is a positive integer (possibly several digits). Groups can nest. Outside the counts, s contains only lowercase letters.',
        'Return the decoded string.',
      ],
      example: 'decode("3[a]2[bc]")     ->  "aaabcbc"\ndecode("3[a2[c]]")      ->  "accaccacc"\ndecode("2[abc]3[cd]ef") ->  "abcabccdcdcdef"\ndecode("10[a]")         ->  "aaaaaaaaaa"',
      rules: [
        'The input is always well formed: every [ has a matching ] and is preceded by a count.',
        'Brackets can be empty ("2[]" decodes to "") and can nest 200 levels deep.',
        'Standard library only.',
      ],
    },
    hints: [
      'When you meet [, you have to put the outer work aside and come back to it later.',
      'Push the text built so far and the count when you see [; reset both. On ], pop them and combine.',
      'On ]: before, k = stack.pop(); current = before + current * k. Read multi-digit counts with count = count * 10 + int(ch).',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Reading only one digit, so 10[a] becomes 0 copies of a after a stray 1.',
        'Expanding innermost groups once with a regex and stopping, leaving outer groups unexpanded.',
        'Forgetting the text that came before the [, so "ab2[c]" decodes to "cc".',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Emmet abbreviations in code editors',
          year: 'Ongoing',
          text: 'Emmet, built into editors such as VS Code, expands abbreviations where * sets how many times an element is output (ul>li*5) and parentheses group subtrees, which can themselves be repeated, as in (div>dl>(dt+dd)*3)+footer>p.',
          url: 'https://docs.emmet.io/abbreviations/syntax/',
        },
        {
          name: 'Repeat counts in Python struct formats',
          year: 'Ongoing',
          text: 'Python\'s struct module lets a format character be preceded by an integral repeat count, so "4h" means the same as "hhhh" when packing binary data.',
          url: 'https://docs.python.org/3/library/struct.html#format-characters',
        },
      ],
      tools: ['Emmet', 'Python struct', 'Python re (group repetition with {m})'],
      refs: [
        { label: 'Emmet docs: Abbreviations syntax (multiplication and grouping)', url: 'https://docs.emmet.io/abbreviations/syntax/' },
        { label: 'Python docs: struct format characters and repeat counts', url: 'https://docs.python.org/3/library/struct.html#format-characters' },
      ],
    },
    editorial: [
      'Scan once with a stack of (text before the bracket, count). Digits build the count; [ pushes the current text and count and resets them; ] pops (before, k) and replaces the current text with before + current * k; letters are appended to the current text. At the end the current text is the answer.',
      'Each input character is handled once, but the output can be far longer than the input, so the time is O(n + output length) and the space is O(output length) plus O(depth) for the stack. A recursive descent parser is equally fast but uses one call per nesting level.',
    ],
    terms: ['stack', 'recursion'],
  },
  {
    slug: 'dsa-palindrome-list',
    title: 'Is this linked list a palindrome?',
    domain: 'dsa',
    side: 'ds',
    kind: 'code',
    track: 'Linked lists',
    level: 'Medium',
    points: 200,
    minutes: 25,
    live: true,
    summary: 'Check whether a singly linked list reads the same both ways in O(1) extra space: find the middle, reverse the back half, compare, then put it back.',
    lesson: [
      'R-A-C-E-C-A-R reads the same in both directions. Checking that for a string is easy because you can index from both ends. A singly linked list only lets you walk forwards, one node at a time, so you cannot jump to the last node and walk back.',
      'The easy answer is to copy every value into a Python list and compare it with its reverse. That works, but it uses O(n) extra memory. The interview follow-up is always: can you do it with O(1) extra space?',
      'You can, by combining two tricks you may already know. Use a slow and a fast pointer to find the middle. Reverse the second half in place. Now walk from the head and from the new head of the second half together, comparing values. Finally reverse the second half again so the caller gets the list back exactly as it was.',
    ],
    hood: {
      text: [
        'The slow pointer moves one node per step and the fast pointer two. When fast cannot move two more steps, slow is at the last node of the first half (for odd lengths, the middle node, which does not need a partner).',
        'Reversing the second half re-points next fields only; no node is created or copied, so extra space is a few references. Comparing walks the shorter, second half, n / 2 steps.',
        'Changing a caller\'s data and leaving it changed is a nasty surprise, especially if another part of the program is still walking that list. Restoring the second half costs one more O(n / 2) reversal and keeps the function safe to call.',
      ],
    },
    task: {
      statement: [
        'Write is_palindrome(head). head is the first ListNode of a singly linked list, or None.',
        'Return True if the values read the same forwards and backwards, else False. When you return, the list must be in its original order.',
      ],
      example: 'r -> a -> c -> e -> c -> a -> r    ->  True\n1 -> 2 -> 2 -> 1                   ->  True\nUPI -> Rs 50 -> Rs 70 -> UPI       ->  False\nis_palindrome(None)                ->  True',
      rules: [
        'ListNode(val, next) is defined for you at the top of the file; keep it.',
        'Compare values with ==. Values can be numbers or strings.',
        'You may re-point next fields while you work, but restore them before returning.',
        'Lists can have 80,000 nodes, so avoid recursion.',
      ],
    },
    hints: [
      'Comparing the first and last value is not enough. You need the second half in reverse order.',
      'Find the middle with slow and fast pointers, then reverse the list after the middle in place.',
      'Compare head with the reversed half node by node, remember the answer, reverse the half again and attach it back to the middle node, then return.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Returning as soon as a mismatch is found and forgetting to restore the reversed half.',
        'Getting the middle wrong for even lengths, so one half is compared against itself shifted by one.',
        'Comparing nodes with is instead of values with ==; two different nodes can hold equal values.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Palindromic restriction sites in DNA',
          year: 'Ongoing',
          text: 'The EcoRI restriction enzyme cuts DNA at the sequence GAATTC. This site is a palindrome in the biological sense: the opposite strand, read in its own 5\' to 3\' direction, also reads GAATTC, so it is cut the same way.',
          url: 'https://www.mun.ca/biology/scarr/EcoRI_recognition.html',
        },
      ],
      tools: ['Python collections.deque (doubly linked blocks)', 'Linux kernel list.h', 'Python reversed()'],
      refs: [
        { label: 'Memorial University biology: EcoRI recognition site', url: 'https://www.mun.ca/biology/scarr/EcoRI_recognition.html' },
        { label: 'CPython source: deque stored as a doubly-linked list of blocks', url: 'https://github.com/python/cpython/blob/3.12/Modules/_collectionsmodule.c' },
        { label: 'Linux kernel docs: Linked Lists in Linux', url: 'https://www.kernel.org/doc/html/latest/core-api/list.html' },
      ],
    },
    editorial: [
      'Handle 0 or 1 nodes as True. Move slow one step and fast two steps while fast.next and fast.next.next exist; slow is then the end of the first half. Reverse the list starting at slow.next, compare values from head and from the reversed head until the reversed half runs out, then reverse it back and set slow.next to the result.',
      'Finding the middle, reversing twice and comparing are each O(n), so the total time is O(n). Extra space is O(1). Copying the values into a Python list and comparing with its reverse is simpler, also O(n) time, but uses O(n) extra memory.',
    ],
    terms: ['linked-list', 'two-pointers', 'space-complexity'],
  },
  {
    slug: 'dsa-add-two-numbers',
    title: 'Add two numbers stored as linked lists',
    domain: 'dsa',
    side: 'ds',
    kind: 'code',
    track: 'Linked lists',
    level: 'Medium',
    points: 200,
    minutes: 20,
    live: true,
    summary: 'Add two huge numbers stored ones-digit-first as linked lists, carrying just like column addition on paper.',
    lesson: [
      'In school you added 342 and 465 by starting from the ones column, writing the digit and carrying the ten. Computers that handle numbers bigger than 64 bits do exactly the same thing, only with bigger "digits".',
      'Here each number is a linked list of decimal digits stored ones-digit first, so 342 is 2 -> 4 -> 3. That order is convenient: the first nodes are the ones column, which is where addition starts. Walk both lists together, add the two digits and the carry, write total % 10 and carry total // 10.',
      'Two details catch people out. The lists can be different lengths, so keep going while either list has digits. And a carry can be left over at the very end, as in 5 + 5 = 10 or 99999 + 1, which adds one more digit to the answer.',
    ],
    hood: {
      text: [
        'This is how arbitrary-precision integers work. CPython stores an int as an array of "digits" in base 2 to the power 30 on most platforms, with ob_digit[0] the least significant, and its addition loop walks those digits with a carry, just like this exercise in base 10.',
        'A dummy head node lets you append the first digit the same way as every other digit, and tail always points at the last node written. The result is a new list; the inputs are only read.',
        'The answer has at most max(len(a), len(b)) + 1 digits, so time and space are both linear in the number of digits.',
      ],
    },
    task: {
      statement: [
        'Write add_lists(a, b). a and b are non-negative integers stored as linked lists of digits 0-9, ones digit first. Neither has leading zeros (0 itself is a single node 0).',
        'Return a new linked list in the same format holding a + b. Do not change a or b.',
      ],
      example: 'a: 2 -> 4 -> 3   (342)\nb: 5 -> 6 -> 4   (465)\nadd_lists(a, b)  ->  7 -> 0 -> 8   (807)\n\n9 -> 9 -> 9 -> 9 -> 9  plus  1  ->  0 -> 0 -> 0 -> 0 -> 0 -> 1',
      rules: [
        'ListNode(val, next) is defined for you at the top of the file; keep it.',
        'Do not convert the whole number to a Python int and back; add digit by digit.',
        'Numbers can have about 4,000 digits, so avoid recursion.',
      ],
    },
    hints: [
      'Do it the way you add on paper, starting from the ones column. The lists already start there.',
      'Loop while a or b still has nodes, adding a.val, b.val (when present) and the carry. Write total % 10, carry total // 10.',
      'Change the loop condition to while a or b or carry, so a final carry becomes one last node.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Dropping the final carry, so 5 + 5 gives 0 instead of 0 -> 1.',
        'Stopping when the shorter list ends instead of continuing with the longer one.',
        'Writing the result into the input lists, which changes numbers the caller still needs.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'How CPython stores big integers',
          year: 'Ongoing',
          text: 'CPython\'s longintrepr.h defines an int as an array ob_digit whose value is the sum of ob_digit[i] * 2**(SHIFT*i), so the least significant digit comes first. PyLong_SHIFT is 30 on most builds, and sys.int_info reports it as bits_per_digit.',
          url: 'https://github.com/python/cpython/blob/3.12/Include/cpython/longintrepr.h',
        },
      ],
      tools: ['Python int (arbitrary precision)', 'Python decimal module', 'GMP (GNU Multiple Precision library)'],
      refs: [
        { label: 'CPython source: Include/cpython/longintrepr.h', url: 'https://github.com/python/cpython/blob/3.12/Include/cpython/longintrepr.h' },
        { label: 'Python docs: sys.int_info', url: 'https://docs.python.org/3/library/sys.html#sys.int_info' },
      ],
    },
    editorial: [
      'Use a dummy head and a tail pointer. While a, b or the carry is non-zero, add the current digits that exist plus the carry, append a new node holding total % 10, set carry = total // 10 and step each list that still has nodes. Return dummy.next.',
      'Each digit is visited once: O(max(m, n)) time, and the new list has at most max(m, n) + 1 nodes, so O(max(m, n)) space for the answer and O(1) beyond that.',
    ],
    terms: ['linked-list'],
  },
  {
    slug: 'dsa-bst-insert-search',
    title: 'Insert into and search a BST',
    domain: 'dsa',
    side: 'ds',
    kind: 'code',
    track: 'Trees',
    level: 'Easy',
    points: 100,
    minutes: 15,
    live: true,
    summary: 'Store roll numbers in a binary search tree: walk left for smaller and right for larger to insert or find one.',
    lesson: [
      'The library desk keeps student roll numbers in a binary search tree. The rule at every node is simple: everything in the left subtree is smaller and everything in the right subtree is larger. To look up a roll number, start at the top and go left or right at each node. You never need to look at the other side.',
      'Inserting is the same walk. Go left or right until the side you need is empty, then hang the new node there. Nothing else in the tree moves, and every existing subtree stays where it was.',
      'In a reasonably balanced tree each step halves what is left, so a search takes about log2(n) steps: around 20 for a million roll numbers. But if you insert numbers in sorted order, every new node goes to the right and the tree becomes a long chain. That is why production libraries use self-balancing trees.',
    ],
    hood: {
      text: [
        'Each TreeNode holds a value and two references, left and right. The BST property makes the tree behave like binary search over a sorted array, but with cheap inserts: there is no shifting of elements, only one new reference set at the bottom.',
        'The cost of search and insert is the height of the tree. Random inserts give a height of O(log n) on average; sorted inserts give a height of n. Red-black and AVL trees add a few rotations after each insert to keep the height O(log n).',
        'A loop that walks down with node = node.left or node.right uses O(1) extra memory. A recursive version uses one stack frame per level, which on a 1,500-level chain exceeds Python\'s default recursion limit of about 1,000.',
      ],
    },
    task: {
      statement: [
        'Write insert(root, val), which adds val to the BST rooted at root (None for an empty tree) and returns the root. If val is already present, change nothing.',
        'Write search(root, val), which returns the node holding val, or None.',
      ],
      example: 'root = None\nfor v in [50, 30, 70, 20, 40, 60, 80]: root = insert(root, v)\n\n        50\n      /    \\\n    30      70\n   /  \\    /  \\\n  20  40  60  80\n\nsearch(root, 60).val  ->  60\nsearch(root, 65)      ->  None',
      rules: [
        'The TreeNode class is already defined at the top of the file; do not rename it.',
        'Smaller values go left, larger go right; duplicates are ignored.',
        'Sorted inserts can build a chain 1,500 levels deep, so use loops, not recursion.',
        'Standard library only.',
      ],
    },
    hints: [
      'Both functions start at the root and choose one side at every node.',
      'For insert, keep walking while the child on the side you need exists. When it is None, put the new node there.',
      'Loop: if val == node.val: return root. If val < node.val: if node.left is None, set node.left = TreeNode(val) and return root; else node = node.left. Mirror for the right.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Attaching the new node directly under the root and overwriting the subtree that was there.',
        'Forgetting the empty-tree case: insert(None, v) must return a new node.',
        'Using recursion, which fails on long chains created by sorted input.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Red-black trees inside the Linux kernel',
          year: 'Ongoing',
          text: 'The Linux kernel\'s rbtree documentation lists many users of its red-black tree: I/O schedulers tracking requests, high-resolution timers, virtual memory areas, epoll file descriptors and more. A red-black tree is a BST that rebalances itself after inserts and deletes.',
          url: 'https://docs.kernel.org/core-api/rbtree.html',
        },
        {
          name: 'Java TreeMap',
          year: 'Ongoing',
          text: 'Java\'s TreeMap is documented as a red-black tree based NavigableMap that guarantees log(n) time for containsKey, get, put and remove.',
          url: 'https://docs.oracle.com/javase/8/docs/api/java/util/TreeMap.html',
        },
      ],
      tools: ['Java TreeMap', 'Linux rbtree', 'Python bisect (sorted-list alternative)'],
      refs: [
        { label: 'Linux kernel docs: Red-black Trees (rbtree) in Linux', url: 'https://docs.kernel.org/core-api/rbtree.html' },
        { label: 'Java SE 8 API: TreeMap', url: 'https://docs.oracle.com/javase/8/docs/api/java/util/TreeMap.html' },
      ],
    },
    editorial: [
      'Search: start at the root and loop, moving left when val is smaller and right when it is larger, until you find val or fall off the tree. Insert: if the tree is empty return a new node; otherwise walk the same way, and when the child on the needed side is None, attach a new TreeNode there. Stop early if val is already present.',
      'Both cost O(h) time where h is the height: O(log n) for a balanced tree, O(n) for a chain built from sorted input. The loops use O(1) extra space.',
    ],
    terms: ['bst', 'binary-tree', 'binary-search'],
  },
  {
    slug: 'dsa-lowest-common-ancestor',
    title: 'Lowest common ancestor in an org chart',
    domain: 'dsa',
    side: 'ds',
    kind: 'code',
    track: 'Trees',
    level: 'Medium',
    points: 200,
    minutes: 30,
    live: true,
    summary: 'Find the lowest manager who has both of two employees in their reporting line, by recording parents and climbing up.',
    lesson: [
      'During your internship, Tara in one team and Ravi in another disagree about an API. Who should settle it? Not the CEO if you can avoid it, but the closest manager who has both of them somewhere below. In a tree, that person is the lowest common ancestor (LCA).',
      'The org chart here is a binary tree (each person has at most two direct reports) and the names are not sorted, so you cannot steer by comparing names the way you would in a BST. You have to actually find where the two people sit.',
      'A simple, safe plan: walk the tree once and record each person\'s manager (their parent). Then collect everyone from p up to the top. Finally climb up from q; the first person you meet who is in that collection is the answer. Note that if p manages q, the answer is p itself.',
    ],
    hood: {
      text: [
        'TreeNode objects only point down, to left and right. A dictionary from node to parent adds the missing upward links. Keying it by id(node) makes two different people with the same name distinct, which is what you want.',
        'The walk uses an explicit stack, so a reporting chain thousands of levels deep is fine. You can stop the walk as soon as both p and q have parents recorded.',
        'The classic recursive answer (return the node where p is found in one subtree and q in the other) is elegant and O(n), but recursion depth equals tree height. For many queries on the same tree, binary lifting or Euler tour plus range-minimum answers each query in O(log n) or O(1) after preprocessing.',
      ],
    },
    task: {
      statement: [
        'Write lowest_common_ancestor(root, p, q). root is the top of a binary tree of TreeNode; p and q are nodes in that tree (they can be the same node).',
        'Return the lowest node that has both p and q in its subtree. A node counts as being in its own subtree.',
      ],
      example: '          Meera\n        /       \\\n     Arjun      Zoya\n    /    \\     /    \\\n Ravi   Bina Kiran  Anil\n        /  \\\n     Tara  Dev\n\nLCA(Tara, Ravi)  ->  Arjun\nLCA(Dev, Anil)   ->  Meera\nLCA(Arjun, Dev)  ->  Arjun',
      rules: [
        'The TreeNode class is already defined at the top of the file; do not rename it.',
        'Values are names, not sorted, and two people can share a name. Compare nodes with is, not values.',
        'Charts can be 3,000 levels deep or hold 30,000 people, so avoid deep recursion.',
        'Do not change the tree.',
      ],
    },
    hints: [
      'If you knew every person\'s manager, you could walk upwards from p and from q.',
      'Traverse with a stack and store parent[id(child)] = node. Then put p and all its ancestors in a set.',
      'Start at q and move to parent[id(q)] until the current node is in the set of p\'s ancestors. Return it.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Steering by value as if the tree were a BST, which gives wrong answers on unsorted trees.',
        'Forgetting that p can be an ancestor of q, in which case the answer is p.',
        'Matching people by name instead of by node, so duplicate names give the wrong person.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'git merge-base',
          year: 'Ongoing',
          text: 'Before a three-way merge, git merge-base finds the best common ancestor of two commits: one that is an ancestor of both and that no other common ancestor descends from. Commit history is a graph rather than a tree, so there can be more than one.',
          url: 'https://git-scm.com/docs/git-merge-base',
        },
        {
          name: 'Kraken 2 classifies DNA reads by LCA',
          year: 'Ongoing',
          text: 'The Kraken 2 sequence classifier stores, for each k-mer (or minimizer), the lowest common ancestor in the taxonomy of all genomes known to contain it, and uses those LCA labels to classify sequencing reads.',
          url: 'https://github.com/DerrickWood/kraken2/blob/master/docs/MANUAL.markdown',
        },
      ],
      tools: ['git merge-base', 'Kraken 2', 'NetworkX lowest_common_ancestor'],
      refs: [
        { label: 'Git docs: git-merge-base', url: 'https://git-scm.com/docs/git-merge-base' },
        { label: 'Kraken 2 manual', url: 'https://github.com/DerrickWood/kraken2/blob/master/docs/MANUAL.markdown' },
        { label: 'cp-algorithms: Lowest Common Ancestor', url: 'https://cp-algorithms.com/graph/lca.html' },
      ],
    },
    editorial: [
      'Walk the tree with an explicit stack, recording parent[id(child)] = node, until both p and q have been seen. Climb from p to the root, adding each node\'s id to a set. Then climb from q; the first node whose id is in the set is the lowest common ancestor.',
      'The walk is O(n) time and the parent map O(n) space; the two climbs are O(h). The recursive solution has the same O(n) time but uses O(h) call stack, which is risky in Python when the tree is a long chain.',
    ],
    terms: ['tree', 'binary-tree', 'dfs', 'git'],
  },
] satisfies Challenge[]
