from datetime import date


def expiring_soon(certs, today, within_days=30):
    """Find the TLS certificates that need renewing.

    certs:       a list of dicts, each like
                   {"host": "mail.example.com", "not_after": "2027-01-15"}.
                 not_after is an ISO date (YYYY-MM-DD): the last day the
                 certificate is valid.
    today:       today's date as an ISO string, e.g. "2026-12-17".
    within_days: the warning window in days.

    A certificate needs attention if it has already expired, or if it will
    expire within `within_days` days from today (counting today as 0).

    Return a list of dicts [{"host": ..., "days_left": N}], where days_left
    is (not_after - today) in whole days and may be negative for a cert that
    has already expired. Sort soonest-to-expire first, breaking ties by host.
    """
    # TODO: this returns every certificate and never works out days_left,
    # so the on-call engineer cannot tell what is urgent.
    out = []
    for c in certs:
        out.append({"host": c["host"], "days_left": 0})
    return out
