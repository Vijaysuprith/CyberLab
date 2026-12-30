STACK = {
    "aws_vpc.main": [],
    "aws_subnet.app": ["aws_vpc.main"],
    "aws_security_group.web": ["aws_vpc.main"],
    "aws_instance.web": ["aws_subnet.app", "aws_security_group.web"],
    "aws_s3_bucket.posters": [],
    "aws_lb.fest": ["aws_subnet.app", "aws_instance.web"],
}

def _respects(order, resources):
    pos = {n: i for i, n in enumerate(order)}
    return all(pos[d] < pos[n] for n, ds in resources.items() for d in ds)

def t1():
    got = plan(STACK)["create"]
    want = ["aws_s3_bucket.posters", "aws_vpc.main", "aws_security_group.web", "aws_subnet.app",
            "aws_instance.web", "aws_lb.fest"]
    assert got == want, (
        "create each resource after everything it depends on, taking the alphabetically smallest ready one "
        f"each time. Expected {want}, got {got}")
__t("Creates dependencies first", t1)

def t2():
    p = plan(STACK)
    assert p["destroy"] == p["create"][::-1], "destroy is the exact reverse of create"
    pos = {n: i for i, n in enumerate(p["destroy"])}
    assert pos["aws_lb.fest"] < pos["aws_instance.web"] < pos["aws_subnet.app"] < pos["aws_vpc.main"], (
        "you cannot delete a VPC while a subnet is still in it: dependents are destroyed first")
__t("Destroys in reverse order", t2)

def t3():
    got = plan(STACK)["waves"]
    want = [["aws_s3_bucket.posters", "aws_vpc.main"], ["aws_security_group.web", "aws_subnet.app"],
            ["aws_instance.web"], ["aws_lb.fest"]]
    assert got == want, (
        "wave 0 has no dependencies, wave 1 needs only wave 0, and so on: the bucket and the VPC can be created "
        f"at the same time. Expected {want}, got {got}")
__t("Groups resources into parallel waves", t3)

def t4():
    bad = {"aws_instance.web": ["aws_subnet.app"], "aws_subnet.app": ["aws_route_table.app"],
           "aws_route_table.app": ["aws_instance.web"], "aws_vpc.main": []}
    try:
        plan(bad)
    except ValueError as e:
        msg = str(e)
        assert msg.startswith("cycle: "), f"the message should start with 'cycle: ', got {msg!r}"
        for n in ("aws_instance.web", "aws_subnet.app", "aws_route_table.app"):
            assert n in msg, f"the message should name every resource in the loop, missing {n}: {msg!r}"
        assert "aws_vpc.main" not in msg, f"aws_vpc.main is not part of the loop, got {msg!r}"
    else:
        raise AssertionError("instance -> subnet -> route table -> instance is a cycle: no order can work, raise ValueError")
__t("Reports a dependency cycle", t4)

def t5():
    try:
        plan({"aws_instance.web": ["aws_subnet.missing"]})
    except ValueError:
        pass
    else:
        raise AssertionError("depending on a resource that is not declared should raise ValueError")
    try:
        plan({"aws_iam_role.ci": ["aws_iam_role.ci"]})
    except ValueError as e:
        assert str(e).startswith("cycle: ") and "aws_iam_role.ci" in str(e), f"a resource that depends on itself is a cycle, got {e}"
    else:
        raise AssertionError("a resource that depends on itself is a cycle")
    got = plan({})
    assert got == {"create": [], "destroy": [], "waves": []}, f"an empty config has nothing to do, got {got}"
    got = plan({"b": ["a", "a"], "a": []})["create"]
    assert got == ["a", "b"], f"a repeated dependency counts once, got {got}"
__t("Unknown resources, self-loops and empty configs", t5, True)

def t6():
    n = 3000
    res = {f"r{i:04d}": [f"r{i - 1:04d}"] if i else [] for i in range(n)}
    for i in range(0, n, 7):
        res[f"x{i:04d}"] = [f"r{i:04d}"]
    p = plan(res)
    assert len(p["create"]) == len(res) and _respects(p["create"], res), "every resource once, each after its dependencies"
    assert len(p["waves"]) == n, f"a chain of {n} resources needs {n} waves, got {len(p['waves'])}"
    assert p["waves"][1] == ["r0001", "x0000"], f"wave 1 holds what depends only on r0000, got {p['waves'][1]}"
__t("A chain of 3,000 resources (no recursion limit trouble)", t6, True)

def t7():
    import random
    rng = random.Random(42)
    names = [f"mod{i:03d}" for i in range(300)]
    res = {n: sorted({names[j] for j in rng.sample(range(i), min(i, rng.randint(0, 4)))}) if i else [] for i, n in enumerate(names)}
    order = list(res)
    rng.shuffle(order)
    shuffled = {n: res[n] for n in order}
    p = plan(shuffled)
    assert _respects(p["create"], res), "create order must put dependencies first"
    assert p["create"] == plan(res)["create"], "the answer must not depend on the order the dict was written in"
    user = next(n for n, ds in res.items() if "mod000" in ds)
    res["mod000"] = [user]
    try:
        plan(res)
    except ValueError as e:
        assert str(e).startswith("cycle: "), f"got {e}"
    else:
        raise AssertionError("making mod000 depend on a module that depends on it closes a loop, so it must raise")
__t("300 random modules, in any order", t7, True)
