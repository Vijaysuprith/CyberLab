def cheapest_plan(size_gb, months, reads, tiers):
    """Find the cheapest way to keep one object for `months` months, then delete it.

    size_gb: object size in GB
    months:  how long it must be kept (at least 1)
    reads:   month numbers (0 .. months-1) in which the whole object is read once;
             a month can appear more than once
    tiers:   from hottest to coldest, each {"name", "price" (per GB-month), "min_months",
             "retrieval" (per GB read), "transition" (flat fee per move INTO this tier)}

    The object starts in any tier (no fee) and may move to COLDER tiers only, at the start
    of a month. A stay from month a to month b costs
        size_gb * price * max(b - a, min_months) + size_gb * retrieval * (reads in [a, b))
    so leaving a tier early still pays its minimum duration.
    Return (round(total_cost, 2), plan), where plan is a list of (start_month, tier_name)
    with the first start 0. Raise ValueError if months < 1 or a read is outside the plan.
    """
    # TODO: this only compares storage prices; reads, minimum durations and moves are ignored
    best = min(tiers, key=lambda t: t["price"])
    return round(size_gb * best["price"] * months, 2), [(0, best["name"])]
