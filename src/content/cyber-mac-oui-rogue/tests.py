_APPROVED = ["00:1A:2B", "3C-22-FB", "a4:5e:60"]  # lab PCs, staff laptops, printers

def t1():
    seen = ["00:1a:2b:00:00:01", "3c:22:fb:12:34:56", "b8:27:eb:9a:01:02"]
    got = find_rogues(seen, _APPROVED)
    assert got == {"rogue": ["b8:27:eb:9a:01:02"], "randomised": []}, \
        f"b8:27:eb is not an approved vendor prefix, so that device is rogue. Got {got}"
__t("Flags a device from an unapproved vendor", t1)

def t2():
    seen = ["00-1A-2B-00-00-02", "3C22.FB00.0009", "DC-A6-32-11-22-33"]
    got = find_rogues(seen, _APPROVED)
    assert got == {"rogue": ["dc:a6:32:11:22:33"], "randomised": []}, \
        f"dash and Cisco dotted formats must be normalised to aa:bb:cc:dd:ee:ff before comparing. Got {got}"
__t("Normalises dashes, case and Cisco dotted format", t2)

def t3():
    seen = ["da:a1:19:5c:3e:01", "2e:44:10:aa:bb:cc", "00:1a:2b:00:00:03"]
    got = find_rogues(seen, _APPROVED)
    assert got == {"rogue": [], "randomised": ["2e:44:10:aa:bb:cc", "da:a1:19:5c:3e:01"]}, \
        f"first octets 0xda and 0x2e have the locally administered bit (0x02) set: randomised, not rogue. Got {got}"
__t("Randomised phone addresses get their own list", t3, True)

def t4():
    seen = ["ff:ff:ff:ff:ff:ff", "01:00:5e:00:00:fb", "33:33:00:00:00:01", "00:1a:2b:00:00:04"]
    got = find_rogues(seen, _APPROVED)
    assert got == {"rogue": [], "randomised": []}, \
        f"multicast and broadcast addresses (bit 0x01 of the first octet) are not devices. Got {got}"
__t("Skips multicast and broadcast", t4, True)

def t5():
    seen = ["b8:27:eb:9a:01:02", "B8-27-EB-9A-01-02", "b827.eb9a.0102", "b8:27:eb:9a:01:03"]
    got = find_rogues(seen, _APPROVED)
    assert got == {"rogue": ["b8:27:eb:9a:01:02", "b8:27:eb:9a:01:03"], "randomised": []}, \
        f"the same MAC in three formats is one device. Got {got}"
__t("No duplicates across formats", t5, True)

def t6():
    got = find_rogues(["00:1a:2b:00:00:05", "e4:5f:01:00:00:01"], [])
    assert got == {"rogue": ["00:1a:2b:00:00:05", "e4:5f:01:00:00:01"], "randomised": []}, \
        f"with an empty approved list every universal MAC is rogue. Got {got}"
__t("Empty approved list", t6, True)

def t7():
    got = normalise_mac("A45E.60C1.229F")
    assert got == "a4:5e:60:c1:22:9f", f"normalise_mac('A45E.60C1.229F') should be 'a4:5e:60:c1:22:9f', got {got!r}"
__t("normalise_mac handles Cisco format", t7)
