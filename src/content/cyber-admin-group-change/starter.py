ADD_EVENTS = {4728, 4732, 4756}  # member added to a security-enabled global / local / universal group

ADMIN_GROUPS = {"domain admins", "enterprise admins", "schema admins", "administrators",
                "account operators", "backup operators"}


def member_name(dn, sid=""):
    """Turn a MemberName distinguished name into a readable name.

    'CN=Ravi Kumar,OU=Staff,DC=campus,DC=example' -> 'Ravi Kumar'
    A comma inside the name is escaped with a backslash: 'CN=Kumar\\, Ravi,OU=...' -> 'Kumar, Ravi'.
    If dn is empty or "-" (local groups often log only the SID), return sid instead.
    """
    # TODO: an escaped comma cuts the name short, and "-" is returned as the name.
    return dn.split(",")[0][3:]


def admin_group_additions(events, watch=ADMIN_GROUPS):
    """Find new members of admin groups in Windows Security events.

    Each event is a dict such as
        {"TimeCreated": "2026-12-04T23:41:07Z", "EventID": 4728,
         "TargetUserName": "Domain Admins", "MemberName": "CN=Ravi Kumar,OU=Staff,DC=campus,DC=example",
         "MemberSid": "S-1-5-21-...-1107", "SubjectUserName": "helpdesk02"}

    Additions are events 4728, 4732 and 4756. Group names in `watch` match in any case.
    Return a list of (TimeCreated, group as logged, member_name(...), SubjectUserName)
    tuples sorted by TimeCreated (ISO strings in UTC sort correctly as text).
    """
    hits = []
    for ev in events:
        # TODO: only global groups (4728) are checked, and "domain admins" never equals "Domain Admins".
        if ev["EventID"] == 4728 and ev["TargetUserName"] in watch:
            hits.append((ev["TimeCreated"], ev["TargetUserName"],
                         member_name(ev["MemberName"], ev.get("MemberSid", "")), ev["SubjectUserName"]))
    return hits
