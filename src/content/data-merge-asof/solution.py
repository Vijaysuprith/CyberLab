import pandas as pd


def latest_price(trades, quotes, max_age=5):
    # Real timestamps (same unit on both sides) and a column that remembers the input order.
    left = trades.reset_index(drop=True).assign(
        _row=range(len(trades)),
        _t=pd.to_datetime(trades["time"].tolist()).astype("datetime64[ns]"),
    )
    right = pd.DataFrame({
        "_t": pd.to_datetime(quotes["time"].tolist()).astype("datetime64[ns]"),
        "symbol": quotes["symbol"].tolist(),
        "price": quotes["price"].tolist(),
    })
    # merge_asof needs both sides sorted by the "on" key.
    left = left.sort_values("_t", kind="stable")
    right = right.sort_values("_t", kind="stable")
    tolerance = None if max_age is None else pd.Timedelta(seconds=max_age)
    merged = pd.merge_asof(left, right, on="_t", by="symbol", direction="backward", tolerance=tolerance)
    merged = merged.sort_values("_row").reset_index(drop=True)
    return merged[list(trades.columns) + ["price"]]
