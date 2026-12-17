IOCS = [
    {"type": "ip", "value": "198.51.100.23"},
    {"type": "domain", "value": "bad-c2.example"},
    {"type": "sha256", "value": "a" * 64},
]

EVENTS = [
    {"src_ip": "203.0.113.10", "dst_ip": "198.51.100.23", "domain": "update.example.net"},  # 0: ip match
    {"src_ip": "203.0.113.11", "domain": "bad-c2.example"},                                  # 1: domain exact
    {"src_ip": "203.0.113.12", "domain": "panel.bad-c2.example"},                            # 2: sub-domain
    {"src_ip": "203.0.113.13", "sha256": "A" * 64},                                          # 3: hash (upper)
    {"src_ip": "203.0.113.14", "domain": "good.example.org"},                                # 4: clean
]


def t1():
    got = match_iocs(EVENTS, IOCS)
    events_hit = sorted({m["event"] for m in got})
    assert events_hit == [0, 1, 2, 3], (
        f"events 0-3 each match one IOC and event 4 is clean, got hits on {events_hit}")
__t("Flags the malicious events and leaves the clean one alone", t1)


def t2():
    got = match_iocs(EVENTS, IOCS)
    ip_hit = [m for m in got if m["type"] == "ip"]
    assert ip_hit == [{"event": 0, "type": "ip", "value": "198.51.100.23"}], (
        f"the IOC IP appears as dst_ip of event 0, which must match, got {ip_hit}")
__t("Matches an IP on either src_ip or dst_ip", t2)


def t3():
    got = match_iocs(EVENTS, IOCS)
    dom_hits = sorted(m["event"] for m in got if m["type"] == "domain")
    assert dom_hits == [1, 2], (
        f"the exact domain (event 1) and its sub-domain (event 2) must both match, got {dom_hits}")
__t("Matches a domain and its sub-domains", t3)


def t4():
    got = match_iocs(EVENTS, IOCS)
    hash_hits = [m for m in got if m["type"] == "sha256"]
    assert hash_hits == [{"event": 3, "type": "sha256", "value": "a" * 64}], (
        f"the file hash matches case-insensitively, got {hash_hits}")
__t("Matches a file hash case-insensitively", t4)


def t5():
    got = match_iocs(EVENTS, IOCS)
    ordered = got == sorted(got, key=lambda m: (m["event"], m["type"], m["value"]))
    assert ordered, "results must be sorted by (event, type, value)"
    # No duplicates even if the same IOC could match twice.
    keys = [(m["event"], m["type"], m["value"]) for m in got]
    assert len(keys) == len(set(keys)), "there must be no duplicate matches"
__t("Results are sorted and free of duplicates", t5, True)


def t6():
    # An IP given as a domain-looking IOC must not cross-match a different field.
    events = [{"domain": "198.51.100.23"}]
    got = match_iocs(events, [{"type": "ip", "value": "198.51.100.23"}])
    assert got == [], "an IP IOC must not match a value sitting in the domain field"
__t("IOC types do not cross-match other fields", t6, True)


def t7():
    assert match_iocs([], IOCS) == [], "no events means no matches"
    assert match_iocs(EVENTS, []) == [], "no IOCs means no matches"
__t("Empty events or empty IOC list give no matches", t7, True)


def t8():
    # A sub-domain IOC must not match a look-alike that only shares a suffix string.
    events = [{"domain": "notbad-c2.example"}]
    got = match_iocs(events, [{"type": "domain", "value": "bad-c2.example"}])
    assert got == [], (
        "'notbad-c2.example' is not a sub-domain of 'bad-c2.example' (no dot boundary), so it must not match")
__t("Sub-domain matching respects the dot boundary", t8, True)
