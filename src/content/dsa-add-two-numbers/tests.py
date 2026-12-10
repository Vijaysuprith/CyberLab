def _from_int(n):
    """342 -> 2 -> 4 -> 3 (ones digit first)."""
    digits = [int(d) for d in reversed(str(n))]
    head = None
    for d in reversed(digits):
        head = ListNode(d, head)
    return head

def _to_int(head, limit=200_000):
    digits = []
    while head is not None and len(digits) <= limit:
        digits.append(head.val)
        head = head.next
    if any(not isinstance(d, int) or not 0 <= d <= 9 for d in digits):
        raise AssertionError(f"every node must hold one digit 0-9, got {digits[:20]}")
    return int("".join(str(d) for d in reversed(digits))) if digits else None, digits

def _check(x, y):
    got, digits = _to_int(add_lists(_from_int(x), _from_int(y)))
    assert got == x + y, f"{x} + {y}: expected {x + y}, got {got} (digits ones-first: {digits[:30]})"
    assert len(digits) == len(str(x + y)), f"{x} + {y}: the answer should have no leading zero nodes"

def t1():
    _check(342, 465)
__t("342 + 465 = 807", t1)

def t2():
    _check(12, 9876)
    _check(5, 0)
__t("Numbers of different lengths", t2)

def t3():
    _check(5, 5)
    _check(99999, 1)
__t("A carry that makes the answer longer", t3)

def t4():
    _check(0, 0)
    a, b = _from_int(4321), _from_int(8765)
    add_lists(a, b)
    assert _to_int(a)[0] == 4321 and _to_int(b)[0] == 8765, "a and b must not be changed"
__t("Zero, and the inputs stay unchanged", t4, True)

def t5():
    import random
    rng = random.Random(3)
    for _ in range(50):
        _check(rng.randint(0, 10**rng.randint(1, 25)), rng.randint(0, 10**rng.randint(1, 25)))
__t("50 random sums", t5, True)

def t6():
    x = 10**4000 - 1          # 4,000 nines
    _check(x, 1)
    import random
    rng = random.Random(9)
    _check(rng.getrandbits(13000), rng.getrandbits(12000))   # about 3,900 digits
__t("Thousands of digits", t6, True)
