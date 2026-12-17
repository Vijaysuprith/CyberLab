ADD_EVENTS = {4728, 4732, 4756}  # member added to a security-enabled global / local / universal group

ADMIN_GROUPS = {"domain admins", "enterprise admins", "schema admins", "administrators",
                "account operators", "backup operators"}


def member_name(dn, sid=""):
    """'CN=Kumar\\, Ravi,OU=Staff,DC=campus,DC=example' -> 'Kumar, Ravi'."""
    dn = (dn or "").strip()
    if dn in ("", "-"):
        return sid
    if not dn.upper().startswith("CN="):
        return dn
    out, i = [], 3
    while i < len(dn):
        ch = dn[i]
        if ch == "\\" and i + 1 < len(dn):
            out.append(dn[i + 1])
            i += 2
            continue
        if ch == ",":
            break
        out.append(ch)
        i += 1
    return "".join(out)


def admin_group_additions(events, watch=ADMIN_GROUPS):
    """Return (time, group, member, actor) for every addition to a watched group, in time order."""
    watch = {g.lower() for g in watch}
    hits = []
    for ev in events:
        try:
            eid = int(ev.get("EventID", 0))
        except (TypeError, ValueError):
            continue
        if eid not in ADD_EVENTS:
            continue
        group = ev.get("TargetUserName", "")
        if group.lower() not in watch:
            continue
        member = member_name(ev.get("MemberName"), ev.get("MemberSid", ""))
        hits.append((ev["TimeCreated"], group, member, ev.get("SubjectUserName", "")))
    hits.sort(key=lambda h: h[0])
    return hits
