import random
from datetime import datetime

def _ft(s, frac=0):
    """'2026-03-05 10:30:00' plus 100 ns ticks -> FILETIME."""
    d = datetime.strptime(s, "%Y-%m-%d %H:%M:%S") - datetime(1601, 1, 1)
    return (d.days * 86400 + d.seconds) * 10_000_000 + frac

VOL = _ft("2024-06-01 08:00:00", 1234567)
NOW = _ft("2026-03-06 00:00:00")

def _rec(path, si_c, si_m=None, fn_c=None, **si_extra):
    si = {"created": si_c, "modified": si_m if si_m is not None else si_c,
          "mft_modified": si_extra.get("mft", si_c), "accessed": si_extra.get("acc", si_c)}
    fn = None if fn_c is False else {"created": fn_c if fn_c is not None else si_c,
                                     "modified": fn_c or si_c, "mft_modified": fn_c or si_c, "accessed": fn_c or si_c}
    return {"path": path, "si": si, "fn": fn}

def t1():
    cases = {0: "1601-01-01T00:00:00.0000000Z", 116444736000000000: "1970-01-01T00:00:00.0000000Z",
             _ft("2026-03-05 10:30:00", 1234567): "2026-03-05T10:30:00.1234567Z", 1: "1601-01-01T00:00:00.0000001Z"}
    for ft, want in cases.items():
        got = filetime_to_iso(ft)
        assert got == want, (
            f"FILETIME counts 100 ns ticks since 1601-01-01 UTC; {ft} should print as {want} with all 7 digits of "
            f"the fraction, got {got}")
__t("FILETIME to ISO with 100 ns precision", t1)

def t2():
    recs = [_rec("C:\\inetpub\\wwwroot\\aspnet_client\\shell.aspx", _ft("2019-03-18 21:12:44", 7110000),
                 fn_c=_ft("2026-03-05 02:14:09", 5504321)),
            _rec("C:\\inetpub\\wwwroot\\index.html", _ft("2025-01-10 10:00:00", 4400000))]
    got = find_timestomps(recs, VOL, NOW)
    assert got == [("C:\\inetpub\\wwwroot\\aspnet_client\\shell.aspx", "2019-03-18T21:12:44.7110000Z",
                    ["before-volume", "si-before-fn"])], (
        "the web shell claims to be from 2019 in $SI, but $FN (which user tools cannot easily change) says it was "
        "created in 2026, and 2019 is before the disk was even formatted in 2024. "
        f"Got {got}")
__t("SI earlier than FN and older than the volume", t2)

def t3():
    base = _ft("2025-11-20 09:15:00", 3333333)
    recs = [_rec("D:\\a.dll", base - 1, fn_c=base),
            _rec("D:\\b.dll", base, fn_c=base),
            _rec("D:\\c.dll", base + 5, fn_c=base)]
    got = find_timestomps(recs, VOL, NOW)
    assert got == [("D:\\a.dll", "2025-11-20T09:15:00.3333332Z", ["si-before-fn"])], (
        "compare the full FILETIME integers: one 100 ns tick earlier is still earlier, equal is fine and $SI later "
        f"than $FN is normal (files get modified). Got {got}")
__t("Compares full 100 ns values", t3)

def t4():
    recs = [_rec("C:\\Users\\Public\\svc.exe", _ft("2024-08-01 12:00:00"), _ft("2024-08-01 12:00:00"),
                 fn_c=_ft("2025-12-30 22:41:17", 8812001)),
            _rec("C:\\Program Files\\App\\app.exe", _ft("2025-02-02 02:02:02"), _ft("2025-02-02 02:02:02"),
                 fn_c=_ft("2025-02-02 02:02:02")),
            _rec("C:\\Windows\\Temp\\x.tmp", _ft("2025-05-05 05:05:06"), _ft("2025-05-05 05:05:06", 10),
                 fn_c=_ft("2025-05-05 05:05:05", 99))]
    got = find_timestomps(recs, VOL, NOW)
    assert got == [("C:\\Users\\Public\\svc.exe", "2024-08-01T12:00:00.0000000Z", ["si-before-fn", "zero-subsec"])], (
        "timestomping tools often write whole seconds: $SI created AND modified ending in .0000000 while $FN has a "
        "real fraction is a strong hint. Installers that zero everything ($FN too) are not flagged, and one zero "
        f"field alone is not enough. Got {got}")
__t("Zeroed fractions of a second", t4)

def t5():
    recs = [_rec("E:\\future.txt", _ft("2025-07-07 07:07:07", 1), fn_c=_ft("2025-07-07 07:07:07", 1),
                 acc=_ft("2031-01-01 00:00:00", 5)),
            _rec("E:\\nofn.txt", _ft("2020-01-01 00:00:00"), fn_c=False),
            _rec("E:\\at-now.txt", NOW, fn_c=NOW)]
    got = find_timestomps(recs, VOL, NOW)
    want = [("E:\\future.txt", "2025-07-07T07:07:07.0000001Z", ["future"]),
            ("E:\\nofn.txt", "2020-01-01T00:00:00.0000000Z", ["before-volume"])]
    assert got == want, (
        "any $SI time after the collection time is impossible; a record without $FN can only be checked against the "
        f"volume and the clock; exactly 'now' is fine. Expected {want}, got {got}")
__t("Future times and missing $FN", t5, True)

def t6():
    rng = random.Random(21)
    recs, bad = [], set()
    for i in range(6000):
        c = VOL + rng.randint(10, 500) * 86400 * 10_000_000 + rng.randint(1, 9_999_999)
        r = _rec(f"C:\\Data\\f{i:05d}.bin", c, c + rng.randint(0, 10 ** 12), fn_c=c)
        if i % 250 == 7:
            r["si"]["created"] = c - rng.randint(1, 10 ** 13)
            bad.add(r["path"])
        recs.append(r)
    rng.shuffle(recs)
    got = find_timestomps(recs, VOL, NOW)
    assert [p for p, _, _ in got] == sorted(bad), (
        f"6,000 records, 24 stomped; results sorted by path. Expected {len(bad)}, got {len(got)}: {[p for p, _, _ in got][:3]}")
__t("6,000 MFT records", t6, True)
