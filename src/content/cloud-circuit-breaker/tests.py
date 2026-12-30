class _Clock:
    def __init__(self):
        self.t = 1000.0
    def __call__(self):
        return self.t

class _Service:
    """A fake payment service: 'down' raises ConnectionError, 'up' answers."""
    def __init__(self):
        self.up = True
        self.calls = 0
    def pay(self, amount=1):
        self.calls += 1
        if not self.up:
            raise ConnectionError("payment service timed out")
        return f"paid {amount}"

def _fail(cb, svc, n):
    for _ in range(n):
        try:
            cb.call(svc.pay)
        except (ConnectionError, CircuitOpenError):
            pass

def t1():
    clock, svc = _Clock(), _Service()
    cb = CircuitBreaker(3, 30, clock)
    assert cb.state == "closed", f"a new breaker is closed, got {cb.state!r}"
    got = cb.call(svc.pay, 499)
    assert got == "paid 499", f"while closed, pass the call (and its arguments) through and return the result, got {got!r}"
    svc.up = False
    _fail(cb, svc, 3)
    assert cb.state == "open", f"3 consecutive failures reach the threshold, so the breaker opens, got {cb.state!r}"
__t("Opens after the failure threshold", t1)

def t2():
    clock, svc = _Clock(), _Service()
    cb = CircuitBreaker(3, 30, clock)
    svc.up = False
    _fail(cb, svc, 3)
    calls = svc.calls
    try:
        cb.call(svc.pay)
    except CircuitOpenError:
        pass
    else:
        raise AssertionError("while open, raise CircuitOpenError")
    assert svc.calls == calls, "while open, fail fast WITHOUT calling the service: that is the whole point"
__t("Fails fast while open", t2)

def t3():
    clock, svc = _Clock(), _Service()
    cb = CircuitBreaker(3, 30, clock)
    svc.up = False
    _fail(cb, svc, 2)
    svc.up = True
    cb.call(svc.pay)
    svc.up = False
    _fail(cb, svc, 2)
    assert cb.state == "closed", (
        "the threshold counts CONSECUTIVE failures: a success in between resets the count, so 2 + 2 failures "
        f"do not open it. Got {cb.state!r}")
__t("A success resets the failure count", t3)

def t4():
    clock, svc = _Clock(), _Service()
    cb = CircuitBreaker(3, 30, clock)
    svc.up = False
    _fail(cb, svc, 3)
    clock.t += 29.9
    assert cb.state == "open", f"29.9 s is less than the 30 s reset timeout, got {cb.state!r}"
    clock.t += 0.1
    assert cb.state == "half_open", f"after 30 s the breaker allows one trial: half_open, got {cb.state!r}"
    svc.up = True
    got = cb.call(svc.pay)
    assert got == "paid 1" and cb.state == "closed", f"a successful trial closes the circuit, got {got!r} and {cb.state!r}"
__t("Half-open trial success closes the circuit", t4)

def t5():
    clock, svc = _Clock(), _Service()
    cb = CircuitBreaker(3, 30, clock)
    svc.up = False
    _fail(cb, svc, 3)
    clock.t += 30
    calls = svc.calls
    _fail(cb, svc, 1)
    assert svc.calls == calls + 1, "in half_open exactly one trial call reaches the service"
    assert cb.state == "open", f"one failed trial is enough to open again (no need for 3 more failures), got {cb.state!r}"
    clock.t += 20
    assert cb.state == "open", (
        "the timeout restarts at the failed trial: 20 s later it is still open (counting from the first "
        f"opening would wrongly give half_open). Got {cb.state!r}")
    clock.t += 10
    assert cb.state == "half_open", f"30 s after the failed trial it may try again, got {cb.state!r}"
__t("Half-open trial failure opens it again with a fresh timeout", t5, True)

def t6():
    clock, svc = _Clock(), _Service()
    cb = CircuitBreaker(2, 30, clock, excluded=(ValueError,))
    def bad_request():
        raise ValueError("amount must be positive")
    for _ in range(5):
        try:
            cb.call(bad_request)
        except ValueError:
            pass
        else:
            raise AssertionError("an excluded exception must still be raised to the caller")
    assert cb.state == "closed", (
        "ValueError is the caller's mistake (excluded), so 5 of them must not open the circuit. "
        f"Got {cb.state!r}")
    svc.up = False
    _fail(cb, svc, 2)
    assert cb.state == "open", f"real service failures still count, got {cb.state!r}"
__t("Excluded errors never trip the breaker", t6, True)

def t7():
    clock, svc = _Clock(), _Service()
    cb = CircuitBreaker(5, 10, clock)
    opened = 0
    for step in range(200):
        svc.up = (step // 20) % 2 == 0          # 20 s up, 20 s down, repeated
        before = cb.state
        _fail(cb, svc, 1)
        if before != "open" and cb.state == "open":
            opened += 1
        clock.t += 1
    assert opened == 10, (
        "the service is down 5 times for 20 s each; each outage opens the breaker after 5 failures, the "
        "trial 10 s later fails and reopens it, and the trial 10 s after that succeeds. Expected 10 openings (2 per outage), got {opened}")
    assert svc.calls == 114, (
        f"while open the breaker shields the service: expected exactly 114 calls (100 while up, minus 16 blocked, plus 30 during outages) to reach it, got {svc.calls}")
__t("A long flapping outage", t7, True)
