import ipaddress as _ip

def _check_no_overlap(plan, vpc, existing=()):
    nets = [_ip.ip_network(c) for c in plan.values()]
    v = _ip.ip_network(vpc)
    for n in nets:
        assert n.subnet_of(v), f"{n} is outside the VPC {vpc}"
    allnets = nets + [_ip.ip_network(c) for c in existing]
    for i in range(len(allnets)):
        for j in range(i + 1, len(allnets)):
            assert not allnets[i].overlaps(allnets[j]), f"{allnets[i]} overlaps {allnets[j]}"

def t1():
    got = plan_subnets("10.20.0.0/22", [("web", 50), ("db", 20), ("app", 200)])
    want = {"web": "10.20.1.0/26", "db": "10.20.1.64/27", "app": "10.20.0.0/24"}
    assert got == want, (
        "app needs 200 + 5 reserved = 205 addresses -> /24, web 55 -> /26, db 25 -> /27. Biggest first: "
        f"app at .0.0, web at .1.0, db at .1.64. Expected {want}, got {got}")
    assert list(got) == ["web", "db", "app"], f"return the names in the order they were requested, got {list(got)}"
__t("Plans the internship VPC", t1)

def t2():
    got = plan_subnets("10.0.0.0/24", [("a", 27), ("b", 28)])
    assert got["a"].endswith("/27"), f"a /27 has 32 - 5 = 27 usable addresses, exactly enough for 27 hosts, got {got['a']}"
    assert got["b"].endswith("/26"), f"28 hosts need 33 addresses, more than a /27 holds, so a /26, got {got['b']}"
__t("Counts the 5 addresses the cloud reserves", t2)

def t3():
    got = plan_subnets("10.0.0.0/24", [("bastion", 1), ("nat", 3)])
    assert got == {"bastion": "10.0.0.0/28", "nat": "10.0.0.16/28"}, (
        f"tiny requests still get a /28, the smallest subnet a VPC allows. Got {got}")
__t("Never smaller than /28", t3)

def t4():
    existing = ["10.1.0.0/25", "10.1.1.0/26"]
    got = plan_subnets("10.1.0.0/22", [("cache", 100), ("jobs", 40), ("ml", 500)], existing)
    want = {"cache": "10.1.0.128/25", "jobs": "10.1.1.64/26", "ml": "10.1.2.0/23"}
    assert got == want, (
        "skip the ranges already in use and take the lowest free ALIGNED block for each request, biggest "
        f"first. Expected {want}, got {got}")
    _check_no_overlap(got, "10.1.0.0/22", existing)
__t("Works around subnets that already exist", t4)

def t5():
    for vpc, reqs, why in [
        ("10.0.0.0/24", [("a", 120), ("b", 120), ("c", 10)], "two /25s fill the /24, so c has no room"),
        ("10.0.0.0/24", [("huge", 300)], "300 hosts need a /23, bigger than the whole /24 VPC"),
        ("10.0.0.0/8", [("galaxy", 70000)], "70,000 hosts need more than a /16, the largest VPC subnet"),
        ("10.0.0.0/24", [("zero", 0)], "a subnet for 0 hosts makes no sense"),
    ]:
        try:
            plan_subnets(vpc, reqs)
        except ValueError:
            continue
        raise AssertionError(f"expected ValueError: {why}")
__t("Raises ValueError when it cannot fit", t5, True)

def t6():
    reqs = [(f"team{i:02d}", [10, 25, 50, 120][i % 4]) for i in range(40)]
    got = plan_subnets("10.50.0.0/18", reqs)
    _check_no_overlap(got, "10.50.0.0/18")
    sizes = {name: int(c.split("/")[1]) for name, c in got.items()}
    assert sizes["team00"] == 28 and sizes["team01"] == 27 and sizes["team02"] == 26 and sizes["team03"] == 25, (
        f"10 -> /28, 25 -> /27, 50 -> /26, 120 -> /25; got {[sizes[f'team0{i}'] for i in range(4)]}")
    assert got["team03"] == "10.50.0.0/25" and got["team39"] == "10.50.4.128/25", (
        f"ten /25s are placed first, from 10.50.0.0 up to 10.50.4.128; got {got['team03']} and {got['team39']}")
    assert got["team00"] == "10.50.8.192/28", f"the first /28 comes right after the ten /25s, ten /26s and ten /27s (1,280 + 640 + 320 addresses), got {got['team00']}"
__t("Forty teams in one VPC without overlaps", t6, True)
