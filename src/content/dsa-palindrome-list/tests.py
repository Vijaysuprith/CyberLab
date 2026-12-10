def _build(vals):
    nodes = [ListNode(v) for v in vals]
    for i in range(len(nodes) - 1):
        nodes[i].next = nodes[i + 1]
    return (nodes[0] if nodes else None), nodes

def _vals(head, limit=10**6):
    out = []
    while head is not None and len(out) <= limit:
        out.append(head.val)
        head = head.next
    return out

def t1():
    head, _ = _build(list("racecar"))
    got = is_palindrome(head)
    assert got is True, f"r-a-c-e-c-a-r reads the same both ways: expected True, got {got!r}"
__t("Odd length palindrome", t1)

def t2():
    head, _ = _build([1, 2, 2, 1])
    assert is_palindrome(head) is True, "1 -> 2 -> 2 -> 1: expected True"
    head, _ = _build([1, 2])
    assert is_palindrome(head) is False, "1 -> 2: expected False"
__t("Even length, yes and no", t2)

def t3():
    head, _ = _build(["UPI", "Rs 50", "Rs 70", "UPI"])
    got = is_palindrome(head)
    assert got is False, (f"first and last match, but 'Rs 50' and 'Rs 70' do not: expected False, got {got!r}")
__t("Ends match, middle does not", t3)

def t4():
    assert is_palindrome(None) is True, "an empty list reads the same both ways: expected True"
    head, _ = _build([9])
    assert is_palindrome(head) is True, "a single node is a palindrome: expected True"
__t("Empty list and one node", t4, True)

def t5():
    vals = [3, 1, 4, 1, 5, 1, 4, 1, 3]
    head, nodes = _build(vals)
    links = [n.next for n in nodes]
    assert is_palindrome(head) is True, f"{vals} is a palindrome"
    assert [n.next for n in nodes] == links, "the list must be restored to its original links before returning"
    vals = [3, 1, 4, 1, 5, 9, 2, 6]
    head, nodes = _build(vals)
    links = [n.next for n in nodes]
    assert is_palindrome(head) is False, f"{vals} is not a palindrome"
    assert [n.next for n in nodes] == links, "restore the list even when the answer is False"
__t("The list is left unchanged", t5, True)

def t6():
    n = 40_000
    half = list(range(n))
    head, _ = _build(half + half[::-1])
    assert is_palindrome(head) is True, "an 80,000-node mirror list: expected True"
    bad = half + [-1] + half[::-1]
    bad[n + 10] = -7
    head, _ = _build(bad)
    assert is_palindrome(head) is False, "one wrong value near the middle of 80,001 nodes: expected False"
    assert _vals(head) == bad, "the long list must be unchanged after the check"
__t("80,000 nodes", t6, True)
