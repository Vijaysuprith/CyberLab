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


def _chain(n, side="right"):
    """A skewed tree 1 -> 2 -> ... -> n, every child on the given side."""
    vals = [1]
    for v in range(2, n + 1):
        vals += [None, v] if side == "right" else [v, None]
    return _build(vals)

def t1():
    root = _build([3, 9, 20, None, None, 15, 7])
    got = max_depth(root)
    assert got == 3, f"3 -> 20 -> 15 is the longest chain, so expected 3 levels, got {got}"
__t("Small org chart", t1)

def t2():
    got = max_depth(_build([42]))
    assert got == 1, f"a chart with only the head has 1 level, got {got}"
__t("Only the head of the team", t2)

def t3():
    root = _build([1, 2, 3, None, None, 4, None, None, 5])
    got = max_depth(root)
    assert got == 4, f"the longest chain 1 -> 3 -> 4 -> 5 runs down the right side: expected 4, got {got}"
__t("Longest chain is on the right", t3)

def t4():
    root = _build([1, 2, 3, 4, None, None, 5, 6, None, None, 7, None, None, 8])
    got = max_depth(root)
    assert got == 5, f"the chain 1 -> 3 -> 5 -> 7 -> 8 zig-zags across the tree: expected 5, got {got}"
__t("Chain that zig-zags left and right", t4)

def t5():
    got = max_depth(None)
    assert got == 0, f"an empty chart (root is None) has 0 levels, got {got}"
__t("Empty chart", t5, True)

def t6():
    root = _build(list(range(1, 2 ** 12)))
    got = max_depth(root)
    assert got == 12, f"a complete tree of 4095 people has 12 levels, got {got}"
__t("Complete tree of 4,095 people", t6, True)

def t7():
    root = _chain(3000, "right")
    got = max_depth(root)
    assert got == 3000, (f"a 3000-level chain should give 3000, got {got}. "
                         "Plain recursion stops at Python's default limit of 1000 calls: use an explicit stack or queue.")
__t("3,000-level chain (recursion limit)", t7, True)
