import json, re
from datetime import datetime, timedelta, timezone

MONTHS = {m: i + 1 for i, m in enumerate("Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split())}
SYSLOG = re.compile(r"^([A-Z][a-z]{2}) {1,2}(\d{1,2}) (\d\d):(\d\d):(\d\d) (\S+) sshd\[\d+\]: (.*)$")
SSHD = re.compile(r"^(Failed|Accepted) (\S+) for (invalid user )?(\S+) from (\S+) port \d+")
APACHE = re.compile(r'^(\S+) \S+ (\S+) \[(\d\d)/([A-Z][a-z]{2})/(\d{4}):(\d\d):(\d\d):(\d\d) ([+-])(\d\d)(\d\d)\] "(\S+) (\S+)[^"]*" (\d{3}) ')


def _iso(dt):
    return dt.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def normalise(lines, year=2026, tz_minutes=330):
    """Turn sshd syslog, Apache combined and VPN JSON lines into one schema, sorted by time."""
    out = []
    local = timezone(timedelta(minutes=tz_minutes))
    last_month = None
    for idx, raw in enumerate(lines):
        line = raw.rstrip("\n")
        rec = None
        try:
            if line.startswith("{"):
                d = json.loads(line)
                if d.get("event") != "login":
                    continue
                ts = datetime.fromisoformat(d["ts"].replace("Z", "+00:00"))
                if ts.tzinfo is None:
                    continue
                res = str(d.get("result", "")).upper()
                outcome = {"OK": "success", "FAIL": "failure", "DENIED": "failure"}.get(res, "unknown")
                rec = (ts, {"@timestamp": _iso(ts), "event.dataset": "vpn", "user.name": d.get("user") or None,
                            "source.ip": d.get("src") or None, "event.outcome": outcome})
            elif SYSLOG.match(line):
                mon, day, hh, mm, ss, host, msg = SYSLOG.match(line).groups()
                month = MONTHS[mon]
                if last_month is not None and month < last_month:
                    year += 1                       # syslog has no year: Dec -> Jan rolls over
                last_month = month
                m = SSHD.match(msg)
                if not m:
                    continue
                ts = datetime(year, month, int(day), int(hh), int(mm), int(ss), tzinfo=local)
                rec = (ts, {"@timestamp": _iso(ts), "event.dataset": "sshd", "user.name": m.group(4),
                            "source.ip": m.group(5),
                            "event.outcome": "success" if m.group(1) == "Accepted" else "failure"})
            else:
                m = APACHE.match(line)
                if not m:
                    continue
                ip, user, dd, mon, yy, hh, mi, ss, sign, oh, om, method, path, status = m.groups()
                if method != "POST" or path.split("?")[0] != "/login":
                    continue
                st = int(status)
                if st in (200, 302):
                    outcome = "success"
                elif st in (401, 403):
                    outcome = "failure"
                else:
                    continue
                off = (int(oh) * 60 + int(om)) * (1 if sign == "+" else -1)
                ts = datetime(int(yy), MONTHS[mon], int(dd), int(hh), int(mi), int(ss),
                              tzinfo=timezone(timedelta(minutes=off)))
                rec = (ts, {"@timestamp": _iso(ts), "event.dataset": "apache",
                            "user.name": None if user == "-" else user, "source.ip": ip, "event.outcome": outcome})
        except (ValueError, KeyError, TypeError, AttributeError):
            continue
        if rec:
            out.append((rec[0], idx, rec[1]))
    out.sort(key=lambda r: (r[0], r[1]))
    return [r[2] for r in out]
