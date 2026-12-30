class _HalfRng:
    """Fake random source: uniform(a, b) returns the middle and remembers the bounds."""
    def __init__(self):
        self.calls = []
    def uniform(self, a, b):
        self.calls.append((a, b))
        return (a + b) / 2

def _flaky(fail_times, exc=None):
    state = {"n": 0}
    def op():
        state["n"] += 1
        if state["n"] <= fail_times:
            raise (exc or TransientError("503 from the payment gateway"))
        return "ok"
    return op, state

def t1():
    rng = _HalfRng()
    got = backoff_delays(0.1, 0.5, 5, rng)
    want_bounds = [(0, 0.1), (0, 0.2), (0, 0.4), (0, 0.5)]
    assert [(a, round(b, 9)) for a, b in rng.calls] == want_bounds, (
        "5 attempts mean 4 retries; retry i draws from uniform(0, min(cap, base * 2**i)) = 0.1, 0.2, 0.4, then "
        f"0.8 capped at 0.5. Expected bounds {want_bounds}, got {rng.calls}")
    assert [round(x, 9) for x in got] == [0.05, 0.1, 0.2, 0.25], f"the fake rng returns the middle of each range, got {got}"
__t("Full jitter: random between 0 and the capped exponential", t1)

def t2():
    import random
    a = backoff_delays(1.0, 20.0, 8, random.Random(7))
    b = backoff_delays(1.0, 20.0, 8, random.Random(8))
    assert len(a) == 7, f"8 attempts give 7 sleeps, got {len(a)}"
    assert a != b, "two clients with different random seeds must not sleep the same times, or they retry in lockstep"
    for i, d in enumerate(a):
        assert 0 <= d <= min(20.0, 2 ** i), f"sleep {i} = {d} is outside 0..{min(20.0, 2 ** i)}"
__t("Different clients spread out", t2)

def t3():
    op, state = _flaky(2)
    slept = []
    rng = _HalfRng()
    got = call_with_retry(op, 0.2, 5.0, 4, rng, slept.append)
    assert got == "ok", f"the third call succeeds, so return its result, got {got!r}"
    assert state["n"] == 3, f"two failures then a success means 3 calls, got {state['n']}"
    assert [round(s, 9) for s in slept] == [0.1, 0.2], f"sleep before each retry: uniform(0, 0.2) then uniform(0, 0.4), middle values, got {slept}"
__t("Retries a transient failure and returns the result", t3)

def t4():
    op, state = _flaky(99, ValueError("amount must be positive"))
    slept = []
    try:
        call_with_retry(op, 0.2, 5.0, 4, _HalfRng(), slept.append)
    except ValueError:
        pass
    else:
        raise AssertionError("a ValueError is not retryable and must be raised to the caller")
    assert state["n"] == 1 and slept == [], (
        "a bad request fails the same way every time; retrying it only adds load. Call once, do not sleep. "
        f"Got {state['n']} calls and sleeps {slept}")
__t("Does not retry errors that will never succeed", t4)

def t5():
    op, state = _flaky(99)
    slept = []
    try:
        call_with_retry(op, 0.2, 5.0, 3, _HalfRng(), slept.append)
    except TransientError:
        pass
    else:
        raise AssertionError("after the last attempt, re-raise the TransientError so the caller knows it failed")
    assert state["n"] == 3 and len(slept) == 2, (
        f"3 attempts in total means 3 calls and 2 sleeps (no sleep after the last failure), got {state['n']} calls, {len(slept)} sleeps")
__t("Gives up after max_attempts and re-raises", t5)

def t6():
    op, state = _flaky(1)
    try:
        call_with_retry(op, 0.2, 5.0, 1, _HalfRng(), lambda s: None)
    except TransientError:
        pass
    else:
        raise AssertionError("max_attempts=1 means try once, no retries: the first failure is raised")
    try:
        call_with_retry(lambda: "ok", 0.2, 5.0, 0, _HalfRng(), lambda s: None)
    except ValueError:
        pass
    else:
        raise AssertionError("max_attempts=0 makes no sense: raise ValueError")
    class Throttled(Exception):
        pass
    op, state = _flaky(2, Throttled("429"))
    got = call_with_retry(op, 0.2, 5.0, 5, _HalfRng(), lambda s: None, retryable=(Throttled,))
    assert got == "ok" and state["n"] == 3, "use the retryable argument when it is given"
__t("Edge cases: one attempt, zero attempts, custom retryable errors", t6, True)

def t7():
    rng = _HalfRng()
    got = backoff_delays(0.1, 30.0, 1500, rng)
    assert len(got) == 1499, f"1,500 attempts give 1,499 sleeps, got {len(got)}"
    assert rng.calls[-1] == (0, 30.0), (
        "base * 2**1498 is far too big for a float (OverflowError); once the cap is reached, use the cap. "
        f"Got last bounds {rng.calls[-1]}")
    assert all(b <= 30.0 for _, b in rng.calls), "no upper bound may exceed the cap"
__t("Huge attempt counts do not overflow", t7, True)
