import ipaddress

# Ports that should never face the whole internet: remote admin and databases.
ADMIN_PORTS = {
    22: "SSH",
    3389: "RDP",
    3306: "MySQL",
    5432: "PostgreSQL",
    1433: "SQL Server",
    6379: "Redis",
    27017: "MongoDB",
}


def _whole_internet(cidr):
    try:
        return ipaddress.ip_network(str(cidr).strip(), strict=False).prefixlen == 0
    except ValueError:
        return False


def find_open_admin_rules(rules, admin_ports=ADMIN_PORTS):
    """Return (group, cidr, exposed_ports) for every inbound rule that opens an
    admin port to the whole internet, in the order the rules appear."""
    out = []
    for r in rules:
        proto = str(r.get("protocol", "")).strip().lower()
        if proto not in ("tcp", "-1", "all"):
            continue
        if not _whole_internet(r.get("cidr", "")):
            continue
        if proto in ("-1", "all"):
            exposed = sorted(admin_ports)
        else:
            lo, hi = int(r["from_port"]), int(r["to_port"])
            exposed = sorted(p for p in admin_ports if lo <= p <= hi)
        if exposed:
            out.append((r["group"], r["cidr"], exposed))
    return out
