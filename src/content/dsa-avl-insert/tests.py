import math as _math


def _build(keys):
    root = None
    for k in keys:
        root = insert(root, k)
    return root


def _shape(n):
    """Nested (key, left, right) tuples, for comparing small trees."""
    return None if n is None else (n.key, _shape(n.left), _shape(n.right))


def _audit(root, keys, label):
    """Check every AVL promise without recursion (a broken tree can be a 1,000-deep chain)."""
    want = sorted(set(keys))
    order, stack, node = [], [], root
    while stack or node:                       # in-order walk
        while node:
            stack.append(node)
            node = node.left
        node = stack.pop()
        order.append(node.key)
        node = node.right
    assert order == want, f"{label}: an in-order walk should give the {len(want)} keys sorted once each; got {len(order)} keys, first ones {order[:8]}"
    true_h = {}
    post = [(root, False)] if root else []
    while post:
        n, done = post.pop()
        if not done:
            post.append((n, True))
            post += [(c, False) for c in (n.left, n.right) if c]
            continue
        hl = true_h[id(n.left)] if n.left else 0
        hr = true_h[id(n.right)] if n.right else 0
        true_h[id(n)] = 1 + max(hl, hr)
        assert n.height == true_h[id(n)], f"{label}: node {n.key} stores height {n.height} but its real height is {true_h[id(n)]} (update heights after every rotation, lower node first)"
        assert abs(hl - hr) <= 1, f"{label}: node {n.key} has balance factor {hl - hr} (left height {hl}, right height {hr}); AVL allows only -1, 0, +1"
    if want:
        h, n = true_h[id(root)], len(want)
        limit = 1.44 * _math.log2(n + 2)
        assert h <= limit, f"{label}: height {h} for {n} keys is above the AVL bound 1.44*log2(n+2) = {limit:.1f}"


def t1():
    root = _build([30, 20, 10])
    assert _shape(root) == (20, (10, None, None), (30, None, None)), f"30, 20, 10 is the LL case: one right rotation at 30 should give 20 with children 10 and 30, got {_shape(root)}"
    assert (root.height, root.left.height, root.right.height) == (2, 1, 1), f"heights after the rotation should be 2 (root) and 1, 1 (leaves), got {(root.height, root.left.height, root.right.height)}"
__t("LL: 30, 20, 10", t1)


def t2():
    want = (20, (10, None, None), (30, None, None))
    for keys, case in [([10, 20, 30], "RR"), ([30, 10, 20], "LR"), ([10, 30, 20], "RL")]:
        got = _shape(_build(keys))
        assert got == want, f"{keys} is the {case} case and should end as 20 with children 10 and 30, got {got}"
__t("RR, LR and RL on three keys", t2)


def t3():
    root = _build(range(1, 8))
    want = (4, (2, (1, None, None), (3, None, None)), (6, (5, None, None), (7, None, None)))
    assert _shape(root) == want, f"inserting 1..7 in order should give the perfect tree rooted at 4, got {_shape(root)}"
    assert root.height == 3, f"a perfect 7-node tree has height 3, got {root.height}"
__t("Sorted 1..7 builds a perfect tree", t3)


def t4():
    keys = [50, 30, 70, 30, 50, 20, 70]
    root = _build(keys)
    _audit(root, keys, "inserting duplicates")
    assert root.key == 50 and root.height == 3, f"duplicates are ignored, so the tree is 50 -> (30 -> 20), 70 with height 3; got root {root.key}, height {root.height}"
    assert insert(None, 9).height == 1, "inserting into an empty tree gives one node of height 1"
__t("Duplicates are ignored", t4)


def t5():
    keys = list(range(1, 1001))                  # registrations arriving in roll-number order
    _audit(_build(keys), keys, "1..1000 in sorted order")
    keys = list(range(1000, 0, -1))
    _audit(_build(keys), keys, "1000 down to 1")
__t("1,000 sorted keys, both directions", t5, True)


def t6():
    import random
    rng = random.Random(2026)
    keys = [rng.randrange(5000) for _ in range(2500)]   # repeats included
    _audit(_build(keys), keys, "2,500 random keys with repeats (seed 2026)")
    zig = [k for i in range(250) for k in (i, 1000 - i)]  # 0, 1000, 1, 999, ... forces LR and RL cases
    _audit(_build(zig), zig, "zig-zag order 0, 1000, 1, 999, ...")
__t("Random and zig-zag orders", t6, True)
