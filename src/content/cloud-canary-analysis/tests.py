def t1():
    got = decide(50, 10000, 30, 2000)
    assert got == ("rollback", 5.017), (
        "baseline 0.5% errors, canary 1.5%: pooled p = 80/12000, se = sqrt(p(1-p)(1/10000 + 1/2000)) = 0.00199, "
        f"z = 0.01 / 0.00199 = 5.017, far above 1.645. Roll back. Got {got}")
__t("A clearly worse canary is rolled back", t1)

def t2():
    got = decide(50, 10000, 11, 2000)
    assert got == ("promote", 0.287), (
        "0.55% against 0.5% is within noise (z = 0.287) and within the 50% margin, so promote. "
        f"Got {got}")
__t("A canary as good as the baseline is promoted", t2)

def t3():
    got = decide(50, 10000, 8, 1000)
    assert got == ("wait", 1.249), (
        "0.8% against 0.5% is 60% worse, beyond the margin, but z = 1.249 is not significant yet: keep the "
        f"canary small and collect more traffic. Got {got}")
__t("Worse-looking but unproven means wait", t3)

def t4():
    got = decide(50, 10000, 3, 400)
    assert got == ("wait", None), (
        "400 canary requests are below min_requests (500): 3 errors there could be luck either way, so wait "
        f"without a z. Got {got}")
    got = decide(2, 300, 0, 5000)
    assert got == ("wait", None), f"the baseline needs enough traffic too, got {got}"
__t("Too little traffic means wait", t4)

def t5():
    got = decide(0, 5000, 0, 1000)
    assert got == ("promote", 0.0), f"no errors anywhere: se is 0, so z = 0.0 and promote, got {got}"
    got = decide(0, 5000, 2, 1000)
    assert got[0] == "rollback" and abs(got[1] - 3.163) < 0.001, (
        f"a canary that fails where the baseline never does is significant even with 2 errors (z = 3.163), got {got}")
    for bad in [(5, 4, 0, 1000), (0, 1000, -1, 1000), (0, 1000, 1001, 1000)]:
        try:
            decide(*bad)
        except ValueError:
            continue
        raise AssertionError(f"decide{bad} has impossible counts and should raise ValueError")
__t("Zero errors and impossible counts", t5, True)

def t6():
    got = decide(500, 100000, 121, 20000)
    assert got == ("rollback", 1.889), f"0.605% against 0.5% on lots of traffic gives z = 1.889 > 1.645: roll back, got {got}"
    got = decide(500, 100000, 121, 20000, z_crit=2.326)
    assert got == ("promote", 1.889), (
        "with a stricter z_crit of 2.326 (one-sided 99%), z = 1.889 is not enough to roll back, and 0.605% is "
        f"within the 50% margin of 0.5%, so promote. Got {got}")
__t("The z_crit argument changes the call", t6, True)

def t7():
    got = decide(20, 4000, 6, 800, min_requests=1000)
    assert got == ("wait", None), f"use the min_requests argument: 800 < 1000, got {got}"
    got = decide(20, 4000, 6, 800, margin=0.1)
    assert got == ("wait", 0.879), f"0.75% is more than 0.5% * 1.1, so with margin 0.1 the answer is wait, got {got}"
    got = decide(20, 4000, 6, 800)
    assert got == ("promote", 0.879), f"0.75% is within 0.5% * 1.5, so with the default margin promote, got {got}"
__t("min_requests and margin arguments", t7, True)
