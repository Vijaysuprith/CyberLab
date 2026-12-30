from functools import lru_cache


def stay_cost(tier, size_gb, start, end, reads):
    """Storage for months [start, end), billed for at least min_months, plus a retrieval fee per read."""
    billed = max(end - start, tier["min_months"])
    n_reads = sum(1 for r in reads if start <= r < end)
    return size_gb * tier["price"] * billed + size_gb * tier["retrieval"] * n_reads


def cheapest_plan(size_gb, months, reads, tiers):
    if months < 1:
        raise ValueError("months must be at least 1")
    if any(not 0 <= r < months for r in reads):
        raise ValueError("every read must fall inside the plan")
    n = len(tiers)

    @lru_cache(maxsize=None)
    def best(start, t):
        """(cost, plan) from month `start` to the end, entering tier t at `start`."""
        result = None
        for end in range(start + 1, months + 1):
            here = stay_cost(tiers[t], size_gb, start, end, reads)
            if end == months:
                cand = (here, ((start, tiers[t]["name"]),))
            else:
                nxt = None
                for u in range(t + 1, n):                   # only ever move to a colder tier
                    c, p = best(end, u)
                    c += tiers[u]["transition"]
                    if nxt is None or c < nxt[0] - 1e-9:
                        nxt = (c, p)
                if nxt is None:
                    continue                                # already in the coldest tier
                cand = (here + nxt[0], ((start, tiers[t]["name"]),) + nxt[1])
            if result is None or cand[0] < result[0] - 1e-9:
                result = cand
        return result

    cost, plan = min((best(0, t) for t in range(n)), key=lambda x: x[0])
    best.cache_clear()
    return round(cost, 2), list(plan)
