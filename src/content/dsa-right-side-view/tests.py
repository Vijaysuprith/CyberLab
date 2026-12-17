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


def _check(tree, want, why):
    got = right_side_view(tree)
    if len(want) <= 10:
        assert got == want, f"expected {want}, got {got} ({why})"
        return
    assert isinstance(got, list), f"expected a list, got {type(got).__name__} ({why})"
    assert len(got) == len(want), f"expected one value per level, {len(want)} levels, got {len(got)} values ({why})"
    bad = next((i for i in range(len(want)) if got[i] != want[i]), None)
    assert bad is None, f"level {bad}: expected {want[bad]}, got {got[bad]} ({why})"


def t1():
    #      1
    #    /   \
    #   2     3
    #    \     \
    #     5     4
    _check(_build([1, 2, 3, None, 5, None, 4]), [1, 3, 4], "the example tree")
__t("Example tree", t1)


def t2():
    #      1
    #    /   \
    #   2     3
    #  /
    # 4
    _check(_build([1, 2, 3, 4]), [1, 3, 4], "level 3 only has 4, under the left child, and you can still see it")
__t("A deeper left side shows through", t2)


def t3():
    _check(_build([1, 2, None, 3, None, 4]), [1, 2, 3, 4], "a tree that only goes left: every node is visible")
    _check(_build([1, None, 2, None, 3]), [1, 2, 3], "a tree that only goes right")
__t("One-sided trees", t3)


def t4():
    _check(_build([7, 7, 7, 7, None, None, 7]), [7, 7, 7], "repeated values are still one per level")
    _check(_build([0, -1, -2, -3, -4]), [0, -2, -4], "negative values and zero")
__t("Repeated, negative and zero values", t4)


def t5():
    _check(None, [], "an empty tree shows nothing")
    _check(TreeNode(5), [5], "a single node")
__t("Empty tree and single node", t5, True)


def t6():
    # A 4,000-deep left spine; every node also has a short right child (a leaf).
    root = node = TreeNode(0)
    for i in range(1, 4000):
        node.right = TreeNode(-i)
        node.left = TreeNode(i)
        node = node.left
    want = [0] + [-i for i in range(1, 4000)]
    _check(root, want, "4,000-level spine: at each level the right-hand leaf hides the spine node")
__t("4,000-level tree", t6, True)


def t7():
    import random
    rng = random.Random(11)
    vals = [rng.randint(1, 10 ** 6) for _ in range(50000)]
    for i in range(1, len(vals)):
        if rng.random() < 0.3:
            vals[i] = None
    tree = _build(vals)
    # walk the tree level by level on our own to get the expected view
    want, level = [], [tree]
    while level:
        want.append(level[-1].val)
        level = [c for n in level for c in (n.left, n.right) if c]
    _check(tree, want, "a random tree with tens of thousands of nodes")
__t("Large random tree", t7, True)
