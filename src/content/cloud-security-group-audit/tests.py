def _r(group, port, cidr="0.0.0.0/0", proto="tcp", to=None):
    return {"group": group, "protocol": proto, "from_port": port,
            "to_port": port if to is None else to, "cidr": cidr}

def t1():
    rules = [_r("sg-fest-web", 443), _r("sg-fest-web", 22)]
    got = find_open_admin_rules(rules)
    assert got == [("sg-fest-web", "0.0.0.0/0", [22])], (
        "HTTPS on 443 is meant to be public, but SSH on 22 open to 0.0.0.0/0 is not. "
        f"Expected [('sg-fest-web', '0.0.0.0/0', [22])], got {got}")
__t("Flags SSH open to 0.0.0.0/0 and leaves HTTPS alone", t1)

def t2():
    rules = [_r("sg-db", 5432, cidr="::/0")]
    got = find_open_admin_rules(rules)
    assert got == [("sg-db", "::/0", [5432])], (
        "::/0 is the IPv6 version of 'everyone'. Parse the cidr with ipaddress and check for a /0 prefix. "
        f"Expected [('sg-db', '::/0', [5432])], got {got}")
__t("IPv6 ::/0 is the whole internet too", t2)

def t3():
    rules = [_r("sg-intern", 3300, to=3400), _r("sg-wide", 0, to=65535)]
    got = find_open_admin_rules(rules)
    want = [("sg-intern", "0.0.0.0/0", [3306, 3389]),
            ("sg-wide", "0.0.0.0/0", [22, 1433, 3306, 3389, 5432, 6379, 27017])]
    assert got == want, (
        "a port range opens every port between from_port and to_port, so 3300-3400 exposes MySQL (3306) and "
        f"RDP (3389). Expected {want}, got {got}")
__t("Port ranges that cover admin ports", t3)

def t4():
    rules = [_r("sg-office", 22, cidr="203.0.113.0/24"), _r("sg-vpc", 3306, cidr="10.0.0.0/16"),
             _r("sg-web", 80), _r("sg-web", 8080, to=8090)]
    got = find_open_admin_rules(rules)
    assert got == [], (
        "SSH from one office range or MySQL from inside the VPC is fine, and web ports are meant to be public. "
        f"Nothing here is risky, got {got}")
__t("Narrow source ranges and web ports are fine", t4)

def t5():
    rules = [_r("sg-debug", -1, proto="-1"), _r("sg-debug2", 0, proto="ALL", cidr="::/0")]
    got = find_open_admin_rules(rules)
    allp = [22, 1433, 3306, 3389, 5432, 6379, 27017]
    want = [("sg-debug", "0.0.0.0/0", allp), ("sg-debug2", "::/0", allp)]
    assert got == want, (
        "protocol -1 (or 'all', any case) means every protocol on every port, whatever the port fields say, "
        f"so every admin port is exposed. Expected {want}, got {got}")
__t("Protocol -1 means all traffic on all ports", t5, True)

def t6():
    rules = [_r("sg-dns", 0, proto="udp", to=65535), _r("sg-a", 22, cidr="0::/0"),
             _r("sg-b", 3389, cidr="0.0.0.0/0 "), _r("sg-c", 22, cidr="0.0.0.0/1"),
             _r("sg-d", 6379, proto="TCP")]
    got = find_open_admin_rules(rules)
    want = [("sg-a", "0::/0", [22]), ("sg-b", "0.0.0.0/0 ", [3389]), ("sg-d", "0.0.0.0/0", [6379])]
    assert got == want, (
        "these admin services speak TCP, so a UDP rule does not expose them; '0::/0' is ::/0 written differently; "
        "strip stray spaces; 0.0.0.0/1 is only half the internet (not /0); protocol names can be upper case. "
        f"Expected {want}, got {got}")
__t("UDP, other spellings of /0 and upper-case protocols", t6, True)

def t7():
    rules = []
    for i in range(3000):
        rules.append(_r(f"sg-{i:04d}", 443))
        rules.append(_r(f"sg-{i:04d}", 22, cidr=f"198.51.100.{i % 256}/32"))
    rules.append(_r("sg-legacy", 8000, to=9000))
    rules.append(_r("sg-legacy", 9200, cidr="::/0"))
    got = find_open_admin_rules(rules, admin_ports={9200: "Elasticsearch", 22: "SSH"})
    assert got == [("sg-legacy", "::/0", [9200])], (
        "use the admin_ports argument when it is given: 8000-9000 contains none of 9200 or 22, but 9200 open on "
        f"::/0 does. Expected [('sg-legacy', '::/0', [9200])], got {got}")
__t("Custom admin ports over 6,000 rules", t7, True)
