import pandas as pd


def region_summary(df: pd.DataFrame) -> pd.DataFrame:
    d = df.assign(revenue=df["units"] * df["price"])
    per_product = d.groupby(["region", "product"], as_index=False)["revenue"].sum()
    per_product = per_product.sort_values(["region", "revenue", "product"], ascending=[True, False, True])
    top = per_product.drop_duplicates("region").set_index("region")["product"]
    out = d.groupby("region").agg(revenue=("revenue", "sum"), orders=("revenue", "size"))
    out["top_product"] = top
    out.index.name = "region"
    return out.sort_values("revenue", ascending=False)[["revenue", "orders", "top_product"]]
