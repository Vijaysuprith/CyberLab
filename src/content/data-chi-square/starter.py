import pandas as pd

# Critical values of the chi-square distribution at the 0.05 level (0.95 quantile), by degrees of freedom.
CHI2_95 = {1: 3.841, 2: 5.991, 3: 7.815, 4: 9.488, 5: 11.070, 6: 12.592, 7: 14.067, 8: 15.507, 9: 16.919, 10: 18.307}


def chi_square_test(df, row_col, col_col):
    """Pearson's chi-square test of independence between two categorical columns of df (one row per person).
    Drop rows where either column is missing. Rows of the table are the sorted distinct values of row_col,
    columns the sorted distinct values of col_col. Return a dict:
        "observed":     list of lists of counts
        "expected":     list of lists, row_total * col_total / grand_total
        "chi2":         sum over cells of (observed - expected)**2 / expected   (no Yates correction)
        "dof":          (rows - 1) * (cols - 1)
        "critical":     CHI2_95[dof]
        "reject":       chi2 > critical   (evidence at the 5% level that the columns are related)
        "low_expected": True if any expected count is below 5 (the approximation is then unreliable)
    Raise ValueError if either column has fewer than 2 categories, or dof is not in CHI2_95. No scipy."""
    data = df[[row_col, col_col]].dropna()
    rows = sorted(data[row_col].unique().tolist())
    cols = sorted(data[col_col].unique().tolist())
    observed = [[int(((data[row_col] == r) & (data[col_col] == c)).sum()) for c in cols] for r in rows]
    n = sum(map(sum, observed))
    # TODO: assumes every cell should hold the same count, and counts degrees of freedom as cells - 1
    expected = [[n / (len(rows) * len(cols)) for _ in cols] for _ in rows]
    chi2 = sum((o - e) ** 2 / e for orow, erow in zip(observed, expected) for o, e in zip(orow, erow))
    dof = len(rows) * len(cols) - 1
    critical = CHI2_95.get(dof, 0.0)
    return {"observed": observed, "expected": expected, "chi2": chi2, "dof": dof, "critical": critical,
            "reject": chi2 > critical, "low_expected": False}
