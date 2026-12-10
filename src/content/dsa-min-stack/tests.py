import random as _random

class _Fare(int):
    """An int that counts every <, <=, > and >= it takes part in (min() and
    sorted() use them too), and stops past a budget."""
    cmps = 0
    budget = None
    def _tick(self):
        _Fare.cmps += 1
        if _Fare.budget is not None and _Fare.cmps > _Fare.budget:
            b = _Fare.budget
            _Fare.budget = None
            raise AssertionError(f"stopped after more than {b:,} comparisons: get_min looks through the whole stack "
                                 "each time (O(n) per call). Store the minimum so far next to each item when you push it.")
    def __lt__(self, o):
        self._tick(); return int(self) < int(o)
    def __le__(self, o):
        self._tick(); return int(self) <= int(o)
    def __gt__(self, o):
        self._tick(); return int(self) > int(o)
    def __ge__(self, o):
        self._tick(); return int(self) >= int(o)
    __hash__ = int.__hash__

def _raises(fn, what):
    try:
        fn()
    except IndexError:
        return
    except Exception as e:
        raise AssertionError(f"{what} on an empty stack should raise IndexError, got {type(e).__name__}")
    raise AssertionError(f"{what} on an empty stack should raise IndexError, but nothing was raised")

def t1():
    s = MinStack()
    for fare in [4200, 3900, 5100]:
        s.push(fare)
    got = s.get_min()
    assert got == 3900, f"fares 4200, 3900, 5100: the lowest is 3900, got {got}"
    got = s.top()
    assert got == 5100, f"top is the last fare pushed, 5100, got {got}"
__t("Knows the lowest fare", t1)

def t2():
    s = MinStack()
    s.push(4200); s.push(3900); s.push(5100)
    assert s.pop() == 5100, "pop returns the last fare pushed"
    assert s.pop() == 3900, "pop returns 3900 next"
    got = s.get_min()
    assert got == 4200, f"after popping 3900 only 4200 is left, so the minimum is 4200, got {got}"
__t("Minimum comes back after the lowest is popped", t2)

def t3():
    s = MinStack()
    s.push(-2); s.push(0); s.push(-3)
    assert s.get_min() == -3, "minimum of -2, 0, -3 is -3"
    assert s.pop() == -3
    assert s.top() == 0, "top is 0 after popping -3"
    assert s.get_min() == -2, f"minimum of -2, 0 is -2, got {s.get_min()}"
__t("The classic push/pop sequence", t3)

def t4():
    s = MinStack()
    s.push(5); s.push(5); s.push(7); s.push(5)
    assert s.pop() == 5 and s.get_min() == 5, "two 5s are still on the stack, so the minimum is 5"
    assert s.pop() == 7 and s.pop() == 5 and s.get_min() == 5, "one 5 is still on the stack, so the minimum is 5"
    assert s.pop() == 5, "the last 5 comes off"
__t("Repeated minimums", t4, True)

def t5():
    s = MinStack()
    _raises(s.pop, "pop()")
    _raises(s.top, "top()")
    _raises(s.get_min, "get_min()")
    s.push(1)
    s.pop()
    _raises(s.get_min, "get_min() after the last item is popped")
    s.push(9)
    assert s.get_min() == 9, f"a fresh push after emptying: minimum should be 9, got {s.get_min()}"
__t("Empty stack raises IndexError", t5, True)

def t6():
    rng = _random.Random(2025)
    s = MinStack()
    shadow = []
    _Fare.cmps = 0
    _Fare.budget = 4 * 30_000
    try:
        for i in range(30_000):
            if shadow and rng.random() < 0.3:
                got = s.pop()
                want = shadow.pop()
                assert got == want, f"pop number {i} returned {got}, expected {want}"
            else:
                x = _Fare(rng.randint(1000, 20000) - i // 3)
                s.push(x)
                shadow.append(int(x))
            if shadow:
                lo = s.get_min()
                if i % 997 == 0:
                    _Fare.budget, saved = None, _Fare.budget
                    want = min(shadow)
                    _Fare.budget = saved
                    assert lo == want, f"after operation {i} the minimum is {want}, got {lo}"
    finally:
        _Fare.budget = None
__t("30,000 operations, get_min after each one", t6, True)
