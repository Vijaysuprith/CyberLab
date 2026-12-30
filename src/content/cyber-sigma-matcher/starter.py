def sigma_match(rule, events):
    """Return the indexes of events that match a parsed Sigma rule.

    rule is the rule already loaded from YAML, for example
        {"detection": {
            "selection": {"Image|endswith": "\\\\powershell.exe",
                          "CommandLine|contains": ["-enc", "downloadstring"]},
            "filter": {"User": "SYSTEM"},
            "condition": "selection and not filter"}}

    Support: lists of values (OR), maps (AND), lists of maps (OR); the modifiers
    contains, startswith, endswith, all and re; the * and ? wildcards with
    \\* \\? \\\\ escapes; null values; case-insensitive matching (re is case-sensitive);
    conditions with and, or, not, brackets, '1 of x*', 'all of x*' and 'them'.
    """
    det = rule["detection"]
    hits = []
    for i, ev in enumerate(events):
        # TODO: this only understands a condition that is a single name, exact
        # case-sensitive equality and no modifiers, lists or wildcards.
        sel = det[det["condition"].strip()]
        if all(str(ev.get(k)) == str(v) for k, v in sel.items()):
            hits.append(i)
    return hits
