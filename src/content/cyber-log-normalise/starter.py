import json, re
from datetime import datetime, timedelta, timezone

MONTHS = {m: i + 1 for i, m in enumerate("Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split())}


def normalise(lines, year=2026, tz_minutes=330):
    """Turn three log formats into one schema and return the records sorted by time.

    Each record is a dict with the keys
        "@timestamp"     UTC time as "YYYY-MM-DDTHH:MM:SSZ"
        "event.dataset"  "sshd", "apache" or "vpn"
        "user.name"      the account (None when unknown)
        "source.ip"      where the login came from
        "event.outcome"  "success", "failure" or "unknown"

    sshd lines are syslog (no year, written in local time tz_minutes ahead of UTC),
    Apache lines are the combined format (keep only POST /login), VPN lines are JSON.
    Skip lines that are not logins and lines that do not parse.
    """
    out = []
    for line in lines:
        # TODO: only the JSON format is handled, and its times are not converted to UTC.
        if line.startswith("{"):
            d = json.loads(line)
            out.append({"@timestamp": d["ts"], "event.dataset": "vpn", "user.name": d.get("user"),
                        "source.ip": d.get("src"),
                        "event.outcome": "success" if d.get("result") == "OK" else "failure"})
    return out
