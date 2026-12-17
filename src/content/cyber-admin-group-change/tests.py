_SID = "S-1-5-21-3457937927-2839227994-823803824-"

def _ev(time, eid, group, member, actor="helpdesk02", rid=1107):
    return {"TimeCreated": time, "EventID": eid, "TargetUserName": group, "TargetDomainName": "CAMPUS",
            "MemberName": member, "MemberSid": _SID + str(rid), "SubjectUserName": actor}

def t1():
    evs = [_ev("2026-12-04T23:41:07Z", 4728, "Domain Admins", "CN=Ravi Kumar,OU=Staff,DC=campus,DC=example")]
    got = admin_group_additions(evs)
    want = [("2026-12-04T23:41:07Z", "Domain Admins", "Ravi Kumar", "helpdesk02")]
    assert got == want, f"one 4728 event adding Ravi Kumar to Domain Admins should give {want}, got {got}"
__t("Flags a new Domain Admins member", t1)

def t2():
    evs = [_ev("2026-12-04T10:00:00Z", 4728, "Lab Assistants", "CN=Anu Thomas,OU=Staff,DC=campus,DC=example"),
           _ev("2026-12-04T10:05:00Z", 4729, "Domain Admins", "CN=Old Admin,OU=Staff,DC=campus,DC=example"),
           _ev("2026-12-04T10:06:00Z", 4624, "Domain Admins", "CN=Ravi Kumar,OU=Staff,DC=campus,DC=example")]
    got = admin_group_additions(evs)
    assert got == [], (
        "a non-admin group is not watched, 4729 is a removal (not an addition), and 4624 is a logon; "
        f"none of these should be flagged. Got {got}")
__t("Ignores other groups and other event IDs", t2)

def t3():
    evs = [_ev("2026-12-05T02:10:00Z", 4732, "Administrators", "CN=svc-backup,OU=Service,DC=campus,DC=example", rid=1201),
           _ev("2026-12-05T01:00:00Z", 4756, "ENTERPRISE ADMINS", "CN=Ravi Kumar,OU=Staff,DC=campus,DC=example")]
    got = admin_group_additions(evs)
    want = [("2026-12-05T01:00:00Z", "ENTERPRISE ADMINS", "Ravi Kumar", "helpdesk02"),
            ("2026-12-05T02:10:00Z", "Administrators", "svc-backup", "helpdesk02")]
    assert got == want, (
        "4732 (local group) and 4756 (universal group) are additions too, group names match in any case, "
        f"and results are in time order. Expected {want}, got {got}")
__t("Local and universal groups, any case, time order", t3)

def t4():
    assert member_name("CN=Kumar\\, Ravi,OU=Staff,DC=campus,DC=example") == "Kumar, Ravi", (
        "a backslash escapes the next character, so 'CN=Kumar\\, Ravi,OU=...' is the name 'Kumar, Ravi'")
    assert member_name("-", _SID + "500") == _SID + "500", "when MemberName is '-' fall back to the SID"
    assert member_name("", "S-1-5-32-544") == "S-1-5-32-544", "an empty MemberName also falls back to the SID"
__t("member_name handles escaped commas and missing names", t4, True)

def t5():
    evs = [_ev("2026-12-06T22:00:00Z", 4732, "Administrators", "-", actor="LAB-PC-07$", rid=1300),
           _ev("2026-12-06T22:00:05Z", 4732, "Remote Desktop Users", "-", rid=1301),
           _ev("2026-12-06T22:01:00Z", 4728, "Domain Admins", "CN=Temp\\, Intern,OU=Interns,DC=campus,DC=example")]
    got = admin_group_additions(evs)
    want = [("2026-12-06T22:00:00Z", "Administrators", _SID + "1300", "LAB-PC-07$"),
            ("2026-12-06T22:01:00Z", "Domain Admins", "Temp, Intern", "helpdesk02")]
    assert got == want, f"Expected {want}, got {got}"
    got = admin_group_additions(evs, watch={"remote desktop users"})
    assert [g[1] for g in got] == ["Remote Desktop Users"], f"the watch list is a parameter; got {got}"
__t("SID fallback in results and a custom watch list", t5, True)
