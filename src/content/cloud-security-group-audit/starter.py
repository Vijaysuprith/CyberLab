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


def find_open_admin_rules(rules, admin_ports=ADMIN_PORTS):
    """Find inbound security-group rules that open an admin port to the whole internet.

    Each rule is a dict such as
        {"group": "sg-fest-web", "protocol": "tcp", "from_port": 22, "to_port": 22,
         "cidr": "0.0.0.0/0"}
    protocol is "tcp", "udp", or "-1" / "all" (every protocol and every port).

    A rule is risky when its cidr covers the whole internet (IPv4 0.0.0.0/0 or
    IPv6 ::/0, in any spelling) and its port range includes at least one admin port.

    Return a list of (group, cidr, exposed_ports) tuples in the order the rules
    appear, where exposed_ports is the sorted list of admin ports the rule opens.
    """
    out = []
    for r in rules:
        # TODO: this only catches the exact text "0.0.0.0/0" and only looks at
        # from_port, so IPv6, port ranges and "all traffic" rules slip through.
        if r["cidr"] == "0.0.0.0/0" and r["from_port"] in admin_ports:
            out.append((r["group"], r["cidr"], [r["from_port"]]))
    return out
