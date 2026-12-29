def _n(key, color, left=None, right=None):
    return RBNode(key, color, left, right)


def _check(root, want, why):
    got = is_red_black(root)
    assert got is want, f"expected {want}, got {got}: {why}"


def _perfect(lo, hi, depth, bottom):
    """Perfect tree on keys lo..hi: black everywhere, except the bottom level gets colour `bottom`."""
    if lo > hi:
        return None
    m = (lo + hi) // 2
    color = bottom if lo == hi else "B"
    return RBNode(m, color, _perfect(lo, m - 1, depth + 1, bottom), _perfect(m + 1, hi, depth + 1, bottom))


def t1():
    _check(_n(20, "B", _n(10, "R"), _n(30, "R")), True, "black root with two red children: every path has 1 black node")
    _check(_n(20, "B", _n(10, "B"), _n(30, "B", None, _n(40, "R"))), True, "every root-to-None path has 2 black nodes; a red leaf adds none")
    _check(None, True, "an empty tree is valid")
__t("Valid trees", t1)


def t2():
    _check(_n(20, "R", _n(10, "B"), _n(30, "B")), False, "rule 2: the root must be black")
    _check(_n(20, "B", _n(10, "R", _n(5, "R")), _n(30, "B")), False, "rule 4: red 10 has a red child 5")
__t("Red root, red child of red", t2)


def t3():
    _check(_n(20, "B", _n(10, "B"), _n(30, "R")), False, "rule 5: 20-10-None meets 2 black nodes but 20-30-None meets only 1")
    _check(_n(20, "B", _n(10, "B")), False, "rule 5: the missing right child is a NIL right under 20 (1 black), the left path has 2")
__t("Unequal black counts, including at a missing child", t3)


def t4():
    root = _n(50, "B", _n(30, "R", _n(20, "B"), _n(60, "B")), _n(70, "R", _n(65, "B"), _n(80, "B")))
    _check(root, False, "the colours are fine, but 60 sits in 50's left subtree, so it must be smaller than 50")
    _check(_n(20, "B", _n(20, "R")), False, "keys must be distinct: 20 in the left subtree of 20")
__t("BST order is part of the rules", t4)


def t5():
    _check(_n(20, "B", _n(10, "X"), _n(30, "X")), False, "rule 1: 'X' is neither 'R' nor 'B'")
    _check(_n(20, "black"), False, "rule 1: colours are exactly 'R' or 'B'")
    _check(_n(-5, "B"), True, "a single black node is valid")
__t("Unknown colours and a single node", t5, True)


def t6():
    root = _perfect(1, 8191, 0, "R")       # 13 levels: 12 black, bottom level red
    _check(root, True, "a perfect tree with a red bottom level keeps every rule")
    node = root
    while node.left is not None:
        node = node.left
    node.color = "B"                       # one leaf turned black: its path now has one more black node
    _check(root, False, "after turning the bottom-left leaf black, its two NIL paths meet one more black node than the rest")
__t("8,191-node tree with one wrong leaf", t6, True)


def t7():
    root = node = _n(1, "B")
    for k in range(2, 3001):
        node.right = _n(k, "B")
        node = node.right
    _check(root, False, "a 3,000-node black chain: the left NIL under 1 meets 1 black node, the path to the bottom meets 3,000")
__t("3,000-deep chain (do not trust the input to be shallow)", t7, True)
