def _inorder(root):
    out, stack, node = [], [], root
    while stack or node is not None:
        while node is not None:
            stack.append(node)
            node = node.left
        node = stack.pop()
        out.append(node.val)
        node = node.right
    return out

def _size(root):
    count, stack = 0, [root]
    while stack:
        n = stack.pop()
        if n is not None:
            count += 1
            stack += [n.left, n.right]
    return count

def _build(vals):
    root = None
    for v in vals:
        root = insert(root, v)
    return root

def t1():
    root = _build([50, 30, 70, 20, 40, 60, 80])
    got = _inorder(root)
    assert got == [20, 30, 40, 50, 60, 70, 80], f"an in-order walk of a BST is sorted: expected 20..80, got {got}"
    assert root.val == 50 and root.left.val == 30 and root.right.val == 70, "50 is the root with 30 left and 70 right"
    assert root.left.left.val == 20 and root.right.left.val == 60, "20 belongs under 30 and 60 under 70"
__t("Insert seven roll numbers", t1)

def t2():
    root = _build([50, 30, 20])
    assert _inorder(root) == [20, 30, 50], f"20 must go under 30, not replace it: got {_inorder(root)}"
__t("Inserting deeper keeps what is already there", t2)

def t3():
    root = _build([8, 3, 10, 1, 6, 14, 4, 7, 13])
    node = search(root, 6)
    assert node is not None and node.val == 6, "search(root, 6) should return the node holding 6"
    assert node.left.val == 4 and node.right.val == 7, "the node for 6 should have 4 on its left and 7 on its right"
    assert search(root, 5) is None, "5 was never inserted: expected None"
    assert search(None, 1) is None, "searching an empty tree gives None"
__t("Search finds the node or returns None", t3)

def t4():
    root = _build([5, 2, 8, 5, 2, 8, 5])
    assert _size(root) == 3, f"duplicates are ignored: expected 3 nodes, got {_size(root)}"
    r = insert(root, 5)
    assert r is root, "insert returns the same root object"
__t("Duplicates change nothing", t4, True)

def t5():
    import random
    rng = random.Random(5)
    vals = rng.sample(range(100_000), 3000)
    root = _build(vals)
    assert _inorder(root) == sorted(vals), "3,000 random inserts: in-order walk should be sorted and contain them all"
    for v in vals[:300]:
        assert search(root, v) is not None and search(root, v).val == v, f"search should find {v}"
    for v in (-1, 100_001, 50_000.5):
        assert search(root, v) is None, f"{v} was never inserted"
__t("3,000 random inserts and searches", t5, True)

def t6():
    root = _build(range(1500))
    assert root.val == 0 and root.left is None, "sorted inserts make a chain going right from 0"
    node = search(root, 1499)
    assert node is not None and node.val == 1499, "search should reach the bottom of a 1,500-deep chain"
    assert _size(root) == 1500, "every one of the 1,500 values should be in the tree"
__t("Sorted inserts make a 1,500-deep chain", t6, True)
