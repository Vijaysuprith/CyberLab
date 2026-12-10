import math as _math
import pandas as _pd

def __prices(out):
    return [None if _math.isnan(float(p)) else round(float(p), 2) for p in out["price"].tolist()]

def __quotes():
    return _pd.DataFrame({
        "time": ["2024-03-01 09:15:00.000", "2024-03-01 09:15:00.400", "2024-03-01 09:15:01.000",
                 "2024-03-01 09:15:01.500", "2024-03-01 09:15:02.200"],
        "symbol": ["INFY", "TCS", "INFY", "TCS", "INFY"],
        "price": [1650.0, 3900.0, 1651.5, 3898.0, 1652.0],
    })

def t1():
    trades = _pd.DataFrame({"time": ["2024-03-01 09:15:00.300", "2024-03-01 09:15:01.700", "2024-03-01 09:15:03.000"],
                            "symbol": ["INFY", "INFY", "INFY"], "qty": [10, 5, 8]})
    out = latest_price(trades, __quotes())
    assert __prices(out) == [1650.0, 1651.5, 1652.0], f"each trade takes the last INFY quote at or before it; got {__prices(out)}"
__t("Latest earlier quote for one symbol", t1)

def t2():
    trades = _pd.DataFrame({"time": ["2024-03-01 09:15:00.500", "2024-03-01 09:15:01.600", "2024-03-01 09:15:01.600"],
                            "symbol": ["TCS", "INFY", "TCS"], "qty": [1, 2, 3]})
    out = latest_price(trades, __quotes())
    assert __prices(out) == [3900.0, 1651.5, 3898.0], f"a TCS trade must never take an INFY price; got {__prices(out)}"
__t("Quotes for other symbols are ignored", t2)

def t3():
    trades = _pd.DataFrame({"time": ["2024-03-01 09:14:59.900", "2024-03-01 09:15:01.000", "2024-03-01 09:15:00.100"],
                            "symbol": ["INFY", "INFY", "TCS"], "qty": [4, 4, 4]})
    out = latest_price(trades, __quotes())
    assert __prices(out) == [None, 1651.5, None], \
        f"no quote yet means NaN (never borrow a later price); a quote at exactly the trade time counts; got {__prices(out)}"
__t("Before the first quote, and exact time matches", t3)

def t4():
    trades = _pd.DataFrame({"time": ["2024-03-01 09:15:09.000", "2024-03-01 09:15:06.000"],
                            "symbol": ["INFY", "INFY"], "qty": [1, 1]})
    out = latest_price(trades, __quotes())
    assert __prices(out) == [None, 1652.0], f"with max_age=5 a quote 6.8 s old is too stale (NaN), 3.8 s is fine; got {__prices(out)}"
    out = latest_price(trades, __quotes(), max_age=None)
    assert __prices(out) == [1652.0, 1652.0], f"max_age=None means any earlier quote is fine; got {__prices(out)}"
__t("Stale quotes and max_age", t4, True)

def t5():
    trades = _pd.DataFrame({"time": ["2024-03-01 09:15:02.300", "2024-03-01 09:15:00.050", "2024-03-01 09:15:01.550"],
                            "symbol": ["INFY", "INFY", "TCS"], "qty": [7, 8, 9]}, index=[30, 10, 20])
    q = __quotes().iloc[::-1]
    tb, qb = trades.copy(), q.copy()
    out = latest_price(trades, q)
    assert trades.equals(tb) and q.equals(qb), "do not modify trades or quotes"
    assert out["qty"].tolist() == [7, 8, 9], f"keep the trades in their original order; qty came back as {out['qty'].tolist()}"
    assert list(out.index) == [0, 1, 2], f"index should be 0..n-1; got {list(out.index)}"
    assert list(out.columns) == ["time", "symbol", "qty", "price"], f"original columns plus price; got {list(out.columns)}"
    assert out["time"].tolist() == trades["time"].tolist(), "leave the time column as it was"
    assert __prices(out) == [1652.0, 1650.0, 3898.0], f"unsorted inputs must still match correctly; got {__prices(out)}"
__t("Unsorted inputs, original order kept", t5, True)

def t6():
    import bisect, random
    rng = random.Random(9)
    syms = ["INFY", "TCS", "HDFCBANK", "RELIANCE", "ITC"]
    def stamp(ms):
        h, rest = divmod(9 * 3_600_000 + 15 * 60_000 + ms, 3_600_000)
        m, rest = divmod(rest, 60_000)
        sec, milli = divmod(rest, 1000)
        return f"2024-03-01 {h:02d}:{m:02d}:{sec:02d}.{milli:03d}"
    qms = sorted(rng.sample(range(0, 3_600_000, 2), 15000))  # even ms
    qsym = [rng.choice(syms) for _ in qms]
    qpx = [round(rng.uniform(100, 4000), 2) for _ in qms]
    tms = [rng.randrange(1, 3_600_000, 2) for _ in range(15000)]  # odd ms: never exactly 1.5 s apart
    tsym = [rng.choice(syms) for _ in tms]
    per = {s: ([], []) for s in syms}
    for ms, s, p in zip(qms, qsym, qpx):
        per[s][0].append(ms); per[s][1].append(p)
    want = []
    for ms, s in zip(tms, tsym):
        times, prices = per[s]
        i = bisect.bisect_right(times, ms) - 1
        want.append(prices[i] if i >= 0 and ms - times[i] <= 1500 else None)
    trades = _pd.DataFrame({"time": [stamp(m) for m in tms], "symbol": tsym, "qty": [1] * len(tms)})
    quotes = _pd.DataFrame({"time": [stamp(m) for m in qms], "symbol": qsym, "price": qpx})
    got = __prices(latest_price(trades, quotes, max_age=1.5))
    bad = [i for i in range(len(want)) if got[i] != want[i]]
    assert not bad, f"{len(bad)} of 15,000 trades got the wrong price, e.g. trade {bad[0]}: got {got[bad[0]]}, expected {want[bad[0]]}"
__t("An hour of ticks: 15,000 trades, 15,000 quotes", t6, True)
