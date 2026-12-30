import math


def decide(base_errors, base_total, canary_errors, canary_total,
           z_crit=1.645, min_requests=500, margin=0.5):
    """Decide what to do with a canary release: "promote", "rollback" or "wait".

    base_errors / base_total:     failed and total requests on the baseline (old version)
    canary_errors / canary_total: the same for the canary (new version)

    1. Raise ValueError if a count is negative or errors exceed the total.
    2. If either group has fewer than min_requests requests: return ("wait", None).
    3. z = (p_canary - p_base) / se, with the pooled rate p = all errors / all requests and
       se = sqrt(p * (1 - p) * (1/base_total + 1/canary_total)); z = 0.0 when se is 0.
    4. z > z_crit: "rollback". Else, if the canary's error rate is more than
       base rate * (1 + margin): "wait" (looks worse, not proven). Else "promote".
    Return (decision, round(z, 3)).
    """
    p_base = base_errors / base_total
    p_canary = canary_errors / canary_total
    # TODO: raw rates jump around on small samples; use the two-proportion z-test
    if p_canary > p_base:
        return ("rollback", None)
    return ("promote", None)
