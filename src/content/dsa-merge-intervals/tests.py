def t1():
    got = merge_bookings([[9, 11], [10, 12], [14, 16]])
    assert got == [[9, 12], [14, 16]], f"expected [[9, 12], [14, 16]], got {got}"
__t("Merges two overlapping bookings", t1)

def t2():
    got = merge_bookings([[1, 3], [3, 5]])
    assert got == [[1, 5]], f"touching bookings merge: expected [[1, 5]], got {got}"
__t("Touching bookings merge", t2)

def t3():
    got = merge_bookings([[15, 18], [1, 3], [8, 10], [2, 6]])
    assert got == [[1, 6], [8, 10], [15, 18]], f"input is unsorted: expected [[1, 6], [8, 10], [15, 18]], got {got}"
__t("Unsorted input", t3)

def t4():
    got = merge_bookings([[1, 10], [2, 3], [4, 5]])
    assert got == [[1, 10]], f"[2, 3] and [4, 5] sit inside [1, 10]: expected [[1, 10]], got {got}"
__t("A booking inside another one", t4, True)

def t5():
    got = merge_bookings([])
    assert got == [], f"no bookings: expected [], got {got}"
    got = merge_bookings([[5, 5]])
    assert got == [[5, 5]], f"one booking: expected [[5, 5]], got {got}"
__t("Empty and single booking", t5, True)

def t6():
    data = [[6, 8], [1, 4], [2, 3]]
    merge_bookings(data)
    assert data == [[6, 8], [1, 4], [2, 3]], f"the input list must not change, but it is now {data}"
__t("Does not modify the input", t6, True)

def t7():
    data = [[i * 2, i * 2 + 1] for i in range(30000)][::-1]
    got = merge_bookings(data)
    assert len(got) == 30000 and got[0] == [0, 1] and got[-1] == [59998, 59999], f"expected 30000 separate sorted bookings, got {len(got)}"
__t("30,000 bookings that never overlap", t7, True)
