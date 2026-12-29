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

def _bf(root, want, why):
    got = balance_factors(root)
    assert got == want, f"expected {want}, got {got} ({why})"


def _avl(root, want, why):
    got = is_avl(root)
    assert got is want, f"is_avl: expected {want}, got {got} ({why})"


#        40
#      /    \
#    20      60
#   /  \       \
#  10  30       70
_GOOD = [40, 20, 60, 10, 30, None, 70]


def t1():
    _bf(_build(_GOOD), {40: 0, 20: 0, 60: -1, 10: 0, 30: 0, 70: 0},
        "left subtree of 40 has height 2, right has height 2; 60 has only a right child")
    _avl(_build(_GOOD), True, "every factor is -1, 0 or 1 and the order is right")
__t("A balanced roll-number tree", t1)


def t2():
    #      30
    #     /
    #   20
    #   /
    # 10
    _bf(_build([30, 20, None, 10]), {30: 2, 20: 1, 10: 0}, "a left-leaning chain: 30 has a height-2 left subtree and no right")
    _avl(_build([30, 20, None, 10]), False, "30 has balance factor 2")
__t("Left-heavy chain of three", t2)


def t3():
    #        50
    #      /    \
    #    20      80
    #   /  \
    #  10  30
    #        \
    #        40
    root = _build([50, 20, 80, 10, 30, None, None, None, None, None, 40])
    _bf(root, {50: 2, 20: -1, 80: 0, 10: 0, 30: -1, 40: 0},
        "50's left subtree has height 3 (20 -> 30 -> 40) and its right has height 1")
    _avl(root, False, "the root is out of balance even though each child looks fine on its own")
__t("Imbalance only visible from the root", t3)


def t4():
    #      40
    #     /  \
    #   20    60
    #  /  \
    # 10  50      <- 50 is in 40's left subtree but larger than 40
    root = _build([40, 20, 60, 10, 50])
    _bf(root, {40: 1, 20: 0, 60: 0, 10: 0, 50: 0}, "the shape is balanced")
    _avl(root, False, "the shape is balanced but 50 sits left of 40, so it is not a BST")
__t("Balanced shape, broken BST order", t4)


def t5():
    _bf(None, {}, "an empty tree has no nodes")
    _avl(None, True, "an empty tree is an AVL tree")
    _bf(TreeNode(5), {5: 0}, "a single leaf")
    _avl(TreeNode(5), True, "a single leaf")
    _avl(_build([10, 10]), False, "duplicates break the BST rule")
    _avl(_build([10, 5, 20, None, None, 15, 25, None, None, None, 30]), False,
         "20 has factor -1 but 10 has a height-1 left and height-3 right subtree: factor -2")
__t("Empty tree, single node, duplicates", t5, True)


def _middle_order(keys):
    """Keys in an order that, inserted one by one, builds a perfect BST."""
    out, queue = [], _deque([(0, len(keys))])
    while queue:
        lo, hi = queue.popleft()
        if lo < hi:
            mid = (lo + hi) // 2
            out.append(keys[mid])
            queue.append((lo, mid)); queue.append((mid + 1, hi))
    return out


def t6():
    root = _chain(range(1, 3001), "right")    # 1 -> 2 -> ... -> 3000
    got = balance_factors(root)
    assert got[1] == -2999 and got[2999] == -1 and got[3000] == 0, \
        "in a 3,000-deep right chain node v has factor -(3000 - v); deep recursion fails here"
    _avl(root, False, "a chain is a valid BST but far from balanced")
    keys = list(range(1, 2 ** 14))            # 16,383 keys
    root = _insert_all(_middle_order(keys))
    _avl(root, True, "a perfect tree of 16,383 keys")
    node = root
    while node.right:
        node = node.right
    node.right = TreeNode(2 ** 14)
    node.right.right = TreeNode(2 ** 14 + 1)  # two extra nodes at the far right: factor -2 just above them
    _avl(root, False, "two extra nodes hung below the rightmost leaf break the balance")
__t("3,000-deep chain and a 16,383-node tree", t6, True)

