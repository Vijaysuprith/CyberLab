def t1():
    got = off_hours_logins([("rahul", "2026-12-07T23:14:00+05:30"), ("anita", "2026-12-07T11:00:00+05:30")])
    assert got == [("rahul", "2026-12-07 23:14", "night")], (
        "Monday 23:14 IST is outside 09:00-19:00; Anita at 11:00 is in working hours. "
        f"Expected [('rahul', '2026-12-07 23:14', 'night')], got {got}")
__t("Flags a late-night login on a weekday", t1)

def t2():
    got = off_hours_logins([("rahul", "2026-12-07T15:00:00Z"), ("anita", "2026-12-07T04:00:00Z")])
    want = [("rahul", "2026-12-07 20:30", "night")]
    assert got == want, (
        "convert to office time first: 15:00 UTC is 20:30 IST (night), while 04:00 UTC is 09:30 IST (working hours). "
        f"Expected {want}, got {got}")
__t("Converts UTC times to office time", t2)

def t3():
    got = off_hours_logins([("meena", "2026-12-05T11:00:00+05:30"), ("meena", "2026-12-06T16:00:00+05:30")])
    want = [("meena", "2026-12-05 11:00", "weekend"), ("meena", "2026-12-06 16:00", "weekend")]
    assert got == want, f"5 and 6 December 2026 are a Saturday and a Sunday. Expected {want}, got {got}"
__t("Weekend logins are flagged even in the daytime", t3)

def t4():
    got = off_hours_logins([("ravi", "2026-12-25T10:00:00+05:30"), ("ravi", "2026-12-24T10:00:00+05:30")],
                           holidays=["2026-12-25"])
    assert got == [("ravi", "2026-12-25 10:00", "holiday")], (
        f"25 December 2026 is in the holiday list (and is a Friday), so it is flagged as 'holiday'. Got {got}")
__t("Holidays are flagged", t4)

def t5():
    logs = [("kiran", "2026-12-07T13:29:00Z"),   # 18:59 IST Monday: still working hours
            ("kiran", "2026-12-07T13:30:00Z"),   # 19:00 IST: end is exclusive
            ("kiran", "2026-12-07T03:29:00Z"),   # 08:59 IST
            ("kiran", "2026-12-07T03:30:00Z")]   # 09:00 IST: start is inclusive
    got = off_hours_logins(logs)
    want = [("kiran", "2026-12-07 08:59", "night"), ("kiran", "2026-12-07 19:00", "night")]
    assert got == want, (
        "working hours are start <= hour < end: 09:00 counts as working time, 19:00 does not. Results are in "
        f"time order. Expected {want}, got {got}")
__t("Edges of the working day, in time order", t5, True)

def t6():
    logs = [("sara", "2026-12-04T20:00:00Z"),          # Friday 20:00 UTC = Saturday 01:30 IST
            ("sara", "2026-12-06T19:00:00Z"),          # Sunday 19:00 UTC = Monday 00:30 IST
            ("dev", "2026-12-08T06:00:00-08:00")]      # 06:00 in California = 19:30 IST
    got = off_hours_logins(logs, holidays=("2026-12-05",))
    want = [("sara", "2026-12-05 01:30", "weekend"), ("sara", "2026-12-07 00:30", "night"),
            ("dev", "2026-12-08 19:30", "night")]
    assert got == want, (
        "the office date can differ from the UTC date. A Saturday that is also a holiday is reported as "
        f"'weekend' (weekend is checked first). Expected {want}, got {got}")
__t("Date changes across time zones", t6, True)

def t7():
    logs = [("ops", "2026-12-07T08:00:00Z")]   # 08:00 UTC
    got = off_hours_logins(logs, start=8, end=16, tz_offset_minutes=0)
    assert got == [], f"with a UTC office open 08:00-16:00, 08:00 UTC is working time; got {got}"
    got = off_hours_logins(logs, start=6, end=12, tz_offset_minutes=330)
    assert got == [("ops", "2026-12-07 13:30", "night")], f"08:00 UTC is 13:30 IST, after a 12:00 end; got {got}"
__t("start, end and the office time zone are parameters", t7, True)
