MINUTES_PER_DAY = 24 * 60


def availability(node):
    """Availability (0..1) of a component or a nested ('series' | 'parallel', [children])."""
    if isinstance(node, (int, float)) and not isinstance(node, bool):
        if not 0.0 <= node <= 1.0:
            raise ValueError(f"availability must be between 0 and 1, got {node}")
        return float(node)
    if not isinstance(node, tuple) or len(node) != 2:
        raise ValueError(f"expected a number or a (kind, children) tuple, got {node!r}")
    kind, children = node
    if kind not in ("series", "parallel") or not children:
        raise ValueError(f"unknown or empty group {node!r}")
    parts = [availability(c) for c in children]
    if kind == "series":
        total = 1.0
        for a in parts:
            total *= a                 # every part must be up
        return total
    down = 1.0
    for a in parts:
        down *= 1.0 - a                # down only if every copy is down
    return 1.0 - down


def downtime_minutes(a, days=30):
    """Allowed downtime in minutes over `days` days at availability a."""
    return (1.0 - a) * days * MINUTES_PER_DAY
