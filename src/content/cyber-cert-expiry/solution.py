from datetime import date


def expiring_soon(certs, today, within_days=30):
    """Return certificates that have expired or expire within within_days."""
    now = date.fromisoformat(today)
    out = []
    for c in certs:
        not_after = date.fromisoformat(c["not_after"])
        days_left = (not_after - now).days
        if days_left <= within_days:
            out.append({"host": c["host"], "days_left": days_left})
    out.sort(key=lambda r: (r["days_left"], r["host"]))
    return out
