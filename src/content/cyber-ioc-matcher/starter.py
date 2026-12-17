def match_iocs(events, iocs):
    """Match a list of log events against a list of indicators of compromise.

    events: a list of dicts. Each event may carry any of these fields:
              "src_ip", "dst_ip"   outbound/inbound IP addresses (strings)
              "domain"             a domain that was looked up or visited
              "sha256"             the hash of a file that was seen
    iocs:   a list of dicts like {"type": "ip", "value": "203.0.113.5"}.
            type is one of "ip", "domain" or "sha256".

    Matching rules:
      - ip:     the value equals the event's src_ip or dst_ip.
      - domain: the value equals the event's domain, OR the event's domain
                is a sub-domain of it (ends with "." + value).
                Domains are matched case-insensitively.
      - sha256: the value equals the event's sha256, case-insensitively.

    Return a list of dicts {"event": i, "type": t, "value": v}, one per
    (event, ioc) match, sorted by (event index, type, value). No duplicates.
    """
    # TODO: this only checks src_ip, matches case-sensitively and ignores
    # domains and hashes, so it misses most of the real matches.
    matches = []
    for i, ev in enumerate(events):
        for ioc in iocs:
            if ioc["type"] == "ip" and ev.get("src_ip") == ioc["value"]:
                matches.append({"event": i, "type": "ip", "value": ioc["value"]})
    return matches
