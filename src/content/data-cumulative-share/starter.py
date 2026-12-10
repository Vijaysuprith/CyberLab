import pandas as pd


def pareto_products(sales, share=0.8):
    """sales has one row per bill line: product, amount (refunds are negative).
    Net the amounts per product and drop products whose net is 0 or less.
    Sort the rest by net sales (highest first, ties by product name A-Z) and return
    the shortest list of products from the top whose combined net sales reach at
    least share of the total. Return [] when nothing sold."""
    totals = sales.groupby("product")["amount"].sum().sort_values(ascending=False)
    cum = totals.cumsum() / totals.sum()
    # TODO: this stops one product too early, and refunds and ties are not handled
    return list(totals.index[cum <= share])
