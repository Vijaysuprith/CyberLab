def range_totals(sales, queries):
    prefix = [0]                   # prefix[i] = sales[0] + ... + sales[i-1]
    for x in sales:
        prefix.append(prefix[-1] + x)
    return [prefix[r + 1] - prefix[l] for l, r in queries]
