def t1():
    b = TokenBucket(rate=2, capacity=5, now=0)
    got = [b.allow(0) for _ in range(6)]
    assert got == [True] * 5 + [False], (
        f"a new bucket starts full with 5 tokens: a burst of 5 passes and the 6th is refused, got {got}")
__t("A full bucket allows a burst up to its capacity", t1)

def t2():
    b = TokenBucket(rate=2, capacity=5, now=0)
    for _ in range(5):
        b.allow(0)
    got = [b.allow(0.5), b.allow(0.5), b.allow(1.0), b.allow(1.0)]
    assert got == [True, False, True, False], (
        "at 2 tokens per second, 0.5 s refills exactly 1 token, so one request passes every half second. "
        f"Got {got}")
__t("Refills at the steady rate", t2)

def t3():
    b = TokenBucket(rate=2, capacity=5, now=0)
    for _ in range(5):
        b.allow(0)
    got = [b.allow(3600) for _ in range(7)]
    assert got == [True] * 5 + [False, False], (
        "after an hour of silence the bucket holds 5 tokens, not 7,200: the refill is capped at the capacity, "
        f"so the burst is still 5. Got {got}")
__t("Never holds more than its capacity", t3)

def t4():
    b = TokenBucket(rate=1, capacity=10, now=0)
    assert b.allow(0, cost=6) is True, "6 of the 10 tokens are available for a heavy request"
    assert b.allow(0, cost=6) is False, "only 4 tokens are left, so a cost-6 request is refused"
    assert b.allow(0, cost=4) is True, "a refused request takes nothing, so the 4 tokens are still there"
    assert b.allow(0.5) is False, "0.5 s at 1 token/s gives half a token, not enough"
__t("Requests with a cost, and refusals take nothing", t4)

def t5():
    events = [(0.0, "upi-app"), (0.0, "upi-app"), (0.0, "upi-app"), (0.0, "fest-site"),
              (0.1, "upi-app"), (0.5, "upi-app"), (0.5, "fest-site")]
    got = throttle(events, rate=2, burst=2)
    want = [200, 200, 429, 200, 429, 200, 200]
    assert got == want, (
        "every client gets its own bucket: upi-app uses its 2-token burst and is throttled, but fest-site still "
        f"has its own tokens. Expected {want}, got {got}")
__t("Each client gets its own bucket", t5)

def t6():
    b = TokenBucket(rate=10, capacity=1, now=100.0)
    assert b.allow(100.0) is True
    assert b.allow(99.0) is False, "a clock that jumps backwards must not create tokens (or take them away)"
    assert b.allow(100.1) is True, "0.1 s after the last real time, at 10/s, gives 1 token back (watch floating point: 0.1 * 10)"
    got = throttle([], rate=1, burst=1)
    assert got == [], f"no events, no answers, got {got}"
__t("Clocks going backwards and floating-point edges", t6, True)

def t7():
    events = [(i * 0.01, f"c{i % 50}") for i in range(20000)]
    got = throttle(events, rate=1, burst=3)
    allowed = got.count(200)
    assert allowed == 50 * 3 + 50 * 199, (
        "50 clients each send a request every 0.5 s for 200 s at 1 token/s with a burst of 3: each gets its "
        f"first 3 free, then 1 per second, so 50 * (3 + 199) = 10,100 pass. Got {allowed}")
__t("20,000 requests from 50 clients", t7, True)
