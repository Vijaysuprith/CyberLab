def t1():
    rl = LoginRateLimiter(5, 1 / 60)
    got = [rl.allow("ravi|10.0.0.5", 0.0) for _ in range(7)]
    assert got == [True] * 5 + [False] * 2, (
        f"a full bucket of 5 should allow exactly 5 quick attempts and block the next ones, got {got}")
__t("A burst of capacity attempts is allowed, then blocked", t1)

def t2():
    rl = LoginRateLimiter(5, 1 / 60)
    for _ in range(5):
        rl.allow("ravi|10.0.0.5", 0.0)
    assert rl.allow("ravi|10.0.0.5", 30.0) is False, "after 30 s only half a token has come back, so the attempt must be blocked"
    assert rl.allow("ravi|10.0.0.5", 60.0) is True, (
        "one token comes back every 60 s (refill_rate = 1/60), so an attempt at t=60 must be allowed")
    assert rl.allow("ravi|10.0.0.5", 60.0) is False, "that token was just spent; the next attempt at the same time must be blocked"
__t("Tokens refill over time", t2)

def t3():
    rl = LoginRateLimiter(3, 1.0)
    for _ in range(3):
        rl.allow("a", 0.0)
    got = [rl.allow("a", 1000.0) for _ in range(5)]
    assert got == [True] * 3 + [False] * 2, (
        f"a bucket never holds more than capacity tokens, even after a long idle time. got {got}")
__t("Refill stops at capacity", t3)

def t4():
    rl = LoginRateLimiter(2, 0.5)
    for _ in range(2):
        assert rl.allow("ravi|10.0.0.5", 0.0)
    assert rl.allow("ravi|10.0.0.5", 0.0) is False
    assert rl.allow("priya|10.0.0.9", 0.0) is True, "every key has its own bucket; Ravi's lockout must not block Priya"
    ra = rl.retry_after("ravi|10.0.0.5", 0.0)
    assert abs(ra - 2.0) < 1e-6, f"refill_rate 0.5/s means the next token arrives in 2.0 s, retry_after said {ra}"
    assert rl.retry_after("priya|10.0.0.9", 0.0) == 0.0, "Priya still has a token, so retry_after must be 0.0"
__t("Separate keys and retry_after", t4)

def t5():
    rl = LoginRateLimiter(1, 0.125)
    assert rl.allow("k", 0.0) is True
    blocked = [rl.allow("k", t) for t in (1.0, 2.0, 3.0, 4.0, 5.0)]
    assert not any(blocked), "only 0.625 tokens have come back by t=5"
    assert rl.allow("k", 8.0) is True, (
        "blocked attempts must not spend tokens or reset the clock: at t=8 a full token has come back")
    ra = rl.retry_after("k", 10.0)
    assert abs(ra - 6.0) < 1e-6, f"0.25 tokens at t=10 means 6.0 s to wait, got {ra}"
__t("Blocked attempts do not cost anything", t5, True)

def t6():
    rl = LoginRateLimiter(2, 1.0)
    rl.allow("k", 100.0)
    rl.allow("k", 100.0)
    assert rl.allow("k", 50.0) is False, "a clock that jumps backwards must not create tokens"
    assert rl.allow("k", 101.0) is True, "one second after t=100 one token is back"
__t("A clock that goes backwards does not add tokens", t6, True)

def t7():
    rl = LoginRateLimiter(5, 1 / 60)
    allowed = 0
    t = 0.0
    for i in range(20000):
        if rl.allow("bot|198.51.100.4", t):
            allowed += 1
        rl.allow(f"user{i % 500}|10.1.{i % 250}.{i % 200}", t)
        t += 0.3
    # 6000 s of attack: 5 burst + 6000/60 refills = 105
    assert 104 <= allowed <= 106, f"a bot hammering every 0.3 s for 6000 s should get about 105 attempts, got {allowed}"
__t("A long brute-force run is held to the refill rate", t7, True)
