REMOTE_LOGON_TYPES = {3, 10}  # 3 = Network (SMB and friends), 10 = RemoteInteractive (RDP)


def failed_logon_report(events, threshold=5):
    """Summarise Windows Security event 4625 (an account failed to log on) by source IP."""
    stats = {}
    for ev in events:
        try:
            if int(ev.get("EventID", 0)) != 4625:
                continue
            if int(ev.get("LogonType", -1)) not in REMOTE_LOGON_TYPES:
                continue
        except (TypeError, ValueError):
            continue
        ip = (ev.get("IpAddress") or "").strip()
        if ip in ("", "-"):
            continue
        sub = str(ev.get("SubStatus") or "").strip().lower()
        s = stats.setdefault(ip, [0, 0, 0])
        s[0] += 1
        if sub == "0xc000006a":
            s[1] += 1
        elif sub == "0xc0000064":
            s[2] += 1
    rows = [(ip, t, bp, nu) for ip, (t, bp, nu) in stats.items() if t >= threshold]
    rows.sort(key=lambda r: (-r[1], r[0]))
    return rows
