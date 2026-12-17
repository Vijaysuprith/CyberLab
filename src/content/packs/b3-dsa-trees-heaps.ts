// Trees and heaps, batch 3: serialise a tree, diameter, path sum, trie autocomplete, right side view,
// kth smallest in a BST, top k frequent, kth largest in a stream, k-way merge of log files.
// Code lives in ../<slug>/starter.py, tests.py and solution.py.
import type { Challenge } from '../challenges'

export default [
  {
    slug: 'dsa-serialize-tree',
    title: 'Serialise and rebuild a binary tree',
    domain: 'dsa',
    side: 'ds',
    kind: 'code',
    track: 'Trees',
    level: 'Hard',
    points: 300,
    minutes: 45,
    live: true,
    summary: 'Turn a binary tree into a string and back again without losing a single node or its shape, even when the tree is thousands of levels deep.',
    lesson: [
      'Your team builds a quiz app for the college fest, and the question bank is a decision tree: answer right and you go left, answer wrong and you go right. The tree lives in memory as objects pointing at objects. To save it to a file, send it to a teammate\'s phone or store it in a database, you need it as plain text, and you need to get exactly the same tree back on the other side.',
      'Writing down the values is the easy half. The hard half is the shape. The trees 1 with a left child 2 and 1 with a right child 2 hold the same values, but they are different trees. If your string does not record where children are missing, the shape is lost and nobody can rebuild it.',
      'The standard fix is a marker for "no child here", such as #. Walk the tree in a fixed order, write a value for every node and a # for every empty slot, and the reader can replay the same walk to rebuild it. This is how interview platforms print trees, and the same idea sits inside every serialisation library.',
    ],
    hood: {
      text: [
        'In level order (breadth-first) the string for 1 -> (2, 3 -> (4, 5)) is "1,2,3,#,#,4,5". Each value is followed, later in the string, by exactly two slots for its children. The reader keeps a queue of nodes still waiting for children: it pops a node, reads the next two tokens as its left and right child, and queues any real children it creates.',
        'A tree of n nodes has n + 1 empty child slots, so the string has 2n + 1 tokens at most, and trailing #s can be dropped because the reader treats "ran out of tokens" as "no more children". Both directions touch each node once: O(n) time and O(n) space for the string and the queue.',
        'A recursive preorder version (value, then left subtree, then right subtree) is just as short to write, but its call stack is as deep as the tree. Python stops at about 1,000 frames by default, and a skewed tree of 5,000 levels would crash it. A queue or an explicit stack has no such limit.',
      ],
    },
    task: {
      statement: [
        'Write serialize(root), which returns a str, and deserialize(data), which takes that str and returns the root of a rebuilt tree.',
        'deserialize(serialize(t)) must have exactly the same shape and values as t. You choose the format. An empty tree (None) must round trip to None.',
      ],
      example: '      1\n     / \\\n    2   3\n       / \\\n      4   5\n\nserialize(root)          ->  "1,2,3,#,#,4,5"   (one possible format)\ndeserialize("1,2,3,#,#,4,5")  ->  the same tree',
      rules: [
        'The TreeNode class is already defined at the top of the file; do not rename it.',
        'Values are integers. They can be negative, zero or repeated.',
        'Hidden tests use a 5,000-level skewed tree and a random tree with about 20,000 nodes, so avoid deep recursion.',
        'Standard library only.',
      ],
    },
    hints: [
      'A list of values alone cannot tell "1 with a left child 2" from "1 with a right child 2". What extra token would?',
      'Walk the tree breadth-first with a deque. Write each node\'s value, then queue both of its children, writing "#" when you pop a None.',
      'To rebuild: split on commas, make the root from the first token, and keep a queue. For each node you pop, the next token is its left child and the one after is its right child ("#" means none); queue every child you create.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Writing only the values, in any order. Without empty-slot markers, different shapes give the same string.',
        'Using recursion for both directions. It is correct, but a deep, skewed tree raises RecursionError in Python.',
        'Testing "if token:" or "if node.val:" to decide whether a node exists, so a node holding 0 disappears. Check for "#" or None explicitly.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Python\'s pickle and deep recursive structures',
          year: 'Ongoing',
          text: 'The pickle documentation warns that pickling a highly recursive data structure may exceed the maximum recursion depth and raise RecursionError. Its memo remembers objects already seen, so shared or recursive objects are written by reference instead of by value.',
          url: 'https://docs.python.org/library/pickle',
        },
        {
          name: 'scikit-learn stores a decision tree as flat arrays',
          year: 'Ongoing',
          text: 'A fitted scikit-learn decision tree keeps its shape in parallel arrays: children_left[i] and children_right[i] give the ids of node i\'s children, or -1 for a leaf. That is a serialised tree with -1 playing the role of the "#" marker, and the official example walks it with an explicit stack.',
          url: 'https://scikit-learn.org/dev/auto_examples/tree/plot_unveil_tree_structure.html',
        },
      ],
      tools: ['Python pickle', 'Python json', 'scikit-learn tree_ arrays', 'collections.deque'],
      refs: [
        { label: 'Python docs: pickle (memo, recursion limit)', url: 'https://docs.python.org/library/pickle' },
        { label: 'scikit-learn: Understanding the decision tree structure', url: 'https://scikit-learn.org/dev/auto_examples/tree/plot_unveil_tree_structure.html' },
      ],
    },
    editorial: [
      'Serialise in level order: start a deque with the root; pop a node, write "#" if it is None, otherwise write its value and append its left and right children. Strip trailing "#"s and join with commas. Deserialise by splitting the string, building the root from the first token, then popping nodes from a queue and attaching the next two tokens as left and right children, queueing every real child.',
      'Each node and each empty slot is handled once in each direction, so both functions are O(n) time. The string, the token list and the queue are O(n) space. Nothing recurses, so the depth of the tree does not matter.',
    ],
    terms: ['binary-tree', 'bfs', 'queue', 'recursion'],
  },
  {
    slug: 'dsa-tree-diameter',
    title: 'Diameter of a binary tree',
    domain: 'dsa',
    side: 'ds',
    kind: 'code',
    track: 'Trees',
    level: 'Medium',
    points: 200,
    minutes: 30,
    live: true,
    summary: 'Find the longest path between any two nodes of a tree, which can bend at any node and not just at the root.',
    lesson: [
      'The hostel Wi-Fi is wired as a tree of switches: the main switch in the warden\'s office, floor switches under it, room switches under those. A message between two rooms climbs up to the nearest shared switch and comes back down. The worst case, the two rooms furthest apart in hops, decides the worst delay anyone sees. In tree language that is the diameter: the number of edges on the longest path between any two nodes.',
      'The tempting answer is "height of the left subtree plus height of the right subtree at the root". It works on neat pictures and fails on lopsided ones: if one floor has two very long corridors of switches, the longest path bends at that floor switch and never touches the root.',
      'So every node is a possible bending point. The longest path that bends at a node goes down its deepest left branch and its deepest right branch. Compute heights bottom-up, and at each node check whether left height plus right height beats the best seen so far.',
    ],
    hood: {
      text: [
        'Define height(node) as the number of nodes on the longest downward path from node, with height(None) = 0. Then the longest path bending at node has height(left) + height(right) edges, and height(node) = 1 + max(height(left), height(right)). One bottom-up pass gives both.',
        'Bottom-up means post-order: a node is finished only after both children. With an explicit stack, push (node, False); when popped with False, push (node, True) and then the children; when popped with True, both child heights are ready in a dictionary.',
        'Each node is pushed twice and popped twice: O(n) time. The height dictionary is O(n) and the stack is O(h). The naive version that calls a separate height() function at every node is O(n^2) on a skewed tree, and recursion depth h crashes Python on a 4,000-level chain.',
      ],
    },
    task: {
      statement: [
        'Write diameter(root). root is a binary tree of TreeNode (or None).',
        'Return the number of edges on the longest path between any two nodes. The path does not have to pass through the root. An empty tree or a single node returns 0.',
      ],
      example: '        1\n       / \\\n      2   3\n     / \\\n    4   5\n\ndiameter(root)  ->  3      (4 - 2 - 1 - 3, or 5 - 2 - 1 - 3)',
      rules: [
        'The TreeNode class is already defined at the top of the file; do not rename it.',
        'Count edges, not nodes.',
        'Hidden tests include a 4,000-node chain and a perfect tree of 32,767 nodes, so avoid deep recursion and repeated height calls.',
        'Do not change the tree.',
      ],
    },
    hints: [
      'Every node could be the top of the longest path. What is the longest path that has a given node as its top?',
      'It is height(left) + height(right) edges, where height counts nodes going down. Compute heights children-first and keep a running best.',
      'Use a stack of (node, children_done). On the second visit, read height[node.left] and height[node.right] (height[None] = 0), update best with their sum, and store height[node] = 1 + max of the two.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Measuring only the path that bends at the root, which misses long paths inside one subtree.',
        'Counting nodes instead of edges, so every answer comes out one too large.',
        'Calling a height() helper from every node, which recomputes the same subtrees again and again: O(n^2) on a long chain.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Midpoint rooting of phylogenetic trees in Biopython',
          year: 'Ongoing',
          text: 'Biologists often root an evolutionary tree at the midpoint of its longest leaf-to-leaf path. Biopython\'s Tree.root_at_midpoint() does exactly that: "Root the tree at the midpoint of the two most distant taxa", which first needs the tree\'s diameter in branch lengths.',
          url: 'https://biopython.org/docs/dev/api/Bio.Phylo.BaseTree.html',
        },
        {
          name: 'Graph diameter in NetworkX',
          year: 'Ongoing',
          text: 'NetworkX\'s diameter() returns the maximum eccentricity of a graph: the longest of all shortest paths. Network engineers use the same number to reason about worst-case hop counts.',
          url: 'https://networkx.org/documentation/latest/reference/algorithms/generated/networkx.algorithms.distance_measures.diameter.html',
        },
      ],
      tools: ['Biopython Bio.Phylo', 'NetworkX diameter', 'Python dict and list as a stack'],
      refs: [
        { label: 'Biopython: Bio.Phylo.BaseTree (root_at_midpoint)', url: 'https://biopython.org/docs/dev/api/Bio.Phylo.BaseTree.html' },
        { label: 'NetworkX: diameter', url: 'https://networkx.org/documentation/latest/reference/algorithms/generated/networkx.algorithms.distance_measures.diameter.html' },
      ],
    },
    editorial: [
      'Walk the tree in post-order with an explicit stack of (node, children_done) pairs and a dictionary height with height[None] = 0. When a node is popped the second time, both children are done: best = max(best, height[left] + height[right]) and height[node] = 1 + max(height[left], height[right]). Return best.',
      'Every node is processed a constant number of times, so the cost is O(n) time. The dictionary holds one entry per node, O(n) space, and the stack holds at most O(h) pending nodes. No recursion, so deep chains are safe.',
    ],
    terms: ['binary-tree', 'dfs', 'stack', 'time-complexity'],
  },
  {
    slug: 'dsa-path-sum',
    title: 'Is there a root-to-leaf path with this sum?',
    domain: 'dsa',
    side: 'ds',
    kind: 'code',
    track: 'Trees',
    level: 'Easy',
    points: 100,
    minutes: 15,
    live: true,
    summary: 'Carry a running total down the tree and check it only when you reach a leaf.',
    lesson: [
      'Planning a trip home on BMTC buses, you start at your college stop, and at every junction you can take one of two routes. Each leg has a fare. Your friend asks: is there a complete route, all the way to a final stop, that costs exactly the 45 rupees left on your bus pass? That is a root-to-leaf path sum.',
      'The important word is leaf. A leaf is a stop with no onward routes. If the fare hits 45 halfway through the journey, at a junction, that does not count: you are not home yet. Many wrong answers return True the moment the running total matches.',
      'The method is simple: walk down the tree carrying the total so far. At each node add its value. Only when the node has no children do you compare the total with the target.',
    ],
    hood: {
      text: [
        'An explicit stack of (node, total_so_far) pairs does the walk. Pop a pair; if the node is a leaf, compare; otherwise push each child with total + child.val. Each pair carries its own total, so nothing needs to be undone when you back up to try another branch.',
        'Every node is pushed and popped once: O(n) time in the worst case, and you can return as soon as one leaf matches. The stack holds O(h) pairs for a depth-first walk, where h is the height.',
        'Values can be negative, so you cannot stop early just because the total has gone past the target: a later negative value can bring it back down.',
      ],
    },
    task: {
      statement: [
        'Write has_path_sum(root, target). root is a binary tree of TreeNode (or None); target is an integer.',
        'Return True if some path from the root down to a leaf (a node with no children) has values adding up to target, otherwise False.',
      ],
      example: '            5\n          /   \\\n         4     8\n        /     / \\\n      11    13   4\n     /  \\          \\\n    7    2          1\n\nhas_path_sum(root, 22)  ->  True    (5 + 4 + 11 + 2)\nhas_path_sum(root, 9)   ->  False   (5 + 4 stops at a node that has a child)',
      rules: [
        'The TreeNode class is already defined at the top of the file; do not rename it.',
        'Values and target can be negative or zero.',
        'An empty tree has no paths: return False, even for target 0.',
        'A hidden test uses a 5,000-level tree, so avoid deep recursion.',
      ],
    },
    hints: [
      'The question is about complete routes. When are you allowed to compare the total with the target?',
      'Push (root, root.val) on a stack. Pop a pair, and push each child together with total + child.val.',
      'When you pop a node with no left and no right child, return True if its total equals target. If the stack empties, return False.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Checking the total at every node instead of only at leaves, so a path that matches halfway counts.',
        'Treating a node with one child as a leaf. It still has a route onward.',
        'Returning True for an empty tree with target 0, or stopping when the total exceeds the target even though values can be negative.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Root-to-leaf paths in scikit-learn decision trees',
          year: 'Ongoing',
          text: 'A decision tree classifies a sample by following one path from the root to a leaf. scikit-learn\'s decision_path() returns the nodes each sample goes through, and the official example walks the tree with an explicit stack of (node id, depth) pairs, the same pattern as this challenge.',
          url: 'https://scikit-learn.org/dev/auto_examples/tree/plot_unveil_tree_structure.html',
        },
      ],
      tools: ['scikit-learn decision_path', 'Python list as a stack', 'collections.deque'],
      refs: [
        { label: 'scikit-learn: Understanding the decision tree structure', url: 'https://scikit-learn.org/dev/auto_examples/tree/plot_unveil_tree_structure.html' },
        { label: 'scikit-learn: DecisionTreeClassifier (decision_path)', url: 'https://scikit-learn.org/1.4/modules/generated/sklearn.tree.DecisionTreeClassifier.html' },
      ],
    },
    editorial: [
      'If root is None return False. Otherwise push (root, root.val). Loop: pop (node, total). If the node has no children, return True when total == target. Otherwise push (child, total + child.val) for each child that exists. If the loop ends, no leaf matched: return False.',
      'Each node is visited at most once, so time is O(n), and the search stops at the first matching leaf. The stack holds O(h) pairs, where h is the tree height.',
    ],
    terms: ['binary-tree', 'dfs', 'stack'],
  },
  {
    slug: 'dsa-trie-autocomplete',
    title: 'Autocomplete with a trie',
    domain: 'dsa',
    side: 'ds',
    kind: 'code',
    track: 'Trees',
    level: 'Medium',
    points: 200,
    minutes: 35,
    live: true,
    summary: 'Store searches letter by letter in a trie and suggest the most popular words for any prefix without scanning every word.',
    lesson: [
      'The college fest app has a search box. Type "ro" and it should offer robotics, robowars and roadies, most searched first, before you finish typing. Thousands of students search all day, so the box has to answer in a blink, on every key press.',
      'Scanning every word ever searched and checking startswith works for a hundred words and crawls for a hundred thousand. A trie (from "retrieval") avoids that. It is a tree where each edge is a letter: words that share a beginning share the same path from the root. Everything that starts with "ro" sits below one node, so you walk two letters down and look only there.',
      'Each node that ends a word keeps a counter of how often that word was searched. To suggest, collect the words under the prefix node and keep the top k by count. Search libraries and even the Linux kernel\'s IP routing table rely on prefix trees of some kind.',
    ],
    hood: {
      text: [
        'In Python a trie node can be an object with a dict of children (letter -> node) and an integer count. Inserting a word of length m walks or creates m nodes: O(m). Shared prefixes are stored once, so "hack" and "hackathon" share four nodes.',
        'Finding the prefix node is O(p) for a prefix of length p, no matter how many words are stored. The subtree below it holds exactly the matching words, so the work to collect them depends on how many match, not on the size of the whole dictionary.',
        'To pick the best k of the m matches, heapq.nsmallest(k, pairs) with pairs (-count, word) keeps only k items in a heap: O(m log k). The minus sign makes the highest count the "smallest", and equal counts fall back to comparing the words alphabetically.',
      ],
    },
    task: {
      statement: [
        'Complete the class Autocomplete with insert(word) and suggest(prefix, k=3).',
        'insert(word) records one more search for word. suggest returns a list of up to k searched words that start with prefix: most searched first, ties in alphabetical order. A word equal to the prefix counts, and an empty prefix matches every word.',
      ],
      example: 'ac = Autocomplete()\nrobotics x9, robowars x5, roadies x4, rangoli x2, hackathon x7, hack x1\n\nac.suggest("ro", 3)    ->  ["robotics", "robowars", "roadies"]\nac.suggest("hack", 3)  ->  ["hackathon", "hack"]\nac.suggest("x", 3)     ->  []',
      rules: [
        'Words are lowercase letters a-z only.',
        'k can be 0 (return []). Return fewer than k words if fewer match.',
        'A hidden test makes 30,000 inserts and 400 lookups, so suggest must not scan every stored word.',
        'Standard library only (heapq is allowed).',
      ],
    },
    hints: [
      'Words that start with the same letters should share the same path. What tree has one edge per letter?',
      'Make a node class with children = {} and count = 0. insert walks letter by letter, creating nodes with setdefault, then adds 1 to the last node\'s count.',
      'suggest walks down the prefix (return [] if a letter is missing), then uses a stack of (node, word_so_far) to collect (-count, word) for every node with count > 0. Return the words from heapq.nsmallest(k, collected).',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Forgetting that a word can end at an inner node: "hack" ends where "hackathon" continues, so a separate count (or end marker) is needed.',
        'Sorting all matches by count only, so ties come out in a random or insertion order instead of alphabetical.',
        'Storing each search as a new word instead of adding to a counter, so repeat searches never move a word up the list.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Linux routes IPv4 packets with an LC-trie',
          year: 'Ongoing',
          text: 'The Linux kernel stores its IPv4 routing table (fib_trie) as a level- and path-compressed trie. Internal nodes hold arrays of child pointers and leaves hold route entries, and a lookup finds the longest matching address prefix.',
          url: 'https://docs.kernel.org/networking/fib_trie.html',
        },
        {
          name: 'Apache Lucene suggesters',
          year: 'Ongoing',
          text: 'The Apache Lucene search library ships autocomplete suggesters built on prefix structures: FSTCompletion ("finite state automata based implementation of autocomplete"), a weighted-FST suggester that first traverses the prefix, and a ternary search trie (TSTAutocomplete).',
          url: 'https://lucene.apache.org/core/9_12_1/suggest/allclasses-index.html',
        },
      ],
      tools: ['Linux fib_trie', 'Apache Lucene suggest module', 'Python heapq.nsmallest', 'Python dict'],
      refs: [
        { label: 'Linux kernel docs: LC-trie implementation notes', url: 'https://docs.kernel.org/networking/fib_trie.html' },
        { label: 'Apache Lucene suggest module: class index', url: 'https://lucene.apache.org/core/9_12_1/suggest/allclasses-index.html' },
        { label: 'Python docs: heapq (nsmallest)', url: 'https://docs.python.org/3/library/heapq.html' },
      ],
    },
    editorial: [
      'Each trie node has a children dict and a count. insert walks the word, creating missing children, and increments count at the last node. suggest walks the prefix; if a letter is missing, return []. From the prefix node, an explicit stack of (node, word) visits the subtree and collects (-count, word) for nodes with a non-zero count. heapq.nsmallest(k, collected) gives the top k, most searched first and ties alphabetical.',
      'insert is O(m) for a word of length m. suggest is O(p) to find the prefix node plus O(s + m log k) to walk a subtree of s nodes holding m words, independent of how many other words are stored. Space is one node per distinct letter-position across all words.',
    ],
    terms: ['tree', 'hash-map', 'heap', 'dfs'],
  },
  {
    slug: 'dsa-right-side-view',
    title: 'What you see from the right side of a tree',
    domain: 'dsa',
    side: 'ds',
    kind: 'code',
    track: 'Trees',
    level: 'Medium',
    points: 200,
    minutes: 25,
    live: true,
    summary: 'Walk the tree level by level and keep the last node of each level: the ones you would see standing to its right.',
    lesson: [
      'At the college fest photo, students stand in rows on the steps, one row per level. The photographer stands off to the right side and can see only the person at the right end of each row. Who appears in the photo? In a tree, that is the right side view: the rightmost node on every level, top to bottom.',
      'The trap is to follow right children only. If the right side of the tree is short and a left branch goes deeper, the deeper left nodes are still the rightmost on their levels, and they show up in the photo. Following .right pointers misses them.',
      'The clean way is to go level by level (breadth-first). Process the tree one row at a time, left to right, and the last node in each row is the one you see.',
    ],
    hood: {
      text: [
        'A collections.deque holds the current level. At the start of each round, len(deque) is exactly the number of nodes on that level. Record the value of the last one, then pop that many nodes from the left, appending their children (left first, then right). What remains in the deque is the next level.',
        'Each node enters and leaves the deque once: O(n) time. The deque holds at most one full level, which for a balanced tree is about n/2 nodes, so space is O(w) where w is the widest level.',
        'A depth-first alternative visits right children first and records the first node seen at each new depth. It is equally fast, but a recursive version is limited by the depth of the tree; the breadth-first loop has no recursion at all.',
      ],
    },
    task: {
      statement: [
        'Write right_side_view(root). root is a binary tree of TreeNode (or None).',
        'Return a list with the value of the rightmost node on each level, from the top level down. An empty tree returns [].',
      ],
      example: '        1\n       / \\\n      2   3\n       \\   \\\n        5   4\n\nright_side_view(root)  ->  [1, 3, 4]\n\n        1\n       / \\\n      2   3\n     /\n    4\n\nright_side_view(root)  ->  [1, 3, 4]   (4 is alone on its level, so it is visible)',
      rules: [
        'The TreeNode class is already defined at the top of the file; do not rename it.',
        'Values can repeat or be negative; return one value per level.',
        'Hidden tests use a 4,000-level tree and a random tree with tens of thousands of nodes.',
        'Standard library only (collections.deque is allowed).',
      ],
    },
    hints: [
      'Which node of each level is visible from the right? Think in rows, not in right-pointers.',
      'Use a deque. At the start of each round, its length tells you how many nodes are on the current level.',
      'Each round: append level[-1].val to the answer, then pop len(level) nodes from the left, appending node.left and node.right when they exist.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Following only right children, which misses levels where the right side has ended but the left side goes deeper.',
        'Mixing levels in one queue without counting, so you cannot tell where one level ends and the next begins.',
        'Appending right children before left ones and then still taking the last node, which gives the left side view instead.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Breadth-first layers in NetworkX',
          year: 'Ongoing',
          text: 'NetworkX\'s bfs_layers() "returns an iterator of all the layers in breadth-first search traversal": exactly the level-by-level grouping this challenge uses, applied to whole graphs such as social or road networks.',
          url: 'https://networkx.org/documentation/latest/reference/algorithms/generated/networkx.algorithms.traversal.breadth_first_search.bfs_layers.html',
        },
        {
          name: 'Python\'s heapq stores a tree in level order',
          year: 'Ongoing',
          text: 'heapq keeps a binary tree in a plain list in level order: the children of heap[k] are heap[2*k+1] and heap[2*k+2]. Reading the list from left to right is a breadth-first walk of that tree, and the last item of each level is its right side view.',
          url: 'https://docs.python.org/3/library/heapq.html',
        },
      ],
      tools: ['collections.deque', 'NetworkX bfs_layers', 'Python heapq'],
      refs: [
        { label: 'NetworkX: bfs_layers', url: 'https://networkx.org/documentation/latest/reference/algorithms/generated/networkx.algorithms.traversal.breadth_first_search.bfs_layers.html' },
        { label: 'Python docs: heapq (array layout)', url: 'https://docs.python.org/3/library/heapq.html' },
        { label: 'Python docs: collections.deque', url: 'https://docs.python.org/3/library/collections.html#collections.deque' },
      ],
    },
    editorial: [
      'Start a deque with the root (or return [] for an empty tree). While the deque is not empty, append the value of its last node to the answer, then pop exactly len(deque) nodes from the left and append each one\'s left and right children. The deque now holds the next level.',
      'Each node is appended and popped once, so time is O(n). The deque holds at most one level at a time, O(w) space for the widest level w, plus O(h) for the answer list.',
    ],
    terms: ['binary-tree', 'bfs', 'queue'],
  },
  {
    slug: 'dsa-kth-smallest-bst',
    title: 'kth smallest value in a BST',
    domain: 'dsa',
    side: 'ds',
    kind: 'code',
    track: 'Trees',
    level: 'Medium',
    points: 200,
    minutes: 25,
    live: true,
    summary: 'Walk a binary search tree in sorted order with an explicit stack and stop the moment you reach the kth value.',
    lesson: [
      'In placement season, the training cell keeps every student\'s mock-test score in a binary search tree so it can add scores and look them up quickly. Now the coordinator asks for the 10th lowest score, to decide who gets extra practice sessions. You do not want to sort everything again; the tree already knows the order.',
      'In a BST, everything left of a node is smaller and everything right is larger. So an in-order walk (left subtree, then the node, then the right subtree) visits the values in increasing order. The kth node you visit in that walk is the kth smallest.',
      'You do not even need the whole walk. Count as you go and stop at k. With an explicit stack, the walk is a short loop that never recurses, so even a badly unbalanced tree, the kind you get when scores were inserted already sorted, is safe.',
    ],
    hood: {
      text: [
        'The iterative in-order walk keeps a stack of nodes whose left side is being explored. Step one: from the current node, push and move left until you fall off. Step two: pop; that node is the next value in sorted order. Step three: move to its right child and repeat.',
        'To reach the kth value the loop pops k nodes and pushes at most h more along the way, so the cost is O(h + k) time and O(h) space for the stack. On a balanced tree h is about log2(n); on a chain built from sorted inserts h is n.',
        'If you need many rank queries on a changing tree, store the size of each subtree in its node (an order-statistic tree). Then you can steer: if the left subtree has at least k nodes go left, otherwise subtract and go right, answering in O(h) whatever k is.',
      ],
    },
    task: {
      statement: [
        'Write kth_smallest(root, k). root is a binary search tree of TreeNode with distinct values (or None); k counts from 1.',
        'Return the kth smallest value. If the tree has fewer than k values, or k < 1, return None.',
      ],
      example: '        50\n      /    \\\n    30      70\n   /  \\    /  \\\n  20  40  60  80\n\nkth_smallest(root, 1)  ->  20\nkth_smallest(root, 3)  ->  40\nkth_smallest(root, 8)  ->  None',
      rules: [
        'The TreeNode class is already defined at the top of the file; do not rename it.',
        'Values are distinct integers and may be negative.',
        'Hidden tests use 5,000-deep chains and a random BST of 30,000 values, so avoid deep recursion.',
        'Do not change the tree.',
      ],
    },
    hints: [
      'Which traversal order visits a BST\'s values from smallest to largest?',
      'In-order: left, node, right. Do it with a stack: push nodes while moving left, pop to visit, then move to the right child.',
      'Decrease k each time you pop a node; when k reaches 0, return that node\'s value. If the loop finishes first, return None.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Using level-order or pre-order, which are not sorted, and picking the kth value seen.',
        'Off-by-one errors: k counts from 1, so k = 1 is the minimum.',
        'Collecting every value into a list with recursion before indexing. It is correct on small trees but slower than stopping at k, and deep chains raise RecursionError.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Java TreeMap is a red-black tree',
          year: 'Ongoing',
          text: 'java.util.TreeMap is "a Red-Black tree based NavigableMap implementation" kept sorted by key, with guaranteed log(n) time for get, put, containsKey and remove. Iterating over it is an in-order walk of a balanced BST.',
          url: 'https://docs.oracle.com/javase/8/docs/api/java/util/TreeMap.html',
        },
        {
          name: 'Rank queries in GCC\'s policy-based trees and Redis',
          year: 'Ongoing',
          text: 'GCC\'s libstdc++ offers tree_order_statistics_node_update, whose find_by_order returns the entry with a given order and order_of_key the order of a key. Redis sorted sets answer the same kind of question for leaderboards with ZRANK in O(log N).',
          url: 'https://man.archlinux.org/man/__gnu_pbds::tree_order_statistics_node_update.3.en',
        },
      ],
      tools: ['Java TreeMap', 'GCC __gnu_pbds tree', 'Redis sorted sets (ZRANK)', 'Python list as a stack'],
      refs: [
        { label: 'Java SE 8 docs: TreeMap', url: 'https://docs.oracle.com/javase/8/docs/api/java/util/TreeMap.html' },
        { label: 'libstdc++: __gnu_pbds::tree_order_statistics_node_update', url: 'https://man.archlinux.org/man/__gnu_pbds::tree_order_statistics_node_update.3.en' },
        { label: 'Redis docs: sorted sets', url: 'https://redis.io/docs/latest/develop/data-types/sorted-sets/' },
      ],
    },
    editorial: [
      'Keep a stack and a current node, starting at the root. Loop while either is non-empty: push and go left until the current node is None, pop a node, decrease k, return its value if k is 0, otherwise continue from its right child. If the loop ends, the tree had fewer than k values: return None.',
      'The walk stops after k pops, so time is O(h + k) where h is the height, and the stack uses O(h) space. With subtree sizes stored in each node, rank queries drop to O(h) regardless of k.',
    ],
    terms: ['bst', 'binary-tree', 'stack', 'dfs'],
  },
  {
    slug: 'dsa-top-k-frequent',
    title: 'Top k most frequent items with a heap',
    domain: 'dsa',
    side: 'ds',
    kind: 'code',
    track: 'Heaps',
    level: 'Medium',
    points: 200,
    minutes: 25,
    live: true,
    summary: 'Count a day of UPI payments and pick the k busiest merchants with a small heap instead of sorting every merchant.',
    lesson: [
      'The campus has dozens of shops taking UPI: the chai stall, the canteen, the xerox shop, the juice corner. At the end of the day the student council wants the five merchants that received the most payments. You have a list of 200,000 merchant IDs, one per payment.',
      'Step one is counting, which a dictionary (or collections.Counter) does in a single pass. Step two is picking the top k. Sorting all merchants by count works, but if there are thousands of merchants and you want five, most of that sorting is wasted. A heap that holds only k candidates does less work.',
      'There is one more detail: ties. When the canteen and the xerox shop both have 120 payments, the report must still be in a fixed order, here alphabetical. Pair each merchant as (-count, name) and the comparison handles both rules at once.',
    ],
    hood: {
      text: [
        'heapq.nsmallest(k, iterable) keeps a heap of at most k items while it scans, so picking from m distinct items costs O(m log k) instead of O(m log m) for a full sort. The Python docs note these functions are best for small k; for k close to m, sorted() is faster.',
        'Tuples compare item by item. (-120, "canteen") < (-120, "xerox") < (-90, "chai"), so the smallest tuples are the most frequent merchants, with alphabetical order breaking ties. No custom comparator is needed.',
        'collections.Counter.most_common(n) also gives the top n, but its documentation says elements with equal counts are ordered in the order first encountered, not alphabetically. For a fixed tie rule you have to say so in the key.',
      ],
    },
    task: {
      statement: [
        'Write top_k_frequent(items, k). items is a list of strings; k is a non-negative integer.',
        'Return the k items that appear most often, most frequent first. Equal counts are ordered alphabetically. If there are fewer than k distinct items, return all of them. k = 0 or an empty list returns [].',
      ],
      example: 'pay = ["xerox", "momos", "juice", "momos", "xerox", "juice", "bus"]\n\ntop_k_frequent(pay, 3)  ->  ["juice", "momos", "xerox"]   (2 each: alphabetical)\ntop_k_frequent(["chai", "canteen", "chai"], 1)  ->  ["chai"]',
      rules: [
        'Return a list of the items only, not (item, count) pairs.',
        'A hidden test has 200,000 payments to 5,000 merchants.',
        'Standard library only (collections and heapq are allowed).',
      ],
    },
    hints: [
      'First count how often each item appears. Then the question is: which k counts are largest?',
      'Build pairs (-count, item). The smallest pairs are the most frequent items, with ties in alphabetical order.',
      'return [item for _, item in heapq.nsmallest(k, ((-c, item) for item, c in counts.items()))], with a guard for k <= 0.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Sorting by count alone, so ties come out in first-seen order and the result changes when the input order changes.',
        'Using a max-heap of every item and popping k times when a k-sized selection would do; it works, but does more work than needed when k is small.',
        'Forgetting that k can exceed the number of distinct items, and indexing past the end.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Counter.most_common in the Python standard library',
          year: 'Ongoing',
          text: 'Python\'s collections.Counter counts hashable items, and most_common(n) lists the n most common from most to least common. Its docs state that elements with equal counts are ordered in the order first encountered, which is why a fixed tie rule needs an explicit key.',
          url: 'https://docs.python.org/3/library/collections.html#collections.Counter.most_common',
        },
        {
          name: 'Lucene collects top hits with a priority queue',
          year: 'Ongoing',
          text: 'Apache Lucene\'s TopDocsCollector is built around a PriorityQueue field described as "the priority queue which holds the top documents", so a search returns the best k results without sorting every match.',
          url: 'https://lucene.apache.org/core/10_3_2/core/org/apache/lucene/search/TopDocsCollector.html',
        },
      ],
      tools: ['collections.Counter', 'heapq.nsmallest / nlargest', 'Apache Lucene TopDocsCollector'],
      refs: [
        { label: 'Python docs: collections.Counter', url: 'https://docs.python.org/3/library/collections.html#collections.Counter' },
        { label: 'Python docs: heapq (nlargest, nsmallest)', url: 'https://docs.python.org/3/library/heapq.html' },
        { label: 'Lucene: TopDocsCollector', url: 'https://lucene.apache.org/core/10_3_2/core/org/apache/lucene/search/TopDocsCollector.html' },
      ],
    },
    editorial: [
      'Return [] if k <= 0. Count with collections.Counter(items). Feed (-count, item) pairs to heapq.nsmallest(k, ...) and return the item from each pair. The negative count turns "most frequent" into "smallest", and the item string breaks ties alphabetically.',
      'Counting is O(n) for n payments. Selecting from m distinct items with a k-sized heap is O(m log k). Space is O(m) for the counts plus O(k) for the heap. When k is close to m, a plain sort with the same key is just as good.',
    ],
    terms: ['heap', 'hash-map', 'sorting', 'time-complexity'],
  },
  {
    slug: 'dsa-kth-largest',
    title: 'kth largest score in a stream',
    domain: 'dsa',
    side: 'ds',
    kind: 'code',
    track: 'Heaps',
    level: 'Easy',
    points: 100,
    minutes: 15,
    live: true,
    summary: 'Keep a min-heap of the k best scores so each new score updates the top-k cut-off in log k time.',
    lesson: [
      'The college fest runs a coding contest with a live leaderboard. The top 100 get a goodie bag, and everyone wants to know the current cut-off: the 100th best score so far. Scores keep arriving all afternoon.',
      'Sorting every score after each submission would work for ten participants and fall over for thousands. The trick is that you never need the full ranking. You only need the 100 best scores, and among those, the worst one: that is the cut-off.',
      'A min-heap of size k does exactly this. Its smallest element sits at index 0 and is the cut-off. When a new score arrives, if it beats the cut-off it replaces it; if not, nothing changes. Either way the answer is heap[0].',
    ],
    hood: {
      text: [
        'Python\'s heapq keeps a list where heap[k] <= heap[2k+1] and heap[k] <= heap[2k+2], so heap[0] is always the smallest. Push and pop move one item up or down a path of length log2(size).',
        'heapq.heapreplace(heap, x) pops the smallest and pushes x in one sift, which is what you want when a new score beats the cut-off. The heap never grows beyond k, so each add is O(log k) and memory is O(k), however many scores have been seen.',
        'Until k scores exist, there is no kth largest. The heap is simply allowed to fill up, and add returns None until its length reaches k.',
      ],
    },
    task: {
      statement: [
        'Complete the class KthLargest. KthLargest(k, scores) starts with a list of scores already submitted (possibly empty).',
        'add(score) records one new score and returns the kth largest score so far. If fewer than k scores exist, it returns None. Repeated scores each count separately.',
      ],
      example: 'board = KthLargest(3, [4, 5, 8, 2])\nboard.add(3)   ->  4\nboard.add(5)   ->  5\nboard.add(10)  ->  5\nboard.add(9)   ->  8\nboard.add(4)   ->  8',
      rules: [
        'k is at least 1. Scores are integers and can be negative.',
        'A hidden test adds 50,000 scores with k = 100, so do not sort on every add.',
        'Standard library only (heapq is allowed).',
      ],
    },
    hints: [
      'You only care about the k best scores. Which of those is the answer?',
      'Keep a min-heap of at most k scores. Its smallest element, heap[0], is the kth largest overall.',
      'In add: if the heap has fewer than k items, heappush; else if score > heap[0], heapreplace. Return heap[0] if len(heap) == k, else None.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Keeping every score in the heap, so heap[0] is the smallest score overall instead of the kth largest.',
        'Using a max-heap and popping k times on every add, which is O(k log n) per call.',
        'Pushing a score that does not beat the cut-off and then popping it straight back out; harmless but wasted work. Compare with heap[0] first, or use heappushpop.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Leaderboards on Redis sorted sets',
          year: 'Ongoing',
          text: 'The Redis documentation lists leaderboards as a typical use of sorted sets, for example to "maintain ordered lists of the highest scores in a massive online game", with rank lookups such as ZRANK in O(log N).',
          url: 'https://redis.io/docs/latest/develop/data-types/sorted-sets/',
        },
        {
          name: 'Top-k in search engines',
          year: 'Ongoing',
          text: 'Apache Lucene\'s TopDocsCollector keeps "the priority queue which holds the top documents" while scanning matches, the same bounded-heap idea that this leaderboard uses.',
          url: 'https://lucene.apache.org/core/10_3_2/core/org/apache/lucene/search/TopDocsCollector.html',
        },
      ],
      tools: ['Python heapq (heapreplace, heappushpop)', 'Redis sorted sets', 'Apache Lucene TopDocsCollector'],
      refs: [
        { label: 'Python docs: heapq', url: 'https://docs.python.org/3/library/heapq.html' },
        { label: 'Redis docs: sorted sets', url: 'https://redis.io/docs/latest/develop/data-types/sorted-sets/' },
        { label: 'Lucene: TopDocsCollector', url: 'https://lucene.apache.org/core/10_3_2/core/org/apache/lucene/search/TopDocsCollector.html' },
      ],
    },
    editorial: [
      'Store k and an empty list. A helper pushes a score: if the heap holds fewer than k scores, heappush; otherwise, if the score beats heap[0], heapreplace. The constructor feeds every starting score through the helper. add calls the helper and returns heap[0] when the heap holds k scores, otherwise None.',
      'Each add is O(log k) time, and the constructor is O(n log k) for n starting scores. Memory stays O(k) however long the stream runs.',
    ],
    terms: ['heap', 'time-complexity', 'space-complexity'],
  },
  {
    slug: 'dsa-merge-k-sorted',
    title: 'Merge k sorted log files',
    domain: 'dsa',
    side: 'ds',
    kind: 'code',
    track: 'Heaps',
    level: 'Hard',
    points: 300,
    minutes: 45,
    live: true,
    summary: 'Merge time-ordered logs from many servers into one stream with a heap holding one line per file, reading every file lazily.',
    lesson: [
      'During fest registration, the website runs on several servers and each writes its own log file, already in time order. When something breaks at 10:42, you want one timeline: every server\'s lines merged by timestamp, so you can read what happened in sequence.',
      'Joining all files and sorting works for small logs, but real logs can be gigabytes, and you may only want the first few minutes. Since each file is already sorted, the next line of the merged output is always the first unread line of one of the files. You only ever need to compare k lines, one from each file.',
      'A min-heap holds those k candidate lines keyed by timestamp. Take the smallest, output it, and refill from the same file. This k-way merge is how databases combine sorted runs on disk and how merge sort finishes an external sort.',
    ],
    hood: {
      text: [
        'Heap entries are (timestamp, file_index, line). The timestamp orders lines; file_index breaks ties so that equal timestamps come out in file order and the comparison never falls through to the message text. Because each file has only one entry in the heap at a time, lines from the same file stay in their original order.',
        'With N lines in total across k files, each line is pushed and popped once: O(N log k) time, and only O(k) lines in memory. heapq.heapreplace pops the smallest and pushes the refill in one sift. Python\'s heapq.merge implements this same idea and its docs use merging timestamped log files as the example.',
        'Writing the function as a generator (yield) makes it lazy: it reads a new line from a file only after it has produced the previous line from that file, so it can merge files larger than memory or even endless streams.',
      ],
    },
    task: {
      statement: [
        'Write merge_logs(files). files is a list of k iterables; each yields lines like "2026-12-03T10:00:05 web-2 GET /results 200" in time order.',
        'Return or yield every line in one time-ordered stream. The timestamp is the first 19 characters. Equal timestamps keep file order (files[0] before files[1]), and lines from one file keep their order.',
      ],
      example: 'web1 = ["...T00:00:01 web-1 GET /", "...T00:00:04 web-1 GET /schedule"]\nweb2 = ["...T00:00:02 web-2 GET /", "...T00:00:03 web-2 GET /results"]\n\nlist(merge_logs([web1, web2]))\n->  [web1[0], web2[0], web2[1], web1[1]]',
      rules: [
        'Files can be empty, and the list of files can be empty.',
        'Read lazily: a hidden test passes endless generators and takes only the first 10 lines, so never read a whole file first.',
        'Never order lines by their message text; only the timestamp and file order matter.',
        'Standard library only (heapq is allowed).',
      ],
    },
    hints: [
      'The next merged line is always the first unread line of one of the files. How many lines do you need to compare?',
      'Keep a min-heap with one entry per file: (line[:19], file_index, line). Use iter() on each file and next(it, None) to read one line at a time.',
      'Make it a generator: heapify the first lines, then loop: yield the line at heap[0], read the next line from that file, and heapreplace with it (or heappop if the file is finished).',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Reading every file into one list and sorting it: O(N log N) time and O(N) memory, and impossible for endless or huge files.',
        'Putting (timestamp, line) in the heap, so ties are ordered by message text, or (timestamp, iterator), which crashes when two timestamps tie because iterators cannot be compared.',
        'Pushing several lines from the same file at once, which can reorder that file\'s lines with equal timestamps.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'heapq.merge in Python',
          year: 'Ongoing',
          text: 'The standard library\'s heapq.merge merges multiple sorted inputs into one sorted output; its documentation gives "merge timestamped entries from multiple log files" as the example, and notes it does not pull the data into memory all at once.',
          url: 'https://docs.python.org/3/library/heapq.html',
        },
        {
          name: 'RocksDB merges sorted files with a heap',
          year: 'Ongoing',
          text: 'RocksDB, an LSM-tree key-value store, keeps data in many sorted files. Its MergingIterator "uses a min/max heap to combine data from point iterators", so reads and compactions see one sorted stream.',
          url: 'https://github.com/facebook/rocksdb/blob/main/table/merging_iterator.cc',
        },
      ],
      tools: ['Python heapq.merge', 'GNU sort -m (--merge)', 'RocksDB MergingIterator'],
      refs: [
        { label: 'Python docs: heapq.merge', url: 'https://docs.python.org/3/library/heapq.html' },
        { label: 'sort(1) manual: -m, --merge merges already sorted files', url: 'https://man7.org/linux/man-pages/man1/sort.1.html' },
        { label: 'RocksDB source: table/merging_iterator.cc', url: 'https://github.com/facebook/rocksdb/blob/main/table/merging_iterator.cc' },
      ],
    },
    editorial: [
      'Turn each file into an iterator and read its first line with next(it, None). Put (line[:19], i, line) for every non-empty file in a list and heapify it. Then, as a generator, loop while the heap is non-empty: yield the line at heap[0], read the next line from file i, and heapreplace the top with the new entry, or heappop if file i is finished. heapq.merge(*files, key=lambda l: l[:19]) is the library version of the same loop.',
      'Every line is pushed and popped once, so merging N lines from k files costs O(N log k) time. Only one line per file is held at a time, O(k) memory, and because it is a generator nothing is read before it is needed.',
    ],
    terms: ['heap', 'merge-sort', 'sorting', 'space-complexity'],
  },
] satisfies Challenge[]
