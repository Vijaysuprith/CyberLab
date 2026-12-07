def best_stretch(profits):
    """profits[d] is the stall's profit on day d (losses are negative); the list
    has at least one day. Return (best, start, end): the largest total of any
    non-empty run of consecutive days, and the first and last day of a run that
    achieves it (start <= end). Any run with the best total is accepted. O(n)."""
    # TODO: this looks like Kadane's algorithm but starts best at 0 and allows an
    # empty stretch. If every day is a loss, the stall must still report its
    # least bad single day, not 0 with no days at all.
    best, best_start, best_end = 0, 0, -1
    cur, cur_start = 0, 0
    for i, p in enumerate(profits):
        cur += p
        if cur > best:
            best, best_start, best_end = cur, cur_start, i
        if cur < 0:
            cur, cur_start = 0, i + 1
    return (best, best_start, best_end)
