import math


def two_proportion_z(e1, n1, e2, n2):
    """z for 'group 2 has a higher error rate than group 1', using the pooled standard error."""
    p1, p2 = e1 / n1, e2 / n2
    pooled = (e1 + e2) / (n1 + n2)
    se = math.sqrt(pooled * (1 - pooled) * (1 / n1 + 1 / n2))
    return 0.0 if se == 0 else (p2 - p1) / se


def decide(base_errors, base_total, canary_errors, canary_total,
           z_crit=1.645, min_requests=500, margin=0.5):
    for e, n in ((base_errors, base_total), (canary_errors, canary_total)):
        if n < 0 or e < 0 or e > n:
            raise ValueError("errors must be between 0 and the request count")
    if base_total < min_requests or canary_total < min_requests:
        return ("wait", None)                         # too little traffic to judge
    z = two_proportion_z(base_errors, base_total, canary_errors, canary_total)
    if z > z_crit:
        return ("rollback", round(z, 3))              # significantly worse than the baseline
    if canary_errors / canary_total > base_errors / base_total * (1 + margin):
        return ("wait", round(z, 3))                  # looks worse, not proven yet: collect more
    return ("promote", round(z, 3))
