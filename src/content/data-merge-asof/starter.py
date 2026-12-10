import pandas as pd


def latest_price(trades, quotes, max_age=5):
    """trades: columns time ("YYYY-MM-DD HH:MM:SS.fff"), symbol, qty.
    quotes: columns time, symbol, price.
    Return a copy of trades (same row order, index 0..n-1, original columns) with a
    price column: the price of the latest quote for the same symbol at or before the
    trade time, at most max_age seconds old (max_age=None means no age limit).
    NaN when there is no such quote. Do not change the inputs."""
    # TODO: an exact join only finds a price when a quote has exactly the same time
    out = trades.merge(quotes[["time", "symbol", "price"]], on=["time", "symbol"], how="left")
    return out.reset_index(drop=True)
