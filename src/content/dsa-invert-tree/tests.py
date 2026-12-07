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

def _levels(root):
    """Level-order list with None gaps (trailing Nones trimmed), the same format _build reads."""
    out, queue = [], _deque([root])
    while queue:
        node = queue.popleft()
        if node is None:
            out.append(None)
            continue
        out.append(node.val)
        queue.append(node.left)
        queue.append(node.right)
    while out and out[-1] is None:
        out.pop()
    return out

def t1():
    got = _levels(mirror(_build([4, 2, 7, 1, 3, 6, 9])))
    want = [4, 7, 2, 9, 6, 3, 1]
    assert got == want, f"every level should read right to left: expected {want}, got {got}"
__t("Mirror a full tree", t1)

def t2():
    got = _levels(mirror(_build(["home", "docs", "src", None, None, "app", "lib"])))
    want = ["home", "src", "docs", "lib", "app"]
    assert got == want, (f"expected {want}, got {got}. The children of 'src' must swap too, "
                         "not just the children of the root.")
__t("Folder tree: swap at every level", t2)

def t3():
    got = _levels(mirror(_build([1, 2])))
    want = [1, None, 2]
    assert got == want, f"a lone left child becomes a lone right child: expected {want}, got {got}"
__t("One child moves to the other side", t3)

def t4():
    got = mirror(None)
    assert got is None, f"mirroring an empty tree gives an empty tree (None), got {got!r}"
__t("Empty tree", t4, True)

def t5():
    vals = [1, 2, 3, 4, 5, None, 6, None, 7, None, None, 8]
    root = _build(vals)
    twice = _levels(mirror(mirror(root)))
    assert twice == vals, f"mirroring twice must give back the original tree {vals}, got {twice}"
__t("Mirror twice gives the original", t5, True)

def t6():
    root = _chain(3000, "left")
    got = mirror(root)
    assert got is root, "return the root of the mirrored tree"
    node, steps = got, 0
    while node is not None:
        assert node.left is None, f"after mirroring, node {node.val} should have no left child"
        node, steps = node.right, steps + 1
    assert steps == 3000, f"the left chain of 3000 should become a right chain of 3000, got {steps}"
__t("3,000-deep chain flips sides", t6, True)
