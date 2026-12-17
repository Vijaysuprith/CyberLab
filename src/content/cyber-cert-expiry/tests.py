CERTS = [
    {"host": "mail.example.com", "not_after": "2026-12-20"},
    {"host": "shop.example.org", "not_after": "2026-12-10"},
    {"host": "www.example.net", "not_after": "2027-06-01"},
    {"host": "api.example.com", "not_after": "2026-12-17"},
    {"host": "vpn.example.com", "not_after": "2027-01-16"},
]
TODAY = "2026-12-17"


def t1():
    got = expiring_soon(CERTS, TODAY, within_days=30)
    hosts = [r["host"] for r in got]
    assert hosts == ["shop.example.org", "api.example.com", "mail.example.com", "vpn.example.com"], (
        f"within 30 days: shop (expired), api (0), mail (3), vpn (30), sorted soonest first, got {hosts}")
__t("Finds and sorts certificates due within the window", t1)


def t2():
    got = expiring_soon(CERTS, TODAY, within_days=30)
    by_host = {r["host"]: r["days_left"] for r in got}
    assert by_host["api.example.com"] == 0, f"a cert expiring today has 0 days left, got {by_host['api.example.com']}"
    assert by_host["mail.example.com"] == 3, f"2026-12-20 is 3 days after 2026-12-17, got {by_host['mail.example.com']}"
    assert by_host["vpn.example.com"] == 30, f"2027-01-16 is exactly 30 days away, got {by_host['vpn.example.com']}"
__t("days_left is the exact day count", t2)


def t3():
    got = expiring_soon(CERTS, TODAY, within_days=30)
    expired = [r for r in got if r["host"] == "shop.example.org"][0]
    assert expired["days_left"] == -7, (
        f"2026-12-10 is 7 days before today, so days_left is -7, got {expired['days_left']}")
    assert got[0]["host"] == "shop.example.org", "an already-expired cert is the most urgent and sorts first"
__t("Already-expired certificates have negative days_left and sort first", t3)


def t4():
    got = expiring_soon(CERTS, TODAY, within_days=30)
    hosts = [r["host"] for r in got]
    assert "www.example.net" not in hosts, (
        "www.example.net expires in June 2027, far outside a 30-day window, so it must be left out")
__t("Certificates well beyond the window are excluded", t4)


def t5():
    # Boundary: the window edge is inclusive.
    got = expiring_soon(CERTS, TODAY, within_days=29)
    hosts = [r["host"] for r in got]
    assert "vpn.example.com" not in hosts, "30 days away is outside a 29-day window"
    got2 = expiring_soon(CERTS, TODAY, within_days=30)
    assert "vpn.example.com" in [r["host"] for r in got2], "30 days away is inside a 30-day window (inclusive)"
__t("The window edge is inclusive", t5, True)


def t6():
    # Tie-break by host name when two certs share the same days_left.
    certs = [
        {"host": "zeta.example.com", "not_after": "2026-12-25"},
        {"host": "alpha.example.com", "not_after": "2026-12-25"},
    ]
    got = expiring_soon(certs, TODAY, within_days=30)
    assert [r["host"] for r in got] == ["alpha.example.com", "zeta.example.com"], (
        f"same days_left should be broken by host name, got {[r['host'] for r in got]}")
__t("Ties are broken by host name", t6, True)


def t7():
    assert expiring_soon([], TODAY) == [], "no certificates means an empty list"
__t("Empty input gives an empty list", t7, True)
