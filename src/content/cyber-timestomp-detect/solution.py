from datetime import datetime, timedelta

EPOCH_1601 = datetime(1601, 1, 1)
TICKS = 10_000_000          # 100-nanosecond ticks per second
SI_KEYS = ("created", "modified", "mft_modified", "accessed")


def filetime_to_iso(ft):
    """FILETIME (100 ns ticks since 1601-01-01 UTC) -> 'YYYY-MM-DDTHH:MM:SS.fffffffZ'."""
    secs, frac = divmod(ft, TICKS)
    dt = EPOCH_1601 + timedelta(seconds=secs)
    return dt.strftime("%Y-%m-%dT%H:%M:%S") + ".%07dZ" % frac


def find_timestomps(records, volume_created, now):
    """Return (path, si_created_iso, reasons) for MFT records that look timestomped."""
    out = []
    for r in records:
        si, fn = r["si"], r.get("fn")
        reasons = set()
        if fn:
            if si["created"] < fn["created"]:
                reasons.add("si-before-fn")
            if si["created"] % TICKS == 0 and si["modified"] % TICKS == 0 and fn["created"] % TICKS != 0:
                reasons.add("zero-subsec")
        if any(si[k] > now for k in SI_KEYS):
            reasons.add("future")
        if si["created"] < volume_created:
            reasons.add("before-volume")
        if reasons:
            out.append((r["path"], filetime_to_iso(si["created"]), sorted(reasons)))
    return sorted(out)
