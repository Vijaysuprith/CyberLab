from datetime import datetime, timedelta, timezone


def off_hours_logins(logins, start=9, end=19, holidays=(), tz_offset_minutes=330):
    """Flag logins outside working hours at the office.

    logins is a list of (user, timestamp) pairs. Timestamps are ISO 8601 with a UTC
    offset, for example "2026-12-07T03:45:00Z" or "2026-12-07T09:15:00+05:30".
    The office clock is UTC + tz_offset_minutes (330 minutes = IST, India Standard Time).

    Convert each login to office time, then give it a reason:
      "weekend" if it is a Saturday or Sunday,
      else "holiday" if its office date ("YYYY-MM-DD") is in holidays,
      else "night" if the hour is before `start` or at/after `end`.
    Logins inside working hours are not reported.

    Return a list of (user, "YYYY-MM-DD HH:MM" in office time, reason) tuples,
    in time order (ties by user).
    """
    rows = []
    for user, stamp in logins:
        # TODO: this reads the clock digits as written, without converting to office time,
        # and forgets weekends and holidays.
        t = datetime.fromisoformat(stamp[:19])
        if not (start <= t.hour < end):
            rows.append((user, t.strftime("%Y-%m-%d %H:%M"), "night"))
    return rows
