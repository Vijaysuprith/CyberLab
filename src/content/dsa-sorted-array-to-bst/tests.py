from collections import deque as _deque


def _build(vals):
    """Build a tree from a level-order list with None gaps, e.g. [50, 30, 70, None, 40]."""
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


def _inorder(root):
    """Values in in-order (left, node, right), without recursion."""
    out, stack, node = [], [], root
    while stack or node:
        while node:
            stack.append(node)
            node = node.left
        node = stack.pop()
        out.append(node.val)
        node = node.right
    return out

def _height(root):
    """Number of nodes on the longest root-to-leaf path (empty tree: 0), without recursion."""
    best, stack = 0, [(root, 1)] if root else []
    while stack:
        node, d = stack.pop()
        best = max(best, d)
        for c in (node.left, node.right):
            if c: stack.append((c, d + 1))
    return best


def _check(rolls, why):
    before = list(rolls)
    root = sorted_to_bst(rolls)
    assert rolls == before, "sorted_to_bst must not change the input list"
    got = _inorder(root)
    assert got == before, f"the in-order walk should give back the roll list ({why}); got {got[:12]}{'...' if len(got) > 12 else ''}"
    h, best = _height(root), len(before).bit_length()   # ceil(log2(n + 1))
    assert h <= best, f"{len(before)} values fit in a tree of height {best}, but yours has height {h} ({why})"
    return root


def t1():
    root = _check([2101, 2102, 2103, 2104, 2105, 2106, 2107], "seven roll numbers")
    assert root.val == 2104, f"with 7 values the middle one, 2104, must be the root; got {root.val}"
__t("Seven roll numbers: a perfect tree", t1)


def t2():
    _check([10, 20, 30, 40], "an even count: either middle works")
    _check([1, 2], "two values")
    _check(list(range(1, 16)), "15 values make a perfect tree of height 4")
__t("Even and odd lengths", t2)


def t3():
    _check([-40, -7, 0, 3, 99, 1000], "negative values")
    _check(list(range(0, 300, 3)), "100 values need height 7")
__t("Negative values and 100 values", t3)


def t4():
    got = sorted_to_bst([])
    assert got is None, f"an empty list gives an empty tree (None), got {got}"
    root = _check([42], "one value")
    assert root.left is None and root.right is None, "a single value is a single leaf"
__t("Empty and single-element lists", t4, True)


def t5():
    _check(list(range(1, 32)), "31 values: height exactly 5")
    _check(list(range(1, 33)), "32 values: height 6 is the minimum")
    _check(list(range(1, 64)), "63 values: height 6")
__t("Just below and above a power of two", t5, True)


def t6():
    rolls = list(range(100000, 160000))
    _check(rolls, "60,000 roll numbers need height 16")
__t("60,000 roll numbers", t6, True)
