from datetime import datetime, timedelta, timezone


def off_hours_logins(logins, start=9, end=19, holidays=(), tz_offset_minutes=330):
    """Return (user, "YYYY-MM-DD HH:MM" office time, reason) for logins outside working hours."""
    office = timezone(timedelta(minutes=tz_offset_minutes))
    holidays = set(holidays)
    rows = []
    for user, stamp in logins:
        t = datetime.fromisoformat(stamp.replace("Z", "+00:00"))
        if t.tzinfo is None:
            t = t.replace(tzinfo=timezone.utc)
        local = t.astimezone(office)
        if local.weekday() >= 5:
            reason = "weekend"
        elif local.date().isoformat() in holidays:
            reason = "holiday"
        elif not (start <= local.hour < end):
            reason = "night"
        else:
            continue
        rows.append((t, user, local.strftime("%Y-%m-%d %H:%M"), reason))
    rows.sort(key=lambda r: (r[0], r[1]))
    return [r[1:] for r in rows]
