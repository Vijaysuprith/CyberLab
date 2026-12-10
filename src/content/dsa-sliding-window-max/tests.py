def _brute(nums, k):
    return [max(nums[i:i + k]) for i in range(len(nums) - k + 1)]

def t1():
    got = max_sliding_window([1, 3, -1, -3, 5, 3, 6, 7], 3)
    want = [3, 3, 5, 5, 6, 7]
    assert got == want, f"expected {want}, got {got}"
__t("The classic example, k = 3", t1)

def t2():
    got = max_sliding_window([90, 80, 70, 60, 50], 2)
    want = [90, 80, 70, 60]
    assert got == want, (f"falling readings: once 90 slides out, the window max drops. Expected {want}, got {got}")
__t("Falling values: the old max must leave", t2)

def t3():
    assert max_sliding_window([4, 2, 7], 1) == [4, 2, 7], "with k = 1 every reading is its own window"
    assert max_sliding_window([4, 2, 7], 3) == [7], "with k = len(nums) there is one window: expected [7]"
__t("k = 1 and k = len(nums)", t3)

def t4():
    got = max_sliding_window([-5, -2, -8, -1, -9], 2)
    want = [-2, -2, -1, -1]
    assert got == want, f"negative readings: expected {want}, got {got}"
    assert max_sliding_window([], 3) == [], "no readings means no windows: expected []"
__t("Negatives and an empty list", t4, True)

def t5():
    nums = [5, 5, 1, 5, 1, 1, 1, 5]
    got = max_sliding_window(nums, 3)
    want = _brute(nums, 3)
    assert got == want, f"repeated maximums: expected {want}, got {got}"
__t("Duplicate maximums", t5, True)

def t6():
    import random
    rng = random.Random(42)
    for trial in range(40):
        nums = [rng.randint(-20, 20) for _ in range(rng.randint(1, 40))]
        k = rng.randint(1, len(nums))
        got = max_sliding_window(nums, k)
        want = _brute(nums, k)
        assert got == want, f"nums={nums}, k={k}: expected {want}, got {got}"
__t("40 random small cases", t6, True)

def t7():
    n, k = 200_000, 50_000
    nums = [(i * 7919) % 100_003 for i in range(n)]
    got = max_sliding_window(nums, k)
    assert len(got) == n - k + 1, f"expected {n - k + 1} windows, got {len(got)}"
    assert got[0] == max(nums[:k]) and got[-1] == max(nums[-k:]), "first or last window maximum is wrong"
    mid = 75_000
    assert got[mid] == max(nums[mid:mid + k]), f"window starting at {mid} is wrong"
__t("200,000 readings, window 50,000", t7, True)
