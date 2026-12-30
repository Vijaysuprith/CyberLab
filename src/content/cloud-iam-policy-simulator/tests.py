POSTERS = "arn:aws:s3:::fest-posters/2026/banner.png"

def t1():
    pol = [{"Statement": [{"Effect": "Allow", "Action": ["s3:GetObject"], "Resource": [POSTERS]}]}]
    got = evaluate("s3:GetObject", POSTERS, pol)
    assert got == "allow", f"the identity policy allows exactly this action on this object and there is no boundary, got {got!r}"
    got = evaluate("s3:DeleteObject", POSTERS, pol)
    assert got == "implicit_deny", (
        "no statement mentions s3:DeleteObject, so the request is denied by default: an IMPLICIT deny. "
        f"Got {got!r}")
__t("Allow when a statement matches, implicit deny otherwise", t1)

def t2():
    pol = [{"Statement": [{"Effect": "Allow", "Action": "s3:Get*", "Resource": "arn:aws:s3:::fest-posters/*"}]}]
    got = evaluate("s3:GetObjectTagging", POSTERS, pol)
    assert got == "allow", f"s3:Get* matches s3:GetObjectTagging and fest-posters/* matches every key in the bucket, got {got!r}"
    got = evaluate("s3:GetObject", "arn:aws:s3:::fest-accounts/2026/budget.xlsx", pol)
    assert got == "implicit_deny", f"the resource pattern only covers the fest-posters bucket, got {got!r}"
    got = evaluate("s3:PutObject", POSTERS, pol)
    assert got == "implicit_deny", f"s3:Get* does not match s3:PutObject, got {got!r}"
__t("Wildcards in actions and resources", t2)

def t3():
    pol = [{"Statement": [{"Effect": "Allow", "Action": "s3:*", "Resource": "*"}]}]
    boundary = {"Statement": [{"Effect": "Allow", "Action": ["s3:GetObject", "s3:ListBucket"], "Resource": "*"}]}
    got = evaluate("s3:GetObject", POSTERS, pol, boundary)
    assert got == "allow", f"both the identity policy (s3:*) and the boundary allow s3:GetObject, got {got!r}"
    got = evaluate("s3:PutObject", POSTERS, pol, boundary)
    assert got == "implicit_deny", (
        "the identity policy allows s3:*, but the boundary only allows GetObject and ListBucket. Effective "
        f"permissions are the INTERSECTION of the two, so PutObject is implicitly denied. Got {got!r}")
__t("A permissions boundary caps what the identity policy grants", t3)

def t4():
    pol = [{"Statement": [{"Effect": "Allow", "Action": "s3:GetObject", "Resource": "*"}]}]
    boundary = {"Statement": [{"Effect": "Allow", "Action": ["s3:*", "ec2:*"], "Resource": "*"}]}
    got = evaluate("ec2:TerminateInstances", "arn:aws:ec2:ap-south-1:111122223333:instance/i-0fest", pol, boundary)
    assert got == "implicit_deny", (
        "a boundary never GRANTS anything: it allows ec2:*, but no identity policy does, so the request is "
        f"implicitly denied. Got {got!r}")
__t("A boundary on its own grants nothing", t4)

def t5():
    pol = [
        {"Statement": [{"Effect": "Allow", "Action": "s3:*", "Resource": "*"}]},
        {"Statement": [{"Effect": "Deny", "Action": "s3:DeleteBucket", "Resource": "*"}]},
    ]
    got = evaluate("s3:DeleteBucket", "arn:aws:s3:::fest-posters", pol)
    assert got == "explicit_deny", f"an explicit Deny in any identity policy overrides every Allow, got {got!r}"
    boundary = {"Statement": [
        {"Effect": "Allow", "Action": "*", "Resource": "*"},
        {"Effect": "Deny", "Action": "iam:*", "Resource": "*"},
    ]}
    pol2 = [{"Statement": [{"Effect": "Allow", "Action": "*", "Resource": "*"}]}]
    got = evaluate("iam:CreateUser", "arn:aws:iam::111122223333:user/intern", pol2, boundary)
    assert got == "explicit_deny", f"an explicit Deny in the boundary wins too, got {got!r}"
__t("Explicit deny wins, in the identity policy or the boundary", t5)

def t6():
    pol = [{"Statement": {"Effect": "Allow", "Action": "S3:getobject", "Resource": "arn:aws:s3:::fest-posters/202?/*"}}]
    got = evaluate("s3:GetObject", POSTERS, pol)
    assert got == "allow", (
        "Statement may be a single dict, action names match in any case, and ? matches exactly one character "
        f"(202? matches 2026). Got {got!r}")
    got = evaluate("s3:GetObject", "arn:aws:s3:::fest-posters/20261/x.png", pol)
    assert got == "implicit_deny", f"? matches exactly ONE character, so 202? does not match 20261, got {got!r}"
    got = evaluate("s3:GetObject", "arn:aws:s3:::FEST-POSTERS/2026/banner.png", pol)
    assert got == "implicit_deny", f"resource ARNs are case-sensitive, got {got!r}"
    got = evaluate("s3:GetObject", "arn:aws:s3:::fest-posters/2026/a.b+c(1).png", pol)
    assert got == "allow", f"characters such as . + ( ) in a resource are literal, not regex syntax, got {got!r}"
__t("Single statements, case rules and the ? wildcard", t6, True)

def t7():
    pol = [{"Statement": [{"Effect": "Allow", "Action": "s3:GetObject", "Resource": "*"}]}]
    empty_boundary = {"Statement": []}
    got = evaluate("s3:GetObject", POSTERS, pol, empty_boundary)
    assert got == "implicit_deny", (
        "a boundary that allows nothing caps the role at nothing; None means 'no boundary', an empty one "
        f"means 'boundary set, nothing allowed'. Got {got!r}")
    got = evaluate("s3:GetObject", POSTERS, [], None)
    assert got == "implicit_deny", f"no policies at all means default deny, got {got!r}"
    deny_other = {"Statement": [{"Effect": "Allow", "Action": "*", "Resource": "*"},
                                {"Effect": "Deny", "Action": "s3:*", "Resource": "arn:aws:s3:::fest-accounts/*"}]}
    got = evaluate("s3:GetObject", POSTERS, pol, deny_other)
    assert got == "allow", f"the boundary's Deny is for another bucket, so it does not match this request, got {got!r}"
__t("Empty boundaries and denies that do not match", t7, True)

def t8():
    stmts = [{"Effect": "Allow", "Action": f"svc{i}:Read*", "Resource": f"arn:aws:svc{i}:::bucket-{i}/*"} for i in range(1500)]
    stmts.append({"Effect": "Deny", "Action": "svc77:ReadSecret", "Resource": "*"})
    pol = [{"Statement": stmts}]
    boundary = {"Statement": [{"Effect": "Allow", "Action": "svc*", "Resource": "*"}]}
    got = [evaluate(f"svc{i}:ReadObject", f"arn:aws:svc{i}:::bucket-{i}/k", pol, boundary) for i in (0, 77, 1499)]
    assert got == ["allow", "allow", "allow"], f"each service reads its own bucket, got {got}"
    got = evaluate("svc77:ReadSecret", "arn:aws:svc77:::bucket-77/k", pol, boundary)
    assert got == "explicit_deny", f"the last statement denies svc77:ReadSecret even though statement 77 allows Read*, got {got!r}"
__t("A role with 1,500 statements", t8, True)
