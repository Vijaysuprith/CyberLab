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
    root = _build([2001, 1500, 2600, 1200, 1800, 2300, 3100])
    got = is_valid_bst(root)
    assert got is True, f"every left subtree holds smaller roll numbers and every right subtree larger: expected True, got {got}"
__t("A correct roll-number index", t1)

def t2():
    root = _build([5, 1, 4, None, None, 3, 6])
    got = is_valid_bst(root)
    assert got is False, f"4 is the right child of 5 but smaller than 5: expected False, got {got}"
__t("Child on the wrong side", t2)

def t3():
    root = _build([50, 30, 70, 20, 60])
    got = is_valid_bst(root)
    assert got is False, (f"expected False, got {got}. 60 is a fine right child of 30, but it sits in the "
                          "LEFT subtree of 50, so it must be smaller than 50. Checking only parent and child misses this.")
__t("Grandchild breaks the rule", t3)

def t4():
    got = is_valid_bst(_build([9]))
    assert got is True, f"a single node is a valid BST, got {got}"
__t("Single entry", t4)

def t5():
    root = _build([10, 10])
    got = is_valid_bst(root)
    assert got is False, f"duplicates are not allowed (10 in the left subtree of 10): expected False, got {got}"
__t("Duplicate roll number", t5, True)

def t6():
    got = is_valid_bst(None)
    assert got is True, f"an empty tree is a valid BST, got {got}"
    root = _build([0, -(2 ** 40), 2 ** 40])
    got = is_valid_bst(root)
    assert got is True, f"very small and very large numbers should still work: expected True, got {got}"
__t("Empty tree and extreme values", t6, True)

def t7():
    root = _chain(3000, "right")      # 1 -> 2 -> ... -> 3000, each on the right: increasing
    got = is_valid_bst(root)
    assert got is True, f"a 3000-deep chain of increasing values is valid: expected True, got {got}"
    node = root
    for _ in range(2998):
        node = node.right
    node.right.val = 1                # the deepest node breaks a rule set 3000 levels up
    got = is_valid_bst(root)
    assert got is False, (f"the last node (value 1) is in the right subtree of 1 itself, so it must be "
                          f"larger than 1: expected False, got {got}. Recursion past 1000 levels also fails here.")
__t("3,000-deep chain, broken at the bottom", t7, True)
