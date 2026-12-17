import math
from datetime import datetime


def haversine_km(lat1, lon1, lat2, lon2):
    """Great-circle distance between two points on Earth in km (use a radius of 6371.0 km)."""
    # TODO: this treats the Earth as flat: one degree is about 111 km only along a meridian,
    # and a degree of longitude shrinks towards the poles.
    return math.hypot(lat2 - lat1, lon2 - lon1) * 111.0


def impossible_travel(logins, max_kmh=900, min_km=500):
    """Find logins that would need faster-than-max_kmh travel.

    logins is a list of dicts like
        {"user": "neha", "time": "2026-12-03T09:00:00+05:30",
         "city": "Bengaluru", "lat": 12.9716, "lon": 77.5946}
    Times carry a UTC offset and may come in any order.

    For each user, look at each pair of consecutive logins (in real time order).
    Flag the pair if the distance is at least min_km and the speed needed
    (km / hours) is more than max_kmh, or the two logins happen at the same moment.

    Return a list of (user, from_city, to_city, round(km)) tuples, ordered by the time
    of the second login (ties by user).
    """
    by_user = {}
    for lg in logins:
        # TODO: cutting off the "+05:30" pretends every clock is in the same time zone.
        t = datetime.fromisoformat(lg["time"][:19])
        by_user.setdefault(lg["user"], []).append((t, lg))
    alerts = []
    for user, rows in by_user.items():
        rows.sort(key=lambda r: r[0])
        for (t1, a), (t2, b) in zip(rows, rows[1:]):
            km = haversine_km(a["lat"], a["lon"], b["lat"], b["lon"])
            hours = (t2 - t1).total_seconds() / 3600
            if km >= min_km and hours > 0 and km / hours > max_kmh:
                alerts.append((t2, user, a["city"], b["city"], round(km)))
    alerts.sort(key=lambda x: (x[0], x[1]))
    return [a[1:] for a in alerts]
