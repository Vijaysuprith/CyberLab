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

def _valid(root):
    vals = _inorder(root)
    return all(a < b for a, b in zip(vals, vals[1:]))


def _check(root, key, want, why):
    got_root = delete(root, key)
    got = _inorder(got_root)
    assert got == want, f"delete({key}): expected in-order {want}, got {got} ({why})"
    assert _valid(got_root), f"delete({key}): the tree is no longer a BST ({why})"
    return got_root


#  Roll numbers of section A:
#          2050
#        /      \
#     2020      2080
#    /    \     /   \
#  2010  2030 2070  2090
#                \
#               2075
_ROLLS = [2050, 2020, 2080, 2010, 2030, 2070, 2090, None, None, None, None, None, 2075]


def t1():
    _check(_build(_ROLLS), 2010, [2020, 2030, 2050, 2070, 2075, 2080, 2090], "2010 is a leaf: just cut it off")
    _check(_build(_ROLLS), 2090, [2010, 2020, 2030, 2050, 2070, 2075, 2080], "2090 is a leaf")
__t("Case 1: delete a leaf", t1)


def t2():
    root = _check(_build(_ROLLS), 2070, [2010, 2020, 2030, 2050, 2075, 2080, 2090], "2070 has one child, 2075, which takes its place")
    assert root.right.left.val == 2075, f"2075 should now be the left child of 2080, found {root.right.left.val}"
__t("Case 2: delete a node with one child", t2)


def t3():
    root = _check(_build(_ROLLS), 2020, [2010, 2030, 2050, 2070, 2075, 2080, 2090], "2020 has two children; its right subtree must not be lost")
    assert root.left.val == 2030, f"the in-order successor of 2020 is 2030, so 2030 should take its place, found {root.left.val}"
    root = _check(_build(_ROLLS), 2080, [2010, 2020, 2030, 2050, 2070, 2075, 2090], "2080 has two children")
    assert root.right.val == 2090, f"the in-order successor of 2080 is 2090, found {root.right.val}"
__t("Case 3: delete a node with two children", t3)


def t4():
    root = _check(_build(_ROLLS), 2050, [2010, 2020, 2030, 2070, 2075, 2080, 2090], "deleting the root, which has two children")
    assert root.val == 2070, f"the in-order successor of 2050 is 2070, so the new root should hold 2070, found {root.val}"
    assert root.right.left.val == 2075, "the successor's own right child (2075) must move up into its old place"
__t("Delete the root (successor deep in the right subtree)", t4)


def t5():
    _check(_build(_ROLLS), 2055, [2010, 2020, 2030, 2050, 2070, 2075, 2080, 2090], "2055 is not in the tree: nothing changes")
    got = delete(None, 7)
    assert got is None, f"deleting from an empty tree returns None, got {got}"
    got = delete(TreeNode(7), 7)
    assert got is None, f"deleting the only node leaves an empty tree (None), got {got}"
    root = _check(_build([5, 3]), 5, [3], "the root has only a left child, which becomes the new root")
    assert root.val == 3, f"expected the new root to be 3, got {root.val}"
__t("Missing key, empty tree, single node", t5, True)


def t6():
    import random
    rng = random.Random(7)
    values = rng.sample(range(100000), 3000)
    root = _insert_all(values)
    alive = set(values)
    for key in rng.sample(values, 1500) + [-1, 100001]:
        root = delete(root, key)
        alive.discard(key)
    got = _inorder(root)
    assert got == sorted(alive), f"after 1,500 deletes the tree should hold the other {len(alive)} values in order; got {len(got)} values"
__t("1,500 deletes from a random 3,000-node BST", t6, True)


def t7():
    root = _chain(range(1, 4001), "right")   # roll numbers inserted in sorted order: a 4,000-deep chain
    root = delete(root, 4000)
    root = delete(root, 1)
    assert root is not None and root.val == 2, "deleting 1 (the root of the chain) makes 2 the new root"
    root = delete(root, 2000)
    got = _inorder(root)
    assert got == [v for v in range(2, 4000) if v != 2000], "a 4,000-deep chain after three deletes; deep recursion fails here"
__t("4,000-deep chain", t7, True)
