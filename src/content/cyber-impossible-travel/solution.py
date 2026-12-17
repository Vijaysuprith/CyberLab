import math
from datetime import datetime

EARTH_RADIUS_KM = 6371.0


def haversine_km(lat1, lon1, lat2, lon2):
    """Great-circle distance between two points on Earth, in kilometres."""
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = p2 - p1
    dl = math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * EARTH_RADIUS_KM * math.asin(math.sqrt(min(1.0, a)))


def _when(s):
    return datetime.fromisoformat(s.replace("Z", "+00:00"))


def impossible_travel(logins, max_kmh=900, min_km=500):
    """Flag consecutive logins by the same user that would need faster-than-max_kmh travel."""
    by_user = {}
    for lg in logins:
        by_user.setdefault(lg["user"], []).append((_when(lg["time"]), lg))
    alerts = []
    for user, rows in by_user.items():
        rows.sort(key=lambda r: r[0])
        for (t1, a), (t2, b) in zip(rows, rows[1:]):
            km = haversine_km(a["lat"], a["lon"], b["lat"], b["lon"])
            if km < min_km:
                continue
            hours = (t2 - t1).total_seconds() / 3600
            if hours <= 0 or km / hours > max_kmh:
                alerts.append((t2, user, a["city"], b["city"], round(km)))
    alerts.sort(key=lambda x: (x[0], x[1]))
    return [a[1:] for a in alerts]
