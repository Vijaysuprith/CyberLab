import numpy as _np
import pandas as _pd

def __flats(n=400, seed=0):
    r = _np.random.default_rng(seed)
    area = r.integers(350, 1800, n).astype(float)
    beds = _np.clip(_np.round(area / 450 + r.normal(0, 0.4, n)), 1, 4)
    dist = _np.round(r.uniform(0.5, 15, n), 1)
    rent = 8000 + 12 * area + 3000 * beds - 900 * dist + r.normal(0, 1500, n)
    return _pd.DataFrame({"area_sqft": area, "bedrooms": beds, "distance_km": dist, "rent": _np.round(rent)})

def __expected_mae(df, features, seed):
    from sklearn.linear_model import LinearRegression
    from sklearn.model_selection import train_test_split
    Xtr, Xte, ytr, yte = train_test_split(df[list(features)], df["rent"], test_size=0.2, random_state=seed)
    m = LinearRegression().fit(Xtr, ytr)
    return float(_np.mean(_np.abs(m.predict(Xte) - yte.to_numpy())))

FEAT = ["area_sqft", "bedrooms", "distance_km"]

def t1():
    model, mae = fit_rent(__flats())
    coef = dict(zip(FEAT, model.coef_))
    assert abs(coef["area_sqft"] - 12) < 1.5, f"rent should rise about Rs 12 per extra sq ft, got {coef['area_sqft']:.2f}"
    assert coef["distance_km"] < 0, f"flats further away should be cheaper: distance coefficient {coef['distance_km']:.0f} should be negative"
__t("Learns that size raises rent and distance lowers it", t1)

def t2():
    model, _ = fit_rent(__flats())
    flat = _pd.DataFrame({"area_sqft": [1000.0], "bedrooms": [2.0], "distance_km": [3.0]})
    p = float(model.predict(flat)[0])
    assert 21500 < p < 25000, f"a 1000 sq ft 2BHK 3 km out should cost about Rs 23,300 a month here; model says {p:,.0f}"
__t("Predicts a sensible rent for a 2BHK", t2)

def t3():
    df = __flats()
    _, mae = fit_rent(df)
    exp = __expected_mae(df, FEAT, 0)
    assert abs(mae - exp) < 1e-6, f"mae must be measured on the held-out 20% (train_test_split, test_size=0.2, random_state=seed): expected {exp:.2f}, got {mae:.2f}"
__t("Error is measured on held-out flats", t3)

def t4():
    df = __flats(seed=5)
    _, mae = fit_rent(df, seed=11)
    exp = __expected_mae(df, FEAT, 11)
    assert abs(mae - exp) < 1e-6, f"use the seed argument as random_state: expected {exp:.2f}, got {mae:.2f}"
__t("Uses the seed for the split", t4, True)

def t5():
    df = __flats(seed=2)
    model, mae = fit_rent(df, features=["area_sqft"])
    assert len(model.coef_) == 1, f"only the requested features should be used; got {len(model.coef_)} coefficients"
    exp = __expected_mae(df, ["area_sqft"], 0)
    assert abs(mae - exp) < 1e-6, f"expected mae {exp:.2f} with area only, got {mae:.2f}"
__t("Respects the features argument", t5, True)

def t6():
    _, mae = fit_rent(__flats(n=3000, seed=9))
    assert 1000 < mae < 1500, f"with noise of sd Rs 1,500 the honest test MAE is about Rs 1,200; got {mae:,.0f}"
__t("Test error matches the noise on 3,000 flats", t6, True)
