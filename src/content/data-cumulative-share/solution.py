import pandas as pd


def pareto_products(sales, share=0.8):
    net = sales.groupby("product", as_index=False)["amount"].sum()
    net = net[net["amount"] > 0]
    if net.empty:
        return []
    net = net.sort_values(["amount", "product"], ascending=[False, True])
    cum = net["amount"].cumsum() / net["amount"].sum()
    # cum only grows, so the answer is every product still below the target plus the one that crosses it.
    k = int((cum < share - 1e-9).sum()) + 1
    return net["product"].iloc[:min(k, len(net))].tolist()
