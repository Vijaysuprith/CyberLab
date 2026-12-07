def _build(vals):
    head = None
    for v in reversed(vals):
        head = ListNode(v, head)
    return head

def _to_list(head, limit=100000):
    out = []
    while head is not None and len(out) <= limit:
        out.append(head.val)
        head = head.next
    return out

def t1():
    got = _to_list(reverse_list(_build(["Kesariya", "Naatu Naatu", "Jhoome Jo Pathaan", "Apna Bana Le"])))
    want = ["Apna Bana Le", "Jhoome Jo Pathaan", "Naatu Naatu", "Kesariya"]
    assert got == want, f"playing the playlist backwards should give {want}, got {got}"
__t("Reverses a four-song playlist", t1)

def t2():
    got = _to_list(reverse_list(_build([1, 2])))
    assert got == [2, 1], f"expected [2, 1], got {got}"
__t("Two nodes swap places", t2)

def t3():
    head = _build([42])
    got = reverse_list(head)
    assert got is head, "a one-node list reversed is the same node; return it, not None"
    assert got.next is None, "the single node must still end the list (next is None)"
__t("A single node is its own reverse", t3)

def t4():
    got = reverse_list(None)
    assert got is None, f"an empty list (head is None) reversed is still empty: expected None, got {got!r}"
__t("Empty list returns None", t4)

def t5():
    head = _build([10, 20, 30, 40, 50])
    nodes = []
    n = head
    while n:
        nodes.append(n)
        n = n.next
    new_head = reverse_list(head)
    assert new_head is nodes[-1], "reverse in place: the new head must be the original last node object, not a copy"
    assert nodes[0].next is None, "the original first node is now the tail, so its next must be None (otherwise the list loops)"
    got = []
    n = new_head
    while n:
        got.append(n)
        n = n.next
    assert got == nodes[::-1], "every original node should appear exactly once, in reverse order"
__t("Re-points the existing nodes instead of copying", t5, True)

def t6():
    vals = list(range(20000))
    got = _to_list(reverse_list(_build(vals)))
    assert got == vals[::-1], "20,000 nodes should come back in reverse order (a recursive version hits Python's recursion limit here)"
__t("20,000 nodes without recursion", t6, True)
