def looks_like_sqli(value):
    """Return True if a request parameter looks like a SQL injection attempt.

    value is the raw parameter text as it arrived (it may still be URL-encoded).
    Normal input such as names with apostrophes must pass.
    """
    # TODO: attackers change case, add comments and URL-encode. A list of exact
    # strings catches only the copy-pasted payloads.
    blocked = ["' or 1=1", "union select", "; drop table"]
    return any(b in value for b in blocked)
