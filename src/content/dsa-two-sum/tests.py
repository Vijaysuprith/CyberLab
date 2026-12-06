def t1():
    got = two_sum([250, 700, 1100, 300], 1000)
    assert got == [1, 3], f"700 + 300 = 1000, so expected [1, 3], got {got}"
__t("Finds the pair that uses the whole gift card", t1)

def t2():
    got = two_sum([3, 2, 4], 6)
    assert got == [1, 2], f"expected [1, 2] (2 + 4), got {got}. An item cannot be used twice: [0, 0] is not allowed."
__t("Does not use the same item twice", t2)

def t3():
    got = two_sum([500, 500], 1000)
    assert got == [0, 1], f"two different items can have the same price: expected [0, 1], got {got}"
__t("Equal prices at different positions", t3)

def t4():
    got = two_sum([-5, 10, 15, 40], 35)
    assert got == [0, 3], f"expected [0, 3] (-5 + 40), got {got}"
__t("Works with negative numbers", t4, True)

def t5():
    prices = list(range(1, 6001))
    got = two_sum(prices, 11999)
    assert got == [5998, 5999], f"expected [5998, 5999], got {got}"
__t("6,000 items, pair at the very end", t5, True)

def t6():
    got = two_sum([1, 8, 1200, 3, 6], 9)
    assert got == [0, 1] or got == [3, 4], f"expected [0, 1] or [3, 4] with i < j, got {got}"
    assert got[0] < got[1], f"return the smaller index first, got {got}"
__t("Returns indices with the smaller one first", t6, True)
