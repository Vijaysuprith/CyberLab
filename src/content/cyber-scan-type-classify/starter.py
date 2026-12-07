FIN, SYN, RST, PSH, ACK, URG = 0x01, 0x02, 0x04, 0x08, 0x10, 0x20


def classify_probe(flags):
    """Name the nmap-style probe from the TCP flags byte:
    "syn", "null", "fin", "xmas", "ack", "maimon" or "other"."""
    # TODO: testing one bit at a time mixes up probes that share a bit
    if flags & SYN:
        return "syn"
    if flags & FIN:
        return "fin"
    if flags & ACK:
        return "ack"
    if flags == 0:
        return "null"
    return "other"


def detect_scans(packets, min_ports=10):
    """packets: list of (src_ip, dst_ip, dst_port, flags).
    Return {src_ip: scan_type} for sources that sent one probe type to
    at least min_ports distinct (dst_ip, dst_port) targets."""
    counts = {}
    for src, dst, port, flags in packets:
        kind = classify_probe(flags)
        counts[(src, kind)] = counts.get((src, kind), 0) + 1  # TODO: count distinct targets, not packets
    return {src: kind for (src, kind), n in counts.items() if n >= min_ports and kind != "other"}
