def match_iocs(events, iocs):
    """Match log events against indicators of compromise."""
    found = set()
    for i, ev in enumerate(events):
        for ioc in iocs:
            t, v = ioc["type"], ioc["value"]
            hit = False
            if t == "ip":
                hit = v in (ev.get("src_ip"), ev.get("dst_ip"))
            elif t == "domain":
                dom = ev.get("domain")
                if dom:
                    dom = dom.lower()
                    vv = v.lower()
                    hit = dom == vv or dom.endswith("." + vv)
            elif t == "sha256":
                h = ev.get("sha256")
                hit = bool(h) and h.lower() == v.lower()
            if hit:
                found.add((i, t, v))
    return [{"event": i, "type": t, "value": v} for (i, t, v) in sorted(found)]
