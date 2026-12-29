// Topic guides: one page per big idea, read before the challenges. Each guide has chapters with what it is,
// how it works under the hood, working Python, where it is used (with sources), common mistakes, an Algorithm
// Lab visualiser and the challenges that practise it. Pages: #guides and #guide-<id>.

export interface GuideChapter {
  id: string
  title: string
  what: string[] // plain-English idea, starting from an everyday situation
  hood: string[] // what happens in memory, step by step
  code: { title: string; py: string }
  uses: { name: string; text: string; url?: string }[] // real systems, each checked against its source
  pitfalls: string[]
  visual?: string // Algorithm Lab id
  practise: string[] // challenge slugs
}

export interface Guide {
  id: string
  field: 'dsa' | 'cyber' | 'data'
  title: string
  summary: string
  intro: string[]
  chapters: GuideChapter[]
  compare?: { head: string[]; rows: string[][] }
  learnMore: { label: string; url: string; note: string }[]
  refs: { label: string; url: string }[]
}

const BST_PY = `class Node:
    def __init__(self, key):
        self.key, self.left, self.right = key, None, None

def search(node, key):
    while node and node.key != key:
        node = node.left if key < node.key else node.right
    return node                      # None if the key is not there

def insert(node, key):
    if node is None:
        return Node(key)
    if key < node.key:
        node.left = insert(node.left, key)
    elif key > node.key:
        node.right = insert(node.right, key)
    return node                      # duplicates are ignored

def delete(node, key):
    if node is None:
        return None
    if key < node.key:
        node.left = delete(node.left, key)
    elif key > node.key:
        node.right = delete(node.right, key)
    else:
        if node.left is None:        # 0 or 1 child: lift the other side up
            return node.right
        if node.right is None:
            return node.left
        succ = node.right            # 2 children: copy the in-order successor
        while succ.left:
            succ = succ.left
        node.key = succ.key
        node.right = delete(node.right, succ.key)
    return node`

const AVL_PY = `class Node:
    def __init__(self, key):
        self.key, self.left, self.right, self.height = key, None, None, 1

def h(n):  return n.height if n else 0
def bf(n): return h(n.left) - h(n.right)          # balance factor
def fix(n): n.height = 1 + max(h(n.left), h(n.right))

def rotate_right(y):          #     y          x
    x = y.left                #    /    ->      \\
    y.left = x.right          #   x              y
    x.right = y
    fix(y); fix(x)
    return x

def rotate_left(x):
    y = x.right
    x.right = y.left
    y.left = x
    fix(x); fix(y)
    return y

def insert(node, key):
    if node is None:
        return Node(key)
    if key < node.key:
        node.left = insert(node.left, key)
    elif key > node.key:
        node.right = insert(node.right, key)
    else:
        return node
    fix(node)
    b = bf(node)
    if b > 1 and key < node.left.key:              # LL
        return rotate_right(node)
    if b < -1 and key > node.right.key:            # RR
        return rotate_left(node)
    if b > 1:                                      # LR
        node.left = rotate_left(node.left)
        return rotate_right(node)
    if b < -1:                                     # RL
        node.right = rotate_right(node.right)
        return rotate_left(node)
    return node`

const RB_PY = `RED, BLACK = 'R', 'B'

class Node:
    def __init__(self, key, parent=None):
        self.key, self.color = key, RED
        self.left = self.right = None
        self.parent = parent

class RedBlackTree:
    def __init__(self):
        self.root = None

    def _rotate_left(self, x):
        y = x.right
        x.right = y.left
        if y.left: y.left.parent = x
        y.parent = x.parent
        if x.parent is None:        self.root = y
        elif x is x.parent.left:    x.parent.left = y
        else:                       x.parent.right = y
        y.left, x.parent = x, y

    def _rotate_right(self, x):
        y = x.left
        x.left = y.right
        if y.right: y.right.parent = x
        y.parent = x.parent
        if x.parent is None:        self.root = y
        elif x is x.parent.right:   x.parent.right = y
        else:                       x.parent.left = y
        y.right, x.parent = x, y

    def insert(self, key):
        parent, cur = None, self.root
        while cur:                                  # 1. plain BST insert
            if key == cur.key:
                return
            parent, cur = cur, (cur.left if key < cur.key else cur.right)
        z = Node(key, parent)                       # new nodes are RED
        if parent is None:        self.root = z
        elif key < parent.key:    parent.left = z
        else:                     parent.right = z

        while z.parent and z.parent.color == RED:   # 2. fix red-red
            p, g = z.parent, z.parent.parent
            if p is g.left:
                u = g.right
                if u and u.color == RED:            # red uncle: recolour
                    p.color = u.color = BLACK
                    g.color = RED
                    z = g
                    continue
                if z is p.right:                    # triangle: straighten
                    z = p
                    self._rotate_left(z)
                z.parent.color, g.color = BLACK, RED  # line: recolour, rotate
                self._rotate_right(g)
            else:                                   # mirror image
                u = g.left
                if u and u.color == RED:
                    p.color = u.color = BLACK
                    g.color = RED
                    z = g
                    continue
                if z is p.left:
                    z = p
                    self._rotate_right(z)
                z.parent.color, g.color = BLACK, RED
                self._rotate_left(g)
        self.root.color = BLACK                     # 3. root is always black`

export const GUIDES: Guide[] = [
  {
    id: 'balanced-trees',
    field: 'dsa',
    title: 'Search trees: BST, AVL and red-black',
    summary: 'How a binary search tree finds things fast, why sorted input breaks it, and how AVL balance factors and red-black colours keep it short.',
    intro: [
      'Placement season: the training cell keeps every student\'s roll number and score, and the list changes all day as people register, drop out and update marks. A Python list makes "find roll 21CS047" slow; a dict finds it fast but cannot answer "everyone between 21CS040 and 21CS060, in order". Search trees do both.',
      'This guide goes from the plain binary search tree to the two self-balancing trees you meet in libraries and interviews. Each chapter has the idea, what happens in memory, code you can run, where real software uses it, the classic mistakes, an animation in the Algorithm Lab, and challenges to write it yourself.',
    ],
    chapters: [
      {
        id: 'bst',
        title: '1. Binary search tree (BST)',
        what: [
          'Think of the number-guessing game: "Is it bigger or smaller than 50?" Each answer throws away half the possibilities. A binary search tree stores keys so that every lookup is that game.',
          'The rule, at every node: all keys in the left subtree are smaller, all keys in the right subtree are larger. To search, start at the root and go left or right until you find the key or fall off the tree.',
        ],
        hood: [
          'Each node is a small object with a key and two references, left and right. Inserting walks the same path as a search; where the search ends at an empty reference, a new node is linked in. Nothing else moves.',
          'Deleting has three cases. A leaf is simply unlinked. A node with one child is replaced by that child. A node with two children takes the key of its in-order successor (the smallest key in its right subtree), and that successor, which has at most one child, is deleted instead.',
          'Every operation costs the height of the tree. With random keys the height is around log2(n), so a million keys take about 20 steps. But if keys arrive already sorted (roll numbers, timestamps), each new key becomes the right child of the last one and the tree is a linked list of height n. That worst case is the whole reason balanced trees exist.',
        ],
        code: { title: 'Search, insert and delete', py: BST_PY },
        uses: [
          { name: 'Range queries', text: 'An in-order walk gives keys in sorted order, so "every key between lo and hi" visits only the parts of the tree that can hold them. Ordered maps such as Java TreeMap expose this as subMap, headMap and tailMap.', url: 'https://cr.openjdk.org/~alanb/sc-jdk26/api/java.base/java/util/TreeMap.html' },
          { name: 'Database indexes', text: 'PostgreSQL\'s CREATE INDEX builds a B-tree by default, and the planner uses it for <, <=, =, >=, > and BETWEEN. A B-tree is a wide, shallow relative of the BST, built for disk pages.', url: 'https://www.postgresql.org/docs/18/indexes-types.html' },
        ],
        pitfalls: [
          'Checking only a node against its own children. 10 with left child 5 and that child\'s right child 15 passes the local check but is not a BST: 15 sits in the left subtree of 10. Pass down a (low, high) range instead.',
          'Forgetting the sorted-input worst case: a plain BST over sorted data is O(n) per operation, and recursive code on it can hit Python\'s recursion limit.',
          'Deleting a two-child node by lifting one child: you lose the other subtree. Use the in-order successor (or predecessor).',
        ],
        visual: 'bst-insert',
        practise: ['dsa-bst-insert-search', 'dsa-validate-bst', 'dsa-bst-delete', 'dsa-bst-range-query', 'dsa-sorted-array-to-bst', 'dsa-kth-smallest-bst'],
      },
      {
        id: 'avl',
        title: '2. AVL tree: balance factor and rotations',
        what: [
          'An AVL tree is a BST with one extra promise: at every node, the heights of the left and right subtrees differ by at most one. It is the oldest self-balancing BST, published by Adelson-Velsky and Landis in 1962.',
          'The number that measures this is the balance factor: height(left) − height(right). In an AVL tree every node has a balance factor of −1, 0 or +1. Sorted input can no longer build a long chain, because the tree fixes itself after every insert.',
        ],
        hood: [
          'Each node stores its height. After a normal BST insert, walk back up the path to the root, recomputing heights. The first node whose balance factor becomes +2 or −2 is repaired with a rotation, and then the whole tree is balanced again.',
          'A rotation re-links three references and moves one subtree across, so it costs O(1), and the in-order order stays exactly the same. Which rotation depends on the path the new key took from the unbalanced node: left-left (LL) needs one right rotation; right-right (RR) one left rotation; left-right (LR) a left rotation at the child, then a right rotation at the node; right-left (RL) the mirror of that.',
          'Because every node is nearly balanced, an AVL tree with n keys has height below about 1.44 log2(n). Search, insert and delete are O(log n) in the worst case, not just on average.',
        ],
        code: { title: 'Insert with the four rotation cases', py: AVL_PY },
        uses: [
          { name: 'Fast lookups', text: 'An AVL tree is at least as balanced as a red-black tree, so searches walk slightly shorter paths. That suits tables that are read far more often than they change.', url: 'https://xlinux.nist.gov/dads//HTML/avltree.html' },
          { name: 'The comparison everyone makes', text: 'The Linux kernel documentation explains its choice: red-black trees are like AVL trees but give bounded worst-case insert and delete (at most two and three rotations), with slightly slower lookups.', url: 'https://www.kernel.org/doc/html/latest/core-api/rbtree.html' },
        ],
        pitfalls: [
          'Mixing height conventions. Decide once: an empty tree has height 0 and a leaf 1 (or −1 and 0), and use it everywhere. A mismatch makes every balance factor off by one.',
          'Not updating heights after a rotation, or updating them in the wrong order: the lower node first, then the node that moved up.',
          'Using a single rotation for a zig-zag (LR or RL) shape. It just moves the bend to the other side; you need the double rotation.',
        ],
        visual: 'avl-rotations',
        practise: ['dsa-balance-factors', 'dsa-avl-rotation-type', 'dsa-avl-insert'],
      },
      {
        id: 'red-black',
        title: '3. Red-black tree: colours instead of heights',
        what: [
          'A red-black tree keeps a BST short with one colour bit per node instead of a height. It was described by Guibas and Sedgewick in 1978.',
          'Five rules: every node is red or black; the root is black; every empty spot (NIL) counts as black; a red node has only black children; and every path from a node down to an empty spot passes the same number of black nodes. Together they force the longest path to be at most twice the shortest, so the height is at most 2 log2(n+1).',
        ],
        hood: [
          'Insert as a normal BST and colour the new node red. A red node never changes any path\'s black count, so only the "no red-red" rule can break, and only if the parent is red.',
          'Fix it by looking at the uncle (the parent\'s sibling). If the uncle is red, recolour: parent and uncle become black, grandparent becomes red, and the check moves two levels up. If the uncle is black, rotate: when the node, parent and grandparent bend in a triangle, rotate once at the parent to make a straight line; then recolour the parent black and grandparent red and rotate at the grandparent. Finally colour the root black.',
          'So an insert does at most two rotations, plus some recolouring that can travel up the tree. Delete is more involved but needs at most three rotations. That bounded, cheap rebalancing is why red-black trees are the default in standard libraries and kernels.',
        ],
        code: { title: 'Insert with recolouring and rotations (CLRS style, with parent links)', py: RB_PY },
        uses: [
          { name: 'Java TreeMap and TreeSet', text: 'The Javadoc says TreeMap is "a Red-Black tree based NavigableMap implementation" with guaranteed log(n) get, put and remove.', url: 'https://cr.openjdk.org/~alanb/sc-jdk26/api/java.base/java/util/TreeMap.html' },
          { name: 'C++ std::map and std::set', text: 'GNU libstdc++ builds them on its _Rb_tree class in bits/stl_tree.h. The C++ standard only fixes the O(log n) costs, not the tree type.', url: 'https://gnu.googlesource.com/gcc/+/master/libstdc++-v3/include/bits/stl_tree.h' },
          { name: 'The Linux kernel', text: 'The kernel\'s rbtree library is used by, among others, high-resolution timers, epoll and the HTB network packet scheduler. The Completely Fair Scheduler kept runnable tasks in one, ordered by virtual runtime; the kernel has been moving to EEVDF since 6.6.', url: 'https://www.kernel.org/doc/html/latest/core-api/rbtree.html' },
        ],
        pitfalls: [
          'Colouring new nodes black. That adds one black node to one path only and breaks rule 5 everywhere above it; new nodes are always red.',
          'Forgetting that an empty child counts as black, so a missing uncle means "black uncle: rotate", not "red uncle: recolour".',
          'Losing parent links during a rotation. Six references change in a rotation with parent pointers; update the child\'s parent, the moved subtree\'s parent and the grandparent\'s child link.',
        ],
        visual: 'red-black-insert',
        practise: ['dsa-rb-validate', 'dsa-rb-insert'],
      },
    ],
    compare: {
      head: ['', 'Plain BST', 'AVL tree', 'Red-black tree'],
      rows: [
        ['Extra data per node', 'none', 'height (or balance factor)', 'one colour bit'],
        ['Worst-case height', 'n', '≈ 1.44 log2 n', '≤ 2 log2(n+1)'],
        ['Search', 'O(n) worst', 'O(log n), shortest paths', 'O(log n)'],
        ['Rotations per insert', '0', 'at most 2 (one single or one double)', 'at most 2'],
        ['Good at', 'simple, random keys', 'read-heavy lookups', 'frequent inserts and deletes'],
        ['You meet it in', 'interviews, teaching', 'teaching, lookup tables', 'Java TreeMap, C++ std::map, Linux'],
      ],
    },
    learnMore: [
      { label: 'VisuAlgo: BST and AVL', url: 'https://visualgo.net/bst', note: 'Free animations from NUS: insert, delete and rotate on your own keys.' },
      { label: 'NPTEL: Data Structures and Algorithms (IIT Delhi, Prof. Naveen Garg)', url: 'https://nptel.ac.in/courses/106102064/lesson/29374', note: 'Free video lectures, including AVL trees and red-black tree insertion.' },
      { label: 'MIT 6.006 (Spring 2020), Lecture 7: Binary Trees, Part 2: AVL', url: 'https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/resources/lecture-7-binary-trees-part-2-avl', note: 'MIT OpenCourseWare lecture video and notes on keeping trees balanced.' },
      { label: 'Sedgewick and Wayne, Algorithms 4th ed., 3.3 Balanced Search Trees', url: 'https://algs4.cs.princeton.edu/33balanced', note: '2-3 trees and left-leaning red-black BSTs, from one of the inventors of red-black trees.' },
    ],
    refs: [
      { label: 'NIST Dictionary of Algorithms and Data Structures: AVL tree', url: 'https://xlinux.nist.gov/dads//HTML/avltree.html' },
      { label: 'Guibas and Sedgewick, A Dichromatic Framework for Balanced Trees (1978)', url: 'https://sedgewick.io/wp-content/themes/sedgewick/papers/1978Dichromatic.pdf' },
      { label: 'Linux kernel docs: Red-black Trees (rbtree) in Linux', url: 'https://www.kernel.org/doc/html/latest/core-api/rbtree.html' },
      { label: 'Linux kernel docs: EEVDF scheduler', url: 'https://kernel.org/doc/html/latest/scheduler/sched-eevdf.html' },
      { label: 'Java TreeMap documentation', url: 'https://cr.openjdk.org/~alanb/sc-jdk26/api/java.base/java/util/TreeMap.html' },
      { label: 'PostgreSQL 18 documentation: Index Types', url: 'https://www.postgresql.org/docs/18/indexes-types.html' },
    ],
  },
]

export const guideById = (id: string) => GUIDES.find((g) => g.id === id)
