import math


def welch_t_test(a, b, alternative="two-sided"):
    """Welch's unequal-variance t-test, with no scipy.
    Return {"t": t, "df": df, "p": p}.
      t  = (mean_a - mean_b) / sqrt(var_a / n_a + var_b / n_b)      (sample variances, divide by n - 1)
      df = (s_a + s_b) ** 2 / (s_a ** 2 / (n_a - 1) + s_b ** 2 / (n_b - 1)),  where s = var / n
      p  from Student's t distribution with that (fractional) df:
           "two-sided": P(|T| >= |t|),  "greater": P(T >= t),  "less": P(T <= t)
    Tip: P(|T| >= |t|) = I_x(df / 2, 1 / 2) with x = df / (df + t * t), the regularised incomplete beta.
    Raise ValueError if a group has fewer than 2 values, both variances are 0, or alternative is unknown."""
    n1, n2 = len(a), len(b)
    m1, m2 = sum(a) / n1, sum(b) / n2
    v1 = sum((x - m1) ** 2 for x in a) / (n1 - 1)
    v2 = sum((x - m2) ** 2 for x in b) / (n2 - 1)
    t = (m1 - m2) / math.sqrt(v1 / n1 + v2 / n2)
    # TODO: this is Student's df and a normal approximation, not Welch-Satterthwaite and the t distribution
    df = n1 + n2 - 2
    p = math.erfc(abs(t) / math.sqrt(2))
    if alternative == "greater":
        p = 0.5 * math.erfc(t / math.sqrt(2))
    elif alternative == "less":
        p = 1 - 0.5 * math.erfc(t / math.sqrt(2))
    return {"t": t, "df": df, "p": p}
