def _build(vals):
    nodes = [ListNode(v) for v in vals]
    for i in range(len(nodes) - 1):
        nodes[i].next = nodes[i + 1]
    return (nodes[0] if nodes else None), nodes

def t1():
    head, nodes = _build(["Majestic", "Corporation", "Shanthinagar", "Jayanagar", "Banashankari"])
    got = middle_node(head)
    assert got is nodes[2], f"5 stops: the middle is stop 3 (Shanthinagar), got {getattr(got, 'val', got)!r}"
__t("Odd number of stops", t1)

def t2():
    head, nodes = _build([1, 2, 3, 4, 5, 6])
    got = middle_node(head)
    assert got is nodes[3], f"6 nodes have two middles (3 and 4); return the second one, val 4. Got {getattr(got, 'val', got)!r}"
__t("Even length returns the second middle", t2)

def t3():
    head, nodes = _build(["only"])
    assert middle_node(head) is nodes[0], "a single node is its own middle"
    head, nodes = _build(["a", "b"])
    got = middle_node(head)
    assert got is nodes[1], f"with 2 nodes the second middle is 'b', got {getattr(got, 'val', got)!r}"
__t("One and two nodes", t3)

def t4():
    got = middle_node(None)
    assert got is None, f"an empty list has no middle: expected None, got {got!r}"
__t("Empty list", t4, True)

def t5():
    head, nodes = _build([7] * 9)
    got = middle_node(head)
    assert got is nodes[4], "all values are 7, so you must return the node object itself (the 5th node), not search by value"
__t("Returns the node, not a value", t5, True)

def t6():
    for n in (9999, 10000):
        head, nodes = _build(list(range(n)))
        got = middle_node(head)
        assert got is nodes[n // 2], f"{n} nodes: expected the node with val {n // 2}, got {getattr(got, 'val', got)!r}"
__t("10,000-node lists, odd and even", t6, True)
