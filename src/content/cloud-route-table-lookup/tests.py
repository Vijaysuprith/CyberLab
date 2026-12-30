TABLE = [
    {"destination": "0.0.0.0/0", "target": "igw-0fest"},
    {"destination": "10.0.0.0/16", "target": "local"},
    {"destination": "172.31.0.0/16", "target": "pcx-0campus"},
    {"destination": "172.31.8.0/24", "target": "vgw-0office"},
]

def t1():
    got = lookup("10.0.3.25", TABLE)
    assert got == "local", f"10.0.3.25 is inside the VPC (10.0.0.0/16), so it stays local, got {got!r}"
    got = lookup("198.51.100.7", TABLE)
    assert got == "igw-0fest", f"only 0.0.0.0/0 matches a public address, so it goes to the internet gateway, got {got!r}"
__t("Local traffic stays local, everything else uses the default route", t1)

def t2():
    got = lookup("172.31.5.9", TABLE)
    assert got == "pcx-0campus", (
        "0.0.0.0/0 and 172.31.0.0/16 both match; /16 is more specific than /0, so the peering connection wins "
        f"even though the default route is listed first. Got {got!r}")
    got = lookup("172.31.8.200", TABLE)
    assert got == "vgw-0office", f"172.31.8.0/24 is more specific than 172.31.0.0/16, got {got!r}"
__t("The most specific route wins, whatever the order", t2)

def t3():
    table = [{"destination": "10.0.0.0/16", "target": "local"}]
    got = lookup("203.0.113.9", table)
    assert got is None, f"a private subnet with no default route has nowhere to send internet traffic: return None, got {got!r}"
__t("No matching route returns None", t3)

def t4():
    table = [
        {"destination": "10.0.0.0/16", "target": "local"},
        {"destination": "192.168.40.0/24", "target": "vgw-0hostel", "propagated": True},
        {"destination": "192.168.40.0/24", "target": "tgw-0hub"},
    ]
    got = lookup("192.168.40.17", table)
    assert got == "tgw-0hub", (
        "two routes have the same destination; the static route beats the propagated one, even though the "
        f"propagated one is listed first. Got {got!r}")
__t("Static beats propagated for the same destination", t4)

def t5():
    table = TABLE + [
        {"destination": "::/0", "target": "eigw-0v6"},
        {"destination": "2001:db8:1234::/48", "target": "local"},
        {"destination": "172.31.8.9/32", "target": "eni-0firewall"},
    ]
    got = lookup("2001:db8:1234:5::10", table)
    assert got == "local", f"IPv6 addresses match IPv6 routes; /48 beats ::/0, got {got!r}"
    got = lookup("2001:db8:ffff::1", table)
    assert got == "eigw-0v6", f"only ::/0 matches, and an IPv6 packet never uses the IPv4 0.0.0.0/0 route, got {got!r}"
    got = lookup("172.31.8.9", table)
    assert got == "eni-0firewall", f"a /32 host route is the most specific of all, got {got!r}"
    got = lookup(" 10.0.0.1 ", [{"destination": "10.0.0.0/16 ", "target": "local"}])
    assert got == "local", f"ignore spaces around the address and the destination, got {got!r}"
__t("IPv6, host routes and stray spaces", t5, True)

def t6():
    table = [{"destination": "0.0.0.0/0", "target": "nat-0a"}]
    for i in range(256):
        table.append({"destination": f"10.{i}.0.0/16", "target": f"pcx-{i:03d}"})
        table.append({"destination": f"10.{i}.{i}.0/24", "target": f"vgw-{i:03d}"})
    got = [lookup(f"10.{i}.{i}.5", table) for i in range(0, 256, 4)]
    assert got == [f"vgw-{i:03d}" for i in range(0, 256, 4)], f"each /24 beats its /16, got {got[:4]}..."
    got = [lookup(f"10.{i}.{(i + 1) % 256}.5", table) for i in range(0, 256, 4)]
    assert got == [f"pcx-{i:03d}" for i in range(0, 256, 4)], f"outside the /24 the /16 wins, got {got[:4]}..."
    assert lookup("203.0.113.50", table) == "nat-0a", "an address outside every 10.x range uses the default route"
__t("A route table with 513 routes", t6, True)
