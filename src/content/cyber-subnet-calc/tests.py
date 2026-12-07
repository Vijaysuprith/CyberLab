def t1():
    got = subnet_info("192.168.1.0/24")
    want = {"network": "192.168.1.0", "netmask": "255.255.255.0", "broadcast": "192.168.1.255",
            "first_host": "192.168.1.1", "last_host": "192.168.1.254", "hosts": 254}
    assert got == want, f"a /24 has 256 addresses, minus network and broadcast = 254 hosts. expected {want}, got {got}"
__t("A plain /24 hostel LAN", t1)

def t2():
    got = subnet_info("10.20.30.77/26")
    want = {"network": "10.20.30.64", "netmask": "255.255.255.192", "broadcast": "10.20.30.127",
            "first_host": "10.20.30.65", "last_host": "10.20.30.126", "hosts": 62}
    assert got == want, f"77 = 0b01001101; keeping the top 2 bits of the last octet gives 64. expected {want}, got {got}"
__t("Clears host bits of an address in the middle of a /26", t2)

def t3():
    got = subnet_info("172.16.5.200/20")
    want = {"network": "172.16.0.0", "netmask": "255.255.240.0", "broadcast": "172.16.15.255",
            "first_host": "172.16.0.1", "last_host": "172.16.15.254", "hosts": 4094}
    assert got == want, f"/20 cuts through the third octet (mask 240). expected {want}, got {got}"
__t("Prefix that splits the third octet", t3)

def t4():
    got = subnet_info("198.51.100.6/31")
    assert got["network"] == "198.51.100.6" and got["broadcast"] == "198.51.100.7", f"got {got}"
    assert got["hosts"] == 2 and got["first_host"] == "198.51.100.6" and got["last_host"] == "198.51.100.7", \
        f"RFC 3021: both addresses of a /31 point-to-point link are usable, got {got}"
__t("/31 point-to-point link has 2 usable hosts", t4, True)

def t5():
    got = subnet_info("203.0.113.9/32")
    want = {"network": "203.0.113.9", "netmask": "255.255.255.255", "broadcast": "203.0.113.9",
            "first_host": "203.0.113.9", "last_host": "203.0.113.9", "hosts": 1}
    assert got == want, f"a /32 is exactly one host. expected {want}, got {got}"
__t("/32 is a single host", t5, True)

def t6():
    got = subnet_info("0.0.0.0/0")
    assert got["netmask"] == "0.0.0.0" and got["broadcast"] == "255.255.255.255", f"got {got}"
    assert got["hosts"] == 2**32 - 2, f"the whole IPv4 space minus 2 = {2**32 - 2}, got {got['hosts']}"
__t("/0 covers the whole internet", t6, True)

def t7():
    for bad in ["10.0.0.0/33", "10.0.0.256/24", "10.0.0/24", "10.0.0.1"]:
        try:
            subnet_info(bad)
        except ValueError:
            continue
        raise AssertionError(f"{bad!r} is not valid CIDR and should raise ValueError")
__t("Rejects bad input with ValueError", t7, True)
