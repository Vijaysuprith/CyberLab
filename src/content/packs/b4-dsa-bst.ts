// Balanced trees, batch 4 (BST basics): delete a key, build a balanced BST from a sorted list,
// range query, balance factors and the AVL check.
// Code lives in ../<slug>/starter.py, tests.py and solution.py.
import type { Challenge } from '../challenges'

export default [
  {
    slug: 'dsa-bst-delete',
    title: 'Delete a key from a BST (all three cases)',
    domain: 'dsa',
    side: 'ds',
    kind: 'code',
    track: 'Balanced trees',
    level: 'Medium',
    points: 200,
    minutes: 30,
    live: true,
    summary: 'Remove a roll number from a binary search tree, handling a leaf, a node with one child and a node with two children, without breaking the sorted order.',
    lesson: [
      'The department office keeps the roll numbers of a section in a binary search tree so it can look anyone up quickly. Mid-semester a student drops out, and their roll number has to go. Adding to a BST is easy: walk down and hang the new node where the walk falls off. Removing is where people get it wrong, because the node you remove may be holding up a whole subtree.',
      'There are three cases. A leaf has nothing under it, so you just cut it off. A node with one child is replaced by that child: the child\'s subtree was already on the correct side of the parent, so the order still holds. A node with two children cannot simply vanish, because two subtrees would need one slot.',
      'For the third case, find the in-order successor: the smallest value in the node\'s right subtree (go right once, then left as far as you can). It is larger than everything on the left and smaller than everything else on the right, so it can take the deleted node\'s place. Copy its value up, then delete the successor node, which never has a left child, so it is always case 1 or case 2.',
    ],
    hood: {
      text: [
        'Deletion is a search followed by a small pointer change. Walking down from the root you keep track of the parent, because removing a node means changing the parent\'s left or right pointer. If the node is the root there is no parent, and the function must return the new root instead; that is why delete returns a tree rather than nothing.',
        'In the two-children case the successor is found by one step right and then a walk left, so the whole delete costs O(h), where h is the height. The successor has no left child (otherwise that child would be smaller and would be the successor), so unlinking it is one pointer assignment: its parent takes its right child. Using the in-order predecessor (largest value on the left) works just as well; libraries pick one.',
        'Plain BST deletion does nothing about balance. Delete enough nodes from one side and the tree drifts towards a chain with h close to n. AVL and red-black trees run the same three cases and then walk back up, recolouring or rotating, so that h stays O(log n).',
      ],
    },
    task: {
      statement: [
        'Write delete(root, key). root is a binary search tree of TreeNode with distinct values (or None).',
        'Remove the node holding key and return the root of the resulting tree. If key is not in the tree, return the tree unchanged.',
        'When the node has two children, replace it with its in-order successor (the smallest value in its right subtree).',
      ],
      example: '          2050\n        /      \\\n     2020      2080\n    /    \\     /   \\\n  2010  2030 2070  2090\n                \\\n               2075\n\ndelete(root, 2010)  ->  leaf removed\ndelete(root, 2070)  ->  2075 takes its place\ndelete(root, 2050)  ->  new root holds 2070,\n                        2075 moves up under 2080',
      rules: [
        'The TreeNode class is already defined at the top of the file; do not rename it.',
        'You may change the tree in place; return its root, which may be a different node or None.',
        'Tests check the in-order walk afterwards, that the tree is still a BST, and in the two-children case that the successor took the node\'s place.',
        'Hidden tests delete from a 4,000-deep chain, so avoid deep recursion.',
      ],
    },
    hints: [
      'Walk down from the root to the key, remembering the parent. What changes in the parent\'s pointers in each of the three cases?',
      'Leaf or one child: the parent\'s pointer to the node should point at node.left or node.right (whichever exists, or None). If there is no parent, that child is the new root.',
      'Two children: go to node.right, then keep going left; that is the successor. Copy its value into the node, then unlink the successor by giving its parent the successor\'s right child (careful when the successor is node.right itself).',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Treating a two-children node like the one-child case and keeping only one subtree, which silently loses the other half.',
        'Forgetting that the successor may be the node\'s right child itself, so its parent is the node being deleted and the pointer to fix is .right, not .left.',
        'Not returning the new root when the root is deleted, so the caller keeps a pointer to a node that is no longer in the tree.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Java TreeMap.remove on a red-black tree',
          year: 'Ongoing',
          text: 'java.util.TreeMap is "a Red-Black tree based NavigableMap implementation" with guaranteed log(n) time for containsKey, get, put and remove. Removing a key is a BST delete followed by recolouring and rotations to keep the tree balanced.',
          url: 'https://cr.openjdk.org/~alanb/sc-jdk26/api/java.base/java/util/TreeMap.html',
        },
        {
          name: 'Linux kernel rbtree',
          year: 'Ongoing',
          text: 'The Linux kernel uses red-black trees for things such as high-resolution timers, epoll and the HTB packet scheduler, where entries are added and removed all the time. Callers write the search themselves and then call the kernel helpers to rebalance after an insert or to erase a node.',
          url: 'https://www.kernel.org/doc/html/latest/core-api/rbtree.html',
        },
      ],
      tools: ['Java TreeMap', 'C++ std::map', 'Linux kernel rbtree', 'PostgreSQL B-tree indexes'],
      refs: [
        { label: 'Java docs: TreeMap', url: 'https://cr.openjdk.org/~alanb/sc-jdk26/api/java.base/java/util/TreeMap.html' },
        { label: 'Linux kernel docs: Red-black Trees (rbtree) in Linux', url: 'https://www.kernel.org/doc/html/latest/core-api/rbtree.html' },
      ],
    },
    editorial: [
      'Search for the key while tracking its parent. If it is missing, return root. If the node has two children, find the successor by stepping right once and then left to the end, copy the successor\'s value into the node, and unlink the successor (its parent takes its right child). Otherwise take child = node.left or node.right; if there is no parent return child as the new root, else point the parent\'s matching side at child.',
      'Every step moves one level down the tree, so time is O(h) where h is the height (O(log n) when balanced, O(n) for a chain), and the iterative version uses O(1) extra space. A recursive version is shorter but uses O(h) stack and fails on very deep chains in Python.',
    ],
    terms: ['bst', 'binary-tree'],
  },
  {
    slug: 'dsa-sorted-array-to-bst',
    title: 'Build a balanced BST from a sorted roll list',
    domain: 'dsa',
    side: 'ds',
    kind: 'code',
    track: 'Balanced trees',
    level: 'Easy',
    points: 100,
    minutes: 15,
    live: true,
    summary: 'Turn a sorted list of roll numbers into a binary search tree of minimum height by making the middle value the root, again and again.',
    lesson: [
      'The exam cell exports the class list already sorted by roll number. If you insert those numbers into a binary search tree one by one, each new number is larger than everything before it, so it always goes right. You end up with a chain 60 nodes tall for a class of 60, and every lookup walks the whole list.',
      'Since you have all the numbers up front, you can do much better. Make the middle roll number the root: half the class is smaller and goes on the left, half is larger and goes on the right. Then do the same with each half, and with each quarter, until nothing is left.',
      'Each level of the tree halves the work, so the tree is about log2(n) levels tall: 6 levels for 60 students, 16 for 60,000. That is the shortest a binary tree with n nodes can be, and it is the starting point a balanced tree like AVL tries to keep while values come and go.',
    ],
    hood: {
      text: [
        'A binary tree of height h holds at most 2^h - 1 nodes (1 + 2 + 4 + ... per level), so n nodes need a height of at least ceil(log2(n + 1)). Choosing the middle index splits the remaining n - 1 values into two halves whose sizes differ by at most one, and by induction each half reaches that minimum, so the whole tree does too.',
        'The recursion works on index ranges [lo, hi) of the original list rather than on slices, so no values are copied. Each value becomes exactly one node, so the build is O(n) time. The call stack is only as deep as the tree, about log2(n) frames, so recursion is safe here even for very long lists.',
        'With an even count there are two middles; picking (lo + hi) // 2 or the one before both give a minimum-height tree, just a different shape. The tree you get also has every balance factor in {-1, 0, 1}, so it is a valid AVL tree.',
      ],
    },
    task: {
      statement: [
        'Write sorted_to_bst(rolls). rolls is a list of distinct integers in increasing order.',
        'Return the root of a binary search tree of TreeNode holding every value, with the smallest possible height. Return None for an empty list.',
      ],
      example: 'rolls = [2101, 2102, 2103, 2104, 2105, 2106, 2107]\n\nsorted_to_bst(rolls):\n\n          2104\n        /      \\\n     2102      2106\n    /    \\    /    \\\n  2101  2103 2105  2107',
      rules: [
        'The TreeNode class is already defined at the top of the file; do not rename it.',
        'Height counts nodes on the longest root-to-leaf path (a single node has height 1). For n values it must be at most ceil(log2(n + 1)).',
        'With an even number of values either middle is fine; the tests only check the in-order walk and the height (and, for an odd count of 7, that the true middle is the root).',
        'Do not change the input list. A hidden test uses 60,000 values.',
      ],
    },
    hints: [
      'Which value should be the root so that the left and right sides get the same number of values?',
      'The middle one. Then the values before it form the left subtree and the values after it the right subtree, built the same way.',
      'Write a helper build(lo, hi) for rolls[lo:hi]: return None if lo >= hi; otherwise mid = (lo + hi) // 2, make TreeNode(rolls[mid]), and set its left to build(lo, mid) and right to build(mid + 1, hi).',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Inserting the sorted values one by one, which gives a valid BST but a chain of height n.',
        'Slicing the list at every level (rolls[:mid], rolls[mid + 1:]), which still works but copies O(n log n) values in total.',
        'Off-by-one errors in the ranges, such as build(lo, mid - 1) with an exclusive hi, which drops a value from the tree.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'AVL trees (Adelson-Velsky and Landis, 1962)',
          year: '1962',
          text: 'G. M. Adelson-Velsky and E. M. Landis described the first self-balancing BST in "An algorithm for the organization of information". In an AVL tree the heights of a node\'s two subtrees differ by at most one, which keeps look-up, insert and delete at O(log n). The tree built here meets that rule from the start.',
          url: 'https://xlinux.nist.gov/dads//HTML/avltree.html',
        },
        {
          name: 'PostgreSQL B-tree indexes',
          year: 'Ongoing',
          text: 'CREATE INDEX in PostgreSQL builds a B-tree by default. A B-tree is a wide search tree that stays balanced, the same goal as the minimum-height tree you build here.',
          url: 'https://www.postgresql.org/docs/18/indexes-types.html',
        },
      ],
      tools: ['Python bisect', 'Java TreeMap', 'PostgreSQL B-tree indexes', 'C++ std::map'],
      refs: [
        { label: 'NIST DADS: AVL tree', url: 'https://xlinux.nist.gov/dads//HTML/avltree.html' },
        { label: 'PostgreSQL 18 docs: Index Types', url: 'https://www.postgresql.org/docs/18/indexes-types.html' },
      ],
    },
    editorial: [
      'Recurse on index ranges. build(lo, hi) returns None for an empty range; otherwise it takes mid = (lo + hi) // 2, creates a node for rolls[mid], and builds the left child from [lo, mid) and the right child from [mid + 1, hi). Call build(0, len(rolls)).',
      'Every value becomes one node and each call does constant work besides its two recursive calls, so time is O(n). Extra space is O(log n) for the call stack, plus the O(n) nodes of the tree itself.',
    ],
    terms: ['bst', 'binary-tree', 'recursion', 'divide-and-conquer'],
  },
  {
    slug: 'dsa-bst-range-query',
    title: 'Find every train between two times (BST range query)',
    domain: 'dsa',
    side: 'ds',
    kind: 'code',
    track: 'Balanced trees',
    level: 'Medium',
    points: 200,
    minutes: 25,
    live: true,
    summary: 'List every departure time between lo and hi in a BST timetable, in order, skipping the subtrees that cannot hold an answer.',
    lesson: [
      'You are at the station after college and want any train leaving between 18:00 and 19:30. A railway enquiry screen does this all day: given a window of time, list every departure inside it, in order. Here the timetable is a binary search tree keyed by departure time in minutes after midnight (18:00 is 1080).',
      'You could walk the whole tree in order and keep the times that fall in the window, but a busy junction has thousands of departures and you want maybe six. The BST order tells you where not to look: if a node leaves before your window, everything in its left subtree leaves even earlier, so skip it. If a node leaves after your window, everything to its right is even later.',
      'So the walk only goes down paths that can still hold an answer, collects the times inside the window in sorted order, and stops as soon as it passes hi. On a balanced tree that costs about log2(n) steps to find the start plus one step per train you report.',
    ],
    hood: {
      text: [
        'The iterative in-order walk keeps a stack of nodes waiting to be visited. The pruned version changes only the push step: while going left, a node with value < lo is not pushed; you jump to its right child instead, because it and its left subtree are all too early. Nodes that are pushed are all >= lo.',
        'Popping then yields keys >= lo in increasing order. The first popped key greater than hi ends the whole search, because every key after it in in-order is larger still. The cost is O(h + k), where h is the height and k is the number of keys reported; without pruning it is O(n) whatever the window.',
        'This is the operation that ordered maps expose as range views: Java\'s TreeMap.subMap(lo, true, hi, true), and SQL\'s WHERE t BETWEEN lo AND hi on a B-tree index. A hash table cannot answer it at all without scanning every key, which is the main reason to choose a tree.',
      ],
    },
    task: {
      statement: [
        'Write range_query(root, lo, hi). root is a binary search tree of TreeNode with distinct integer keys (or None).',
        'Return a list of every key k with lo <= k <= hi, in increasing order. If lo > hi, return [].',
      ],
      example: '              600\n            /     \\\n         360       900\n        /   \\     /    \\\n      300   480 780    1320\n              \\        /\n              555    1050\n\nrange_query(root, 420, 800)  ->  [480, 555, 600, 780]\nrange_query(root, 480, 900)  ->  [480, 555, 600, 780, 900]\nrange_query(root, 601, 779)  ->  []',
      rules: [
        'The TreeNode class is already defined at the top of the file; do not rename it.',
        'Both bounds are inclusive: a train leaving exactly at lo or hi is in the answer.',
        'Do not change the tree. Keys may be negative.',
        'Hidden tests use 4,000-deep chains and 40 queries on a 50,000-key BST, so avoid deep recursion and do not rebuild the sorted list for every query.',
      ],
    },
    hints: [
      'If a node\'s key is smaller than lo, which of its subtrees can still contain an answer?',
      'Only the right one. And once you visit a key larger than hi in sorted order, nothing after it can be in the window.',
      'Do an in-order walk with a stack. When moving left, if node.val < lo go to node.right instead of pushing. When you pop a node, stop if its value is > hi; otherwise append it and continue from its right child.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Using < instead of <= on the bounds, which drops the train leaving exactly at lo or hi.',
        'Pruning the wrong side: when node.val < lo it is the left subtree that is too early, not the right.',
        'Walking the whole tree for every query. The answer is right, but each query costs O(n) instead of O(h + k).',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'PostgreSQL B-tree range scans',
          year: 'Ongoing',
          text: 'PostgreSQL\'s default index type is a B-tree, and the docs list <, <=, =, >= and > and BETWEEN as the comparisons it can serve. A query like WHERE departure BETWEEN 1080 AND 1170 descends to the first matching key and reads forward, just like this walk.',
          url: 'https://www.postgresql.org/docs/18/indexes-types.html',
        },
        {
          name: 'Java TreeMap range views',
          year: 'Ongoing',
          text: 'java.util.TreeMap is a red-black tree that offers subMap, headMap and tailMap: views of the keys in a range, in sorted order, without scanning the whole map.',
          url: 'https://cr.openjdk.org/~alanb/sc-jdk26/api/java.base/java/util/TreeMap.html',
        },
      ],
      tools: ['PostgreSQL B-tree indexes', 'Java TreeMap.subMap', 'Python bisect', 'C++ std::map lower_bound / upper_bound'],
      refs: [
        { label: 'PostgreSQL 18 docs: Index Types', url: 'https://www.postgresql.org/docs/18/indexes-types.html' },
        { label: 'Java docs: TreeMap', url: 'https://cr.openjdk.org/~alanb/sc-jdk26/api/java.base/java/util/TreeMap.html' },
      ],
    },
    editorial: [
      'Run an iterative in-order walk with two changes. While descending left, a node with val < lo is skipped by moving to its right child instead of being pushed. After popping, if the key is > hi, stop; otherwise append it and move to its right child. The keys come out sorted, so no final sort is needed.',
      'The walk touches O(h) nodes to reach the first key >= lo and then O(1) amortised work per reported key, so time is O(h + k) and space is O(h) for the stack. On a balanced tree that is O(log n + k), against O(n) for a full walk.',
    ],
    terms: ['bst', 'binary-tree', 'stack', 'dfs'],
  },
  {
    slug: 'dsa-balance-factors',
    title: 'Balance factors: is this tree AVL-balanced?',
    domain: 'dsa',
    side: 'ds',
    kind: 'code',
    track: 'Balanced trees',
    level: 'Easy',
    points: 100,
    minutes: 20,
    live: true,
    summary: 'Work out the height difference under every node of a binary tree, then decide whether the tree is a valid AVL tree.',
    lesson: [
      'During placement season the training cell adds students to a BST as they register. Early birds have low roll numbers, late registrations high ones, so the inserts arrive almost sorted and the tree leans to the right. Lookups that should take 10 steps start taking hundreds. Before fixing it, you need a way to measure how lopsided each part of the tree is.',
      'That measure is the balance factor: the height of a node\'s left subtree minus the height of its right subtree. A factor of 0 means both sides are equally tall, +2 means the left is two levels taller, -3 means the right is three taller. Here height(None) = 0 and a leaf has height 1.',
      'An AVL tree is a BST where every node has a balance factor of -1, 0 or 1. That small rule is enough to keep the height within a constant times log2(n), so searches stay fast. Checking a tree means two things: the BST order is correct, and no node has a factor outside -1..1.',
    ],
    hood: {
      text: [
        'A node\'s height depends on its children\'s heights, so compute them bottom-up: a post-order walk visits both children before the parent. Store each node\'s height as you go; then height(node) = 1 + max(hl, hr) and the factor is hl - hr, each in O(1). Recomputing the height from scratch at every node instead is O(n^2) on a chain.',
        'A simple way to get a children-first order without recursion: do a pre-order walk with a stack (node, then push its children) and reverse the list. Every parent was listed before its children, so in reverse every child comes before its parent.',
        'Real AVL trees store the height (or just the factor) inside each node and update it on the way back up after an insert or delete. When a factor reaches +2 or -2, one or two rotations restore it, which is the next challenge in this track.',
      ],
    },
    task: {
      statement: [
        'Write balance_factors(root). Return a dict mapping each node\'s value to its balance factor, height(left) - height(right). An empty tree gives {}.',
        'Write is_avl(root). Return True if the tree is a valid BST (in-order values strictly increasing, no duplicates) and every balance factor is -1, 0 or 1. An empty tree is an AVL tree.',
      ],
      example: '        40\n      /    \\\n    20      60\n   /  \\       \\\n  10  30       70\n\nbalance_factors(root)  ->  {40: 0, 20: 0, 60: -1, 10: 0, 30: 0, 70: 0}\nis_avl(root)           ->  True\n\n      30\n     /\n   20\n   /\n 10\n\nbalance_factors(root)  ->  {30: 2, 20: 1, 10: 0}\nis_avl(root)           ->  False',
      rules: [
        'Height convention: height(None) = 0, a leaf has height 1, height(node) = 1 + max(height(left), height(right)).',
        'Balance factor = height(left subtree) - height(right subtree). Positive means left-heavy.',
        'Values in a tree are distinct, except in tests that check is_avl rejects duplicates (balance_factors is not called on those).',
        'Hidden tests use a 3,000-deep chain and a 16,383-node tree, so avoid deep recursion and do not recompute heights from scratch for every node.',
      ],
    },
    hints: [
      'To know a node\'s balance factor you need the heights of both its subtrees. Which nodes should you finish first?',
      'Visit children before parents (post-order) and store each node\'s height in a dict keyed by the node. A missing child counts as height 0.',
      'Get a children-first order by pushing nodes on a stack in pre-order and reversing the list. For is_avl, also do an in-order walk and check each value is larger than the previous one.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Looking only at whether a node has a left or right child instead of the full heights below it, which misses imbalance deeper down.',
        'Checking balance but not the BST order: a perfectly balanced shape with 50 in the left subtree of 40 is not an AVL tree.',
        'Mixing height conventions (leaf = 0 in one place, leaf = 1 in another). Any convention gives the same factors if it is used consistently, including for empty subtrees.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'AVL trees (Adelson-Velsky and Landis, 1962)',
          year: '1962',
          text: 'The AVL tree, from G. M. Adelson-Velsky and E. M. Landis\'s 1962 paper "An algorithm for the organization of information", was the first self-balancing BST. NIST\'s Dictionary of Algorithms and Data Structures defines it as a tree where the heights of the two child subtrees of any node differ by at most one, giving O(log n) look-up, insert and delete.',
          url: 'https://xlinux.nist.gov/dads//HTML/avltree.html',
        },
        {
          name: 'Red-black trees in Java and Linux',
          year: 'Ongoing',
          text: 'Red-black trees use a looser balance rule (colours instead of exact heights) and are what java.util.TreeMap and the Linux kernel\'s rbtree use, for example in high-resolution timers, epoll and the HTB packet scheduler.',
          url: 'https://www.kernel.org/doc/html/latest/core-api/rbtree.html',
        },
      ],
      tools: ['Java TreeMap', 'Linux kernel rbtree', 'C++ std::map', 'PostgreSQL B-tree indexes'],
      refs: [
        { label: 'NIST DADS: AVL tree', url: 'https://xlinux.nist.gov/dads//HTML/avltree.html' },
        { label: 'Linux kernel docs: Red-black Trees (rbtree) in Linux', url: 'https://www.kernel.org/doc/html/latest/core-api/rbtree.html' },
        { label: 'Java docs: TreeMap', url: 'https://cr.openjdk.org/~alanb/sc-jdk26/api/java.base/java/util/TreeMap.html' },
      ],
    },
    editorial: [
      'List the nodes in pre-order with a stack and walk that list backwards, so children come before parents. For each node read hl and hr from a height dict (0 for a missing child), store 1 + max(hl, hr) as its height and hl - hr as its factor. is_avl does an iterative in-order walk that fails on any value not larger than the previous one, then checks every factor is between -1 and 1.',
      'Each node is pushed, popped and processed once, so both functions are O(n) time and O(n) space for the order list and the height dict. Recomputing height(node) recursively at every node instead costs O(n log n) on a balanced tree and O(n^2) on a chain.',
    ],
    terms: ['bst', 'binary-tree', 'dfs'],
  },
] satisfies Challenge[]
