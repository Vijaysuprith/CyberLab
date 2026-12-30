OWNER = "111122223333"
ALL_OFF = {"BlockPublicAcls": False, "IgnorePublicAcls": False, "BlockPublicPolicy": False, "RestrictPublicBuckets": False}
ALL_ON = {"BlockPublicAcls": True, "IgnorePublicAcls": True, "BlockPublicPolicy": True, "RestrictPublicBuckets": True}

def __b(name, acl=None, policy=None, bpa=None):
    return {"name": name, "acl": acl if acl is not None else [{"grantee": OWNER, "permission": "FULL_CONTROL"}],
            "policy": policy, "block_public_access": dict(bpa if bpa is not None else ALL_OFF)}

def __stmt(principal, action="s3:GetObject", effect="Allow", cond=None, name="x"):
    s = {"Effect": effect, "Principal": principal, "Action": action, "Resource": f"arn:aws:s3:::{name}/*"}
    if cond:
        s["Condition"] = cond
    return {"Version": "2012-10-17", "Statement": [s]}

def __fleet():
    # Startup "Chaiwala Labs" audit dump: 15 buckets, exactly one is readable by the world.
    return [
        __b("cwl-app-logs", bpa=ALL_ON),
        __b("cwl-backups-mumbai", bpa=ALL_ON),
        __b("cwl-ci-artifacts", policy=__stmt({"AWS": f"arn:aws:iam::{OWNER}:role/ci-runner"}, name="cwl-ci-artifacts")),
        __b("cwl-data-lake-raw", bpa=ALL_ON),
        __b("cwl-invoices", acl=[{"grantee": OWNER, "permission": "FULL_CONTROL"}, {"grantee": "AllUsers", "permission": "READ"}],
            bpa={**ALL_OFF, "IgnorePublicAcls": True}),  # old public grant, but S3 ignores it
        __b("cwl-kyc-uploads", policy=__stmt("*", cond={"IpAddress": {"aws:SourceIp": "203.0.113.0/24"}}, name="cwl-kyc-uploads")),
        __b("cwl-marketing-site", policy=__stmt("*", name="cwl-marketing-site"), bpa={**ALL_OFF, "RestrictPublicBuckets": True}),
        __b("cwl-ml-models"),
        __b("cwl-partner-share", policy=__stmt({"AWS": "arn:aws:iam::444455556666:root"}, name="cwl-partner-share")),
        __b("cwl-payroll-exports", policy=__stmt({"AWS": "*"}, name="cwl-payroll-exports"),
            bpa={**ALL_OFF, "BlockPublicPolicy": True}),  # blocks NEW public policies only; this one was already there
        __b("cwl-staging-assets", policy=__stmt("*", effect="Deny", action="s3:DeleteObject", name="cwl-staging-assets")),
        __b("cwl-support-attachments"),
        __b("cwl-terraform-state", bpa=ALL_ON),
        __b("cwl-tmp-exports", acl=[{"grantee": OWNER, "permission": "FULL_CONTROL"}]),
        __b("cwl-video-thumbnails", bpa=ALL_ON),
    ]

def t1():
    got = find_public_buckets(__fleet())
    assert got == ["cwl-payroll-exports"], (
        f"expected ['cwl-payroll-exports'], got {got}. Its policy allows Principal {{'AWS': '*'}}, and "
        "BlockPublicPolicy only stops NEW public policies from being saved, it does not switch off one that already exists. "
        "cwl-invoices has an old AllUsers grant, but IgnorePublicAcls makes S3 ignore it")
__t("Find the one public bucket in the startup's 15-bucket dump", t1)

def t2():
    got = find_public_buckets([__b("fest-photos", acl=[{"grantee": "AllUsers", "permission": "READ"}]),
                               __b("fest-internal")])
    assert got == ["fest-photos"], f"an ACL grant to AllUsers makes a bucket public, got {got}"
__t("An ACL grant to AllUsers is public", t2)

def t3():
    got = find_public_buckets([__b("fest-site", policy=__stmt("*", name="fest-site"))])
    assert got == ["fest-site"], f'a policy statement that Allows Principal "*" with no Condition is public, got {got}'
__t('A bucket policy with Principal "*" is public', t3)

def t4():
    bs = [__b("a", acl=[{"grantee": "AuthenticatedUsers", "permission": "READ"}]),
          __b("b", acl=[{"grantee": "AllUsers", "permission": "READ"}], bpa={**ALL_OFF, "BlockPublicAcls": True}),
          __b("c", acl=[{"grantee": "AllUsers", "permission": "READ"}], bpa={**ALL_OFF, "IgnorePublicAcls": True})]
    got = find_public_buckets(bs)
    assert got == ["a", "b"], (
        f"expected ['a', 'b'], got {got}. AuthenticatedUsers means ANY AWS account in the world; "
        "BlockPublicAcls only rejects new public ACLs, while IgnorePublicAcls makes S3 ignore existing ones")
__t("AuthenticatedUsers is public too; only IgnorePublicAcls hides an existing ACL", t4, True)

def t5():
    bs = [__b("p1", policy=__stmt("*", name="p1")),
          __b("p2", acl=[{"grantee": "AllUsers", "permission": "READ"}]),
          __b("p3", policy=__stmt({"AWS": ["arn:aws:iam::444455556666:root", "*"]}, name="p3"))]
    got = find_public_buckets(bs, account_block={**ALL_OFF, "RestrictPublicBuckets": True})
    assert got == ["p2"], f"the account-level RestrictPublicBuckets covers every bucket's policy, but not ACLs; expected ['p2'], got {got}"
    got = find_public_buckets(bs, account_block=ALL_ON)
    assert got == [], f"with all four account-level settings on, nothing is public, got {got}"
__t("Account-level settings apply to every bucket", t5, True)

def t6():
    bs = [__b("nopolicy", policy=None), __b("emptyacl", acl=[]), {"name": "bare"},
          __b("listp", policy={"Statement": [{"Effect": "Allow", "Principal": {"AWS": ["*"]}, "Action": "s3:ListBucket", "Resource": "arn:aws:s3:::listp"}]})]
    big = [__b(f"bkt-{i:04d}") for i in range(3000)] + [__b("bkt-zzz", policy=__stmt("*", name="bkt-zzz"))]
    got = find_public_buckets(bs)
    assert got == ["listp"], f"missing keys must not crash, and Principal {{'AWS': ['*']}} is public; got {got}"
    got = find_public_buckets(big)
    assert got == ["bkt-zzz"], f"expected ['bkt-zzz'] in a 3001-bucket account, got {got[:5]}"
__t("Missing fields, list principals and a large account", t6, True)
