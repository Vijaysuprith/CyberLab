import numpy as _np

def __ref(y, a, b, h=0, phi=1.0):
    l, tr = float(y[0]), float(y[1] - y[0])
    L, B, F = [l], [tr], []
    for t in range(1, len(y)):
        F.append(l + phi * tr)
        nl = a * y[t] + (1 - a) * (l + phi * tr)
        tr = b * (nl - l) + (1 - b) * phi * tr
        l = nl
        L.append(l)
        B.append(tr)
    fc, s = [], 0.0
    for k in range(1, h + 1):
        s += phi ** k
        fc.append(l + s * tr)
    return L, B, F, fc

def __near(got, want, what, tol=1e-9):
    got = list(got)
    assert len(got) == len(want), f"{what}: expected {len(want)} values, got {len(got)}"
    for i, (g, w) in enumerate(zip(got, want)):
        assert abs(g - w) <= tol * max(1.0, abs(w)), f"{what}[{i}]: expected {w}, got {g} (all expected: {want})"

def t1():
    r = holt([10, 12, 15, 16, 20], 0.5, 0.5, h=2)
    __near(r["level"], [10, 12, 14.5, 16.375, 19.21875], "level (l0 = y[0]; l_t = a*y_t + (1-a)*(l_{t-1} + b_{t-1}))")
    __near(r["trend"], [2, 2, 2.25, 2.0625, 2.453125], "trend (b0 = y[1] - y[0]; b_t = beta*(l_t - l_{t-1}) + (1-beta)*b_{t-1})")
    __near(r["fitted"], [12, 14, 16.75, 18.4375], "fitted one-step forecasts l_{t-1} + b_{t-1} for t = 1..n-1")
    __near(r["forecast"], [21.671875, 24.125], "forecast l_n + k * b_n for k = 1, 2")
__t("Worked example by hand", t1)

def t2():
    y = [3.0, 5.0, 4.0, 9.0, 8.0, 12.0]
    r = holt(y, 1.0, 0.0, h=3)
    __near(r["level"], y, "alpha = 1 trusts each new reading completely, so the level IS the series")
    __near(r["trend"], [2.0] * 6, "beta = 0 never updates the trend: it stays y[1] - y[0] = 2")
    __near(r["forecast"], [14.0, 16.0, 18.0], "forecast = last reading + k * 2")
__t("alpha = 1, beta = 0: last value plus a fixed slope", t2)

def t3():
    y = [120, 132, 141, 155, 160, 178, 185, 199]
    r = holt(y, 0.6, 0.3, h=4, phi=0.9)
    L, B, F, fc = __ref(y, 0.6, 0.3, 4, 0.9)
    __near(r["fitted"], F, "damped fitted: l_{t-1} + phi * b_{t-1}")
    __near(r["forecast"], fc, "damped forecast: l_n + (phi + phi^2 + ... + phi^k) * b_n")
    far = holt(y, 0.6, 0.3, h=400, phi=0.9)["forecast"][-1]
    lim = L[-1] + 0.9 * B[-1] / (1 - 0.9)
    assert abs(far - lim) < 1e-6, f"a damped trend flattens out: the forecast tends to l_n + phi*b_n/(1-phi) = {lim}, got {far}"
__t("Damped trend (phi < 1) levels off", t3)

def t4():
    rng = _np.random.default_rng(42)
    t = _np.arange(36)
    y = (400 + 25 * t + rng.normal(0, 30, 36)).round(1).tolist()   # monthly UPI transactions at the canteen, in lakhs
    grid = [i / 10 for i in range(1, 11)]
    a, b, e = fit_holt(y, grid, grid)
    best = None
    for ga in grid:
        for gb in grid:
            F = __ref(y, ga, gb)[2]
            s = sum((yy - f) ** 2 for yy, f in zip(y[1:], F))
            if best is None or s < best[2]:
                best = (ga, gb, s)
    assert (a, b) == best[:2] and abs(e - best[2]) < 1e-6 * best[2], (
        f"the grid point with the smallest sum of squared one-step errors (t = 1..n-1) is alpha={best[0]}, beta={best[1]}, "
        f"SSE={best[2]:.3f}; got alpha={a}, beta={b}, SSE={e}")
__t("Pick alpha and beta by one-step SSE", t4)

def t5():
    bad = [(([5.0], 0.5, 0.5), {}), (([1.0, 2.0], 1.5, 0.5), {}), (([1.0, 2.0], 0.5, -0.1), {}),
           (([1.0, 2.0], 0.5, 0.5), {"phi": 0.0}), (([1.0, 2.0], 0.5, 0.5), {"h": -1})]
    for args, kw in bad:
        try:
            holt(*args, **kw)
        except ValueError:
            continue
        raise AssertionError(f"holt(*{args}, **{kw}) should raise ValueError")
    r = holt([7.0, 7.0], 0.3, 0.3, h=2)
    __near(r["forecast"], [7.0, 7.0], "two equal readings: zero trend, flat forecast")
    __near(r["fitted"], [7.0], "with 2 readings there is exactly one fitted value")
__t("Edge cases and bad input", t5, True)

def t6():
    rng = _np.random.default_rng(7)
    n = 2000
    y = (50 + 0.8 * _np.arange(n) + 10 * _np.sin(_np.arange(n) / 9) + rng.normal(0, 4, n)).tolist()
    r = holt(y, 0.35, 0.05, h=10, phi=0.98)
    L, B, F, fc = __ref(y, 0.35, 0.05, 10, 0.98)
    __near(r["level"][-5:], L[-5:], "last levels after 2,000 readings", 1e-8)
    __near(r["forecast"], fc, "10-step damped forecast after 2,000 readings", 1e-8)
    a, b, e = fit_holt(y, [0.2, 0.4, 0.6, 0.8], [0.05, 0.1, 0.2])
    assert 0 < e < float("inf"), "fit_holt must return a finite SSE"
__t("2,000 readings", t6, True)
