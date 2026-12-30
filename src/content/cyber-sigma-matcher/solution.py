import re


def _pattern(value, mods):
    """Turn one Sigma value plus its modifiers into a compiled regex."""
    if "re" in mods:
        return re.compile(str(value))
    text = str(value)
    out = []
    i = 0
    while i < len(text):
        c = text[i]
        if c == "\\" and i + 1 < len(text) and text[i + 1] in "*?\\":
            out.append(re.escape(text[i + 1]))
            i += 2
            continue
        if c == "*":
            out.append(".*")
        elif c == "?":
            out.append(".")
        else:
            out.append(re.escape(c))
        i += 1
    body = "".join(out)
    if "contains" in mods:
        body = ".*" + body + ".*"
    elif "startswith" in mods:
        body = body + ".*"
    elif "endswith" in mods:
        body = ".*" + body
    return re.compile(body, re.IGNORECASE | re.DOTALL)


def _compile_field(key, values):
    field, *mods = key.split("|")
    if values is None:
        return field, None, False
    if not isinstance(values, list):
        values = [values]
    pats = []
    for v in values:
        p = _pattern(v, mods)
        pats.append(p.search if "re" in mods else p.fullmatch)
    return field, pats, "all" in mods


def _compile_selection(sel):
    maps = sel if isinstance(sel, list) else [sel]
    return [[_compile_field(k, v) for k, v in m.items()] for m in maps]


def _match_selection(compiled, event):
    for fields in compiled:                      # list of maps: OR
        ok = True
        for field, pats, need_all in fields:     # inside a map: AND
            val = event.get(field)
            if pats is None:
                if val is not None:
                    ok = False
                    break
                continue
            if val is None:
                ok = False
                break
            s = str(val)
            hits = (p(s) is not None for p in pats)
            if not (all(hits) if need_all else any(hits)):
                ok = False
                break
        if ok:
            return True
    return False


_TOKEN = re.compile(r"\s*(\(|\)|[A-Za-z0-9_*]+)")


def _tokens(cond):
    pos, out = 0, []
    cond = cond.strip()
    while pos < len(cond):
        m = _TOKEN.match(cond, pos)
        if not m:
            raise ValueError("bad condition near: " + cond[pos:])
        out.append(m.group(1))
        pos = m.end()
        while pos < len(cond) and cond[pos].isspace():
            pos += 1
    return out


def _names(pattern, names):
    if pattern == "them":
        return [n for n in names if not n.startswith("_")]
    rx = re.compile("^" + ".*".join(re.escape(p) for p in pattern.split("*")) + "$")
    return [n for n in names if rx.match(n)]


def _parse(tokens, names):
    """Recursive descent: or < and < not < 'x of' < parentheses. Returns a function(results)."""
    pos = [0]

    def peek():
        return tokens[pos[0]].lower() if pos[0] < len(tokens) else None

    def take():
        pos[0] += 1
        return tokens[pos[0] - 1]

    def p_or():
        left = p_and()
        while peek() == "or":
            take()
            right = p_and()
            left = (lambda a, b: lambda r: a(r) or b(r))(left, right)
        return left

    def p_and():
        left = p_not()
        while peek() == "and":
            take()
            right = p_not()
            left = (lambda a, b: lambda r: a(r) and b(r))(left, right)
        return left

    def p_not():
        if peek() == "not":
            take()
            inner = p_not()
            return lambda r: not inner(r)
        return p_atom()

    def p_atom():
        t = take()
        if t == "(":
            inner = p_or()
            if take() != ")":
                raise ValueError("missing )")
            return inner
        if t.lower() in ("1", "all") and peek() == "of":
            take()
            group = _names(take(), names)
            if t.lower() == "1":
                return lambda r: any(r(n) for n in group)
            return lambda r: bool(group) and all(r(n) for n in group)
        if t not in names:
            raise ValueError("unknown search identifier " + t)
        return lambda r: r(t)

    fn = p_or()
    if pos[0] != len(tokens):
        raise ValueError("trailing tokens in condition")
    return fn


def sigma_match(rule, events):
    """Return the indexes of events that match a parsed Sigma rule."""
    det = rule["detection"]
    names = [k for k in det if k != "condition"]
    compiled = {n: _compile_selection(det[n]) for n in names}
    cond = _parse(_tokens(det["condition"]), names)
    hits = []
    for i, ev in enumerate(events):
        cache = {}

        def res(name):
            if name not in cache:
                cache[name] = _match_selection(compiled[name], ev)
            return cache[name]

        if cond(res):
            hits.append(i)
    return hits
