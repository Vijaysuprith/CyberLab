__RULES = [
    {"action": "deny",  "proto": "tcp", "src": "any",          "dst": "10.0.0.0/8",  "dport": 22},
    {"action": "allow", "proto": "tcp", "src": "10.10.0.0/16", "dst": "10.0.5.20",   "dport": 22},
    {"action": "allow", "proto": "tcp", "src": "any",          "dst": "10.0.5.0/24", "dport": 443},
    {"action": "allow", "proto": "udp", "src": "10.0.0.0/8",   "dst": "10.0.0.53",   "dport": 53},
    {"action": "allow", "proto": "tcp", "src": "10.20.0.0/16", "dst": "10.0.6.0/24", "dport": "8000-8100"},
    {"action": "allow", "proto": "icmp", "src": "10.0.0.0/8",  "dst": "any"},
]

def __p(proto, src, dst, dport=None):
    return {"proto": proto, "src": src, "dst": dst, "dport": dport}

def t1():
    got = evaluate(__RULES, __p("tcp", "49.36.12.8", "10.0.5.20", 443))
    assert got == ("allow", 2), f"HTTPS from the internet to the web subnet hits rule 2, got {got}"
__t("Allows HTTPS to the web subnet", t1)

def t2():
    got = evaluate(__RULES, __p("tcp", "10.10.3.4", "10.0.5.20", 22))
    assert got == ("deny", 0), \
        f"rule 0 (deny SSH to 10/8) comes before rule 1 (allow the admin VLAN), so rule 0 wins. got {got}"
__t("First match wins, even over a later allow", t2)

def t3():
    got = evaluate(__RULES, __p("tcp", "8.8.8.8", "10.0.5.20", 3389))
    assert got == ("deny", -1), f"RDP matches nothing, so the default deny applies with index -1. got {got}"
__t("Falls through to the default", t3)

def t4():
    got = evaluate(__RULES, __p("tcp", "10.20.1.1", "10.0.6.9", 8080))
    assert got == ("allow", 4), f"8080 is inside the range 8000-8100, got {got}"
    got = evaluate(__RULES, __p("tcp", "10.20.1.1", "10.0.6.9", 8101))
    assert got == ("deny", -1), f"8101 is outside 8000-8100, got {got}"
    got = evaluate(__RULES, __p("tcp", "10.20.1.1", "10.0.6.9", 8100))
    assert got == ("allow", 4), f"range ends are inclusive: 8100 matches, got {got}"
__t("Port ranges are inclusive", t4, True)

def t5():
    got = evaluate(__RULES, __p("udp", "10.0.9.9", "10.0.0.53", 53))
    assert got == ("allow", 3), f"DNS over UDP to the resolver, got {got}"
    got = evaluate(__RULES, __p("tcp", "10.0.9.9", "10.0.0.53", 53))
    assert got == ("deny", -1), f"rule 3 is UDP only, so TCP/53 falls through, got {got}"
__t("Protocol must match", t5, True)

def t6():
    got = evaluate(__RULES, __p("icmp", "10.3.3.3", "10.0.5.20"))
    assert got == ("allow", 5), f"ICMP has no port; rules with a dport skip it and rule 5 (no dport) matches. got {got}"
    got = evaluate(__RULES, __p("icmp", "1.1.1.1", "10.0.5.20"), default="allow")
    assert got == ("allow", -1), f"no rule matches ICMP from outside, so the caller's default 'allow' is used. got {got}"
__t("ICMP without ports and a custom default", t6, True)

def t7():
    rules = [{"action": "allow", "proto": "tcp", "dport": 9000 + i, "dst": f"10.0.{i % 200}.0/24"} for i in range(2000)]
    rules.append({"action": "deny", "proto": "any"})
    for k in range(200):
        got = evaluate(rules, __p("tcp", "1.2.3.4", f"10.0.{k}.7", 9000 + k))
        assert got == ("allow", k), f"packet {k} should match rule {k}, got {got}"
    got = evaluate([], __p("udp", "1.2.3.4", "5.6.7.8", 1))
    assert got == ("deny", -1), f"an empty rule list means the default, got {got}"
__t("Long rule list and empty rule list", t7, True)
