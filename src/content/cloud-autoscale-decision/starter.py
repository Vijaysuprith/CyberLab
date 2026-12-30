import math


def desired_capacity(current, samples, target, min_size, max_size,
                     now, last_scale_time=None, cooldown=300, tolerance=0.1):
    """Decide how many servers a target-tracking autoscaler should run.

    current:         servers running now
    samples:         recent metric readings (for example average CPU %), some may be
                     None or float('nan') when a data point is missing
    target:          the metric value you want each server to sit at
    min_size, max_size: the group's limits
    now, last_scale_time: times in seconds; last_scale_time is None if never scaled
    cooldown:        seconds to wait after the last scaling action before scaling IN
    tolerance:       skip scaling if metric / target is within this of 1.0

    desired = ceil(current * metric / target), where metric is the mean of the valid
    samples. Return the new server count as an int, always within [min_size, max_size].
    """
    metric = sum(samples) / len(samples)
    # TODO: missing data, the tolerance band, rounding up and the scale-in cooldown
    desired = round(current * metric / target)
    return max(min_size, min(max_size, desired))
