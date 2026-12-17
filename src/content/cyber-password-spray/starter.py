def detect_spray(events, window=600, min_users=10, max_avg=2.0):
    """Find source IPs that are password spraying.

    events is a list of (time_seconds, ip, user, success) tuples, not necessarily in time order.
    Usernames are case-insensitive (compare them in lower case).

    An IP is spraying if, at some moment, its failed logins in the last `window` seconds
    (the failure at time t and every failure at time >= t - window) hit at least `min_users`
    different accounts, with at most `max_avg` failures per account on average.

    Return a sorted list of (ip, peak_users, compromised) tuples, one per spraying IP:
      peak_users  = the most different accounts seen in a window that met both conditions
      compromised = sorted list of accounts that IP logged in to successfully (lower case)
    """
    users = {}
    for t, ip, user, ok in events:
        if not ok:
            users.setdefault(ip, set()).add(user)
    # TODO: this counts users over the whole log, ignores the time window and the
    # failures-per-account ratio, and never looks at the successes.
    return [(ip, len(u), []) for ip, u in sorted(users.items()) if len(u) >= min_users]
