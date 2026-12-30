import re
from collections import deque

NOTE = re.compile(r"(readme|read_me|decrypt|restore|recover|how_to).*\.(txt|html|hta)$")


def _split(path):
    p = path.replace("\\", "/").lower()
    d, _, name = p.rpartition("/")
    return d, name


def _ext(name):
    stem, dot, ext = name.rpartition(".")
    return ext if dot and stem else ""


def detect_ransomware(events, window=60, threshold=20, allow=("tmp", "bak", "part", "crdownload")):
    """Find processes that rename many files to one new extension inside a short window."""
    order = sorted(range(len(events)), key=lambda i: (events[i]["time"], i))
    recent = {}          # (pid, ext) -> deque of times
    alerts = {}          # pid -> (time, process, ext)
    notes = {}           # pid -> set of directories
    allow = set(allow)
    for i in order:
        e = events[i]
        pid, op = e["pid"], e["op"]
        if op in ("create", "write"):
            d, name = _split(e["path"])
            if NOTE.search(name):
                notes.setdefault(pid, set()).add(d)
            continue
        if op != "rename" or pid in alerts:
            continue
        old = _ext(_split(e["path"])[1])
        new = _ext(_split(e["new_path"])[1])
        if not new or new == old or new in allow or new.isdigit():
            continue
        q = recent.setdefault((pid, new), deque())
        t = e["time"]
        q.append(t)
        while q[0] < t - window:
            q.popleft()
        if len(q) >= threshold:
            alerts[pid] = (t, e["process"], new)
    rows = [(pid, proc, t, ext, len(notes.get(pid, ()))) for pid, (t, proc, ext) in alerts.items()]
    return sorted(rows, key=lambda r: (r[2], r[0]))
