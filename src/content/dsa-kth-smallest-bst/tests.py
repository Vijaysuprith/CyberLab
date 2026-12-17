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


def _insert_all(values):
    """Build a BST by inserting values in the given order (no recursion)."""
    root = None
    for v in values:
        if root is None:
            root = TreeNode(v)
            continue
        node = root
        while True:
            if v < node.val:
                if node.left is None:
                    node.left = TreeNode(v); break
                node = node.left
            else:
                if node.right is None:
                    node.right = TreeNode(v); break
                node = node.right
    return root


def _chain(values, side):
    """The tree that inserting already-sorted values gives: every node hangs off the given side."""
    root = node = None
    for v in values:
        child = TreeNode(v)
        if root is None: root = child
        else: setattr(node, side, child)
        node = child
    return root


def _check(tree, k, want, why):
    got = kth_smallest(tree, k)
    assert got == want, f"k = {k}: expected {want}, got {got} ({why})"


#        50
#      /    \
#    30      70
#   /  \    /  \
#  20  40  60  80
_RANKS = [50, 30, 70, 20, 40, 60, 80]


def t1():
    tree = _build(_RANKS)
    _check(tree, 1, 20, "the smallest value")
    _check(tree, 3, 40, "sorted: 20, 30, 40, 50, 60, 70, 80")
    _check(tree, 5, 60, "sorted: 20, 30, 40, 50, 60, 70, 80")
__t("Example BST", t1)


def t2():
    tree = _build(_RANKS)
    for k, want in enumerate([20, 30, 40, 50, 60, 70, 80], start=1):
        _check(tree, k, want, "every k from 1 to 7")
__t("Every rank in the example", t2)


def t3():
    tree = _insert_all([8, 3, 10, 1, 6, 14, 4, 7, 13])
    _check(tree, 4, 6, "sorted: 1, 3, 4, 6, 7, 8, 10, 13, 14")
    _check(tree, 9, 14, "the largest value")
    _check(_insert_all([-5, -10, 0, -7]), 2, -7, "sorted: -10, -7, -5, 0")
__t("Unbalanced BST and negative values", t3)


def t4():
    tree = _build(_RANKS)
    _check(tree, 8, None, "only 7 values in the tree")
    _check(tree, 0, None, "k counts from 1")
    _check(None, 1, None, "an empty tree has no smallest value")
    _check(TreeNode(9), 1, 9, "a single node")
__t("k out of range, empty and single-node trees", t4, True)


def t5():
    tree = _chain(range(1, 5001), "right")    # what sorted inserts give: a 5,000-deep chain to the right
    _check(tree, 1, 1, "the root of a right-leaning chain is the smallest")
    _check(tree, 5000, 5000, "the last node of a 5,000-deep chain")
    tree = _chain(range(5000, 0, -1), "left") # and a 5,000-deep chain to the left
    _check(tree, 1, 1, "the bottom of a 5,000-deep left chain")
    _check(tree, 2500, 2500, "halfway along a left chain")
__t("5,000-deep chains", t5, True)


def t6():
    import random
    rng = random.Random(99)
    values = rng.sample(range(10 ** 6), 30000)
    tree = _insert_all(values)
    ordered = sorted(values)
    for k in [1, 2, 777, 15000, 29999, 30000]:
        _check(tree, k, ordered[k - 1], "a random BST of 30,000 values")
__t("30,000-value random BST", t6, True)
