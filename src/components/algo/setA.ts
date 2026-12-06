// Algorithm Lab, set A: sorting, binary search, BFS/DFS, Dijkstra.
import type { Visual } from './kit'
import { SortingVisual } from './sorting'
import { BinarySearchVisual } from './search'
import { BfsDfsVisual, DijkstraVisual } from './graphs'

export const SET_A: Visual[] = [
  {
    id: 'sorting',
    title: 'Sorting algorithms',
    field: 'dsa',
    group: 'Sorting',
    summary: 'Watch bubble, insertion, selection, merge and quick sort put the same bars in order, and count the work each one does.',
    how: [
      'Every comparison sort does the same two things over and over: compare two values, then move one of them. The bars show the array; blue bars are being compared, orange bars are being swapped or written, and green bars are in their final place. The counters show how much work has been done so far.',
      'Bubble sort walks along the array swapping neighbours that are in the wrong order, so the biggest value "bubbles" to the end on each pass: O(n²) time, O(1) space, and O(n) on an already sorted array thanks to the early stop. Insertion sort grows a sorted part on the left and slides each new value back into place: O(n²) in the worst case but close to O(n) when the array is nearly sorted. Selection sort finds the smallest remaining value and swaps it to the front: always O(n²) comparisons but at most n - 1 swaps.',
      'Merge sort splits the array in half, sorts each half, then merges the two sorted halves by repeatedly taking the smaller front value: O(n log n) every time, using O(n) extra space. Quick sort picks a pivot, moves smaller values to its left and bigger ones to its right, then sorts each side: O(n log n) on average and very fast in practice, but O(n²) if the pivots are unlucky (for example the last value of an already sorted array).',
      'Try the "nearly sorted" button and run all five on it. Insertion and bubble sort finish almost at once, selection sort does not notice, and quick sort with a last-value pivot gets slower. Choosing an algorithm is about the data you expect, not only the big-O.',
    ],
    complexity: { time: 'O(n²) for bubble, insertion and selection; O(n log n) for merge and average quick sort', space: 'O(1) for the simple sorts, O(n) for merge, O(log n) stack for quick' },
    uses: [
      'Real libraries mix these ideas: Python and Java sort objects with Timsort (merge sort plus insertion sort on short runs).',
      'Sorting first makes other jobs easy: binary search, removing duplicates, and merging overlapping time ranges in logs.',
      'Insertion sort is still used for small or nearly sorted arrays because it has very little overhead.',
    ],
    practise: ['dsa-merge-intervals'],
    Component: SortingVisual,
  },
  {
    id: 'binary-search',
    title: 'Binary search',
    field: 'dsa',
    group: 'Searching',
    summary: 'Find a value in a sorted array by checking the middle and throwing away half of what is left every time.',
    how: [
      'Binary search only works on sorted data. Keep two pointers, lo and hi, around the part of the array where the target could still be. At the start that is the whole array.',
      'Look at the middle element, mid = (lo + hi) // 2. If it is the target, you are done. If it is smaller than the target, the target can only be to the right, so move lo to mid + 1. If it is bigger, move hi to mid - 1. Either way, half of the remaining boxes turn grey and are never looked at again.',
      'When lo passes hi there is nothing left to check, so the target is not in the array. Because the range halves each step, an array of n items needs at most about log₂(n) + 1 checks: 7 for 100 items, 20 for a million, while a linear scan could need all of them.',
      'Play "guess my number" to feel it: always guessing the middle of what is still possible finds any number from 1 to 100 in 7 guesses or fewer.',
    ],
    complexity: { time: 'O(log n)', space: 'O(1)' },
    uses: [
      'Looking things up in sorted indexes, for example a database B-tree page or a sorted list of blocked IP ranges.',
      'git bisect uses the same halving idea to find the commit that introduced a bug.',
      'Binary search on the answer: finding the smallest capacity, time or threshold that makes a check pass.',
    ],
    practise: ['dsa-binary-search'],
    Component: BinarySearchVisual,
  },
  {
    id: 'bfs-dfs',
    title: 'BFS and DFS on a grid',
    field: 'dsa',
    group: 'Graphs',
    summary: 'Draw walls, then watch breadth-first search spread out in rings while depth-first search dives down one corridor.',
    how: [
      'A grid is a graph: every open cell is a node, connected to its open neighbours up, down, left and right. Both searches start at S, keep a list of cells still to visit, and remember a parent for each cell so the path can be traced back from G at the end.',
      'Breadth-first search (BFS) keeps its list in a queue: first in, first out. It explores every cell 1 step away, then every cell 2 steps away, and so on, like ripples in a pond. That is why the first time BFS reaches the goal it has found a shortest path (on a grid where every step costs the same).',
      'Depth-first search (DFS) keeps its list in a stack: last in, first out. It keeps going in one direction until it hits a dead end, then backs up. It uses little memory and is great for "is there any path?" questions, but the path it finds can be long and winding.',
      'Compare the table: the same grid, the same start and goal, very different paths and amounts of work. Then try the challenge and build a grid where DFS gets lost exploring more cells than BFS.',
    ],
    complexity: { time: 'O(V + E): each cell and each link is handled at most once', space: 'O(V) for the queue or stack and the visited marks' },
    uses: [
      'Shortest paths in unweighted graphs: fewest hops in a network, fewest moves in a puzzle or game map.',
      'Web crawlers and network scanners explore links or hosts level by level with BFS.',
      'DFS powers maze generation, cycle detection, topological sort and flood fill in paint programs.',
    ],
    practise: ['dsa-grid-shortest-path'],
    Component: BfsDfsVisual,
  },
  {
    id: 'dijkstra',
    title: "Dijkstra's shortest paths",
    field: 'dsa',
    group: 'Graphs',
    summary: 'Find the fastest route from one router to every other router when links have different latencies.',
    how: [
      'When links have different costs (here, latency in milliseconds), counting hops is not enough: two fast links can beat one slow link. Dijkstra\'s algorithm keeps a best-known distance for every router, starting with 0 for the source and ∞ for everyone else.',
      'Each round it takes the router with the smallest distance from a priority queue and marks it done: because all latencies are positive, no other route could ever reach it faster. Then it "relaxes" each link out of that router: if going through it is shorter than the best route known so far (A to C via B is 4 + 2 = 6, better than 9), it updates the distance, remembers the via router, and adds the neighbour to the queue.',
      'When the queue is empty, every router has its shortest distance, and the via links form a shortest-path tree. Click a latency to change it and rerun: you will see the tree reroute around slow links.',
      'This is exactly what link-state routing protocols do. In OSPF (OSPFv2 is specified in RFC 2328) every router learns the whole map of links and costs, then runs Dijkstra\'s algorithm with itself as the source to build its routing table.',
    ],
    complexity: { time: 'O((V + E) log V) with a binary-heap priority queue', space: 'O(V + E)' },
    uses: [
      'Link-state routing protocols such as OSPF and IS-IS compute shortest paths with Dijkstra\'s algorithm to fill each router\'s routing table.',
      'Maps and satnav apps finding the quickest route (often with speed-ups such as A*).',
      'Any "cheapest way to get from here to there" problem with non-negative costs: network latency, cable cost, game AI movement.',
    ],
    practise: ['dsa-network-dijkstra'],
    Component: DijkstraVisual,
  },
]
