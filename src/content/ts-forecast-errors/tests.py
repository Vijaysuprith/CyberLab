import math as _math
import numpy as _np

def __near(a, b, tol=1e-9):
    return a is not None and abs(a - b) <= tol

def t1():
    r = forecast_errors([100, 200, 150], [110, 190, 150])
    assert set(r) == {"mae", "rmse", "mape"}, f"return a dict with keys mae, rmse, mape; got {sorted(r)}"
    assert __near(r["mae"], 20 / 3), f"errors are -10, 10, 0, so MAE = 20 / 3 = 6.667; got {r['mae']}"
    assert __near(r["rmse"], _math.sqrt(200 / 3)), f"RMSE = sqrt((100 + 100 + 0) / 3) = 8.165; got {r['rmse']}"
    assert __near(r["mape"], 5.0), f"MAPE = (10% + 5% + 0%) / 3 = 5.0; got {r['mape']}"
__t("Three days of metro ridership forecasts", t1)

def t2():
    steady = forecast_errors([50] * 4, [55, 45, 55, 45])
    spiky = forecast_errors([50] * 4, [50, 50, 50, 70])
    assert __near(steady["mae"], spiky["mae"]), "both forecasts are off by 20 in total, so their MAE is the same (5)"
    assert spiky["rmse"] > steady["rmse"] + 1, (
        f"RMSE squares errors, so one big miss (20) costs more than four small ones (5 each): "
        f"expected spiky RMSE 10 > steady RMSE 5, got {spiky['rmse']} and {steady['rmse']}")
__t("RMSE punishes one big miss", t2)

def t3():
    r = forecast_errors([0, 100, 50], [5, 90, 60])
    assert __near(r["mape"], 15.0), (
        f"the day with actual 0 is skipped for MAPE (you cannot divide by 0): (10% + 20%) / 2 = 15.0; got {r['mape']}")
    assert __near(r["mae"], 25 / 3), "MAE still uses every point"
__t("MAPE skips zero actuals", t3)

def t4():
    r = forecast_errors([10, 20], [12, 15])
    assert __near(r["mape"], (20 + 25) / 2), f"divide by the actual value, not the forecast: (2/10 + 5/20) / 2 * 100 = 22.5; got {r['mape']}"
__t("Percentages are of the actual value", t4)

def t5():
    r = forecast_errors([0, 0], [1, -3])
    assert r["mape"] is None, f"every actual is 0, so MAPE is undefined: None; got {r['mape']}"
    assert __near(r["mae"], 2.0) and __near(r["rmse"], _math.sqrt(5)), "MAE 2, RMSE sqrt(5)"
    for a, p in (([], []), ([1, 2], [1])):
        try:
            forecast_errors(a, p)
        except ValueError:
            continue
        raise AssertionError(f"forecast_errors({a}, {p}) should raise ValueError")
__t("All zeros and bad input", t5, True)

def t6():
    rng = _np.random.default_rng(21)
    a = rng.uniform(100, 1000, 50000)
    p = a + rng.normal(0, 30, 50000)
    r = forecast_errors(a.tolist(), p.tolist())
    e = a - p
    assert __near(r["mae"], float(_np.mean(_np.abs(e))), 1e-6), "MAE on 50,000 points"
    assert __near(r["rmse"], float(_np.sqrt(_np.mean(e ** 2))), 1e-6), "RMSE on 50,000 points"
    assert __near(r["mape"], float(_np.mean(_np.abs(e) / a) * 100), 1e-6), "MAPE on 50,000 points"
__t("50,000 forecasts", t6, True)
