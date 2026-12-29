// Balanced trees, batch 4: AVL rotation cases, AVL insert, red-black rule checker, red-black insert.
// Code lives in ../<slug>/starter.py, tests.py and solution.py.
import type { Challenge } from '../challenges'

const AVL_NIST = 'https://xlinux.nist.gov/dads//HTML/avltree.html'
const RB_PAPER = 'https://sedgewick.io/wp-content/themes/sedgewick/papers/1978Dichromatic.pdf'
const KERNEL_RB = 'https://www.kernel.org/doc/html/latest/core-api/rbtree.html'
const EEVDF = 'https://kernel.org/doc/html/latest/scheduler/sched-eevdf.html'
const TREEMAP = 'https://cr.openjdk.org/~alanb/sc-jdk26/api/java.base/java/util/TreeMap.html'
const STL_TREE = 'https://gnu.googlesource.com/gcc/+/master/libstdc++-v3/include/bits/stl_tree.h'

export default [
  {
    slug: 'dsa-avl-rotation-type',
    title: 'Which rotation fixes it? LL, RR, LR or RL',
    domain: 'dsa',
    side: 'ds',
    kind: 'code',
    track: 'Balanced trees',
    level: 'Medium',
    points: 200,
    minutes: 30,
    live: true,
    summary: 'Insert keys into a plain BST, find the lowest node the last insert knocked out of balance, and name the AVL case that fixes it.',
    lesson: [
      'The placement cell keeps a leaderboard of mock-test scores in a binary search tree. It works well until the scores start arriving in order: 61, 64, 70, 75... Every new score goes to the right of the last one, the tree turns into a long chain, and a lookup that should take 10 steps now takes thousands.',
      'An AVL tree prevents this by checking one number at every node, the balance factor: height of the left subtree minus height of the right subtree. It must stay at -1, 0 or +1. When an insert pushes some node to +2 or -2, the tree fixes the lowest such node on the path from the new key back up to the root, using one or two rotations.',
      'Which rotation depends on the path the new key took below that node. Two steps in the same direction (left-left or right-right) is a straight line and needs one rotation. A zig-zag (left-right or right-left) needs two. In this challenge you do the diagnosis: find the node and name the case.',
    ],
    hood: {
      text: [
        'Let z be the lowest unbalanced node and y its child on the path to the new key. In the LL case the new key is in y\'s left subtree: a single right rotation at z lifts y into z\'s place, z becomes y\'s right child, and y\'s old right subtree moves across to become z\'s left subtree. In-order order is unchanged, so the tree is still a BST. RR is the mirror image with a left rotation.',
        'In the LR case the new key is in y\'s right subtree. A right rotation at z alone would just make the zig-zag point the other way. So first rotate left at y, which turns the shape into LL, then rotate right at z. RL is the mirror: right rotation at y, then left rotation at z.',
        'Naming conventions differ between books. Some name a case by the rotation that fixes it ("right rotation" for what we call LL). Here the name is always the shape of the path: LL means the new key went left, then left again, below the unbalanced node. After the fix the subtree is back to the height it had before the insert, so nothing above it needs rebalancing.',
      ],
    },
    task: {
      statement: [
        'Write rotation_needed(keys). Insert the keys, in order, into an empty BST with plain BST inserts (no rebalancing). Use the TreeNode class (.val, .left, .right).',
        'Balance factor = height(left) - height(right), with height(None) = -1 and a leaf at height 0. Starting from the last inserted node, walk up to the root and find the lowest node whose balance factor is +2 or -2.',
        'Return (case, value) where case is \'LL\', \'RR\', \'LR\' or \'RL\', named by the first two steps the last key took below that node, and value is that node\'s value. Return None if every node is balanced.',
      ],
      example: 'rotation_needed([30, 20, 10])  ->  ("LL", 30)   one right rotation at 30\nrotation_needed([10, 20, 30])  ->  ("RR", 10)   one left rotation at 10\nrotation_needed([30, 10, 20])  ->  ("LR", 30)   left at 10, then right at 30\nrotation_needed([20, 10, 30])  ->  None',
      rules: [
        'Keys are distinct integers (they may be negative). The tree built from keys[:-1] is always AVL-balanced; only the last key can break it.',
        'An empty list or a single key returns None.',
        'The lowest unbalanced node is often not the root. A hidden test builds a 4,095-node tree.',
        'Return a tuple of a string and an integer. Standard library only.',
      ],
    },
    hints: [
      'Only nodes on the path from the root to the new key can change height, so only they can become unbalanced. Remember that path while you insert.',
      'Compute every node\'s height once (a post-order walk, None = -1), then go through the path from the bottom up and stop at the first node with abs(balance factor) > 1.',
      'At that node z, the first letter is "L" if key < z.val else "R". Step to that child y; the second letter is "L" if key < y.val else "R". Return (first + second, z.val).',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Checking only the root. The rotation happens at the lowest unbalanced node; once it is fixed, the nodes above are balanced again.',
        'Mixing naming conventions: calling the left-left shape "R" because it is fixed by a right rotation. Name the shape of the path, as the task says.',
        'Deciding LL or LR from z\'s balance factor alone. z\'s factor says which side is too tall (L or R); the second letter comes from which side of y the new key went.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Adelson-Velsky and Landis publish the first balanced BST',
          year: '1962',
          text: 'G. M. Adelson-Velsky and E. M. Landis described the height-balanced tree in "An algorithm for the organization of information" in Doklady Akademii Nauk SSSR. NIST\'s Dictionary of Algorithms and Data Structures defines the AVL tree by the rule used here: the heights of the two child subtrees of any node differ by at most one.',
          url: AVL_NIST,
        },
        {
          name: 'Red-black trees in the Linux kernel',
          year: 'Ongoing',
          text: 'The kernel\'s rbtree documentation compares red-black trees with AVL trees: they offer bounded worst-case insert and delete (at most two rotations for insertion, three for deletion) with slightly slower, still O(log n), lookups. Knowing the AVL cases makes that trade-off concrete.',
          url: KERNEL_RB,
        },
      ],
      tools: ['VisuAlgo (BST / AVL visualiser)', 'Python Tutor (step-by-step code visualiser)', 'Java TreeMap', 'GNU libstdc++ std::map'],
      refs: [
        { label: 'NIST DADS: AVL tree', url: AVL_NIST },
        { label: 'Linux kernel docs: Red-black Trees (rbtree) in Linux', url: KERNEL_RB },
      ],
    },
    editorial: [
      'Insert the keys with an ordinary BST loop and keep the list of nodes visited on the final insert. Compute every node\'s height with an iterative post-order walk (None counts -1). Walk that path from the new node towards the root and stop at the first node whose balance factor is outside -1..+1. The first letter is the side of that node the key went to, the second the side of the next node; if no node is unbalanced, return None.',
      'Building the tree costs O(n h) for n keys and height h, and the height pass is O(n) time and space. Because keys[:-1] is balanced, h is O(log n), so the whole thing is O(n log n). A real AVL tree stores each node\'s height and updates only the path, so the check after one insert is O(log n).',
    ],
    terms: ['bst', 'binary-tree', 'tree'],
  },
  {
    slug: 'dsa-avl-insert',
    title: 'AVL insert with rotations',
    domain: 'dsa',
    side: 'ds',
    kind: 'code',
    track: 'Balanced trees',
    level: 'Hard',
    points: 300,
    minutes: 45,
    live: true,
    summary: 'Write a complete AVL insert that keeps stored heights correct and rotates whenever a node\'s balance factor reaches +2 or -2.',
    lesson: [
      'College fest registrations come in through a form, and the IDs arrive in order: FEST0001, FEST0002, FEST0003... The volunteers store them in a binary search tree for quick check-in at the gate. With plain BST inserts, sorted input builds a chain, and by the thousandth registration every lookup walks the whole list.',
      'An AVL tree fixes this as it goes. Each node stores its height. After an insert, the nodes on the way back up recompute their heights and check their balance factor (left height minus right height). The first one that reaches +2 or -2 is repaired with one rotation (LL or RR cases) or two (LR or RL), and the tree is balanced again.',
      'The result: whatever order the IDs arrive in, the height stays below about 1.44 log2(n + 2). For 1,000 registrations that means at most 14 levels instead of 1,000.',
    ],
    hood: {
      text: [
        'A rotation is a constant-time pointer change. A right rotation at z takes its left child y, moves y\'s right subtree across to become z\'s left subtree, and makes z the right child of y. In-order order is untouched. Only z and y change height, so update z first (it is now lower) and then y.',
        'Recursive insert makes the bottom-up repair natural: insert into the correct child, set node.left or node.right to whatever root that subtree returns, recompute this node\'s height, and rebalance if needed. Recursion depth is the tree height, which the balance rule keeps near log2(n).',
        'To tell LL from LR at an unbalanced node n whose left side is too tall, compare the heights of n.left.left and n.left.right. If the inner (right) one is taller, rotate left at n.left first, then right at n. After an insert, one repair restores the subtree to its old height, so nothing above it changes.',
      ],
    },
    task: {
      statement: [
        'Write insert(root, key). root is an AVLNode (.key, .left, .right, .height) or None. Return the root of the tree after inserting key.',
        'A leaf has height 1 and an empty subtree has height 0. After every insert, each node\'s balance factor height(left) - height(right) must be -1, 0 or +1, and each node\'s .height must be correct.',
        'If key is already in the tree, change nothing and return the root.',
      ],
      example: 'root = None\nfor k in [30, 20, 10]:\n    root = insert(root, k)\n\n      30                   20\n     /     right at 30    /  \\\n    20        ->        10    30\n   /\n  10\n\nroot.key -> 20, root.height -> 2',
      rules: [
        'The AVLNode class and height() helper are defined at the top of the file; keep their names.',
        'Always use the returned root: the root changes after a rotation at the top.',
        'Hidden tests insert 1..1000 in order, 1000..1 in reverse, 2,500 random keys with repeats and a zig-zag order, then check order, heights, balance factors and the height bound 1.44 log2(n + 2).',
        'Standard library only.',
      ],
    },
    hints: [
      'Write rotate_right(z) and rotate_left(z) first. Each moves three pointers, updates the heights of z and then the new top node, and returns the new top.',
      'Insert recursively: root.left = insert(root.left, key) (or right). Then recompute root.height and compute bf = height(root.left) - height(root.right).',
      'If bf > 1: if height(root.left.left) < height(root.left.right), set root.left = rotate_left(root.left); then return rotate_right(root). Mirror it for bf < -1. Otherwise return root.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Updating heights in the wrong order after a rotation. The node that moved down must be updated before the node that moved up, because the new top\'s height depends on it.',
        'Forgetting to return the new subtree root from a rotation and to store it in the parent\'s child pointer (or in root at the top).',
        'Doing a single rotation in the LR or RL case. It just turns the zig-zag the other way and leaves the node unbalanced.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'The AVL paper',
          year: '1962',
          text: 'Adelson-Velsky and Landis introduced the height-balanced tree in "An algorithm for the organization of information" (Doklady Akademii Nauk SSSR). NIST\'s algorithms dictionary notes that an AVL tree is at least as balanced as a red-black tree.',
          url: AVL_NIST,
        },
        {
          name: 'Why many libraries pick red-black trees instead',
          year: 'Ongoing',
          text: 'The Linux kernel documentation explains that red-black trees give bounded worst-case insert and delete (at most two and three rotations) with slightly slower lookups than AVL trees. AVL trees are tighter, so they suit workloads with many more lookups than updates.',
          url: KERNEL_RB,
        },
      ],
      tools: ['VisuAlgo (AVL tree visualiser)', 'Java TreeMap', 'GNU libstdc++ std::map / std::set', 'Linux kernel rbtree'],
      refs: [
        { label: 'NIST DADS: AVL tree', url: AVL_NIST },
        { label: 'Linux kernel docs: Red-black Trees (rbtree) in Linux', url: KERNEL_RB },
      ],
    },
    editorial: [
      'Recursive insert: if root is None return AVLNode(key); if key equals root.key return root; otherwise insert into the correct child and store the returned subtree root. Then rebalance: update the height, compute the balance factor, and if it is +2 or -2, do the single rotation (LL, RR) or the double rotation (LR, RL), choosing by which grandchild subtree is taller. Rotations update the lower node\'s height first.',
      'Each insert visits one root-to-leaf path and does O(1) work per node plus at most two rotations, so it costs O(log n) time and O(log n) recursion stack. Building a tree from n keys is O(n log n) in any order, against O(n^2) for a plain BST fed sorted keys.',
    ],
    terms: ['bst', 'binary-tree', 'recursion'],
  },
  {
    slug: 'dsa-rb-validate',
    title: 'Check the red-black tree rules',
    domain: 'dsa',
    side: 'ds',
    kind: 'code',
    track: 'Balanced trees',
    level: 'Medium',
    points: 200,
    minutes: 25,
    live: true,
    summary: 'Write a checker for the five red-black tree rules plus BST order, without trusting the input tree to be shallow.',
    lesson: [
      'Think of the IRCTC waiting list: bookings must stay ordered, people join and cancel all day, and every lookup has to be fast at any moment, not just on average. A red-black tree gives that kind of promise. Every node carries one extra bit, its colour, and five rules on those colours keep the tree from getting too tall.',
      'The rules: (1) every node is red or black; (2) the root is black; (3) every leaf (NIL, here None) is black; (4) a red node has two black children, so two reds are never adjacent; (5) every path from a node down to the NILs below it passes through the same number of black nodes.',
      'Rules 4 and 5 together mean the longest path is at most twice the shortest, so the height is at most 2 log2(n + 1). Before you write insert, it helps to write the checker: a function that says whether a tree really keeps every rule. That is your task here.',
    ],
    hood: {
      text: [
        'Rule 5 is about every path to a NIL, including the short ones that end at a missing child. A black node with one black child and no other child breaks it: the path through the missing child meets one fewer black node. Checkers that only look at real leaves miss this.',
        'One pass is enough. Walk the tree with a stack of (node, low, high, blacks so far). On a real node, check its colour, its key against the low/high bounds from its ancestors, and that a red node has no red child; then push both children with tighter bounds. When you pop None you have reached a NIL: its black count must equal the first one you saw.',
        'Red-black trees come from Guibas and Sedgewick\'s 1978 paper "A Dichromatic Framework for Balanced Trees".',
      ],
    },
    task: {
      statement: [
        'Write is_red_black(root). root is an RBNode (.key, .color, .left, .right) or None; .color is "R" or "B", and None counts as a black NIL leaf.',
        'Return True if the tree is a BST with distinct keys (every key in a node\'s left subtree is smaller, every key in its right subtree larger) and keeps rules 1 to 5 above. Otherwise return False.',
      ],
      example: '      20B                 20B\n     /   \\               /   \\\n   10R   30R           10B   30R\n\nis_red_black(left)  ->  True\nis_red_black(right) ->  False   (20-10-None meets 2 blacks, 20-30-None meets 1)',
      rules: [
        'An empty tree (None) is valid.',
        'Colours are exactly "R" or "B"; anything else breaks rule 1.',
        'Input trees can be broken in any way, including a 3,000-node chain, so avoid recursion.',
        'Return a real bool. Do not change the tree. Standard library only.',
      ],
    },
    hints: [
      'You need three things per node: the key bounds from its ancestors, its parent\'s colour (or just check children of red nodes), and how many black nodes are above it.',
      'Use a stack of (node, low, high, blacks). Push (root, -inf, inf, 0). For each real node, add 1 to blacks if it is black and push both children, None included.',
      'When you pop None, compare blacks with the first count you recorded; a mismatch returns False. Also return False for a red root, a red node with a red child, a colour other than "R"/"B", or a key outside (low, high).',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Counting black nodes only on paths to real leaves and skipping missing children. A missing child is a NIL too.',
        'Forgetting BST order. A tree with perfect colours but a key on the wrong side of an ancestor is not a red-black tree; searches will miss that key.',
        'Recursing on the input. A valid red-black tree is shallow, but the input you are checking might not be valid.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Guibas and Sedgewick, "A Dichromatic Framework for Balanced Trees"',
          year: '1978',
          text: 'Presented at the IEEE Symposium on Foundations of Computer Science, this paper introduced the red/black colouring used to describe and analyse balanced trees.',
          url: RB_PAPER,
        },
        {
          name: 'Red-black trees in the Linux kernel',
          year: 'Ongoing',
          text: 'The kernel\'s rbtree documentation lists uses such as the high-resolution timer code, epoll file descriptors, virtual memory areas and the hierarchical token bucket (HTB) packet scheduler.',
          url: KERNEL_RB,
        },
      ],
      tools: ['Linux kernel rbtree', 'Java TreeMap', 'GNU libstdc++ _Rb_tree (std::map, std::set)', 'VisuAlgo'],
      refs: [
        { label: 'Guibas and Sedgewick (1978), A Dichromatic Framework for Balanced Trees (PDF)', url: RB_PAPER },
        { label: 'Linux kernel docs: Red-black Trees (rbtree) in Linux', url: KERNEL_RB },
        { label: 'OpenJDK API docs: java.util.TreeMap', url: TREEMAP },
      ],
    },
    editorial: [
      'If root is None return True; if root is not black return False. Then do an iterative DFS with (node, low, high, blacks). For a real node: reject an unknown colour, a key outside (low, high), or a red node with a red child; add 1 to blacks if it is black; push the left child with bounds (low, key) and the right with (key, high). For None: the first count becomes the target and every later one must match it.',
      'Every node is pushed and popped once and every None once, so time is O(n) and the stack holds O(h) entries for a tree of height h (O(n) in the worst case for a broken chain). All rules are checked in this single pass.',
    ],
    terms: ['bst', 'binary-tree', 'stack'],
  },
  {
    slug: 'dsa-rb-insert',
    title: 'Red-black insert: recolour and rotate',
    domain: 'dsa',
    side: 'ds',
    kind: 'code',
    track: 'Balanced trees',
    level: 'Hard',
    points: 300,
    minutes: 50,
    live: true,
    summary: 'Implement the classic CLRS red-black insert with parent pointers: insert red, then recolour or rotate until no red node has a red parent.',
    lesson: [
      'Your college\'s placement portal keeps a live leaderboard. Scores are posted all day and the page must show the ordered list and answer "where does this score rank?" quickly at every moment. Java\'s TreeMap and C++\'s std::map in GNU libstdc++ handle this with a red-black tree, and in this challenge you write its insert.',
      'The idea: insert the new key as in any BST and colour it red. That keeps rule 5 (equal black counts) because a red node adds no black. The only rule that can break is rule 4: if the parent is also red, two reds are now adjacent. The fix-up looks at the uncle (the parent\'s sibling) and either recolours or rotates.',
      'If the uncle is red, recolour parent and uncle black and the grandparent red, then repeat the check two levels higher. If the uncle is black, one or two rotations at the grandparent finish the job. At the end, colour the root black. This is the version in Cormen, Leiserson, Rivest and Stein (CLRS), with parent pointers; a left-leaning variant exists but is not used here.',
    ],
    hood: {
      text: [
        'Let z be the red node, p its red parent and g its grandparent (which exists and is black, because a red node is never the root). Case 1, red uncle: colour p and the uncle black, g red, and move z up to g; this can repeat up the tree but involves no rotation. Case 2, black uncle and z is an inner child (a zig-zag): rotate at p so it becomes a straight line, and swap the roles of z and p. Case 3, black uncle and a straight line: colour p black and g red, then rotate at g. After case 3 the loop stops.',
        'So an insert does at most two rotations, which is why the Linux kernel documentation describes red-black trees as having bounded worst-case insert cost. Rotations here must also fix parent pointers: the moved subtree, the two rotated nodes, and the link from the old parent (or the root itself).',
        'CLRS uses a sentinel node T.nil instead of None for every leaf. Here None is the NIL leaf and counts as black, so read a missing uncle\'s colour as "B". The rules keep the height at most 2 log2(n + 1), even when keys arrive sorted.',
      ],
    },
    task: {
      statement: [
        'Write insert(root, key). root is an RBNode (.key, .color, .left, .right, .parent) or None. Return the root of the tree after inserting key.',
        'The tree must keep the red-black rules: (1) every node is "R" or "B"; (2) the root is black; (3) every NIL leaf (None) is black; (4) a red node has two black children; (5) every path from a node to its descendant NILs has the same number of black nodes. It must also stay a BST, every .parent must point at the real parent (None for the root), and keys already present are ignored.',
      ],
      example: 'root = None\nfor k in [10, 20, 30]:\n    root = insert(root, k)\n\n  10B                       20B\n    \\                       /   \\\n    20R    rotate left    10R   30R\n      \\    at 10, recolour\n      30R\n\nthen insert 40: uncle 10 is red, so recolour only:\n        20B\n       /   \\\n     10B   30B\n             \\\n             40R',
      rules: [
        'The RBNode class is defined at the top of the file; keep its fields. New nodes start red.',
        'Always use the returned root: a rotation at the top changes it.',
        'Hidden tests insert 1..500 in order and in reverse, 3,000 random keys with repeats (seed 1978) and a zig-zag order, then check every rule, BST order, parent pointers and height <= 2 log2(n + 1).',
        'Standard library only.',
      ],
    },
    hints: [
      'Start with rotate_left(root, x) and rotate_right(root, x) that fix all parent pointers and return the possibly new root. Then write the BST insert that colours the new node red.',
      'Loop while z.parent is red. Let p = z.parent and g = p.parent. If p is g.left the uncle is g.right (else mirror everything). A None uncle is black.',
      'Red uncle: p and uncle black, g red, z = g, continue. Black uncle: if z is the inner child, set z = p and rotate at z (towards the outside). Then colour z.parent black, g red and rotate at g the other way. After the loop, make the root black.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Reading the colour of a None uncle as an attribute (crash) or as red. NIL leaves are black.',
        'Forgetting parent pointers in rotations, especially the moved inner subtree\'s parent and the case where the rotated node was the root.',
        'Stopping after one recolour. Case 1 moves the problem two levels up; keep looping until the parent is black or z is the root, then colour the root black.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Java TreeMap',
          year: 'Ongoing',
          text: 'The JDK documents java.util.TreeMap as "A Red-Black tree based NavigableMap implementation", with guaranteed log(n) time for get, put and remove.',
          url: TREEMAP,
        },
        {
          name: 'GNU libstdc++ std::map and std::set',
          year: 'Ongoing',
          text: 'GCC\'s C++ standard library builds its ordered containers on _Rb_tree in bits/stl_tree.h, a red-black tree. The C++ standard only sets the complexity requirements; it does not require this structure.',
          url: STL_TREE,
        },
        {
          name: 'Linux CFS run queue',
          year: 'Ongoing',
          text: 'The Completely Fair Scheduler kept runnable tasks in a red-black tree ordered by virtual runtime. Since Linux 6.6 the kernel has been moving to the EEVDF scheduler, as its scheduler documentation describes.',
          url: EEVDF,
        },
      ],
      tools: ['Java TreeMap', 'GNU libstdc++ _Rb_tree', 'Linux kernel rbtree', 'VisuAlgo (red-black tree visualiser)'],
      refs: [
        { label: 'OpenJDK API docs: java.util.TreeMap', url: TREEMAP },
        { label: 'GCC source: libstdc++ bits/stl_tree.h', url: STL_TREE },
        { label: 'Linux kernel docs: Red-black Trees (rbtree) in Linux', url: KERNEL_RB },
        { label: 'Linux kernel docs: EEVDF scheduler', url: EEVDF },
      ],
    },
    editorial: [
      'Do a BST insert with a parent pointer and colour the new node red. Then run the CLRS fix-up: while z\'s parent is red, look at the uncle. Red uncle: recolour parent and uncle black, grandparent red, move z to the grandparent. Black uncle: rotate a zig-zag into a line at the parent if needed, then recolour the parent black and grandparent red and rotate at the grandparent. Finally colour the root black and return it, using the root that the rotation helpers return.',
      'The BST descent is O(log n) because the height is at most 2 log2(n + 1). The fix-up climbs at most O(log n) levels with recolouring only and does at most two rotations, each O(1), so insert is O(log n) time and O(1) extra space (no recursion).',
    ],
    terms: ['bst', 'binary-tree', 'tree'],
  },
] satisfies Challenge[]
