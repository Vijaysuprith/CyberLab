import re
from datetime import datetime, timedelta, timezone

MONTHS = {m: i + 1 for i, m in enumerate("Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split())}
SYSLOG = re.compile(r"^([A-Z][a-z]{2}) {1,2}(\d{1,2}) (\d\d):(\d\d):(\d\d) (\S+) (.+)$")


def _iso(epoch):
    return datetime.fromtimestamp(epoch, timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def _bodyfile(text):
    out = []
    for line in text.splitlines():
        parts = line.rstrip("\n").split("|")
        if len(parts) < 11:
            continue
        name = "|".join(parts[1:-9])            # a file name may itself contain '|'
        try:
            times = [int(x) for x in parts[-4:]]   # atime, mtime, ctime, crtime
        except ValueError:
            continue
        by_time = {}
        for letter, t in zip("macb", (times[1], times[0], times[2], times[3])):
            if t > 0:
                by_time.setdefault(t, set()).add(letter)
        for t, letters in by_time.items():
            flags = "".join(c if c in letters else "." for c in "macb")
            out.append((t, "fs", f"{flags} {name}"))
    return out


def _history(text):
    out, ts, cmd = [], None, []
    def flush():
        if ts is not None and cmd:
            out.append((ts, "bash", "\n".join(cmd)))
    for line in text.splitlines():
        if re.fullmatch(r"#\d+", line.strip()):
            flush()
            ts, cmd = int(line.strip()[1:]), []
        elif line.strip():
            cmd.append(line.rstrip())
    flush()
    return out


def _auth(text, year, tz_minutes):
    out, last = [], None
    tz = timezone(timedelta(minutes=tz_minutes))
    for line in text.splitlines():
        m = SYSLOG.match(line)
        if not m:
            continue
        mon, day, hh, mm, ss, host, msg = m.groups()
        if mon not in MONTHS:
            continue
        month = MONTHS[mon]
        if last is not None and month < last:
            year += 1
        last = month
        try:
            dt = datetime(year, month, int(day), int(hh), int(mm), int(ss), tzinfo=tz)
        except ValueError:
            continue
        out.append((int(dt.timestamp()), "auth", msg))
    return out


def build_timeline(bodyfile="", history="", authlog="", year=2026, tz_minutes=330, start=None, end=None):
    """Merge file-system, shell-history and auth-log evidence into one sorted UTC timeline."""
    events = _bodyfile(bodyfile) + _history(history) + _auth(authlog, year, tz_minutes)
    if start is not None:
        events = [e for e in events if e[0] >= start]
    if end is not None:
        events = [e for e in events if e[0] <= end]
    events.sort()
    return [(_iso(t), src, desc) for t, src, desc in events]
