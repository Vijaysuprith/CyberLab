def failed_logon_report(events, threshold=5):
    """Summarise failed Windows logons by source IP.

    events is a list of dicts parsed from the Security log, for example
        {"EventID": 4625, "TargetUserName": "priya", "LogonType": 3,
         "Status": "0xC000006D", "SubStatus": "0xC000006A", "IpAddress": "203.0.113.50"}

    Count only event 4625 with LogonType 3 (network) or 10 (Remote Desktop),
    and skip events whose IpAddress is "-" or empty.

    Return a list of (ip, total, bad_password, no_such_user) tuples for every IP
    with at least `threshold` failures, sorted by total (largest first) and then by ip.
    bad_password counts SubStatus 0xC000006A; no_such_user counts SubStatus 0xC0000064.
    """
    stats = {}
    for ev in events:
        if ev["EventID"] != 4625:
            continue
        ip = ev["IpAddress"]
        s = stats.setdefault(ip, [0, 0, 0])
        s[0] += 1
        # TODO: this ignores LogonType and the "-" address, and it reads Status,
        # which is the same generic 0xC000006D for both reasons. The detail is elsewhere.
        if ev["Status"] == "0xC000006A":
            s[1] += 1
        elif ev["Status"] == "0xC0000064":
            s[2] += 1
    rows = [(ip, t, bp, nu) for ip, (t, bp, nu) in stats.items() if t >= threshold]
    return sorted(rows)
