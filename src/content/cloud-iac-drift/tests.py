WEB = {"ami": "ami-0fest2027", "instance_type": "t3.micro", "region": "ap-south-1",
       "tags": {"team": "fest", "env": "prod"}}

def _running(attrs, n):
    out = dict(attrs)
    out.update({"id": f"i-0{n:07d}", "arn": f"arn:aws:ec2:ap-south-1:111122223333:instance/i-0{n:07d}"})
    return out

def t1():
    desired = {"aws_instance.web": dict(WEB), "aws_s3_bucket.posters": {"region": "ap-south-1", "acl": "private"}}
    actual = {"aws_instance.web": _running(WEB, 1)}
    got = plan_changes(desired, actual)
    assert got == [("create", "aws_s3_bucket.posters", [])], (
        "the bucket is in the config but not running, so create it (+). The instance only differs in id and arn, "
        f"which are computed by the provider, so it needs no change. Got {got}")
__t("Creates missing resources and ignores computed attributes", t1)

def t2():
    desired = {"aws_instance.web": dict(WEB)}
    actual = {"aws_instance.web": _running(WEB, 1),
              "aws_instance.old_quiz": _running(dict(WEB, instance_type="t2.small"), 2)}
    got = plan_changes(desired, actual)
    assert got == [("delete", "aws_instance.old_quiz", [])], (
        "old_quiz is running but no longer in the config, so the plan destroys it (-). "
        f"Got {got}")
__t("Deletes resources removed from the config", t2)

def t3():
    desired = {"aws_instance.web": dict(WEB, instance_type="t3.large", tags={"team": "fest", "env": "prod", "day": "2"})}
    actual = {"aws_instance.web": _running(WEB, 1)}
    got = plan_changes(desired, actual)
    assert got == [("update", "aws_instance.web", ["instance_type", "tags"])], (
        "instance_type and tags can change on the running server, so this is an in-place update (~) listing the "
        f"changed attributes in sorted order. Got {got}")
__t("Updates in place when only mutable attributes change", t3)

def t4():
    desired = {"aws_instance.web": dict(WEB, ami="ami-0fest2028", instance_type="t3.small")}
    actual = {"aws_instance.web": _running(WEB, 1)}
    got = plan_changes(desired, actual)
    assert got == [("replace", "aws_instance.web", ["ami", "instance_type"])], (
        "a new AMI cannot be applied to a running server: the change forces replacement (-/+), and the list "
        f"still names every changed attribute. Got {got}")
__t("A changed AMI forces replacement", t4)

def t5():
    desired = {"aws_security_group.web": {"region": "ap-south-1", "ingress": [443, 80]}}
    actual = {"aws_security_group.web": {"region": "ap-south-1", "ingress": [443, 80],
                                         "description": "added by hand in the console", "id": "sg-0aa"}}
    got = plan_changes(desired, actual)
    assert got == [("update", "aws_security_group.web", ["description"])], (
        "someone added a description by hand (drift). It is not computed and the config does not have it, so "
        f"the plan removes it: compare the keys from BOTH sides. Got {got}")
    actual["aws_security_group.web"]["description"] = None
    got = plan_changes(desired, actual)
    assert got == [], f"an attribute missing on one side counts as None, so None vs missing is no change, got {got}"
__t("Drift: attributes that exist only in the running copy", t5, True)

def t6():
    desired, actual = {}, {}
    for i in range(1500):
        a = f"aws_instance.node_{i:04d}"
        desired[a] = {"zone": "ap-south-1a", "size": "small", "image": "img-1"}
        actual[a] = {"zone": "ap-south-1a", "size": "small", "image": "img-1", "uid": f"u{i}"}
    desired["aws_instance.node_0007"]["zone"] = "ap-south-1b"
    desired["aws_instance.node_0003"]["size"] = "large"
    del desired["aws_instance.node_1499"]
    desired["aws_instance.node_new"] = {"zone": "ap-south-1a"}
    got = plan_changes(desired, actual, immutable={"zone", "image"}, computed={"uid"})
    want = [("update", "aws_instance.node_0003", ["size"]), ("replace", "aws_instance.node_0007", ["zone"]),
            ("delete", "aws_instance.node_1499", []), ("create", "aws_instance.node_new", [])]
    assert got == want, (
        "use the immutable and computed arguments when they are given, and sort the plan by address. "
        f"Expected {want}, got {got}")
__t("Custom immutable and computed sets over 1,500 resources", t6, True)

def t7():
    plan = [("create", "a", []), ("replace", "b", ["ami"]), ("update", "c", ["tags"]),
            ("update", "d", ["size"]), ("delete", "e", [])]
    got = plan_summary(plan)
    assert got == "Plan: 2 to add, 2 to change, 2 to destroy.", (
        "a replace destroys the old resource and creates a new one, so it counts in both 'add' and 'destroy'. "
        f"Expected 'Plan: 2 to add, 2 to change, 2 to destroy.', got {got!r}")
    assert plan_summary([]) == "Plan: 0 to add, 0 to change, 0 to destroy.", "an empty plan is all zeros"
__t("The summary line counts a replace as add + destroy", t7, True)
