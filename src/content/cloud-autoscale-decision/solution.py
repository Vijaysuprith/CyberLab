import math


def desired_capacity(current, samples, target, min_size, max_size,
                     now, last_scale_time=None, cooldown=300, tolerance=0.1):
    """Target-tracking autoscaler: how many servers should run next?"""
    def clamp(n):
        return max(min_size, min(max_size, n))

    valid = [s for s in samples
             if s is not None and not (isinstance(s, float) and math.isnan(s))]
    if not valid:
        return clamp(current)                      # no data: do not guess
    metric = sum(valid) / len(valid)
    ratio = metric / target
    if abs(ratio - 1.0) <= tolerance:
        return clamp(current)                      # close enough: avoid flapping
    desired = math.ceil(round(current * metric / target, 6))
    if desired < current and last_scale_time is not None and now - last_scale_time < cooldown:
        desired = current                          # scale in only after the cooldown
    return clamp(desired)
