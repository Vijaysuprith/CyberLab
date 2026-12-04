import pandas as _pd

def __sales():
    return _pd.DataFrame({
        "region":  ["South", "South", "North", "North", "North", "East", "South", "East"],
        "product": ["Router", "Cable", "Router", "Switch", "Cable", "Switch", "Router", "Cable"],
        "units":   [2, 10, 1, 3, 5, 2, 1, 20],
        "price":   [1500, 100, 1500, 900, 100, 900, 1500, 100],
    })

def t1():
    out = region_summary(__sales())
    assert list(out.index) == ["South", "North", "East"], f"regions by revenue, highest first; got {list(out.index)}"
    assert list(out["revenue"]) == [5500, 4700, 3800], f"revenue = units * price summed; got {list(out['revenue'])}"
__t("Revenue per region, sorted", t1)

def t2():
    out = region_summary(__sales())
    assert list(out["orders"]) == [3, 3, 2], f"got {list(out['orders'])}"
    assert list(out["top_product"]) == ["Router", "Switch", "Cable"], f"got {list(out['top_product'])}"
__t("Orders and top product", t2)

def t3():
    df = _pd.DataFrame({"region": ["W", "W"], "product": ["Beta", "Alpha"], "units": [1, 1], "price": [50, 50]})
    out = region_summary(df)
    assert out.loc["W", "top_product"] == "Alpha", f"ties go to the alphabetically first product; got {out.loc['W', 'top_product']}"
__t("Ties broken alphabetically", t3, True)

def t4():
    out = region_summary(__sales())
    assert list(out.columns) == ["revenue", "orders", "top_product"], f"got columns {list(out.columns)}"
    assert out.index.name == "region", "index should be named region"
__t("Exact shape: index region, three columns", t4, True)

def t5():
    df = __sales(); before = df.copy()
    region_summary(df)
    assert df.equals(before), "do not add columns to the caller's DataFrame"
__t("Does not change the input", t5, True)
