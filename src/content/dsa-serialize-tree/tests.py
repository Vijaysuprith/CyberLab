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


def _same(a, b):
    """Compare two trees shape and values, without recursion. Returns a
    description of the first difference, or None if they match."""
    stack = [(a, b, "root")]
    while stack:
        x, y, where = stack.pop()
        if x is None and y is None:
            continue
        if x is None or y is None:
            return f"at {where}: expected {'no node' if x is None else 'a node with ' + str(x.val)}, got {'no node' if y is None else 'a node with ' + str(y.val)}"
        if x.val != y.val:
            return f"at {where}: expected value {x.val!r}, got {y.val!r}"
        stack.append((x.right, y.right, where + ".right"))
        stack.append((x.left, y.left, where + ".left"))
    return None


def _roundtrip(tree, label):
    data = serialize(tree)
    assert isinstance(data, str), f"{label}: serialize must return a str, got {type(data).__name__}"
    back = deserialize(data)
    diff = _same(tree, back)
    assert diff is None, f"{label}: the rebuilt tree differs from the original {diff} (serialised as {data[:60]!r})"
    return data


def t1():
    _roundtrip(_build([1, 2, 3, None, None, 4, 5]), "the example tree")
__t("Round trip the example tree", t1)


def t2():
    _roundtrip(_build([5, 3, None, 2, None, 1]), "a left-leaning tree")
    _roundtrip(_build([5, None, 8, None, 9, 7]), "a right-leaning tree with a left grandchild")
__t("Shape survives: missing children are kept", t2)


def t3():
    a = _build([1, 2])          # 2 is the LEFT child
    b = _build([1, None, 2])    # 2 is the RIGHT child
    sa, sb = serialize(a), serialize(b)
    assert sa != sb, f"1 with a left child 2 and 1 with a right child 2 are different trees but both serialised as {sa!r}"
    _roundtrip(a, "1 with left child 2")
    _roundtrip(b, "1 with right child 2")
__t("Left child and right child are told apart", t3)


def t4():
    _roundtrip(_build([-7, -7, 0, None, 12, -7]), "negative, zero and repeated values")
    _roundtrip(_build([1000000, -1000000]), "large values")
__t("Negative, zero and repeated values", t4)


def t5():
    data = serialize(None)
    assert isinstance(data, str), f"serialize(None) must still return a str, got {type(data).__name__}"
    assert deserialize(data) is None, f"an empty tree must come back as None (serialised as {data!r})"
    _roundtrip(TreeNode(42), "a single node")
    _roundtrip(TreeNode(0), "a single node holding 0")
__t("Empty tree and single node", t5, True)


def t6():
    root = node = TreeNode(0)
    for i in range(1, 5000):                       # a 5,000-deep zigzag
        child = TreeNode(i if i % 3 else -i)
        if i % 2: node.left = child
        else: node.right = child
        node = child
    _roundtrip(root, "a 5,000-level zigzag")
__t("5,000-level skewed tree", t6, True)


def t7():
    import random
    rng = random.Random(7)
    vals = [rng.randint(-99, 99) for _ in range(30000)]
    for i in range(1, len(vals)):
        if rng.random() < 0.2:
            vals[i] = None                         # knock out about a fifth of the slots
    _roundtrip(_build(vals), "a random tree with about 20,000 nodes")
__t("Random tree with thousands of nodes", t7, True)
