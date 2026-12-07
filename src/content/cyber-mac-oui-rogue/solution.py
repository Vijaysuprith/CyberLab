def normalise_mac(text):
    """Accept aa:bb:cc:dd:ee:ff, AA-BB-CC-DD-EE-FF or aabb.ccdd.eeff (and OUIs
    like B8-27-EB); return lowercase hex pairs joined by colons."""
    digits = "".join(ch for ch in text.lower() if ch in "0123456789abcdef")
    return ":".join(digits[i:i + 2] for i in range(0, len(digits), 2))


def find_rogues(seen_macs, approved_ouis):
    approved = {normalise_mac(o) for o in approved_ouis}
    rogue, randomised = set(), set()
    for raw in seen_macs:
        mac = normalise_mac(raw)
        if len(mac) != 17:
            continue  # not a 48-bit MAC
        first = int(mac[:2], 16)
        if first & 0x01:
            continue  # multicast / broadcast, not a device
        if first & 0x02:
            randomised.add(mac)  # locally administered: the OUI means nothing
        elif mac[:8] not in approved:
            rogue.add(mac)
    return {"rogue": sorted(rogue), "randomised": sorted(randomised)}
