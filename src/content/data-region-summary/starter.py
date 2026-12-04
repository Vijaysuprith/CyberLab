import pandas as pd


def region_summary(df: pd.DataFrame) -> pd.DataFrame:
    """Columns in: region, product, units, price.
    Return one row per region, index = region, columns:
      revenue      total of units * price
      orders       number of rows
      top_product  product with the highest revenue in that region (ties: alphabetical first)
    sorted by revenue, highest first."""
    # TODO: this only sums units, it ignores price
    out = df.groupby("region").agg(revenue=("units", "sum"), orders=("units", "size"))
    out["top_product"] = ""
    return out
