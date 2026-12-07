def normalise_mac(text):
    """Accept aa:bb:cc:dd:ee:ff, AA-BB-CC-DD-EE-FF or aabb.ccdd.eeff (and OUIs
    like B8-27-EB); return lowercase hex pairs joined by colons."""
    return text.lower()  # TODO: handle dashes and Cisco dotted format


def find_rogues(seen_macs, approved_ouis):
    """seen_macs: MAC addresses from the switch's MAC address table.
    approved_ouis: vendor prefixes (first 3 bytes) the college has bought from.

    Return {"rogue": [...], "randomised": [...]}, each a sorted list of
    normalised MACs with no duplicates."""
    approved = set(approved_ouis)
    rogue = []
    for mac in seen_macs:
        if mac[:8] not in approved:
            rogue.append(mac)
    # TODO: normalise, skip multicast, and put locally administered
    # (randomised) addresses in their own list
    return {"rogue": sorted(rogue), "randomised": []}
