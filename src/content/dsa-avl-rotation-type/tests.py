def _midpoint_order(lo, hi, step=1):
    """Keys lo, lo+step, ..., hi in level order of a perfectly balanced BST (so every prefix is balanced)."""
    keys = list(range(lo, hi + 1, step))
    out, level = [], [(0, len(keys) - 1)]
    while level:
        nxt = []
        for a, b in level:
            if a > b:
                continue
            m = (a + b) // 2
            out.append(keys[m])
            nxt += [(a, m - 1), (m + 1, b)]
        level = nxt
    return out


def _check(keys, want, why):
    got = rotation_needed(list(keys))
    shown = keys if len(keys) <= 12 else f"<{len(keys)} keys ending ...{list(keys[-3:])}>"
    assert got == want, f"keys {shown}: expected {want}, got {got} ({why})"


def t1():
    _check([30, 20, 10], ("LL", 30), "10 went left of 30, then left of 20: left-left, one right rotation at 30")
    _check([10, 20, 30], ("RR", 10), "30 went right of 10, then right of 20: right-right, one left rotation at 10")
__t("Straight lines: LL and RR", t1)


def t2():
    _check([30, 10, 20], ("LR", 30), "20 went left of 30, then right of 10: a zig-zag, two rotations")
    _check([10, 30, 20], ("RL", 10), "20 went right of 10, then left of 30: a zig-zag, two rotations")
__t("Zig-zags: LR and RL", t2)


def t3():
    _check([20, 10, 30], None, "a perfect three-node tree is balanced")
    _check([50, 30, 70, 20], None, "50 has balance factor +1, which is allowed")
    _check([7], None, "a single node is balanced")
    _check([], None, "an empty list builds an empty tree")
__t("Balanced trees return None", t3)


def t4():
    base = [50, 30, 70, 20, 40, 60, 80, 10]
    _check(base + [5], ("LL", 20), "20 is the lowest unbalanced node (left height 1, right height -1), not the root")
    _check(base[:-1] + [10, 15], ("LR", 20), "15 went left of 20, then right of 10")
__t("The lowest unbalanced node is not the root", t4)


def t5():
    _check([50, 30, 70, 20, 40, 10], ("LL", 50), "30 is still fine (+1); 50 is +2 and 10 went left, left")
    _check([50, 30, 70, 20, 40, 45], ("LR", 50), "30 is fine (-1); 50 is +2 and 45 went left, then right")
    _check([50, 30, 70, 60, 80, 65], ("RL", 50), "70 is fine (+1); 50 is -2 and 65 went right, then left")
__t("Unbalanced at the root, two levels up", t5, True)


def t6():
    tree = _midpoint_order(10, 40950, 10)            # 4,095 keys: a perfect tree of height 11
    _check(tree + [5], None, "one extra leaf under a perfect tree keeps every factor within 1")
    _check(tree + [5, 1], ("LL", 10), "10's left side now has height 1 while its right side is empty (height -1)")
    _check(tree + [5, 7], ("LR", 10), "7 went left of 10, then right of 5")
    _check(tree + [40955, 40960], ("RR", 40950), "the far right edge of the tree")
__t("4,095-node tree", t6, True)


def t7():
    _check([-5, -10, -20], ("LL", -5), "negative keys compare the same way")
    _check([-50, -100, -75], ("LR", -50), "-75 is smaller than -50 (left) but larger than -100 (right)")
    _check([-1, 0], None, "two nodes are always balanced")
__t("Negative keys", t7, True)
