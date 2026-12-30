def find_public_buckets(buckets, account_block=None):
    """Return the sorted names of buckets that anyone on the internet can read.

    buckets is a list of dicts:
      {"name": str,
       "acl": [{"grantee": str, "permission": str}, ...],
       "policy": {"Statement": [...]} or None,
       "block_public_access": {"BlockPublicAcls": bool, "IgnorePublicAcls": bool,
                               "BlockPublicPolicy": bool, "RestrictPublicBuckets": bool}}
    account_block is the same four flags set for the whole account (or None).
    """
    # TODO: this only looks at ACLs. Bucket policies and the block flags are ignored.
    public = []
    for b in buckets:
        for grant in b.get("acl", []):
            if grant["grantee"] == "AllUsers":
                public.append(b["name"])
                break
    return sorted(public)
