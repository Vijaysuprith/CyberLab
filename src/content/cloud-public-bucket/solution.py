PUBLIC_GROUPS = {"AllUsers", "AuthenticatedUsers"}


def _flag(bucket, account_block, name):
    # a setting is on if it is on for the bucket or for the whole account
    own = (bucket.get("block_public_access") or {}).get(name, False)
    acct = (account_block or {}).get(name, False)
    return bool(own) or bool(acct)


def _is_star(principal):
    if principal == "*":
        return True
    if isinstance(principal, dict):
        aws = principal.get("AWS")
        values = aws if isinstance(aws, list) else [aws]
        return "*" in values
    return False


def _public_acl(bucket):
    return any(g.get("grantee") in PUBLIC_GROUPS for g in bucket.get("acl") or [])


def _public_policy(bucket):
    policy = bucket.get("policy") or {}
    stmts = policy.get("Statement") or []
    if isinstance(stmts, dict):
        stmts = [stmts]
    return any(
        s.get("Effect") == "Allow" and _is_star(s.get("Principal")) and not s.get("Condition")
        for s in stmts
    )


def find_public_buckets(buckets, account_block=None):
    """Return the sorted names of buckets that anyone on the internet can read."""
    public = []
    for b in buckets:
        via_acl = _public_acl(b) and not _flag(b, account_block, "IgnorePublicAcls")
        via_policy = _public_policy(b) and not _flag(b, account_block, "RestrictPublicBuckets")
        if via_acl or via_policy:
            public.append(b["name"])
    return sorted(public)
