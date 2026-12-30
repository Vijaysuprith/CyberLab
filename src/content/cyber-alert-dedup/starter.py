SEVERITY = ["low", "medium", "high", "critical"]


def dedup_alerts(alerts, window=900, max_span=3600):
    """Merge repeats of the same alert into incidents.

    alerts: dicts with id, time (seconds), rule, host, user and severity.
    The key is (rule, host, user): host lower-cased with any domain part removed
    ("LAB-PC-07.campus.example" -> "lab-pc-07"), user lower-cased ("" when missing).
    An alert joins its key's open incident if it comes at most `window` seconds after
    that incident's last alert AND at most `max_span` seconds after its first alert;
    otherwise it starts a new incident.

    Return incident dicts {"key", "first", "last", "count", "ids", "severity"} sorted by
    first then key; ids in time order (ties by id) and severity the highest seen, lower-case.
    """
    groups = {}
    for a in alerts:
        # TODO: one incident per key forever: no time window, no host or user
        # clean-up, unsorted input and the first severity wins.
        key = (a["rule"], a["host"], a.get("user") or "")
        g = groups.setdefault(key, {"key": key, "first": a["time"], "last": a["time"],
                                    "count": 0, "ids": [], "severity": a["severity"]})
        g["last"] = a["time"]
        g["count"] += 1
        g["ids"].append(a["id"])
    return sorted(groups.values(), key=lambda g: (g["first"], g["key"]))
