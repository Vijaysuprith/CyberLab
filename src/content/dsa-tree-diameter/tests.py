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


def _check(tree, want, label):
    got = diameter(tree)
    assert got == want, f"{label}: expected a diameter of {want} edges, got {got}"


def t1():
    _check(_build([1, 2, 3, 4, 5]), 3, "example: 4-2-1-3 is the longest path")
__t("Example tree", t1)


def t2():
    _check(_build([1, 2]), 1, "two nodes joined by one edge")
    _check(_build([1, 2, 3]), 2, "a root with two children")
__t("Small trees", t2)


def t3():
    #          1
    #         /
    #        2
    #       / \
    #      3   4
    #     /     \
    #    5       6
    #   /         \
    #  7           8
    t = _build([1, 2, None, 3, 4, 5, None, None, 6, 7, None, None, 8])
    _check(t, 6, "the longest path 7-5-3-2-4-6-8 bends at node 2, not at the root")
__t("Longest path does not pass through the root", t3)


def t4():
    _check(None, 0, "an empty tree")
    _check(TreeNode(9), 0, "a single node")
__t("Empty tree and single node", t4)


def t5():
    root = node = TreeNode(0)
    for i in range(1, 4000):
        node.left = TreeNode(i)
        node = node.left
    _check(root, 3999, "a chain of 4,000 nodes")
__t("4,000-node chain", t5, True)


def t6():
    # Two 1,500-long arms under the root's left child, and a short right side.
    root = TreeNode(0)
    hub = root.left = TreeNode(1)
    root.right = TreeNode(2)
    for side in ("left", "right"):
        node = hub
        for i in range(1500):
            child = TreeNode(i)
            setattr(node, side, child)
            node = child
    _check(root, 3000, "two 1,500-edge arms meeting at the root's left child")
__t("Deep arms meeting below the root", t6, True)


def t7():
    n = 2 ** 15 - 1                    # a perfect tree with 15 levels
    _check(_build(list(range(n))), 28, "a perfect tree of height 15 (leaf to root to leaf is 14 + 14 edges)")
__t("32,767-node perfect tree", t7, True)
