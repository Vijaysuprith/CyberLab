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
    root = _build(["Asha", "Bilal", "Chitra", None, None, "Dev", "Esha"])
    got = level_order(root)
    want = [["Asha"], ["Bilal", "Chitra"], ["Dev", "Esha"]]
    assert got == want, f"expected one list per level, left to right: {want}, got {got}"
__t("Club org chart, level by level", t1)

def t2():
    got = level_order(_build([7]))
    assert got == [[7]], f"one person is one level: expected [[7]], got {got}"
__t("Just the president", t2)

def t3():
    root = _build([1, 2, 3, 4, None, None, 5, 6, None, None, 7])
    got = level_order(root)
    want = [[1], [2, 3], [4, 5], [6, 7]]
    assert got == want, (f"expected {want}, got {got}. 4 and 5 are on the same level even though "
                         "they sit under different parents.")
__t("Cousins share a level", t3)

def t4():
    root = _build([1, 2, 3, 4, 5, 6, 7])
    got = level_order(root)
    want = [[1], [2, 3], [4, 5, 6, 7]]
    assert got == want, f"each level must read left to right: expected {want}, got {got}"
__t("Left to right inside each level", t4)

def t5():
    got = level_order(None)
    assert got == [], f"an empty chart has no levels: expected [], got {got}"
__t("Empty chart", t5, True)

def t6():
    root = _chain(3000, "left")
    got = level_order(root)
    assert len(got) == 3000 and got[0] == [1] and got[-1] == [3000], (
        f"a 3000-level chain needs 3000 levels of one person each, got {len(got)} levels. "
        "Recursive solutions hit Python's default limit of 1000 calls.")
__t("3,000-level chain", t6, True)

def t7():
    n = 2 ** 13 - 1
    root = _build(list(range(1, n + 1)))
    got = level_order(root)
    assert len(got) == 13, f"a complete tree of {n} nodes has 13 levels, got {len(got)}"
    for d, level in enumerate(got):
        want = list(range(2 ** d, 2 ** (d + 1)))
        assert level == want, f"level {d} should be {want[:3]}...{want[-1]}, got {level[:3]}..."
__t("Complete tree of 8,191 people", t7, True)
