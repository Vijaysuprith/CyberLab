def _r(action, proto, src="any", dst="any", port="any"):
    return {"action": action, "proto": proto, "src": src, "dst": dst, "port": port}

def t1():
    rules = [
        _r("permit", "tcp", dst="10.0.5.10/32", port="443"),
        _r("deny", "tcp", src="172.16.0.0/12", dst="10.0.5.10/32", port="22"),
        _r("permit", "tcp", src="172.16.4.0/24", dst="10.0.5.10/32", port="22"),
        _r("deny", "ip"),
    ]
    got = find_dead_rules(rules)
    assert got == [(2, "shadowed", [1])], (
        "rule 2 lets the staff VLAN (172.16.4.0/24) SSH in, but rule 1 already denies all of 172.16.0.0/12 "
        f"on port 22, so rule 2 never fires. Expected [(2, 'shadowed', [1])], got {got}")
__t("Finds a permit hidden behind a broader deny", t1)

def t2():
    rules = [
        _r("permit", "tcp", dst="10.0.0.0/8", port="80"),
        _r("permit", "tcp", dst="10.0.5.0/24", port="80"),
        _r("deny", "udp", port="53"),
    ]
    got = find_dead_rules(rules)
    assert got == [(1, "redundant", [0])], f"rule 1 repeats what rule 0 already permits: redundant. Got {got}"
__t("Same action means redundant, not shadowed", t2)

def t3():
    rules = [
        _r("deny", "tcp", src="10.1.0.0/16", port="22"),
        _r("permit", "tcp", src="10.0.0.0/8", port="22"),
        _r("permit", "udp", src="10.1.0.0/16", port="22"),
        _r("permit", "tcp", src="10.1.2.0/24", port="21-23"),
    ]
    got = find_dead_rules(rules)
    assert got == [], (
        "partial overlaps are fine: rule 1 still matches 10.2.x.x, rule 2 is UDP, rule 3 still matches "
        f"ports 21 and 23. Got {got}")
__t("Partial overlaps are not dead", t3, True)

def t4():
    rules = [
        _r("deny", "tcp", src="10.0.0.0/9", port="3389"),
        _r("deny", "tcp", src="10.128.0.0/9", port="3389"),
        _r("permit", "tcp", src="10.0.0.0/8", port="3389"),
    ]
    got = find_dead_rules(rules)
    assert got == [(2, "shadowed", [0, 1])], (
        "neither rule 0 nor rule 1 covers 10.0.0.0/8 alone, but together they do, so rule 2 is dead. "
        f"Track what is left of the rule after each earlier one. Got {got}")
__t("Covered by two earlier rules together", t4)

def t5():
    rules = [
        _r("permit", "tcp", dst="10.0.5.10/32", port="0-1023"),
        _r("permit", "tcp", dst="10.0.5.10/32", port="1024-65535"),
        _r("permit", "udp", dst="10.0.5.10/32"),
        _r("permit", "icmp", dst="10.0.5.10/32"),
        _r("deny", "tcp", src="192.168.1.0/24", dst="10.0.5.10/32", port="445"),
        _r("permit", "ip", dst="10.0.5.0/24"),
        _r("deny", "ip", dst="10.0.5.10/32"),
    ]
    got = find_dead_rules(rules)
    assert got == [(4, "shadowed", [0]), (6, "shadowed", [0, 1, 2, 3, 4, 5])], (
        "rule 4 sits under rule 0; rule 6 (ip to .10) is fully covered by rules 0-3 and 5 together, "
        f"and blocking lists every earlier rule that overlaps it (dead rule 4 included). Got {got}")
__t("Mixed protocols and port ranges", t5, True)

def t6():
    assert find_dead_rules([]) == []
    rules = [_r("deny", "ip"), _r("permit", "tcp", port="443"), _r("deny", "udp", src="10.0.0.0/8")]
    got = find_dead_rules(rules)
    assert got == [(1, "shadowed", [0]), (2, "redundant", [0])], f"everything after deny ip any any is dead. Got {got}"
__t("Empty list and a catch-all at the top", t6, True)

def t7():
    rules = []
    for i in range(256):
        rules.append(_r("deny", "tcp", src=f"10.{i}.0.0/16", port="8000-9000"))
    rules.append(_r("permit", "tcp", src="10.0.0.0/8", port="8080"))
    rules.append(_r("permit", "tcp", src="10.0.0.0/8", port="9001"))
    for i in range(100):
        rules.append(_r("permit", "udp", dst=f"192.168.{i}.0/24", port=str(5000 + i)))
    got = find_dead_rules(rules)
    assert got == [(256, "shadowed", list(range(256)))], (
        "256 /16 denies together cover 10.0.0.0/8 for ports 8000-9000, so the 8080 permit is dead and "
        f"the 9001 permit is live. Got {got[:3]}")
__t("A 358-rule list", t7, True)
