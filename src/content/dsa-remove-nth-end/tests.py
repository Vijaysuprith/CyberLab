def _build(vals):
    nodes = [ListNode(v) for v in vals]
    for i in range(len(nodes) - 1):
        nodes[i].next = nodes[i + 1]
    return (nodes[0] if nodes else None), nodes

def _to_list(head, limit=100000):
    out = []
    while head is not None and len(out) <= limit:
        out.append(head.val)
        head = head.next
    return out

HISTORY = ["portal.college.edu", "mail", "youtube", "leetcode", "placements", "results"]

def t1():
    head, _ = _build(HISTORY)
    got = _to_list(remove_nth_from_end(head, 2))
    want = ["portal.college.edu", "mail", "youtube", "leetcode", "results"]
    assert got == want, f"n=2 removes the second most recent visit ('placements'): expected {want}, got {got}"
__t("Deletes the 2nd most recent page", t1)

def t2():
    head, _ = _build(HISTORY)
    got = _to_list(remove_nth_from_end(head, 1))
    assert got == HISTORY[:-1], f"n=1 removes the last node ('results'): expected {HISTORY[:-1]}, got {got}"
__t("n = 1 removes the last node", t2)

def t3():
    head, _ = _build(HISTORY)
    got = _to_list(remove_nth_from_end(head, len(HISTORY)))
    assert got == HISTORY[1:], f"n = length removes the first node, so the head changes: expected {HISTORY[1:]}, got {got}"
__t("n = length removes the head", t3)

def t4():
    head, _ = _build(["only page"])
    got = remove_nth_from_end(head, 1)
    assert got is None, f"removing the only node leaves an empty list: expected None, got {got!r}"
__t("Removing the only node", t4, True)

def t5():
    head, nodes = _build([10, 20, 30, 40, 50])
    new_head = remove_nth_from_end(head, 3)
    assert new_head is nodes[0], "the head did not change, so return the same first node object"
    assert nodes[1].next is nodes[3], "unlink in place: node 20 should now point straight to the original node 40"
    assert _to_list(new_head) == [10, 20, 40, 50], f"expected [10, 20, 40, 50], got {_to_list(new_head)}"
__t("Unlinks in place without copying", t5, True)

def t6():
    vals = list(range(20000))
    head, _ = _build(vals)
    got = _to_list(remove_nth_from_end(head, 7000))
    want = vals[:13000] + vals[13001:]
    assert got == want, "20,000 nodes, n = 7,000: the node with val 13,000 should be gone and nothing else"
__t("20,000 nodes", t6, True)
