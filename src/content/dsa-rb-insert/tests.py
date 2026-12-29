import math as _math


def _build(keys):
    root = None
    for k in keys:
        root = insert(root, k)
    return root


def _shape(n):
    """Nested (key, colour, left, right) tuples, for comparing small trees."""
    return None if n is None else (n.key, n.color, _shape(n.left), _shape(n.right))


def _audit(root, keys, label):
    """Check BST order, parent pointers, the five rules and the height bound, without recursion."""
    want = sorted(set(keys))
    assert root is not None and root.parent is None, f"{label}: the returned root must exist and have parent None"
    assert root.color == "B", f"{label}: rule 2, the root must be black, got {root.color!r}"
    order, stack, node = [], [], root
    while stack or node:                       # in-order walk
        while node:
            stack.append(node)
            node = node.left
        node = stack.pop()
        order.append(node.key)
        node = node.right
    assert order == want, f"{label}: an in-order walk should give the {len(want)} keys sorted once each; got {len(order)} keys, first ones {order[:8]}"
    target, tallest = None, 0
    walk = [(root, 0, 1)]
    while walk:
        n, blacks, depth = walk.pop()
        assert n.color in ("R", "B"), f"{label}: rule 1, node {n.key} has colour {n.color!r}"
        blacks += n.color == "B"
        tallest = max(tallest, depth)
        for c in (n.left, n.right):
            if c is None:
                if target is None:
                    target = blacks
                assert blacks == target, f"{label}: rule 5, a path ending under {n.key} meets {blacks} black nodes, another meets {target}"
                continue
            assert c.parent is n, f"{label}: node {c.key} is a child of {n.key} but its .parent is {getattr(c.parent, 'key', None)} (fix parents in every rotation)"
            assert not (n.color == "R" and c.color == "R"), f"{label}: rule 4, red node {n.key} has a red child {c.key}"
            walk.append((c, blacks, depth + 1))
    limit = 2 * _math.log2(len(want) + 1)
    assert tallest <= limit, f"{label}: height {tallest} for {len(want)} keys is above the red-black bound 2*log2(n+1) = {limit:.1f}"


def t1():
    root = _build([10, 20, 30])
    want = (20, "B", (10, "R", None, None), (30, "R", None, None))
    assert _shape(root) == want, f"10, 20, 30: the red parent 20 has a black (NIL) uncle, so rotate left at 10 and recolour: want {want}, got {_shape(root)}"
    _audit(root, [10, 20, 30], "10, 20, 30")
__t("10, 20, 30: one rotation", t1)


def t2():
    want = (20, "B", (10, "R", None, None), (30, "R", None, None))
    for keys in ([30, 20, 10], [10, 30, 20], [30, 10, 20]):
        got = _shape(_build(keys))
        assert got == want, f"{keys} should also end as black 20 with red 10 and 30, got {got}"
__t("Mirror and zig-zag cases on three keys", t2)


def t3():
    root = _build([10, 20, 30, 40])
    want = (20, "B", (10, "B", None, None), (30, "B", None, (40, "R", None, None)))
    assert _shape(root) == want, f"inserting 40 under red 30 with red uncle 10 is the recolour case (no rotation): want {want}, got {_shape(root)}"
    _audit(root, [10, 20, 30, 40], "10, 20, 30, 40")
__t("10, 20, 30, 40: recolour only", t3)


def t4():
    keys = [41, 38, 31, 12, 19, 8, 38, 41]
    root = _build(keys)
    _audit(root, keys, "41, 38, 31, 12, 19, 8 with repeats")
    one = insert(None, 5)
    assert (one.key, one.color, one.parent) == (5, "B", None), "inserting into an empty tree gives a single black root"
__t("Duplicates ignored, empty tree", t4)


def t5():
    keys = list(range(1, 501))                   # fest registrations arriving in order
    _audit(_build(keys), keys, "1..500 in sorted order")
    keys = list(range(500, 0, -1))
    _audit(_build(keys), keys, "500 down to 1")
__t("500 sorted keys, both directions", t5, True)


def t6():
    import random
    rng = random.Random(1978)
    keys = [rng.randrange(10000) for _ in range(3000)]   # repeats included
    _audit(_build(keys), keys, "3,000 random keys with repeats (seed 1978)")
    zig = [k for i in range(300) for k in (i, 1000 - i)]
    _audit(_build(zig), zig, "zig-zag order 0, 1000, 1, 999, ...")
__t("Random and zig-zag orders", t6, True)
