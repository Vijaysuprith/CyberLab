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

def _check(root, lo, hi, want, why):
    got = range_query(root, lo, hi)
    assert got == want, f"range_query({lo}, {hi}): expected {want}, got {got} ({why})"


# Departures from a station, in minutes after midnight:
#              600 (10:00)
#            /            \
#       360 (06:00)      900 (15:00)
#       /     \           /      \
#    300      480       780      1320
#   (05:00)  (08:00)  (13:00)   (22:00)
#                \                /
#                555           1050
_TIMES = [600, 360, 900, 300, 480, 780, 1320, None, None, None, 555, None, None, 1050]


def t1():
    _check(_build(_TIMES), 420, 800, [480, 555, 600, 780], "trains between 07:00 and 13:20")
    _check(_build(_TIMES), 0, 1439, [300, 360, 480, 555, 600, 780, 900, 1050, 1320], "the whole day")
__t("Example timetable", t1)


def t2():
    _check(_build(_TIMES), 480, 900, [480, 555, 600, 780, 900], "both ends are inclusive: 08:00 and 15:00 count")
    _check(_build(_TIMES), 555, 555, [555], "lo == hi on an existing key")
__t("Inclusive bounds", t2)


def t3():
    _check(_build(_TIMES), 1000, 1100, [1050], "only the 17:30 train")
    _check(_build(_TIMES), 0, 299, [], "nothing before 05:00")
    _check(_build(_TIMES), 1321, 1439, [], "nothing after 22:00")
    _check(_build(_TIMES), 601, 779, [], "a gap between 10:00 and 13:00")
__t("Narrow windows and empty results", t3)


def t4():
    _check(None, 0, 1439, [], "an empty timetable")
    _check(_build(_TIMES), 900, 600, [], "lo > hi is an empty window")
    _check(TreeNode(700), 700, 700, [700], "a single train, exactly on both bounds")
    _check(_build([0, -30, 30]), -30, 0, [-30, 0], "negative keys work too")
__t("Empty tree, reversed window, single node", t4, True)


def t5():
    root = _chain(range(0, 4000), "right")   # times inserted in sorted order: a 4,000-deep chain
    _check(root, 3990, 5000, list(range(3990, 4000)), "the last ten keys of a 4,000-deep right chain")
    root = _chain(range(3999, -1, -1), "left")
    _check(root, 0, 9, list(range(10)), "the first ten keys at the bottom of a 4,000-deep left chain")
__t("4,000-deep chains", t5, True)


def t6():
    import random
    rng = random.Random(2024)
    keys = rng.sample(range(10 ** 7), 50000)
    root = _insert_all(keys)
    ordered = sorted(keys)
    import bisect
    for _ in range(40):
        lo = rng.randrange(10 ** 7)
        hi = lo + rng.randrange(20000)
        want = ordered[bisect.bisect_left(ordered, lo):bisect.bisect_right(ordered, hi)]
        got = range_query(root, lo, hi)
        assert got == want, f"range_query({lo}, {hi}) on 50,000 keys: expected {len(want)} keys, got {len(got)}"
__t("40 queries on a 50,000-key BST", t6, True)
