def t1():
    got = min_coins([1, 2, 5, 10], 18)
    assert got == 4, f"10 + 5 + 2 + 1: expected 4, got {got}"
__t("Rupee coins make 18", t1)

def t2():
    got = min_coins([2], 3)
    assert got == -1, f"only 2-rupee coins cannot make 3: expected -1, got {got}"
__t("Impossible amount gives -1", t2)

def t3():
    got = min_coins([1, 5], 0)
    assert got == 0, f"amount 0 needs no coins: expected 0, got {got}"
__t("Amount zero", t3)

def t4():
    got = min_coins([1, 3, 4], 6)
    assert got == 2, f"3 + 3 = 6 uses 2 coins; greedy takes 4 + 1 + 1 = 3 coins. Expected 2, got {got}"
__t("Greedy is not enough", t4, True)

def t5():
    got = min_coins([5, 7], 8)
    assert got == -1, f"no mix of 5 and 7 makes 8: expected -1, got {got}"
    got = min_coins([5, 7], 24)
    assert got == 4, f"5 + 5 + 7 + 7 = 24: expected 4, got {got}"
__t("Backtracking past the biggest coin", t5, True)

def t6():
    got = min_coins([7, 13, 29], 10000)
    assert got == 348, f"expected {348}, got {got}"
__t("Amount 10,000 (needs bottom-up DP)", t6, True)
