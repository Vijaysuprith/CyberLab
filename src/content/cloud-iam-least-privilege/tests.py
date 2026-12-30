import json as _json
import re as _re

def __pattern(p, ignore_case):
    # IAM wildcards: * is any run of characters (including /), ? is exactly one character
    rx = "".join(".*" if ch == "*" else "." if ch == "?" else _re.escape(ch) for ch in p)
    return _re.compile(rx + r"\Z", _re.IGNORECASE if ignore_case else 0)

def __as_list(v):
    return v if isinstance(v, list) else [v]

def __matches(stmt, action, resource):
    acts = __as_list(stmt.get("Action", []))
    ress = __as_list(stmt.get("Resource", []))
    act_ok = any(__pattern(a, True).match(action) for a in acts)       # action names are case-insensitive
    res_ok = any(__pattern(r, False).match(resource) for r in ress)    # ARNs are case-sensitive
    return act_ok and res_ok

def is_allowed(policy, action, resource):
    """Simplified IAM evaluation: an explicit Deny wins, then any Allow, otherwise implicit deny."""
    stmts = __as_list(policy.get("Statement", []))
    if any(s.get("Effect") == "Deny" and __matches(s, action, resource) for s in stmts):
        return False
    return any(s.get("Effect") == "Allow" and __matches(s, action, resource) for s in stmts)

B = "aarohan-fest-site"
ARN = "arn:aws:s3:::" + B

def __expect(policy, action, resource, want, why):
    got = is_allowed(policy, action, resource)
    assert got == want, f"{action} on {resource} should be {'ALLOWED' if want else 'DENIED'} ({why}), but the policy {'allows' if got else 'denies'} it"

def t1():
    p = build_deploy_policy(B)
    __expect(p, "s3:ListBucket", ARN, True, "the deploy job lists the bucket to see what to replace")
    __expect(p, "s3:PutObject", ARN + "/index.html", True, "the deploy job uploads the new build")
    __expect(p, "s3:GetObject", ARN + "/assets/logo.png", True, "the deploy job reads files to compare them")
    __expect(p, "s3:DeleteObject", ARN + "/old/schedule-v1.html", True, "the deploy job removes stale files")
__t("Everything the deploy job needs is allowed", t1)

def t2():
    p = build_deploy_policy(B)
    __expect(p, "iam:CreateUser", "arn:aws:iam::111122223333:user/ghost", False, "a deploy job never creates users")
    __expect(p, "ec2:RunInstances", "arn:aws:ec2:ap-south-1:111122223333:instance/*", False, "a stolen deploy key must not start crypto-mining servers")
    __expect(p, "s3:GetObject", "arn:aws:s3:::placement-cell-resumes/r1.pdf", False, "other buckets are off limits")
__t("Other services and other buckets are denied", t2)

def t3():
    p = build_deploy_policy(B)
    __expect(p, "s3:DeleteBucket", ARN, False, "deleting the whole bucket is not part of a deploy")
    __expect(p, "s3:PutBucketPolicy", ARN, False, "changing the bucket policy could make it public")
    __expect(p, "s3:PutObjectAcl", ARN + "/index.html", False, "object ACLs are not needed to upload files")
__t("Dangerous actions on the site bucket itself are denied", t3)

def t4():
    p = build_deploy_policy(B)
    for action in ("s3:GetObject", "s3:PutObject", "s3:DeleteObject"):
        __expect(p, action, ARN + "/registrations/2026/teams.csv", False,
                 "registrations/ holds students' phone numbers; use an explicit Deny so no later Allow can open it")
    __expect(p, "s3:GetObject", ARN + "/registrations-closed.html", True, "only the registrations/ folder is protected, not every name starting with 'registrations'")
__t("The registrations/ folder is denied, even inside an allowed bucket", t4, True)

def t5():
    p = build_deploy_policy("techfest-2027-site")
    __expect(p, "s3:PutObject", "arn:aws:s3:::techfest-2027-site/index.html", True, "use the bucket argument, do not hard-code the name")
    __expect(p, "s3:PutObject", ARN + "/index.html", False, "a policy for techfest-2027-site must not reach another bucket")
    __expect(p, "s3:ListBucket", "arn:aws:s3:::techfest-2027-site-backup", False, "bucket* would also match techfest-2027-site-backup")
    __expect(p, "s3:GetObject", "arn:aws:s3:::techfest-2027-site-backup/db.sql", False, "a trailing * on the bucket name leaks into look-alike buckets")
__t("Works for any bucket name and does not leak into look-alike buckets", t5, True)

def t6():
    p = build_deploy_policy(B)
    assert p.get("Version") == "2012-10-17", "keep Version 2012-10-17, the current IAM policy language version"
    _json.dumps(p)  # must be plain JSON data
    for s in __as_list(p["Statement"]):
        if s.get("Effect") != "Allow":
            continue
        for a in __as_list(s.get("Action", [])):
            assert a not in ("*", "s3:*"), f"an Allow with Action {a!r} grants far more than a deploy needs; list the exact actions"
        for r in __as_list(s.get("Resource", [])):
            assert r != "*", "an Allow with Resource '*' covers every resource in the account; name the bucket"
__t("No wildcard Allow on all actions or all resources", t6, True)
