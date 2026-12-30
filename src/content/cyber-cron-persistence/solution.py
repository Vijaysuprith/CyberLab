import re

SPECIAL = {"@reboot", "@yearly", "@annually", "@monthly", "@weekly", "@daily", "@midnight", "@hourly"}
RANGES = [(0, 59), (0, 23), (1, 31), (1, 12), (0, 7)]
NAMES = [None, None, None,
         ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"],
         ["sun", "mon", "tue", "wed", "thu", "fri", "sat"]]
WRITABLE = ("/tmp", "/var/tmp", "/dev/shm")
ITEM = re.compile(r"^(\*|(\w+)(?:-(\w+))?)(?:/(\d+))?$")

DOWNLOAD = re.compile(r"\b(curl|wget)\b[^\n]*\|\s*(sudo\s+)?(ba|da|z)?sh\b|\b(ba)?sh\s+-c\s+[\"']?\$\((curl|wget)\b")
TMP_EXEC = re.compile(r"(^|[;&|\n(]\s*|\b(?:sh|bash|nohup|python3?|perl|exec)\s+)(/tmp|/var/tmp|/dev/shm)/\S+")
REVERSE = re.compile(r"/dev/(tcp|udp)/|\bnc(at)?\b[^\n]*\s-e\s")
BASE64 = re.compile(r"\bbase64\s+(-d|--decode|-D)\b")
HIDDEN = re.compile(r"/\.[A-Za-z0-9_]")


def _value_ok(tok, idx):
    lo, hi = RANGES[idx]
    if tok.isdigit():
        return lo <= int(tok) <= hi
    return NAMES[idx] is not None and tok.lower() in NAMES[idx]


def _field_ok(field, idx):
    for item in field.split(","):
        m = ITEM.match(item)
        if not m:
            return False
        if m.group(1) != "*":
            if not _value_ok(m.group(2), idx) or (m.group(3) and not _value_ok(m.group(3), idx)):
                return False
        if m.group(4) is not None and int(m.group(4)) == 0:
            return False
    return True


def _expand_percent(cmd):
    out, i = [], 0
    while i < len(cmd):
        if cmd[i] == "\\" and i + 1 < len(cmd) and cmd[i + 1] == "%":
            out.append("%")
            i += 2
            continue
        out.append("\n" if cmd[i] == "%" else cmd[i])
        i += 1
    return "".join(out)


def audit_crontab(text, system=False):
    """Return (line_number, sorted_reasons) for crontab lines that look like persistence."""
    found = []
    for no, raw in enumerate(text.splitlines(), 1):
        line = raw.strip()
        if not line or line.startswith("#"):
            continue
        strong, weak = set(), set()
        env = re.match(r"^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$", line)
        if env:
            if env.group(1) == "PATH":
                dirs = env.group(2).strip("\"'").split(":")
                if any(d.rstrip("/") in WRITABLE or d.startswith(tuple(w + "/" for w in WRITABLE)) for d in dirs):
                    strong.add("path-hijack")
            if strong:
                found.append((no, sorted(strong)))
            continue
        parts = line.split(None, 1)
        if parts[0].startswith("@"):
            if parts[0].lower() not in SPECIAL:
                found.append((no, ["invalid"]))
                continue
            if parts[0].lower() == "@reboot":
                weak.add("reboot")
            rest = parts[1] if len(parts) > 1 else ""
        else:
            fields = line.split(None, 5)
            if len(fields) < 6 or not all(_field_ok(f, i) for i, f in enumerate(fields[:5])):
                found.append((no, ["invalid"]))
                continue
            if fields[0] in ("*", "*/1"):
                weak.add("every-minute")
            rest = fields[5]
        if system:
            bits = rest.split(None, 1)
            if len(bits) < 2:
                found.append((no, ["invalid"]))
                continue
            rest = bits[1]
        cmd = _expand_percent(rest)
        if DOWNLOAD.search(cmd):
            strong.add("download-exec")
        if TMP_EXEC.search(cmd):
            strong.add("tmp-exec")
        if REVERSE.search(cmd):
            strong.add("reverse-shell")
        if BASE64.search(cmd):
            strong.add("base64")
        if HIDDEN.search(cmd):
            weak.add("hidden-path")
        if strong:
            found.append((no, sorted(strong | weak)))
    return found
