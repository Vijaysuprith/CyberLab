import re
from functools import lru_cache


def _as_list(x):
    if x is None:
        return []
    return [x] if isinstance(x, (str, dict)) else list(x)


@lru_cache(maxsize=8192)
def _pattern(p, ignore_case):
    rx = "".join(".*" if c == "*" else "." if c == "?" else re.escape(c) for c in p)
    return re.compile(rx + r"\Z", re.IGNORECASE | re.DOTALL if ignore_case else re.DOTALL)


def _matches(patterns, value, ignore_case):
    return any(_pattern(p, ignore_case).match(value) for p in _as_list(patterns))


def _effects(policies, action, resource):
    """Set of effects ("Allow", "Deny") of the statements that match the request."""
    found = set()
    for doc in policies:
        for st in _as_list(doc.get("Statement")):
            if (_matches(st.get("Action"), action, True)
                    and _matches(st.get("Resource"), resource, False)):
                found.add(st.get("Effect"))
    return found


def evaluate(action, resource, identity_policies, boundary=None):
    """Return "allow", "explicit_deny" or "implicit_deny" for one request."""
    ident = _effects(identity_policies, action, resource)
    bound = _effects([boundary], action, resource) if boundary is not None else {"Allow"}
    if "Deny" in ident or "Deny" in bound:
        return "explicit_deny"                      # an explicit deny anywhere wins
    if "Allow" in ident and "Allow" in bound:
        return "allow"                              # the intersection of both
    return "implicit_deny"                          # default: denied
