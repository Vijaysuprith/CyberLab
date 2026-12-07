// Linked lists, batch 1: reverse, merge, cycle, middle, remove nth from end, LRU cache.
// Code lives in ../<slug>/starter.py, tests.py and solution.py.
import type { Challenge } from '../challenges'

export default [
  {
    slug: 'dsa-reverse-list',
    title: 'Reverse a linked list',
    domain: 'dsa',
    side: 'ds',
    kind: 'code',
    track: 'Linked lists',
    level: 'Easy',
    points: 100,
    minutes: 15,
    live: true,
    summary: 'Play a playlist backwards by flipping every next pointer in place, with three pointers and no copying.',
    lesson: [
      'Your college fest playlist app stores songs as a chain: each song knows only which song comes next. The DJ wants a "play in reverse" button for the closing set. You cannot jump to song 40 and walk backwards, because no song knows what came before it.',
      'You could copy every song into a Python list, reverse that and rebuild the chain, but that doubles the memory. The neater idea is to walk the chain once and turn each arrow around as you pass it. The only danger is that the moment you flip an arrow, you lose the road ahead, so you must remember it first.',
      'This "remember next, flip, step" loop is the most asked linked-list question in placement interviews, and the same pointer juggling appears in every harder list problem: palindrome checks, reversing in groups and reordering lists.',
    ],
    hood: {
      text: [
        'Each ListNode is a separate small object somewhere in memory. It holds two references: val (the song) and next (the address of the next node object, or None at the end). The list itself is just the reference to the first node, the head. Nothing stores the length or a pointer back.',
        'Reversing in place keeps every node exactly where it is in memory and changes only the next fields. You need three references: prev (the already-reversed part, starting as None), curr (the node being flipped) and nxt (saved copy of curr.next so the rest of the list is not lost). After the loop, curr is None and prev points to the old tail, which is the new head.',
        'A recursive version is shorter to write, but each node adds a Python stack frame, and CPython stops at about 1,000 frames by default (sys.getrecursionlimit()). A loop uses O(1) extra memory however long the list is.',
      ],
    },
    task: {
      statement: [
        'Write reverse_list(head). head is the first ListNode of a singly linked list, or None if the list is empty.',
        'Reverse the list in place and return the new head (the node that used to be last).',
      ],
      example: 'Kesariya -> Naatu Naatu -> Apna Bana Le -> None\nreverse_list(head)\nApna Bana Le -> Naatu Naatu -> Kesariya -> None\n\nreverse_list(None)  ->  None',
      rules: [
        'ListNode(val, next) is defined for you at the top of the file; keep it.',
        'Re-point the existing nodes. Do not create new ListNode objects.',
        'Lists can have up to 20,000 nodes, so avoid recursion.',
        'Standard library only.',
      ],
    },
    hints: [
      'Walking forward, every node should end up pointing at the node you just came from.',
      'Keep prev = None and curr = head. Before you change curr.next, save it, or the rest of the list is gone.',
      'Loop: nxt = curr.next; curr.next = prev; prev = curr; curr = nxt. When curr is None, return prev.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Returning curr (which is None after the loop) instead of prev.',
        'Writing curr.next = prev before saving curr.next, so the loop stops after one node.',
        'Forgetting that the old head must end up with next = None; if it still points at node 2, the reversed list loops forever.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Git history is a chain of parent pointers',
          year: 'Ongoing',
          text: 'Every Git commit stores the ID of its parent commit, so history naturally points from newest to oldest. To read it oldest-first, git log has a --reverse option that outputs the chosen commits in reverse order.',
          url: 'https://git-scm.com/docs/gitdatamodel',
        },
        {
          name: 'Linux kernel lists walk both ways',
          year: 'Ongoing',
          text: 'The Linux kernel uses circular doubly linked lists (struct list_head) and provides list_for_each_entry_reverse to iterate backwards. Storing a prev pointer avoids reversing, at the cost of one extra pointer per node.',
          url: 'https://www.kernel.org/doc/html/latest/core-api/list.html',
        },
      ],
      tools: ['git log --reverse', 'Linux kernel list.h', 'Python reversed() and list.reverse()'],
      refs: [
        { label: 'Git docs: the commit data model (parent commit IDs)', url: 'https://git-scm.com/docs/gitdatamodel' },
        { label: 'Git docs: --reverse in commit ordering options', url: 'https://git-scm.com/docs/rev-list-options' },
        { label: 'Linux kernel docs: Linked Lists in Linux', url: 'https://www.kernel.org/doc/html/latest/core-api/list.html' },
      ],
    },
    editorial: [
      'Iterate with three references. prev starts as None and curr as head. In each step, save nxt = curr.next, point curr.next back at prev, then move prev to curr and curr to nxt. When curr falls off the end, prev is the old tail and the new head.',
      'Time O(n): each node is visited once. Space O(1): only three references, whatever the length. The recursive version is also O(n) time but uses O(n) stack space and fails on long lists in Python.',
    ],
    terms: ['linked-list', 'two-pointers', 'space-complexity'],
  },
  {
    slug: 'dsa-merge-sorted-lists',
    title: 'Merge two sorted linked lists',
    domain: 'dsa',
    side: 'ds',
    kind: 'code',
    track: 'Linked lists',
    level: 'Easy',
    points: 100,
    minutes: 15,
    live: true,
    summary: 'Combine two time-sorted bus timetables into one sorted chain by splicing the existing nodes, using a dummy head.',
    lesson: [
      'Two bus routes stop at your college gate. Each depot sends its departures as a chain already sorted by time: 9:05, 9:20, 10:15 from one, 9:10, 9:30, 10:00 from the other. The notice board app wants a single list in time order.',
      'You could pour everything into a Python list and call sorted(), but that throws away the fact that both inputs are already sorted. Instead, look only at the two front buses. The earlier one is definitely next overall. Take it, step that chain forward and compare the two fronts again.',
      'This "compare the heads, take the smaller" step is the merge in merge sort, and the same idea merges sorted log files, sorted search results from many servers and sorted runs on disk in databases.',
    ],
    hood: {
      text: [
        'Nothing needs to be copied. Every node already exists in memory; the merge only rewrites next fields so the nodes form one chain. A tail reference marks the last node of the result so far, and each step sets tail.next to the smaller front node.',
        'The first node is awkward: before anything is merged there is no tail. A dummy (sentinel) node solves this. Create one throwaway ListNode, let tail start there, and at the end return dummy.next. The dummy is never part of the answer.',
        'When one chain runs out, the other is already sorted, so a single assignment tail.next = rest attaches it all. Using <= when comparing takes the node from the first list on ties, which keeps equal items in their original order (a stable merge).',
      ],
    },
    task: {
      statement: [
        'Write merge_lists(a, b). a and b are heads of linked lists sorted in ascending order; either can be None.',
        'Return the head of one sorted list made from all the nodes of both.',
      ],
      example: 'a: 905 -> 920 -> 1015\nb: 910 -> 930 -> 1000\nmerge_lists(a, b)  ->  905 -> 910 -> 920 -> 930 -> 1000 -> 1015\n\nmerge_lists(None, None)  ->  None',
      rules: [
        'ListNode(val, next) is defined for you at the top of the file; keep it.',
        'Splice the existing nodes together. A dummy node in front is fine, but do not copy the data into new nodes.',
        'When values are equal, the node from a comes first.',
        'Lists can have up to 10,000 nodes each, so avoid recursion.',
      ],
    },
    hints: [
      'The smallest remaining item is always at the front of a or at the front of b.',
      'Use a dummy node and a tail pointer. While both lists have nodes, attach the smaller front to tail and advance that list.',
      'After the loop, tail.next = a if a else b. Return dummy.next.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Stopping when one list runs out and forgetting to attach the rest of the other one.',
        'Special-casing the first node with a pile of if-statements instead of using a dummy head.',
        'Using < instead of <= and so taking b first on ties, which breaks stability when nodes carry more than a number.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Linux kernel list_sort',
          year: 'Ongoing',
          text: 'The kernel sorts its linked lists with list_sort(), a merge sort. Its merge() helper combines two sorted lists by relinking nodes and takes from the first list on ties, so the sort is stable.',
          url: 'https://android.googlesource.com/kernel/common/+/e7be56926397c/lib/list_sort.c',
        },
      ],
      tools: ['heapq.merge (merges many sorted inputs lazily)', 'sort -m (merge already sorted files)', 'Linux kernel list_sort()', 'Merge joins in PostgreSQL and other databases'],
      refs: [
        { label: 'Linux kernel source: lib/list_sort.c', url: 'https://android.googlesource.com/kernel/common/+/e7be56926397c/lib/list_sort.c' },
        { label: 'Linux kernel docs: Linked Lists in Linux', url: 'https://www.kernel.org/doc/html/latest/core-api/list.html' },
      ],
    },
    editorial: [
      'Create a dummy node and set tail = dummy. While both a and b are non-empty, compare a.val <= b.val, link the smaller node after tail, advance that list and move tail forward. When the loop ends, link whichever list still has nodes, then return dummy.next.',
      'Time O(n + m): each node is attached exactly once. Space O(1): only the dummy and a few references, because the existing nodes are reused. The recursive version is shorter but uses O(n + m) stack frames.',
    ],
    terms: ['linked-list', 'merge-sort', 'two-pointers'],
  },
  {
    slug: 'dsa-detect-cycle',
    title: 'Detect a cycle (tortoise and hare)',
    domain: 'dsa',
    side: 'ds',
    kind: 'code',
    track: 'Linked lists',
    level: 'Easy',
    points: 100,
    minutes: 15,
    live: true,
    summary: 'Find out whether a playlist chain loops back on itself, using a slow and a fast pointer and no extra memory.',
    lesson: [
      'A bug in the hostel music bot made "repeat all" link the last song back to an earlier one. Now the "show full playlist" screen never finishes loading: it keeps following next and never reaches the end. Before printing anything, the bot should ask: does this chain end, or does it loop?',
      'Counting steps does not help. A real playlist might have 5,000 songs, so "still going after 1,000 steps" proves nothing. You can remember every node you have visited in a set and stop when you see one again; that works but uses memory for every node.',
      'There is a cleverer way. Send two runners down the chain, one taking a step at a time and one taking two. If the chain ends, the fast one reaches the end. If it loops, the fast one eventually laps the slow one and they land on the same node. That is the tortoise and the hare.',
    ],
    hood: {
      text: [
        'A cycle means some node\'s next refers to a node that appeared earlier. Memory then holds a ring: following next never produces None. Two nodes can hold the same value (two songs with the same title) and still be different objects, so "seen before" must compare identity (is, or id()), never val.',
        'Why do the runners meet? Once both are inside a loop of length L, the hare gains exactly one node per step on the tortoise. The gap between them shrinks by one each step, so it hits zero within L steps. It cannot jump over the tortoise, because the gap changes by exactly one.',
        'Total work is O(n): the tortoise takes at most about n steps before they meet. Extra memory is just two references. A set of visited nodes is also O(n) time but needs O(n) memory, which matters when the "list" is huge or lives in a tiny embedded device.',
      ],
    },
    task: {
      statement: [
        'Write has_cycle(head). head is the first ListNode, or None.',
        'Return True if following next from head ever revisits a node, and False if it reaches None.',
      ],
      example: 'song A -> song B -> song C -> None             has_cycle  ->  False\nsong A -> song B -> song C -> (back to song A)  has_cycle  ->  True\nNone                                            has_cycle  ->  False',
      rules: [
        'ListNode(val, next) is defined for you at the top of the file; keep it.',
        'Do not change any node\'s val or next.',
        'Different nodes can have the same val.',
        'A set of visited nodes passes the tests; try for O(1) extra memory anyway.',
      ],
    },
    hints: [
      'Two runners on a circular track at different speeds will meet. On a straight road, the faster one just finishes.',
      'Start slow and fast at head. Move slow one step and fast two steps each round. Stop if fast or fast.next is None.',
      'while fast and fast.next: slow = slow.next; fast = fast.next.next; if slow is fast: return True. After the loop, return False.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Remembering values instead of nodes: two different songs called "Intro" look like a cycle that is not there.',
        'Checking only fast.next before fast.next.next, which raises AttributeError when fast itself is None on even-length lists.',
        'Marking visited nodes by changing val or next. It works but damages the data the caller still needs. A set is fine (O(n) memory); Floyd\'s method needs none.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Floyd\'s algorithm, credited by Knuth',
          year: '1969',
          text: 'The tortoise-and-hare method first appeared in print in Donald Knuth\'s The Art of Computer Programming, Vol. II (1969), which credited it to Robert W. Floyd. Floyd\'s own published papers do not describe it, so the name may be a misattribution.',
          url: 'https://en.wikipedia.org/wiki/Cycle_detection',
        },
        {
          name: 'Brent\'s faster variant for factoring',
          year: '1980',
          text: 'Richard Brent published an improved cycle-finding method in 1980 and used it to speed up Pollard\'s rho integer factorisation algorithm by about 24%. Cycle detection is also used to test pseudorandom number generators.',
          url: 'https://en.wikipedia.org/wiki/Cycle_detection',
        },
      ],
      tools: ['Python set and id() for visited-node checks', 'Pollard\'s rho factorisation', 'Pseudorandom number generator testing', 'Shape analysis in static analysers'],
      refs: [
        { label: 'Wikipedia: Cycle detection (Floyd, Brent, history)', url: 'https://en.wikipedia.org/wiki/Cycle_detection' },
      ],
    },
    editorial: [
      'Floyd\'s tortoise and hare: set slow = fast = head. While fast and fast.next are not None, move slow one step and fast two steps; if they ever refer to the same node (slow is fast), there is a cycle. If the loop ends because fast ran out of nodes, there is no cycle.',
      'Time O(n), extra space O(1). The set-of-visited-nodes approach is equally fast, O(n), but stores up to n references. Both must compare node identity, not values.',
    ],
    terms: ['linked-list', 'two-pointers', 'space-complexity', 'hash-set'],
  },
  {
    slug: 'dsa-middle-node',
    title: 'Find the middle of a linked list',
    domain: 'dsa',
    side: 'ds',
    kind: 'code',
    track: 'Linked lists',
    level: 'Easy',
    points: 100,
    minutes: 10,
    live: true,
    summary: 'Find the halfway node of a chain in one pass, by sending one pointer twice as fast as the other.',
    lesson: [
      'A transit app stores a bus route as a chain of stops, each pointing to the next. Two friends at opposite ends of the route want to meet halfway. With an array you would jump to index n // 2, but a chain has no indexes; you only ever have the first stop.',
      'One way is to walk the whole route to count the stops, then walk again to the halfway point: two passes. There is a neater trick. Send two pointers from the start, one moving one stop at a time and one moving two. When the fast one reaches the end, the slow one has covered exactly half the distance.',
      'Finding the middle is a building block: merge sort on a linked list splits there, and a palindrome check reverses the second half from there. It is the same fast-and-slow idea as cycle detection.',
    ],
    hood: {
      text: [
        'A linked list has no length field and no index. Reaching position k means following k next references from the head, one node at a time. So "jump to the middle" is O(n) no matter how you do it; the question is whether you scan once or twice.',
        'With slow moving one node and fast moving two, after k rounds slow is at position k and fast at 2k. The loop stops when fast is None or fast.next is None, which is when 2k reaches the end. Then slow sits at n // 2 (counting from 0): the exact middle for odd n and the second of the two middles for even n.',
        'You return the node object itself, not its value. The caller can then cut the list there or read on from that node; returning a value would lose the position.',
      ],
    },
    task: {
      statement: [
        'Write middle_node(head). head is the first ListNode, or None.',
        'Return the middle node. If the list has an even number of nodes, return the second of the two middle nodes. Return None for an empty list.',
      ],
      example: 'Majestic -> Corporation -> Shanthinagar -> Jayanagar -> Banashankari\nmiddle_node(head)  ->  the Shanthinagar node\n\n1 -> 2 -> 3 -> 4 -> 5 -> 6\nmiddle_node(head)  ->  the node with val 4   # second middle',
      rules: [
        'ListNode(val, next) is defined for you at the top of the file; keep it.',
        'Return the node object, not its value. Values can repeat.',
        'Do not change the list.',
        'Lists can have up to 10,000 nodes.',
      ],
    },
    hints: [
      'If one walker moves twice as fast as another, where is the slow one when the fast one finishes?',
      'Start slow and fast at head. Keep going while fast and fast.next are not None.',
      'Each round: slow = slow.next; fast = fast.next.next. Return slow.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Using (n - 1) // 2 steps, which returns the first middle on even-length lists instead of the second.',
        'Testing only fast.next in the loop condition, which crashes when fast becomes None.',
        'Searching for the middle by value; with repeated values that returns the wrong node.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'git bisect checks out the middle commit',
          year: 'Ongoing',
          text: 'To find the commit that introduced a bug, git bisect uses binary search: given a good and a bad commit, it selects a commit in the middle of that range of history, checks it out, and asks you whether it is good or bad.',
          url: 'https://git-scm.com/docs/git-bisect/2.43.0',
        },
      ],
      tools: ['git bisect', 'Linux kernel list_sort() (merge sort on linked lists)', 'Python itertools.islice for skipping ahead in an iterator'],
      refs: [
        { label: 'Git docs: git bisect', url: 'https://git-scm.com/docs/git-bisect/2.43.0' },
        { label: 'Wikipedia: Cycle detection (the same two-speed pointer idea)', url: 'https://en.wikipedia.org/wiki/Cycle_detection' },
      ],
    },
    editorial: [
      'Two pointers from head: slow moves one node per round, fast moves two, and the loop runs while fast and fast.next are not None. When it stops, slow is at index n // 2, the middle (or the second middle for even n).',
      'Time O(n), with one pass instead of two. Space O(1). Counting first and then walking n // 2 steps is also O(n) and correct; the two-pointer version is just tidier and is the pattern interviewers look for.',
    ],
    terms: ['linked-list', 'two-pointers'],
  },
  {
    slug: 'dsa-remove-nth-end',
    title: 'Remove the nth node from the end',
    domain: 'dsa',
    side: 'ds',
    kind: 'code',
    track: 'Linked lists',
    level: 'Medium',
    points: 200,
    minutes: 25,
    live: true,
    summary: 'Delete the nth most recent page from a browsing history chain in one pass, keeping a fixed gap between two pointers.',
    lesson: [
      'Your browser history is kept as a chain from the oldest page to the newest, each entry pointing to the next. You opened the placement results page on a shared lab computer and want to delete just that visit: the 2nd most recent one. You only have the oldest entry in hand, and nothing points backwards.',
      'Counting from the end is easy with an array. With a chain you could walk it once to count the length L, then walk again to position L - n. But there is a one-pass trick: start a second pointer n steps ahead. Move both together. When the leader reaches the last node, the follower is exactly n nodes behind the end.',
      'The interview catch is deleting the very first node. Then there is no node before it to re-link. A dummy node placed in front of the head removes that special case, the same tool you use when merging lists.',
    ],
    hood: {
      text: [
        'To delete a node from a singly linked list, you change the next of the node before it: prev.next = prev.next.next. The removed node is then unreachable from the head, and Python\'s garbage collector frees it once nothing else refers to it. So the real target is the node just before the one to delete.',
        'With a dummy in front, fast first moves n steps from the dummy. Then fast and slow move together until fast.next is None (fast on the last node). The gap between them is n nodes, so slow is the node right before the n-th from the end, even when that is the dummy itself because the head must go.',
        'Return dummy.next, not the old head: if the head was deleted, dummy.next now points to the second node (or None if the list had one node).',
      ],
    },
    task: {
      statement: [
        'Write remove_nth_from_end(head, n). head is the first ListNode; n = 1 means the last node.',
        'Remove the n-th node from the end and return the head of the resulting list (None if it becomes empty).',
      ],
      example: 'portal -> mail -> youtube -> leetcode -> placements -> results\nremove_nth_from_end(head, 2)\nportal -> mail -> youtube -> leetcode -> results\n\nremove_nth_from_end(only_page, 1)  ->  None',
      rules: [
        'ListNode(val, next) is defined for you at the top of the file; keep it.',
        '1 <= n <= length of the list; the list has at least one node.',
        'Unlink the node in place; do not rebuild the list.',
        'Lists can have up to 20,000 nodes. Aim for one pass.',
      ],
    },
    hints: [
      'If one pointer starts n nodes ahead and both move at the same speed, the gap never changes.',
      'Put a dummy node in front of head and start both pointers there. Move fast n steps first.',
      'Then while fast.next: move both. Now slow.next is the node to delete: slow.next = slow.next.next; return dummy.next.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Not handling n equal to the length: the head itself must go, and without a dummy, fast becomes None and fast.next crashes.',
        'Stopping the follower on the node to delete instead of the node before it; a singly linked node cannot unlink itself.',
        'Returning the old head after it was removed, so the "deleted" page is still the start of the history.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Linux list_del poisons removed nodes',
          year: 'Ongoing',
          text: 'Removing an entry from a kernel linked list with list_del() re-links its neighbours and then poisons the removed entry\'s prev and next pointers, so any code that keeps using a deleted node is noticed instead of silently corrupting the list.',
          url: 'https://www.kernel.org/doc/html/latest/core-api/list.html',
        },
      ],
      tools: ['Linux kernel list_del() and list_move()', 'collections.deque with maxlen (keeps only the last N items)', 'Python del on list slices'],
      refs: [
        { label: 'Linux kernel docs: Linked Lists in Linux', url: 'https://www.kernel.org/doc/html/latest/core-api/list.html' },
        { label: 'Python docs: collections.deque', url: 'https://docs.python.org/3/library/collections.html#collections.deque' },
      ],
    },
    editorial: [
      'Add a dummy node before head and start fast and slow there. Advance fast n times, then advance both until fast.next is None. slow now sits just before the target, so slow.next = slow.next.next removes it. Return dummy.next, which is correct even when the head was removed.',
      'Time O(L) in a single pass, space O(1). The two-pass version (count the length, then walk to position L - n) is also O(L) and perfectly acceptable; the gap trick saves the second walk and is the one interviewers usually ask for.',
    ],
    terms: ['linked-list', 'two-pointers'],
  },
  {
    slug: 'dsa-lru-cache',
    title: 'Build an LRU cache',
    domain: 'dsa',
    side: 'ds',
    kind: 'code',
    track: 'Linked lists',
    level: 'Medium',
    points: 200,
    minutes: 35,
    live: true,
    summary: 'Keep the most recently used profile photos in a fixed-size cache, evicting the least recently used one in O(1) with a dict and a doubly linked list.',
    lesson: [
      'The campus app shows profile photos next to every message in the college group chat. Fetching a photo from the server is slow, so the app keeps a few hundred in memory. When the cache is full and a new photo arrives, which one should go? The one nobody has looked at for the longest time: the least recently used (LRU).',
      'You need two things to be fast. Looking up a photo by name must be O(1), which a dict gives you. And you must always know which entry was used least recently and move an entry to "just used" on every read, also in O(1). A Python list fails here: removing from the middle shifts every element.',
      'The classic answer pairs the dict with a doubly linked list ordered by recency. The dict jumps straight to a node; the node\'s prev and next let you unlink it and move it to the front in a few pointer changes. Caches in web servers, databases and operating systems are built on this idea or approximations of it.',
    ],
    hood: {
      text: [
        'Each entry is a Node(key, value, prev, next). The list runs from most recently used (just after a head sentinel) to least recently used (just before a tail sentinel). The dict maps key to node. Sentinels mean every real node always has a prev and a next, so unlinking never needs an if-statement for the ends.',
        'get(key): look up the node in the dict, unlink it (node.prev.next = node.next; node.next.prev = node.prev) and re-insert it right after head. put(key, value): if the key exists, update and move it to the front; otherwise create a node at the front, and if the size is now over capacity, remove tail.prev from the list and its key from the dict. That is why the node stores its key: eviction finds the node first and then must delete the dict entry.',
        'CPython\'s own functools.lru_cache keeps exactly this structure, a dict plus a circular doubly linked list, and the pure-Python OrderedDict in CPython\'s source is built the same way: a dict that maps keys to links in a doubly linked list with a sentinel.',
      ],
    },
    task: {
      statement: [
        'Write class LRUCache with __init__(self, capacity), get(self, key) and put(self, key, value).',
        'get returns the value for key, or -1 if it is not cached, and counts as a use. put inserts or updates the key (also a use); if the cache then holds more than capacity keys, evict the least recently used one.',
      ],
      example: 'c = LRUCache(2)\nc.put("riya", "riya.jpg")\nc.put("arjun", "arjun.jpg")\nc.get("riya")              ->  "riya.jpg"   # riya is now most recent\nc.put("meera", "meera.jpg")  # full: evicts arjun\nc.get("arjun")             ->  -1',
      rules: [
        'capacity is at least 1. Keys are hashable; values can be anything.',
        'get and put should both run in O(1) average time.',
        'A Node(key, value) class with prev and next is provided if you want it.',
        'collections.OrderedDict is allowed, but try the dict + doubly linked list version to see how it works.',
      ],
    },
    hints: [
      'You need fast lookup by key and a fast way to move any entry to the "most recent" end. One structure cannot do both alone.',
      'Keep a dict from key to Node, and a doubly linked list with head and tail sentinels where head.next is the most recent and tail.prev the least recent.',
      'Write two helpers, _unlink(node) and _push_front(node). get: unlink + push_front. put: update or create, push_front, and if len(dict) > capacity, unlink tail.prev and delete its key.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Evicting the oldest inserted key (FIFO) instead of the least recently used one, because get or an update did not move the key to the front.',
        'Removing the node from the list but forgetting to delete its key from the dict (or the other way round), so the size check drifts.',
        'Using OrderedDict is fine and short (move_to_end on every use, popitem(last=False) to evict), but interviewers usually ask you to build the linked list yourself.',
        'Storing state on the class instead of on self, so two caches share entries.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Redis approximates LRU to save memory',
          year: 'Ongoing',
          text: 'With the allkeys-lru policy, Redis does not keep an exact LRU list. It samples a small number of keys (set by maxmemory-samples) and evicts the one idle longest, because a true LRU costs more memory. Redis 4.0 added LFU (least frequently used) eviction as an alternative.',
          url: 'https://redis.io/docs/latest/develop/reference/eviction/',
        },
        {
          name: 'Memcached\'s segmented LRU',
          year: '2018',
          text: 'Memcached originally kept each LRU as a doubly linked list: new items at the head, evictions from the tail, accessed items moved back to the head. A segmented LRU with HOT, WARM and COLD queues became the default in version 1.5.0, as the project described in a 2018 post.',
          url: 'https://memcached.org/blog/modern-lru/',
        },
        {
          name: 'Linux page cache: active and inactive lists',
          year: 'Ongoing',
          text: 'The Linux kernel keeps page-cache pages on an active list (hot pages) and an inactive list (reclaim candidates). Mel Gorman\'s guide to the kernel\'s memory manager notes these are LRU-like but not kept in strict LRU order.',
          url: 'https://www.kernel.org/doc/gorman/html/understand/understand013.html',
        },
      ],
      tools: ['functools.lru_cache', 'collections.OrderedDict', 'Redis (allkeys-lru, allkeys-lfu)', 'Memcached', 'Linux page cache'],
      refs: [
        { label: 'Redis docs: key eviction', url: 'https://redis.io/docs/latest/develop/reference/eviction/' },
        { label: 'Memcached blog: Replacing the cache replacement algorithm in memcached', url: 'https://memcached.org/blog/modern-lru/' },
        { label: 'Mel Gorman: Understanding the Linux Virtual Memory Manager, page frame reclamation', url: 'https://www.kernel.org/doc/gorman/html/understand/understand013.html' },
        { label: 'CPython source: functools.py (lru_cache)', url: 'https://github.com/python/cpython/blob/main/Lib/functools.py' },
      ],
    },
    editorial: [
      'Combine a dict (key -> node) with a doubly linked list ordered by recency, using head and tail sentinels. get looks up the node, moves it to the front and returns its value, or -1. put updates and moves an existing node, or inserts a new one at the front; if the dict now exceeds capacity, unlink tail.prev and delete its key from the dict.',
      'Every operation is a dict lookup plus a constant number of pointer changes, so get and put are O(1) average time; space is O(capacity). OrderedDict (move_to_end on every use, popitem(last=False) to evict) does the same job in a few lines. A plain list of keys works but makes every use O(capacity).',
    ],
    terms: ['linked-list', 'hash-map'],
  },
] satisfies Challenge[]
