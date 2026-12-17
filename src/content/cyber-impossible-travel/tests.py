_C = {
    "Bengaluru": (12.9716, 77.5946), "Mumbai": (19.0760, 72.8777), "Delhi": (28.6139, 77.2090),
    "Chennai": (13.0827, 80.2707), "Pune": (18.5204, 73.8567), "London": (51.5074, -0.1278),
    "Singapore": (1.3521, 103.8198), "Sao Paulo": (-23.5505, -46.6333), "Moscow": (55.7558, 37.6173),
}

def _lg(user, time, city):
    lat, lon = _C[city]
    return {"user": user, "time": time, "city": city, "lat": lat, "lon": lon, "ip": "192.0.2.1"}

def t1():
    d = haversine_km(*_C["Bengaluru"], *_C["London"])
    assert abs(d - 8035) < 5, f"Bengaluru to London is about 8,035 km on a great circle, haversine_km gave {d:.0f}"
    d = haversine_km(*_C["Delhi"], *_C["Mumbai"])
    assert abs(d - 1150) < 15, f"Delhi to Mumbai is about 1,150 km, haversine_km gave {d:.0f}"
    assert haversine_km(10, 20, 10, 20) == 0, "the distance from a point to itself is 0"
__t("haversine_km gives great-circle distances", t1)

def t2():
    logs = [_lg("neha", "2026-12-03T09:00:00+05:30", "Bengaluru"),
            _lg("neha", "2026-12-03T10:30:00+05:30", "London")]
    got = impossible_travel(logs)
    assert got == [("neha", "Bengaluru", "London", 8035)], (
        "about 8,035 km in 90 minutes needs over 5,000 km/h. "
        f"Expected [('neha', 'Bengaluru', 'London', 8035)], got {got}")
__t("Flags Bengaluru to London in 90 minutes", t2)

def t3():
    logs = [_lg("arjun", "2026-12-03T07:00:00+05:30", "Delhi"),
            _lg("arjun", "2026-12-03T10:00:00+05:30", "Mumbai"),
            _lg("arjun", "2026-12-03T12:00:00+05:30", "Pune")]
    got = impossible_travel(logs)
    assert got == [], (
        "Delhi to Mumbai in 3 hours is about 383 km/h (a normal flight) and Mumbai to Pune is under 500 km, "
        f"so nothing should be flagged; got {got}")
__t("A normal flight and a short trip are fine", t3)

def t4():
    logs = [_lg("kiran", "2026-12-03T09:00:00+05:30", "Chennai"),
            _lg("kiran", "2026-12-03T04:00:00Z", "Singapore")]
    got = impossible_travel(logs)
    assert got == [("kiran", "Chennai", "Singapore", 2902)], (
        "04:00Z is 09:30 IST, only 30 minutes after the Chennai login, for about 2,902 km. "
        "Compare real moments in time, not the clock digits. "
        f"Expected [('kiran', 'Chennai', 'Singapore', 2902)], got {got}")
__t("Time zones: compare real moments, not clock digits", t4)

def t5():
    logs = [_lg("sana", "2026-12-03T18:00:00+05:30", "Mumbai"),
            _lg("sana", "2026-12-04T06:00:00+00:00", "London")]
    got = impossible_travel(logs)
    assert got == [], (
        "18:00 IST is 12:30 UTC, so London at 06:00 UTC the next day is 17.5 hours later: a real flight. "
        f"Reading the clocks as if they were in one zone gets this wrong. Got {got}")
__t("An overnight flight across time zones is fine", t5, True)

def t6():
    logs = [_lg("ravi", "2026-12-03T11:00:00+05:30", "Moscow"),
            _lg("ravi", "2026-12-03T11:00:00+05:30", "Delhi"),
            _lg("priya", "2026-12-03T10:00:00+05:30", "Bengaluru"),
            _lg("priya", "2026-12-03T09:00:00+05:30", "Sao Paulo")]
    got = impossible_travel(logs)
    assert got == [("priya", "Sao Paulo", "Bengaluru", 14045), ("ravi", "Moscow", "Delhi", 4343)], (
        "logins may arrive out of order: sort each user's logins by time first. Two logins at the same moment "
        "from far-apart cities are always impossible. Results are ordered by the second login's time. "
        f"Got {got}")
__t("Unsorted input and simultaneous logins", t6, True)

def t7():
    logs = [_lg("dev", "2026-12-03T09:00:00+05:30", "Bengaluru"),
            _lg("meera", "2026-12-03T09:10:00+05:30", "London"),
            _lg("dev", "2026-12-03T20:00:00+05:30", "Singapore"),
            _lg("meera", "2026-12-03T09:20:00+05:30", "London")]
    got = impossible_travel(logs)
    assert got == [], (
        "each user is checked against their own logins only: Dev in Bengaluru and Meera in London are "
        f"different people. Bengaluru to Singapore in 11 hours is fine. Got {got}")
    got = impossible_travel(logs, max_kmh=200)
    assert got == [("dev", "Bengaluru", "Singapore", 3164)], f"with max_kmh=200, 3,164 km in 11 hours (288 km/h) is too fast, got {got}"
__t("Users are checked separately, and max_kmh is respected", t7, True)
