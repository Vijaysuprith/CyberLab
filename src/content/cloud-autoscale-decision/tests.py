def t1():
    got = desired_capacity(3, [88.0, 92.0, 90.0], 45.0, 1, 20, now=1000)
    assert got == 6, (
        "CPU averages 90% against a 45% target: ratio 2.0, so 3 servers become ceil(3 * 2.0) = 6 "
        f"(the same doubling as the Kubernetes 200m vs 100m example). Got {got}")
    got = desired_capacity(8, [25.0, 25.0], 50.0, 1, 20, now=1000)
    assert got == 4, f"25% against a 50% target halves 8 servers to 4 when no cooldown applies, got {got}"
__t("Scales out and in with the target-tracking formula", t1)

def t2():
    got = desired_capacity(3, [60.0], 50.0, 1, 20, now=1000)
    assert got == 4, (
        "3 * 60 / 50 = 3.6 servers. You cannot run 0.6 of a server, and rounding down would leave the others "
        f"overloaded, so round UP with math.ceil to 4. Got {got}")
__t("Rounds up, never down", t2)

def t3():
    got = desired_capacity(4, [54.0], 50.0, 1, 20, now=1000)
    assert got == 4, (
        "54 / 50 = 1.08 is within the 0.1 tolerance of 1.0, so do nothing (ceil(4 * 1.08) would add a server "
        f"for a 4% wobble). Got {got}")
    got = desired_capacity(4, [56.0], 50.0, 1, 20, now=1000)
    assert got == 5, f"56 / 50 = 1.12 is outside the tolerance, so ceil(4 * 1.12) = ceil(4.48) = 5, got {got}"
    got = desired_capacity(10, [45.0], 50.0, 1, 20, now=1000)
    assert got == 10, f"45 / 50 = 0.90 is exactly at the edge of the tolerance (inclusive), so stay at 10, got {got}"
__t("Skips tiny changes inside the tolerance band", t3)

def t4():
    got = desired_capacity(10, [95.0], 20.0, 2, 30, now=1000)
    assert got == 30, f"ceil(10 * 95 / 20) = 48, but max_size is 30, got {got}"
    got = desired_capacity(3, [5.0], 50.0, 2, 30, now=1000)
    assert got == 2, f"ceil(3 * 5 / 50) = 1, but min_size is 2, got {got}"
__t("Clamps to min and max size", t4)

def t5():
    got = desired_capacity(8, [20.0], 50.0, 1, 20, now=1100, last_scale_time=1000)
    assert got == 8, (
        "the last scaling action was 100 s ago and the cooldown is 300 s, so a scale-in must wait: stay at 8. "
        f"Got {got}")
    got = desired_capacity(8, [20.0], 50.0, 1, 20, now=1300, last_scale_time=1000)
    assert got == 4, f"exactly 300 s later the cooldown is over, so ceil(8 * 0.4) = 4 is allowed, got {got}"
    got = desired_capacity(8, [100.0], 50.0, 1, 20, now=1010, last_scale_time=1000)
    assert got == 16, (
        "the cooldown only holds back scale-IN; extra load must be served now, so scale out to 16 even 10 s "
        f"after the last action. Got {got}")
__t("Cooldown delays scale-in but never scale-out", t5)

def t6():
    nan = float("nan")
    got = desired_capacity(4, [None, 80.0, nan, 80.0], 40.0, 1, 20, now=1000)
    assert got == 8, (
        "ignore missing points (None and NaN): the valid readings average 80%, so ceil(4 * 80 / 40) = 8. "
        f"Got {got}")
    got = desired_capacity(4, [None, nan], 40.0, 1, 20, now=1000)
    assert got == 4, f"with no valid data at all, do not guess: keep the current 4 servers, got {got}"
    got = desired_capacity(1, [], 40.0, 2, 20, now=1000)
    assert got == 2, f"even with no data the answer must respect min_size (2), got {got}"
__t("Ignores missing data points", t6, True)

def t7():
    got = desired_capacity(5, [60.0, 60.0, 76.8], 41.0, 1, 50, now=1000)
    assert got == 8, (
        "the mean is 65.6, and 5 * 65.6 / 41 is exactly 8, but floating point gives 8.000000000000002; "
        "math.ceil of that is 9. Round to a few decimals before ceil. "
        f"Expected 8, got {got}")
__t("Floating-point noise does not add a server", t7, True)

def t8():
    load = [30.0 + (i * 37) % 50 for i in range(5000)]
    got = desired_capacity(40, load, 40.0, 10, 200, now=5000, last_scale_time=4000)
    assert got == 55, (
        "5,000 readings average 54.5% against a 40% target, so ceil(40 * 54.5 / 40) = ceil(54.5) = 55; "
        f"the last action was 1,000 s ago, so no cooldown applies. Got {got}")
__t("A long window of readings", t8, True)
