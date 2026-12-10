import math

# Two-sided 95% critical values of Student's t (0.975 quantile), by degrees of freedom.
T95 = {1: 12.706, 2: 4.303, 3: 3.182, 4: 2.776, 5: 2.571, 6: 2.447, 7: 2.365, 8: 2.306, 9: 2.262, 10: 2.228,
       11: 2.201, 12: 2.179, 13: 2.160, 14: 2.145, 15: 2.131, 16: 2.120, 17: 2.110, 18: 2.101, 19: 2.093, 20: 2.086,
       21: 2.080, 22: 2.074, 23: 2.069, 24: 2.064, 25: 2.060, 26: 2.056, 27: 2.052, 28: 2.048, 29: 2.045, 30: 2.042,
       40: 2.021, 50: 2.009, 60: 2.000, 80: 1.990, 100: 1.984, 120: 1.980}


def t_critical(df):
    """Return T95 for the largest tabulated degrees of freedom <= df (so df=35 uses 30, df=500 uses 120).
    Raise ValueError if df < 1."""
    # TODO: only works when df is exactly in the table
    return T95[df]


def mean_ci(values):
    """95% confidence interval (low, high) for the population mean from a sample:
        mean +/- t_critical(n - 1) * s / sqrt(n)
    where s is the SAMPLE standard deviation (divide by n - 1). Raise ValueError if n < 2.
    No scipy or statistics module."""
    n = len(values)
    mean = sum(values) / n
    # TODO: 1.96 is the normal-distribution value and s divides by n; both are too optimistic for small samples
    s = math.sqrt(sum((v - mean) ** 2 for v in values) / n)
    half = 1.96 * s / math.sqrt(n)
    return (mean - half, mean + half)
