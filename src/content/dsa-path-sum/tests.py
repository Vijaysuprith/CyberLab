from collections import deque as _deque


def _build(vals):
    """Build a tree from a level-order list with None gaps, e.g. [3, 9, 20, None, None, 15, 7]."""
    if not vals or vals[0] is None:
        return None
    root = TreeNode(vals[0])
    queue = _deque([root])
    i = 1
    while queue and i < len(vals):
        node = queue.popleft()
        if i < len(vals) and vals[i] is not None:
            node.left = TreeNode(vals[i])
            queue.append(node.left)
        i += 1
        if i < len(vals) and vals[i] is not None:
            node.right = TreeNode(vals[i])
            queue.append(node.right)
        i += 1
    return root


def _check(tree, target, want, why):
    got = has_path_sum(tree, target)
    assert got is want, f"target {target}: expected {want}, got {got!r} ({why})"


#            5
#          /   \
#         4     8
#        /     / \
#      11    13   4
#     /  \          \
#    7    2          1
_EX = [5, 4, 8, 11, None, 13, 4, 7, 2, None, None, None, 1]


def t1():
    _check(_build(_EX), 22, True, "5 + 4 + 11 + 2 = 22")
    _check(_build(_EX), 26, True, "5 + 8 + 13 = 26")
__t("Example tree: paths that exist", t1)


def t2():
    _check(_build(_EX), 18, True, "5 + 8 + 4 + 1 = 18 ends at the leaf 1")
    _check(_build(_EX), 100, False, "no path adds up to 100")
    _check(_build(_EX), 9, False, "5 + 4 = 9 stops at node 4, which still has a child, so it is not a root-to-leaf path")
__t("Partial paths do not count", t2)


def t3():
    _check(_build([1, 2]), 1, False, "the root 1 has a left child, so 1 alone is not a root-to-leaf path")
    _check(_build([1, 2]), 3, True, "1 + 2 = 3 ends at the leaf 2")
__t("The root is not a leaf when it has a child", t3)


def t4():
    _check(_build([-2, None, -3]), -5, True, "-2 + -3 = -5")
    _check(_build([1, -2, -3, 1, 3, -2, None, -1]), -1, True, "1 + -2 + 1 + -1 = -1")
    _check(_build([0, 1, 1]), 0, False, "both paths add up to 1, and the 0 at the root is not a leaf")
__t("Negative values and zero", t4)


def t5():
    _check(None, 0, False, "an empty tree has no root-to-leaf paths, not even one with sum 0")
    _check(TreeNode(7), 7, True, "a single node is a leaf, so its own value is a path")
    _check(TreeNode(7), 0, False, "the only path adds up to 7")
__t("Empty tree and single node", t5, True)


def t6():
    root = node = TreeNode(1)
    for i in range(4999):
        node.right = TreeNode(1)
        node.left = TreeNode(-1)              # short dead-end leaves along the way
        node = node.right
    _check(root, 5000, True, "the 5,000-node spine of 1s ends at a leaf with sum 5000")
    _check(root, 4999, False, "4999 is reached halfway down the spine, at a node that is not a leaf")
__t("5,000-level tree", t6, True)


def t7():
    import random
    rng = random.Random(22)
    vals = [rng.randint(-50, 50) for _ in range(40000)]
    tree = _build(vals)
    # every leaf sum, computed by walking the level-order list
    sums, leaf_sums = {0: vals[0]}, set()
    for i in range(len(vals)):
        kids = [c for c in (2 * i + 1, 2 * i + 2) if c < len(vals)]
        for c in kids:
            sums[c] = sums[i] + vals[c]
        if not kids:
            leaf_sums.add(sums[i])
    hit = max(leaf_sums)
    miss = hit + 1000
    _check(tree, hit, True, "the largest root-to-leaf sum in this 40,000-node tree")
    _check(tree, miss, False, "larger than any root-to-leaf sum")
__t("40,000-node random tree", t7, True)
