from datetime import datetime, timezone


def build_timeline(bodyfile="", history="", authlog="", year=2026, tz_minutes=330, start=None, end=None):
    """Merge three kinds of evidence into one timeline of (utc_iso, source, description).

    bodyfile  TSK body file: MD5|name|inode|mode|UID|GID|size|atime|mtime|ctime|crtime
              (epoch seconds). One "fs" event per distinct non-zero time, described as
              "<flags> <name>" where flags is "macb" with "." for letters that do not apply.
    history   bash history with "#<epoch>" lines before each entry. One "bash" event per
              entry; a multi-line entry keeps its lines joined by "\\n". Lines before any
              timestamp are skipped.
    authlog   syslog lines with no year, in local time tz_minutes ahead of UTC. One "auth"
              event per line, described by the text after the host name.

    Keep events with start <= epoch <= end (when given) and sort by time, then source,
    then description. Times are written "YYYY-MM-DDTHH:MM:SSZ".
    """
    events = []
    for line in bodyfile.splitlines():
        p = line.split("|")
        # TODO: only the modified time, a name containing '|' breaks this, and
        # history and the auth log are ignored.
        events.append((int(p[8]), "fs", "m... " + p[1]))
    events.sort()
    return [(datetime.fromtimestamp(t, timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"), s, d) for t, s, d in events]
