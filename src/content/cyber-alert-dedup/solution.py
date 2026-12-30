SEVERITY = ["low", "medium", "high", "critical"]


def _host(h):
    return (h or "").strip().lower().split(".")[0]


def dedup_alerts(alerts, window=900, max_span=3600):
    """Merge repeats of the same (rule, host, user) into incidents."""
    rows = sorted(alerts, key=lambda a: (a["time"], a["id"]))
    open_groups = {}
    done = []
    for a in rows:
        key = (a["rule"], _host(a["host"]), (a.get("user") or "").strip().lower())
        g = open_groups.get(key)
        if g is not None and a["time"] - g["last"] <= window and a["time"] - g["first"] <= max_span:
            g["last"] = a["time"]
            g["count"] += 1
            g["ids"].append(a["id"])
            if SEVERITY.index(a["severity"].lower()) > SEVERITY.index(g["severity"]):
                g["severity"] = a["severity"].lower()
            continue
        if g is not None:
            done.append(g)
        open_groups[key] = {"key": key, "first": a["time"], "last": a["time"], "count": 1,
                            "ids": [a["id"]], "severity": a["severity"].lower()}
    done.extend(open_groups.values())
    done.sort(key=lambda g: (g["first"], g["key"]))
    return done
