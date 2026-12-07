# A set of visited nodes (O(n) extra space) passes these tests too.
# Floyd's two-pointer method is the editorial answer because it needs O(1) space.

def _build(vals, loop_to=None):
    """Build a list; if loop_to is an index, the last node points back to that node."""
    nodes = [ListNode(v) for v in vals]
    for i in range(len(nodes) - 1):
        nodes[i].next = nodes[i + 1]
    if loop_to is not None and nodes:
        nodes[-1].next = nodes[loop_to]
    return (nodes[0] if nodes else None), nodes

def t1():
    head, _ = _build(["intro", "song A", "song B", "song C"])
    got = has_cycle(head)
    assert got is False, f"this playlist ends after song C (next is None): expected False, got {got!r}"
__t("A normal playlist that ends", t1)

def t2():
    head, _ = _build(["song A", "song B", "song C"], loop_to=0)
    got = has_cycle(head)
    assert got is True, f"song C points back to song A (repeat-all): expected True, got {got!r}"
__t("Last node points back to the first", t2)

def t3():
    head, _ = _build(["intro", "ad", "song A", "song B", "song C"], loop_to=2)
    got = has_cycle(head)
    assert got is True, f"song C points back to song A, so the loop starts in the middle: expected True, got {got!r}"
__t("Loop that starts partway along", t3)

def t4():
    assert has_cycle(None) is False, "an empty list has no cycle: expected False"
    head, _ = _build([7])
    assert has_cycle(head) is False, "one node whose next is None has no cycle: expected False"
    head, _ = _build([7], loop_to=0)
    assert has_cycle(head) is True, "one node whose next points to itself is a cycle: expected True"
__t("Empty list, single node, self-loop", t4)

def t5():
    head, _ = _build(["same title"] * 50)
    got = has_cycle(head)
    assert got is False, f"50 different nodes that happen to share a value are not a cycle: expected False, got {got!r}. Compare nodes (is), not values."
__t("Repeated values are not a cycle", t5, True)

def t6():
    head, nodes = _build(list(range(5000)))
    got = has_cycle(head)
    assert got is False, f"a 5,000-node list with no loop: expected False, got {got!r}. Counting steps up to a fixed limit is not enough."
    head, nodes = _build(list(range(5000)), loop_to=2500)
    got = has_cycle(head)
    assert got is True, f"5,000 nodes where the last points back to node 2,500: expected True, got {got!r}"
__t("Long lists with and without a loop", t6)

def t7():
    head, nodes = _build(list(range(30)), loop_to=10)
    links = [(n.val, n.next) for n in nodes]
    has_cycle(head)
    assert [(n.val, n.next) for n in nodes] == links, "has_cycle must not change any node's val or next (it only looks)"
__t("Leaves the list unchanged", t7, True)
