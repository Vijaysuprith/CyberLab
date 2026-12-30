from datetime import datetime, timezone

TICKS = 10_000_000          # 100-nanosecond ticks per second
SI_KEYS = ("created", "modified", "mft_modified", "accessed")


def filetime_to_iso(ft):
    """FILETIME (100 ns ticks since 1601-01-01 UTC) -> 'YYYY-MM-DDTHH:MM:SS.fffffffZ' (7 digits)."""
    # TODO: this treats the value as Unix seconds since 1970 and drops the fraction.
    return datetime.fromtimestamp(ft // TICKS, timezone.utc).strftime("%Y-%m-%dT%H:%M:%S") + ".0000000Z"


def find_timestomps(records, volume_created, now):
    """Return (path, si_created_iso, sorted_reasons) for records with at least one reason,
    sorted by path. Each record: {"path", "si": {...}, "fn": {...} or None}, with the keys
    created, modified, mft_modified, accessed holding FILETIME integers.

    si-before-fn   $SI created is earlier than $FN created
    zero-subsec    $SI created and modified have no fraction of a second but $FN created does
    future         any $SI time is later than now
    before-volume  $SI created is earlier than the volume was formatted
    (the first two need $FN; skip them when fn is None)
    """
    out = []
    for r in records:
        si, fn = r["si"], r["fn"]
        # TODO: compares whole seconds only, and checks just one rule.
        if si["created"] // TICKS < fn["created"] // TICKS:
            out.append((r["path"], filetime_to_iso(si["created"]), ["si-before-fn"]))
    return out
