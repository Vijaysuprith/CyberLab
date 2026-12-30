import struct
from datetime import datetime, timezone

MACHINES = {0x14C: "I386", 0x8664: "AMD64", 0xAA64: "ARM64"}
SCN_EXECUTE, SCN_READ, SCN_WRITE = 0x20000000, 0x40000000, 0x80000000


def parse_pe(data, now=None):
    """Parse the DOS stub, COFF header, optional header and section table of a PE file."""
    if len(data) < 0x40 or data[:2] != b"MZ":
        raise ValueError("no MZ header")
    e_lfanew = struct.unpack_from("<I", data, 0x3C)[0]
    if e_lfanew + 24 > len(data) or data[e_lfanew:e_lfanew + 4] != b"PE\0\0":
        raise ValueError("no PE signature at e_lfanew")
    coff = e_lfanew + 4
    machine, nsec, stamp, _, _, opt_size, chars = struct.unpack_from("<HHIIIHH", data, coff)
    opt = coff + 20
    if opt_size < 20 or opt + opt_size > len(data):
        raise ValueError("optional header out of range")
    magic = struct.unpack_from("<H", data, opt)[0]
    if magic not in (0x10B, 0x20B):
        raise ValueError("unknown optional header magic")
    entry = struct.unpack_from("<I", data, opt + 16)[0]
    table = opt + opt_size
    if table + 40 * nsec > len(data):
        raise ValueError("section table out of range")
    sections, anomalies = [], set()
    for i in range(nsec):
        off = table + 40 * i
        name = data[off:off + 8].rstrip(b"\0").decode("utf-8", "replace")
        vsize, vaddr, rsize, rptr = struct.unpack_from("<IIII", data, off + 8)
        flags = struct.unpack_from("<I", data, off + 36)[0]
        perms = ("R" if flags & SCN_READ else "-") + ("W" if flags & SCN_WRITE else "-") + ("X" if flags & SCN_EXECUTE else "-")
        sections.append({"name": name, "vaddr": vaddr, "vsize": vsize, "raw_ptr": rptr, "raw_size": rsize, "perms": perms})
        if flags & SCN_WRITE and flags & SCN_EXECUTE:
            anomalies.add("wx-section:" + name)
        if rsize and rptr + rsize > len(data):
            anomalies.add("raw-beyond-eof:" + name)
    entry_sec = None
    for s in sections:
        if s["vaddr"] <= entry < s["vaddr"] + max(s["vsize"], s["raw_size"]):
            entry_sec = s["name"]
            break
    if entry and entry_sec is None:
        anomalies.add("entry-outside-sections")
    elif entry_sec is not None:
        es = next(s for s in sections if s["name"] == entry_sec)
        if "X" not in es["perms"]:
            anomalies.add("entry-not-executable")
        if es is sections[-1] and len(sections) > 1:
            anomalies.add("entry-in-last-section")
    compiled = None
    if stamp not in (0, 0xFFFFFFFF):
        compiled = datetime.fromtimestamp(stamp, timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
        if now is not None and stamp > now:
            anomalies.add("future-timestamp")
    return {"machine": MACHINES.get(machine, "0x%04x" % machine), "pe32plus": magic == 0x20B,
            "is_dll": bool(chars & 0x2000), "timestamp": stamp, "compiled": compiled,
            "entry_point": entry, "entry_section": entry_sec, "sections": sections,
            "anomalies": sorted(anomalies)}
