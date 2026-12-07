def close(a, b, tol=1e-9):
    return abs(a - b) <= tol * max(1.0, abs(b))

def t1():
    got = centre([3, 1, 4, 1, 5, 9, 2, 6])
    assert close(got["mean"], 3.875), f"mean should be 31 / 8 = 3.875, got {got['mean']}"
    assert close(got["median"], 3.5), f"sorted: 1 1 2 3 4 5 6 9; the two middle values are 3 and 4, so the median is 3.5. Got {got['median']}"
    assert got["modes"] == [1], f"1 appears twice, everything else once, so modes == [1]. Got {got['modes']}"
__t("Even count: median averages the two middle values", t1)

def t2():
    got = centre([7, 2, 9, 4, 5])
    assert close(got["median"], 5.0), f"sorted: 2 4 5 7 9, so the median is 5. Got {got['median']} (did you sort first?)"
    assert close(got["mean"], 5.4), f"mean should be 27 / 5 = 5.4, got {got['mean']}"
__t("Odd count: median is the middle of the sorted data", t2)

def t3():
    got = centre([5, 2, 8, 2, 5, 1])
    assert got["modes"] == [2, 5], f"2 and 5 both appear twice, so modes == [2, 5] (sorted). Got {got['modes']}"
__t("Ties: return every mode, sorted", t3)

def t4():
    packages = [4.5, 5.0, 4.0, 6.0, 4.5, 5.5, 4.5, 120.0]  # lakh per annum, one outlier offer
    got = centre(packages)
    assert close(got["mean"], 19.25), f"mean should be 154 / 8 = 19.25, got {got['mean']}"
    assert close(got["median"], 4.75), f"median should be (4.5 + 5.0) / 2 = 4.75, got {got['median']}"
    assert got["modes"] == [4.5], f"4.5 appears three times, got {got['modes']}"
__t("One huge package drags the mean, not the median", t4)

def t5():
    data = [9, 3, 7, 3, 1, 8]
    before = list(data)
    centre(data)
    assert data == before, f"do not sort the caller's list in place: it changed from {before} to {data}. Use sorted(values)."
__t("Does not change the input list", t5, True)

def t6():
    try:
        centre([])
    except ValueError:
        pass
    else:
        raise AssertionError("an empty list has no mean or median: raise ValueError")
    one = centre([42])
    assert close(one["mean"], 42) and close(one["median"], 42) and one["modes"] == [42], f"a single value is its own mean, median and mode, got {one}"
__t("Empty list raises, one value works", t6, True)

def t7():
    data = [(i * 7919) % 1000 for i in range(20000)]
    got = centre(data)
    s = sorted(data)
    assert close(got["mean"], sum(data) / len(data)), f"wrong mean on 20000 values: {got['mean']}"
    assert close(got["median"], (s[9999] + s[10000]) / 2), f"wrong median on 20000 values: {got['median']}"
    assert got["modes"] == list(range(1000)), "each of 0..999 appears 20 times, so all 1000 are modes. Count with a dict, not values.count() in a loop (that is O(n^2))."
__t("20,000 values, every value tied", t7, True)

def t8():
    assert "statistics" not in __src and "numpy" not in __src, "write it yourself this time: no statistics module and no numpy"
__t("No statistics module or numpy", t8, True)
