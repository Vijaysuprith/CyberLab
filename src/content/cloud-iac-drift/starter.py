IMMUTABLE = {"region", "ami", "availability_zone"}
COMPUTED = {"id", "arn", "public_ip"}


def plan_changes(desired, actual, immutable=IMMUTABLE, computed=COMPUTED):
    """Compare what the config wants with what is running, like `terraform plan`.

    desired and actual map a resource address to a dict of attributes, for example
        {"aws_instance.fest_web": {"ami": "ami-0abc", "instance_type": "t3.micro",
                                   "region": "ap-south-1"}}
    actual also carries computed attributes the provider fills in (id, arn, ...).

    Return a list of (action, address, changed_attributes) sorted by address:
      "create"  in desired only                        -> []
      "delete"  in actual only                         -> []
      "update"  attributes differ, none immutable      -> sorted changed names
      "replace" at least one immutable attribute differs -> sorted changed names
    Ignore computed attributes. An attribute missing on one side counts as None.
    Leave out resources with no changes.
    """
    plan = []
    for addr in sorted(desired):
        if addr not in actual:
            plan.append(("create", addr, []))
            continue
        # TODO: deletes, computed attributes, attributes only in actual, and replace
        changed = sorted(k for k in desired[addr] if desired[addr][k] != actual[addr].get(k))
        if changed:
            plan.append(("update", addr, changed))
    return plan


def plan_summary(plan):
    """Return the summary line, e.g. "Plan: 1 to add, 2 to change, 0 to destroy."
    A replace counts once in "add" and once in "destroy"."""
    add = sum(a == "create" for a, _, _ in plan)
    change = sum(a == "update" for a, _, _ in plan)
    destroy = sum(a == "delete" for a, _, _ in plan)
    return f"Plan: {add} to add, {change} to change, {destroy} to destroy."
