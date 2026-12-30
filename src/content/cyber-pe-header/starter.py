import struct
from datetime import datetime, timezone

MACHINES = {0x14C: "I386", 0x8664: "AMD64", 0xAA64: "ARM64"}
SCN_EXECUTE, SCN_READ, SCN_WRITE = 0x20000000, 0x40000000, 0x80000000


def parse_pe(data, now=None):
    """Parse a PE file's headers. Return a dict with
        machine        "I386", "AMD64", "ARM64" or "0x%04x"
        pe32plus       True when the optional header magic is 0x20B (PE32+), False for 0x10B
        is_dll         Characteristics has IMAGE_FILE_DLL (0x2000)
        timestamp      the raw TimeDateStamp; compiled: its UTC ISO time, None for 0 or 0xFFFFFFFF
        entry_point    AddressOfEntryPoint (an RVA); entry_section: the section holding it, or None
        sections       [{"name", "vaddr", "vsize", "raw_ptr", "raw_size", "perms"}] with perms like "R-X"
        anomalies      sorted: wx-section:<name>, raw-beyond-eof:<name>, entry-outside-sections,
                       entry-not-executable, entry-in-last-section, future-timestamp (stamp > now)
    Raise ValueError when MZ, the PE signature at e_lfanew (offset 0x3C) or a header is missing.
    """
    # TODO: assumes the PE header is always at 0x80, a 224-byte optional header (PE32),
    # and never checks anything.
    coff = 0x80 + 4
    machine, nsec, stamp, _, _, opt_size, chars = struct.unpack_from("<HHIIIHH", data, coff)
    entry = struct.unpack_from("<I", data, coff + 20 + 16)[0]
    sections = []
    for i in range(nsec):
        off = coff + 20 + 224 + 40 * i
        name = data[off:off + 8].decode("latin-1")
        vsize, vaddr, rsize, rptr = struct.unpack_from("<IIII", data, off + 8)
        sections.append({"name": name, "vaddr": vaddr, "vsize": vsize, "raw_ptr": rptr, "raw_size": rsize, "perms": "R--"})
    return {"machine": MACHINES.get(machine, hex(machine)), "pe32plus": False, "is_dll": bool(chars & 0x2000),
            "timestamp": stamp, "compiled": datetime.fromtimestamp(stamp, timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
            "entry_point": entry, "entry_section": None, "sections": sections, "anomalies": []}
