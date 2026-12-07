def _build(vals):
    head = None
    for v in reversed(vals):
        head = ListNode(v, head)
    return head

def _nodes(head, limit=100000):
    out = []
    while head is not None and len(out) <= limit:
        out.append(head)
        head = head.next
    return out

def _to_list(head):
    return [n.val for n in _nodes(head)]

def t1():
    got = _to_list(merge_lists(_build([905, 920, 1015]), _build([910, 930, 1000])))
    want = [905, 910, 920, 930, 1000, 1015]
    assert got == want, f"the two timetables merged in time order should be {want}, got {got}"
__t("Merges two bus timetables", t1)

def t2():
    got = _to_list(merge_lists(_build([1, 2]), _build([3, 4, 5, 6, 7])))
    assert got == [1, 2, 3, 4, 5, 6, 7], f"when a runs out first, the rest of b must still be attached: got {got}"
__t("Attaches the leftover tail of the longer list", t2)

def t3():
    got = _to_list(merge_lists(_build([2, 8, 9, 11]), _build([1])))
    assert got == [1, 2, 8, 9, 11], f"when b runs out first, the rest of a must still be attached: got {got}"
__t("Leftovers from the first list too", t3)

def t4():
    assert merge_lists(None, None) is None, "merging two empty lists should return None"
    got = _to_list(merge_lists(None, _build([4, 5])))
    assert got == [4, 5], f"merging an empty list with [4, 5] should give [4, 5], got {got}"
    got = _to_list(merge_lists(_build([4, 5]), None))
    assert got == [4, 5], f"merging [4, 5] with an empty list should give [4, 5], got {got}"
__t("Empty lists", t4)

def t5():
    a, b = _build([1, 3, 3, 5]), _build([3, 3, 4])
    a_nodes, b_nodes = _nodes(a), _nodes(b)
    out = _nodes(merge_lists(a, b))
    assert [n.val for n in out] == [1, 3, 3, 3, 3, 4, 5], f"expected [1, 3, 3, 3, 3, 4, 5], got {[n.val for n in out]}"
    ids = {id(n) for n in a_nodes + b_nodes}
    assert all(id(n) in ids for n in out) and len(out) == 7, "splice the original nodes together; do not create new ListNode objects for the result"
    threes = out[1:5]
    assert threes == [a_nodes[1], a_nodes[2], b_nodes[0], b_nodes[1]], "for equal values, the nodes from a should come before the nodes from b (a stable merge)"
__t("Reuses the original nodes and keeps ties stable", t5, True)

def t6():
    a = _build(list(range(0, 20000, 2)))
    b = _build(list(range(1, 20000, 2)))
    got = _to_list(merge_lists(a, b))
    assert got == list(range(20000)), "10,000 even + 10,000 odd values should merge into 0..19999 in order"
__t("20,000 nodes in one pass", t6, True)
