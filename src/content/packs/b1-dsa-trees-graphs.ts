// Batch 1: DSA trees and graphs. Code lives in ../<slug>/starter.py, tests.py and solution.py.
import type { Challenge } from '../challenges'

export default [
  {
    slug: 'dsa-tree-depth',
    title: 'Maximum depth of a binary tree',
    domain: 'dsa',
    side: 'ds',
    kind: 'code',
    track: 'Trees',
    level: 'Easy',
    points: 100,
    minutes: 15,
    live: true,
    terms: ['tree', 'binary-tree', 'stack', 'recursion'],
    summary: 'Count the levels in an org chart stored as a binary tree, without falling over when the chart is 3,000 levels deep.',
    lesson: [
      'The placement cell keeps its student coordinator chart as a tree: the head at the top, each coordinator with at most two people reporting to them. A notice passed down by hand takes one day per level, so the question "how many days until everyone hears?" is really "how many levels does this tree have?". That number is the tree\'s maximum depth.',
      'Depth is defined level by level: an empty tree has depth 0, and any other tree has depth 1 (its root) plus the depth of its deeper subtree. That recursive definition is short and correct, but Python only allows about 1,000 nested calls by default, and a badly shaped tree can be far deeper than that.',
      'So you will walk the tree yourself with an explicit stack of (node, depth) pairs. The same "carry the depth along" idea is used to limit how deep a folder search goes, how deeply nested a JSON document may be, and how tall a database index has grown.',
    ],
    hood: {
      text: [
        'Each TreeNode is a small Python object holding three references: val, left and right. A missing child is just None. The tree is not stored in one block of memory; it is a web of objects pointing at each other, and the only way in is through the root.',
        'A recursive call pushes a new frame onto Python\'s call stack, and CPython stops with RecursionError once that stack passes sys.getrecursionlimit(), 1000 by default. An explicit list used as a stack lives on the heap instead, so it can hold a 3,000-node path without trouble.',
        'Depth matters for speed too. A balanced tree of n nodes is only about log2(n) levels deep (12 levels for 4,095 nodes), but nodes inserted in sorted order into a plain search tree form one long chain of n levels. That is why real systems use self-balancing trees.',
      ],
    },
    task: {
      statement: [
        'Write max_depth(root). root is a TreeNode (with .val, .left, .right) or None for an empty tree.',
        'Return the number of nodes on the longest path from the root down to a leaf.',
      ],
      example: '        3\n       / \\\n      9   20\n         /  \\\n        15   7\n\nmax_depth(root)  ->  3     # 3 -> 20 -> 15\nmax_depth(None)  ->  0',
      rules: [
        'The TreeNode class is already defined at the top of the file; do not rename it.',
        'Trees can be up to 3,000 levels deep (a hidden test is one long chain), so plain recursion will hit Python\'s limit.',
        'Do not change the tree.',
        'Standard library only.',
      ],
    },
    hints: [
      'The depth of a node is one more than the depth of its parent. What if you remembered that number for every node you still have to visit?',
      'Keep a list of (node, depth) pairs as a stack, starting with (root, 1). Pop one, update the best depth seen, and push its children.',
      'If root is None return 0. Otherwise loop: node, d = stack.pop(); best = max(best, d); push (node.left, d + 1) and (node.right, d + 1) when they are not None.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Following only the left (or only the right) children, which measures one edge of the tree instead of the deepest path.',
        'Returning 1 for an empty tree, or counting edges instead of nodes, so every answer is off by one.',
        'Writing the neat recursive version and getting RecursionError on a long chain: on very deep trees, use an explicit stack.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Red-black trees in the Linux kernel',
          year: 'Today',
          text: 'The Linux kernel keeps I/O requests, high-resolution timers, virtual memory areas and epoll file descriptors in red-black trees. These trees rebalance themselves on every insert so their depth stays logarithmic, and a lookup never has to walk a long chain.',
          url: 'https://www.kernel.org/doc/html/latest/core-api/rbtree.html',
        },
      ],
      tools: ['Linux kernel rbtree', 'Python ast module (walks syntax trees)', 'File managers and folder trees', 'Database B-tree indexes'],
      refs: [
        { label: 'Python docs: sys.getrecursionlimit', url: 'https://docs.python.org/3/library/sys.html#sys.getrecursionlimit' },
        { label: 'Linux kernel docs: red-black trees', url: 'https://www.kernel.org/doc/html/latest/core-api/rbtree.html' },
        { label: 'Wikipedia: tree (data structure)', url: 'https://en.wikipedia.org/wiki/Tree_(data_structure)' },
      ],
    },
    editorial: [
      'Walk the tree with an explicit stack of (node, depth) pairs, starting from (root, 1). Every time you pop a pair, compare its depth with the best so far, then push each existing child with depth + 1. When the stack is empty, the best depth is the answer. A queue gives the same result level by level (count how many levels BFS processes).',
      'Every node is pushed and popped once, so time is O(n). The stack holds at most O(h) entries for a path of height h plus siblings waiting their turn, which is O(n) in the worst case. The recursive one-liner has the same cost but uses the call stack, which Python caps at about 1,000 frames by default.',
    ],
  },
  {
    slug: 'dsa-level-order',
    title: 'Level-order traversal',
    domain: 'dsa',
    side: 'ds',
    kind: 'code',
    track: 'Trees',
    level: 'Medium',
    points: 200,
    minutes: 20,
    live: true,
    terms: ['tree', 'binary-tree', 'bfs', 'queue'],
    summary: 'List an org chart level by level, left to right, using a queue to process one generation at a time.',
    lesson: [
      'The tech club wants to send the fest briefing down its org chart in waves: first the president, then everyone who reports to the president, then the next layer, and so on. For each wave you need the list of names, from left to right as the chart is drawn.',
      'Depth-first walks (pre-order, in-order, post-order) go deep before they go wide, so they mix the levels together. Breadth-first search goes wide first: everyone one step from the root, then everyone two steps away. A queue gives exactly that order, because people found earlier are handled earlier.',
      'The one extra trick is knowing where a level ends. At the start of each round, the queue holds exactly one whole level, so its current length tells you how many nodes to take before starting the next list. The same pattern shows up in shortest hops in a network and in "friends of friends" features.',
    ],
    hood: {
      text: [
        'collections.deque is built from linked blocks of slots, so append() on the right and popleft() on the left are both O(1). A list would work for small trees, but list.pop(0) shifts every other element and turns the walk into O(n^2).',
        'When you pop a node you append its children to the back of the queue. Because all nodes of level d are ahead of every node of level d + 1, the queue never holds more than two levels at once, and it holds exactly one at the start of each round.',
        'Level order is also how a complete binary tree is laid out in an array: Python\'s heapq keeps a heap in a plain list where the children of index k sit at 2k + 1 and 2k + 2, so reading the list from left to right is a level-order walk.',
      ],
    },
    task: {
      statement: [
        'Write level_order(root). root is a TreeNode (with .val, .left, .right) or None.',
        'Return a list of lists: one list per level, top to bottom, with the values on that level from left to right.',
      ],
      example: '          Asha\n         /    \\\n     Bilal    Chitra\n              /    \\\n            Dev    Esha\n\nlevel_order(root)  ->  [["Asha"], ["Bilal", "Chitra"], ["Dev", "Esha"]]\nlevel_order(None)  ->  []',
      rules: [
        'The TreeNode class is already defined at the top of the file; do not rename it.',
        'Nodes on the same level but under different parents still go in the same list.',
        'Trees can be 3,000 levels deep or hold over 8,000 nodes.',
        'Do not change the tree. Standard library only.',
      ],
    },
    hints: [
      'Which data structure hands things back in the same order you put them in?',
      'Put the root in a deque. In each round, the queue holds exactly one level: remember len(queue) before you start popping.',
      'for _ in range(len(queue)): node = queue.popleft(); level.append(node.val); append node.left and node.right if they exist. After the loop, levels.append(level).',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Using a stack (or recursion) without tracking depth, which returns the right values in the wrong groups.',
        'Reading len(queue) inside the loop condition instead of once per round, so children leak into their parent\'s level.',
        'Appending None children to the queue and then crashing on None.val, or returning [[]] instead of [] for an empty tree.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Heaps stored in level order',
          year: 'Today',
          text: 'Python\'s heapq module stores a binary heap in a plain list where heap[k] is no larger than heap[2k + 1] and heap[2k + 2]. That index layout is the level-order listing of a complete binary tree, so no pointers are needed at all.',
          url: 'https://docs.python.org/3/library/heapq.html',
        },
      ],
      tools: ['collections.deque', 'Python heapq', 'networkx bfs_layers', 'Org chart and file tree viewers'],
      refs: [
        { label: 'Python docs: collections.deque', url: 'https://docs.python.org/3/library/collections.html#collections.deque' },
        { label: 'Python docs: heapq', url: 'https://docs.python.org/3/library/heapq.html' },
        { label: 'Wikipedia: breadth-first search', url: 'https://en.wikipedia.org/wiki/Breadth-first_search' },
      ],
    },
    editorial: [
      'Breadth-first search with a deque. Start with the root in the queue. While the queue is not empty, read its length k, pop exactly k nodes into a new list (pushing each node\'s existing children to the back), and append that list to the answer. Return [] straight away for an empty tree.',
      'Each node enters and leaves the queue once: O(n) time. The queue holds at most one or two levels, which is O(w) for maximum width w, up to about n / 2 for a complete tree. No recursion is involved, so depth does not matter.',
    ],
  },
  {
    slug: 'dsa-invert-tree',
    title: 'Mirror a binary tree',
    domain: 'dsa',
    side: 'ds',
    kind: 'code',
    track: 'Trees',
    level: 'Easy',
    points: 100,
    minutes: 15,
    live: true,
    terms: ['tree', 'binary-tree', 'stack', 'recursion'],
    summary: 'Flip a folder tree left to right for a right-to-left layout by swapping the two children of every node.',
    lesson: [
      'Your team is adding an Urdu interface to the college app, and Urdu reads right to left. The folder tree in the side panel has to be drawn as a mirror image: whatever was on the left of a folder now appears on its right, all the way down.',
      'Mirroring a tree sounds big, but it is one tiny operation repeated: at every node, swap its left and right children. The catch is "every node". Swapping only at the root flips the top level and leaves every subtree the wrong way round.',
      'You can visit the nodes in any order, because each swap only touches one node\'s two pointers. Use an explicit stack so that a very deep tree does not hit Python\'s recursion limit.',
    ],
    hood: {
      text: [
        'node.left, node.right = node.right, node.left builds a temporary tuple of the two references on the right-hand side, then assigns them back. No subtree is copied: only two pointers change, so each swap is O(1) no matter how big the subtrees are.',
        'Because the tree is changed in place, the caller\'s tree is mirrored too. If you need to keep the original, you would build new nodes instead, at the cost of O(n) extra memory.',
        'Mirroring is its own inverse: doing it twice gives back exactly the original tree. That makes a handy self-check when you test your code.',
      ],
    },
    task: {
      statement: [
        'Write mirror(root). root is a TreeNode (with .val, .left, .right) or None.',
        'Swap the left and right children of every node and return the root of the mirrored tree.',
      ],
      example: '      4                 4\n    /   \\             /   \\\n   2     7    ->     7     2\n  / \\   / \\         / \\   / \\\n 1   3 6   9       9   6 3   1',
      rules: [
        'The TreeNode class is already defined at the top of the file; do not rename it.',
        'Changing the nodes in place is fine; return the same root object.',
        'mirror(None) returns None.',
        'Trees can be 3,000 levels deep. Standard library only.',
      ],
    },
    hints: [
      'What is the mirror image of a single node with two children? Now do that everywhere.',
      'Visit every node once (stack, queue or recursion) and swap its two child pointers when you visit it.',
      'stack = [root]; while stack: node = stack.pop(); if node is None: continue; swap node.left and node.right; push both children. Return root.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Swapping only at the root (or only one level), which leaves deeper subtrees unflipped.',
        'Writing node.left = node.right; node.right = node.left in two steps: the first line overwrites the left child, and both pointers end up pointing at the old right subtree.',
        'Forgetting to return the root, so the caller gets None.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'The Homebrew tweet',
          year: '2015',
          text: 'On 10 June 2015 Max Howell, the creator of the Homebrew package manager for macOS, tweeted that Google said 90% of its engineers used his software but he could not invert a binary tree on a whiteboard. The tweet set off a long debate about whiteboard puzzles in hiring.',
          url: 'https://news.ycombinator.com/item?id=9695102',
        },
      ],
      tools: ['Homebrew', 'Right-to-left UI layouts (CSS direction: rtl)', 'Tree views in IDEs and file managers'],
      refs: [
        { label: 'Hacker News discussion of the tweet (June 2015)', url: 'https://news.ycombinator.com/item?id=9695102' },
        { label: 'Wikipedia: binary tree', url: 'https://en.wikipedia.org/wiki/Binary_tree' },
      ],
    },
    editorial: [
      'Visit every node and swap its two children. An explicit stack does it without recursion: push the root, then repeatedly pop a node, skip it if it is None, swap node.left and node.right, and push both children. Return the original root, which is now the root of the mirrored tree.',
      'Each node is visited once and each swap is O(1), so time is O(n). Extra space is the stack, O(h) to O(n) depending on the shape. The recursive version (swap, then mirror both children) is three lines and equally fast, but fails past about 1,000 levels in Python.',
    ],
  },
  {
    slug: 'dsa-validate-bst',
    title: 'Validate a binary search tree',
    domain: 'dsa',
    side: 'ds',
    kind: 'code',
    track: 'Trees',
    level: 'Medium',
    points: 200,
    minutes: 25,
    live: true,
    terms: ['bst', 'binary-tree', 'stack'],
    summary: 'Check whether a library\'s roll-number index really is a binary search tree, catching values that break a rule set several levels up.',
    lesson: [
      'The college library looks up borrowers by roll number using a binary search tree: smaller numbers to the left, larger to the right, so each lookup throws away half the remaining entries. After a buggy bulk import, some lookups fail for students who are definitely registered. Before rebuilding anything, you want to know: is the tree still a valid BST?',
      'The tempting check is "each left child is smaller than its parent and each right child is larger". It is not enough. A number can be a perfectly good right child of its parent and still sit in the left subtree of its grandparent, where it must be smaller. The rule applies to whole subtrees, not just parent and child.',
      'There is a neat way to see it all at once: an in-order walk (left subtree, node, right subtree) of a valid BST visits the values in strictly increasing order. So you only need to walk in order and check that each value is bigger than the one before.',
    ],
    hood: {
      text: [
        'A lookup in a BST compares the target with the current node and goes left or right. If one node is on the wrong side of an ancestor, a search for it goes down the other branch and never finds it: the data is still in memory, but unreachable by search.',
        'Iterative in-order traversal uses a stack to stand in for the call stack: push nodes while going left, pop one, visit it, then move to its right child. Only the previous value is remembered, so the check needs O(1) extra memory beyond that stack.',
        'Production systems use self-balancing BSTs such as red-black trees, which add colour rules on top of the ordering rule. Every insert and delete restores both, so the ordering you check here is the most basic promise they all keep.',
      ],
    },
    task: {
      statement: [
        'Write is_valid_bst(root). root is a TreeNode (with .val, .left, .right) or None.',
        'Return True if every value in each node\'s left subtree is smaller than the node and every value in its right subtree is larger; otherwise False.',
      ],
      example: '      50\n     /  \\\n   30    70\n  /  \\\n 20   60        <- 60 > 50 but it is in 50\'s left subtree\n\nis_valid_bst(root)  ->  False',
      rules: [
        'Duplicates are not allowed: equal values make the tree invalid.',
        'An empty tree and a single node are both valid.',
        'Values are integers and can be negative or very large; trees can be 3,000 levels deep.',
        'Return a real bool. Do not change the tree. Standard library only.',
      ],
    },
    hints: [
      'Checking each parent against its two children is not enough. Which ancestors does a node also have to respect?',
      'Either pass down a (low, high) range that each node must fit inside, or walk the tree in order (left, node, right) and check the values come out strictly increasing.',
      'Iterative in-order: while stack or node: go left pushing nodes; node = stack.pop(); if prev is not None and node.val <= prev: return False; prev = node.val; node = node.right.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Comparing each node only with its direct children, which accepts the 50 / 30 / 60 example.',
        'Using < where you need <=, so duplicates slip through.',
        'Starting the range at 0 or at a fixed number like -999999: real data can be smaller. Use None (or float("-inf")) for "no bound yet".',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Search trees inside the Linux kernel',
          year: 'Today',
          text: 'The Linux kernel uses red-black trees, a self-balancing kind of binary search tree, to track I/O requests in its schedulers, pending high-resolution timers, virtual memory areas and epoll file descriptors. Lookups there depend on the left-smaller, right-larger order you are checking.',
          url: 'https://www.kernel.org/doc/html/latest/core-api/rbtree.html',
        },
      ],
      tools: ['Linux kernel rbtree', 'Java TreeMap and C++ std::map (red-black trees)', 'Database B-tree indexes', 'sortedcontainers for Python'],
      refs: [
        { label: 'Linux kernel docs: red-black trees', url: 'https://www.kernel.org/doc/html/latest/core-api/rbtree.html' },
        { label: 'Wikipedia: binary search tree', url: 'https://en.wikipedia.org/wiki/Binary_search_tree' },
      ],
    },
    editorial: [
      'Walk the tree in order without recursion: push nodes while moving left, pop one, compare it with the previous value, then move to its right child. If any value is not strictly larger than the one before, return False; if the walk finishes, return True. The equivalent range method passes (low, high) bounds down the tree and checks low < val < high at each node.',
      'Every node is visited once: O(n) time. The stack holds at most one path, O(h) space, which is O(log n) for a balanced tree and O(n) for a chain. The parent-and-children check is also O(n), but it is simply wrong.',
    ],
  },
  {
    slug: 'dsa-number-of-islands',
    title: 'Count islands on a map',
    domain: 'dsa',
    side: 'algo',
    kind: 'code',
    track: 'Graphs',
    level: 'Medium',
    points: 200,
    minutes: 25,
    live: true,
    visual: 'bfs-dfs',
    terms: ['graph', 'dfs', 'bfs', 'stack'],
    summary: 'Count the separate dry patches in a drone survey of a flooded campus by flood-filling each one exactly once.',
    lesson: [
      'After a night of monsoon rain, the campus is partly underwater. A drone takes a top-down survey and marks each grid square as dry land (L) or water (~). The facilities team wants to know how many separate dry patches there are, because each one needs its own relief point.',
      'Two dry squares belong to the same patch if you can walk from one to the other through dry squares, moving up, down, left or right. So the grid is a graph: land cells are nodes, neighbouring land cells are joined, and each island is a connected component.',
      'The method is simple: scan the grid; when you hit land you have not seen, that is a new island, so add one and flood-fill outward to mark every square of it as seen. Paint programs use the same flood fill for their bucket tool, and image tools use it to label separate blobs.',
    ],
    hood: {
      text: [
        'The flood fill can use a stack (depth-first) or a queue (breadth-first); for counting, both visit the same cells. What matters is marking a cell as seen when you push it, so the same cell is never queued twice.',
        'A recursive flood fill is the shortest code, but one long winding island can be over 10,000 cells, and each cell would add a Python call frame. An explicit list as a stack grows on the heap, so the size of an island does not matter.',
        'Image libraries call this connected-component labelling. scipy.ndimage.label, for example, uses the same 4-neighbour rule by default in 2D and returns both a labelled image and the number of features found.',
      ],
    },
    task: {
      statement: [
        'Write count_islands(grid). grid is a list of equal-length strings using "L" (land) and "~" (water).',
        'Return the number of islands: groups of land cells connected up, down, left or right.',
      ],
      example: 'grid = ["LL~~~",\n        "LL~~~",\n        "~~L~~",\n        "~~~LL"]\ncount_islands(grid)  ->  3    # diagonal touching does not join islands',
      rules: [
        'Diagonal neighbours are not connected.',
        'The grid can be empty ([]), and can be up to 150 x 150.',
        'One island may wind through the whole map, so avoid deep recursion.',
        'Do not change the grid. Standard library only.',
      ],
    },
    hints: [
      'Every time you find land you have never seen before, you have found a new island. How do you make sure you never count the rest of that island again?',
      'When you find new land, add 1 and flood-fill: visit every land cell reachable from it and put each one in a seen set.',
      'Use a list as a stack of (r, c). Pop a cell, look at its 4 neighbours, and push each one that is in bounds, "L" and not yet in seen (adding it to seen as you push).',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Counting land cells with no land above or to the left: a U or J shape has several such "corners" and gets counted more than once.',
        'Including diagonal neighbours, which joins islands that only touch at a corner.',
        'Recursive flood fill on a big winding island, which raises RecursionError, and forgetting that grid[0] does not exist for an empty grid.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Linear-time connected components',
          year: '1973',
          text: 'John Hopcroft and Robert Tarjan published efficient algorithms for splitting a graph into connected components, using time and space proportional to the number of vertices and edges. The flood fill here is that idea applied to a grid.',
          url: 'https://collaborate.princeton.edu/en/publications/algorithm-447-efficient-algorithms-for-graph-manipulation/',
        },
      ],
      tools: ['scipy.ndimage.label', 'OpenCV connectedComponents', 'Paint bucket (flood fill) tools', 'networkx connected_components'],
      refs: [
        { label: 'SciPy docs: scipy.ndimage.label', url: 'https://docs.scipy.org/doc/scipy/reference/generated/scipy.ndimage.label.html' },
        { label: 'Hopcroft and Tarjan, Algorithm 447 (1973)', url: 'https://collaborate.princeton.edu/en/publications/algorithm-447-efficient-algorithms-for-graph-manipulation/' },
        { label: 'Wikipedia: flood fill', url: 'https://en.wikipedia.org/wiki/Flood_fill' },
      ],
    },
    editorial: [
      'Scan every cell. When a cell is land and not in the seen set, increase the count, mark it seen, and flood-fill from it with an explicit stack: pop a cell, push each in-bounds land neighbour that has not been seen, marking it as you push. When the scan ends, the count is the number of islands.',
      'Every cell is scanned once and pushed at most once, checking 4 neighbours, so time is O(rows x cols). The seen set and the stack are O(rows x cols) in the worst case. You can save the set by copying the grid into a list of lists and overwriting visited land with water.',
    ],
  },
  {
    slug: 'dsa-course-schedule',
    title: 'Order courses by prerequisites (topological sort)',
    domain: 'dsa',
    side: 'algo',
    kind: 'code',
    track: 'Graphs',
    level: 'Medium',
    points: 200,
    minutes: 30,
    live: true,
    terms: ['graph', 'queue', 'bfs'],
    summary: 'Find an order to take courses so every prerequisite comes first, or report that the prerequisites go round in a loop, using Kahn\'s algorithm.',
    lesson: [
      'Your branch\'s curriculum says Data Structures needs C Programming, Operating Systems needs Data Structures, and Networks needs Operating Systems. Planning your semesters means finding an order where every course comes after all the courses it needs. If the rules ever go in a circle, no order is possible, and the timetable committee needs to know.',
      'Draw an arrow from each prerequisite to the course it unlocks and you have a directed graph. An order that respects every arrow is a topological order. It exists exactly when the graph has no cycle, which is why such graphs are called DAGs (directed acyclic graphs).',
      'Kahn\'s algorithm builds the order like a student would: take any course with no pending prerequisites, then cross it off everywhere it was required, which may free up new courses. Build tools, data pipelines and spreadsheet recalculation all run the same idea over their task graphs.',
    ],
    hood: {
      text: [
        'Store the graph as an adjacency list, a dict from each course to the list of courses it unlocks, and keep an in-degree count: how many unfinished prerequisites each course still has. Courses with in-degree 0 go into a queue, ready to take.',
        'Popping a course appends it to the answer and decreases the in-degree of every course it unlocks. Any course whose count drops to 0 joins the queue. Each edge is crossed off exactly once.',
        'If there is a cycle, the courses on it keep each other\'s counts above 0 forever, so they never enter the queue. That gives a free cycle check: if the finished order is shorter than the course list, a loop exists. Python\'s graphlib.TopologicalSorter does the same and raises CycleError.',
      ],
    },
    task: {
      statement: [
        'Write course_order(courses, prereqs). courses is a list of course codes; prereqs is a list of (course, needs) pairs meaning needs must be taken before course.',
        'Return a list containing every course exactly once, with each course after all of its prerequisites. If no such order exists, return [].',
      ],
      example: 'courses = ["DBMS", "OS", "Networks", "DS", "C"]\nprereqs = [("DS", "C"), ("OS", "DS"), ("DBMS", "DS"), ("Networks", "OS")]\ncourse_order(courses, prereqs)  ->  ["C", "DS", "OS", "DBMS", "Networks"]   # any valid order is accepted\n\ncourse_order(["A", "B"], [("A", "B"), ("B", "A")])  ->  []',
      rules: [
        'Any valid order is accepted; the tests check the order, not one exact answer.',
        'A pair can appear more than once, and a course can list itself (which makes it impossible).',
        'Every course named in prereqs is in courses. Up to a few thousand courses.',
        'Standard library only (graphlib is allowed, but write Kahn\'s algorithm yourself first).',
      ],
    },
    hints: [
      'Which courses can you take in your very first semester? What changes once you have passed one of them?',
      'Count the unfinished prerequisites of each course and keep a queue of courses whose count is 0. Taking a course reduces the count of every course it unlocks.',
      'Build unlocks[needs].append(course) and indegree[course] += 1 (skip repeated pairs with set(prereqs)). Pop from the queue into the order; when indegree hits 0, enqueue. Return order if len(order) == len(courses) else [].',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Sorting by the number of prerequisites: a course with one prerequisite can still need a course that itself has three.',
        'Not checking that every course made it into the order, so a cycle returns a partial list instead of [].',
        'Counting a repeated pair twice in the in-degree but crossing it off once, so that course is never released.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Kahn\'s topological sort',
          year: '1962',
          text: 'A. B. Kahn described this method in "Topological sorting of large networks" (Communications of the ACM 5(11), 1962) for ordering PERT project networks, reporting that a 30,000-activity network could be ordered in under an hour on an IBM 7090.',
          url: 'https://doi.org/10.1145/368996.369025',
        },
      ],
      tools: ['Python graphlib.TopologicalSorter', 'Gradle (tasks form a directed acyclic graph)', 'Apache Airflow DAGs', 'networkx topological_sort'],
      refs: [
        { label: 'Kahn, Topological sorting of large networks (CACM, 1962)', url: 'https://doi.org/10.1145/368996.369025' },
        { label: 'Python docs: graphlib', url: 'https://docs.python.org/3/library/graphlib.html' },
        { label: 'Gradle docs: build lifecycle and the task graph', url: 'https://docs.gradle.org/current/userguide/build_lifecycle.html' },
        { label: 'Airflow docs: DAGs', url: 'https://airflow.apache.org/docs/apache-airflow/2.10.0/core-concepts/dags.html' },
      ],
    },
    editorial: [
      'Kahn\'s algorithm. Build an adjacency list from each prerequisite to the courses it unlocks and an in-degree count per course, ignoring duplicate pairs. Queue every course with in-degree 0. Repeatedly pop one, append it to the order and decrement the in-degree of each course it unlocks, queueing any that reach 0. If the order has every course, return it; otherwise the rest are stuck on a cycle, so return [].',
      'Each course is queued once and each prerequisite pair is processed once: O(V + E) time and O(V + E) space for the graph. A depth-first version (post-order, then reverse) has the same cost, but needs three colours to detect cycles and recursion that can hit Python\'s limit on long chains.',
    ],
  },
] satisfies Challenge[]
