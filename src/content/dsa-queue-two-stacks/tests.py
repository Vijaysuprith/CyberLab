from collections import deque as _deque

def t1():
    q = TwoStackQueue()
    for name in ["Aarav", "Diya", "Kabir"]:
        q.push(name)
    got = [q.pop(), q.pop(), q.pop()]
    assert got == ["Aarav", "Diya", "Kabir"], (f"the canteen queue serves whoever came first: expected "
                                                f"['Aarav', 'Diya', 'Kabir'], got {got}")
__t("First in, first out", t1)

def t2():
    q = TwoStackQueue()
    q.push(1)
    q.push(2)
    assert q.peek() == 1, f"peek shows the front item: expected 1, got {q.peek()!r}"
    assert q.size() == 2, f"peek must not remove anything: expected size 2, got {q.size()}"
    assert q.pop() == 1, "pop after peek should return the same front item, 1"
    assert q.size() == 1, f"one item left after one pop: expected size 1, got {q.size()}"
__t("peek looks without removing", t2)

def t3():
    q = TwoStackQueue()
    q.push("a")
    q.push("b")
    assert q.pop() == "a", "'a' came first"
    q.push("c")
    q.push("d")
    got = [q.pop(), q.pop(), q.pop()]
    assert got == ["b", "c", "d"], (f"'b' was waiting before 'c' and 'd' arrived: expected ['b', 'c', 'd'], got {got}. "
                                    "Only pour inbox into outbox when outbox is empty.")
__t("Pushes in between pops keep their place", t3)

def t4():
    q = TwoStackQueue()
    assert q.pop() is None, "pop on an empty queue should return None"
    assert q.peek() is None, "peek on an empty queue should return None"
    assert q.size() == 0, "a new queue has size 0"
    q.push(0)
    assert q.pop() == 0, "a falsy item like 0 is still an item: expected 0"
    assert q.pop() is None, "the queue is empty again: expected None"
__t("Empty queue and falsy items", t4, True)

def t5():
    import random
    rng = random.Random(7)
    q, ref = TwoStackQueue(), _deque()
    for i in range(3000):
        r = rng.random()
        if r < 0.5:
            q.push(i)
            ref.append(i)
        elif r < 0.8:
            want = ref.popleft() if ref else None
            got = q.pop()
            assert got == want, f"step {i}: pop expected {want!r}, got {got!r}"
        else:
            want = ref[0] if ref else None
            got = q.peek()
            assert got == want, f"step {i}: peek expected {want!r}, got {got!r}"
        assert q.size() == len(ref), f"step {i}: size expected {len(ref)}, got {q.size()}"
__t("3,000 random operations match a real queue", t5, True)

def t6():
    q = TwoStackQueue()
    n = 100_000
    for i in range(n):
        q.push(i)
        if i % 2:
            q.pop()
    want = list(range(n // 2, n))
    got = [q.pop() for _ in range(n // 2)]
    assert got == want, "after 100,000 pushes and 50,000 pops, the last 50,000 items should come out in order"
__t("100,000 operations stay in order", t6, True)
