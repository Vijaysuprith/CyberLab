import pandas as pd

# Critical values of the chi-square distribution at the 0.05 level (0.95 quantile), by degrees of freedom.
CHI2_95 = {1: 3.841, 2: 5.991, 3: 7.815, 4: 9.488, 5: 11.070, 6: 12.592, 7: 14.067, 8: 15.507, 9: 16.919, 10: 18.307}


def chi_square_test(df, row_col, col_col):
    data = df[[row_col, col_col]].dropna()
    rows = sorted(data[row_col].unique().tolist())
    cols = sorted(data[col_col].unique().tolist())
    if len(rows) < 2 or len(cols) < 2:
        raise ValueError("need at least two categories in each column")
    dof = (len(rows) - 1) * (len(cols) - 1)
    if dof not in CHI2_95:
        raise ValueError("table too large for the critical value table")
    counts = {}
    for r, c in zip(data[row_col], data[col_col]):
        counts[(r, c)] = counts.get((r, c), 0) + 1
    observed = [[counts.get((r, c), 0) for c in cols] for r in rows]
    row_tot = [sum(row) for row in observed]
    col_tot = [sum(observed[i][j] for i in range(len(rows))) for j in range(len(cols))]
    n = sum(row_tot)
    expected = [[row_tot[i] * col_tot[j] / n for j in range(len(cols))] for i in range(len(rows))]
    chi2 = sum((observed[i][j] - expected[i][j]) ** 2 / expected[i][j]
               for i in range(len(rows)) for j in range(len(cols)))
    critical = CHI2_95[dof]
    return {
        "observed": observed,
        "expected": expected,
        "chi2": chi2,
        "dof": dof,
        "critical": critical,
        "reject": chi2 > critical,
        "low_expected": any(e < 5 for row in expected for e in row),
    }
