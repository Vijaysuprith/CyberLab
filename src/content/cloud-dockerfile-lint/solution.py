import json
import re
import shlex

SENSITIVE = re.compile(r"PASSWORD|PASSWD|SECRET|TOKEN|API_?KEY|ACCESS_KEY|PRIVATE_KEY", re.IGNORECASE)
ARCHIVES = (".tar", ".tar.gz", ".tgz", ".tar.bz2", ".tar.xz")


def instructions(text):
    """Yield (line_number, INSTRUCTION, arguments), joining backslash continuations."""
    buf, start = [], None
    for no, raw in enumerate(text.splitlines(), 1):
        line = raw.strip()
        if not line or line.startswith("#"):
            continue                                  # comments and blanks, even inside a continuation
        if start is None:
            start = no
        if line.endswith("\\"):
            buf.append(line[:-1].strip())
            continue
        buf.append(line)
        logical = " ".join(p for p in buf if p)
        parts = logical.split(None, 1)
        yield start, parts[0].upper(), parts[1] if len(parts) > 1 else ""
        buf, start = [], None
    if buf:
        logical = " ".join(p for p in buf if p)
        parts = logical.split(None, 1)
        yield start, parts[0].upper(), parts[1] if len(parts) > 1 else ""


def _args(rest):
    rest = rest.strip()
    if rest.startswith("["):
        try:
            return [str(x) for x in json.loads(rest)]
        except ValueError:
            pass
    return [a for a in shlex.split(rest) if not a.startswith("--")]


def _unpinned(image):
    if "@" in image or image.lower() == "scratch":
        return False
    last = image.rsplit("/", 1)[-1]                   # a registry port has a ':' too, before the last '/'
    return ":" not in last or last.endswith(":latest")


def _env_keys(rest):
    toks = shlex.split(rest)
    if toks and "=" not in toks[0]:
        return [toks[0]]                               # legacy form: ENV KEY value
    return [t.split("=", 1)[0] for t in toks]


def lint(text):
    found = set()
    stages = set()
    final_from, last_user = None, None
    for no, ins, rest in instructions(text):
        if ins == "FROM":
            toks = [t for t in rest.split() if not t.startswith("--")]
            image = toks[0] if toks else ""
            if image.lower() not in stages and _unpinned(image):
                found.add((no, "unpinned-image"))
            if len(toks) >= 3 and toks[1].lower() == "as":
                stages.add(toks[2].lower())
            final_from, last_user = no, None             # a new stage starts as root again
        elif ins == "USER":
            last_user = (no, rest.strip().split(":")[0])
        elif ins == "ADD":
            srcs = _args(rest)[:-1]
            if any(not s.startswith(("http://", "https://")) and not s.lower().endswith(ARCHIVES) for s in srcs):
                found.add((no, "add-instead-of-copy"))
        elif ins == "RUN":
            if "apt-get update" in rest and "apt-get install" not in rest:
                found.add((no, "apt-update-alone"))
            if "apt-get install" in rest and "/var/lib/apt/lists" not in rest:
                found.add((no, "apt-lists-left"))
        elif ins in ("ENV", "ARG"):
            if any(SENSITIVE.search(k) for k in _env_keys(rest)):
                found.add((no, "secret-in-env"))
    if final_from is not None:
        if last_user is None:
            found.add((final_from, "runs-as-root"))
        elif last_user[1] in ("root", "0"):
            found.add((last_user[0], "runs-as-root"))
    return sorted(found)
