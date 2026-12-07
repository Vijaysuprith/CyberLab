def centre(values):
    n = len(values)
    if n == 0:
        raise ValueError("no values")
    mean = sum(values) / n
    s = sorted(values)
    mid = n // 2
    median = s[mid] if n % 2 else (s[mid - 1] + s[mid]) / 2
    counts = {}
    for v in values:
        counts[v] = counts.get(v, 0) + 1
    top = max(counts.values())
    modes = sorted(v for v, c in counts.items() if c == top)
    return {"mean": mean, "median": float(median), "modes": modes}
