IMMUTABLE = {"region", "ami", "availability_zone"}
COMPUTED = {"id", "arn", "public_ip"}


def plan_changes(desired, actual, immutable=IMMUTABLE, computed=COMPUTED):
    """Compare desired and actual resources like `terraform plan`."""
    plan = []
    for addr in sorted(set(desired) | set(actual)):
        if addr not in actual:
            plan.append(("create", addr, []))
            continue
        if addr not in desired:
            plan.append(("delete", addr, []))
            continue
        want, have = desired[addr], actual[addr]
        changed = sorted(k for k in set(want) | set(have)
                         if k not in computed and want.get(k) != have.get(k))
        if not changed:
            continue
        action = "replace" if any(k in immutable for k in changed) else "update"
        plan.append((action, addr, changed))
    return plan


def plan_summary(plan):
    """The last line of `terraform plan`. A replace adds one and destroys one."""
    add = sum(a in ("create", "replace") for a, _, _ in plan)
    change = sum(a == "update" for a, _, _ in plan)
    destroy = sum(a in ("delete", "replace") for a, _, _ in plan)
    return f"Plan: {add} to add, {change} to change, {destroy} to destroy."
