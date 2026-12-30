def evaluate(action, resource, identity_policies, boundary=None):
    """Simulate how the cloud decides one request.

    action:             for example "s3:GetObject"
    resource:           for example "arn:aws:s3:::fest-posters/2026/banner.png"
    identity_policies:  a list of policy documents attached to the user or role.
                        Each document is {"Statement": [statement, ...]} (Statement may
                        also be a single dict). A statement has "Effect" ("Allow" or "Deny"),
                        "Action" and "Resource" (a string or a list of strings, where *
                        matches any run of characters and ? matches one character).
    boundary:           one policy document used as a permissions boundary, or None.

    Return "explicit_deny" if any matching statement in the identity policies or the
    boundary is a Deny; otherwise "allow" if an identity statement AND (when there is a
    boundary) a boundary statement allow it; otherwise "implicit_deny".
    Actions match in any case; resources match case-sensitively.
    """
    for doc in identity_policies:
        for st in doc["Statement"]:
            if st["Effect"] == "Allow" and action in st["Action"] and resource in st["Resource"]:
                return "allow"
    # TODO: wildcards, the permissions boundary and explicit deny
    return "implicit_deny"
