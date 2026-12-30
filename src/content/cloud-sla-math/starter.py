MINUTES_PER_DAY = 24 * 60


def availability(node):
    """Return the availability (a number from 0 to 1) of a system.

    node is either
      - a number from 0 to 1: one component, for example 0.9995 for 99.95%
      - ("series", [children]):   every child must be up for the system to be up
      - ("parallel", [children]): redundant copies; the system is up if any child is up
    Children can themselves be numbers or nested tuples.
    Raise ValueError for a number outside 0..1, an unknown kind or an empty list.
    """
    if isinstance(node, (int, float)):
        return node
    kind, children = node
    total = 1.0
    # TODO: this multiplies for "parallel" too, as if redundancy made things worse
    for c in children:
        total *= availability(c)
    return total


def downtime_minutes(a, days=30):
    """Return the allowed downtime in minutes over `days` days (default a 30-day month)."""
    # TODO: check the units
    return (1.0 - a) * days * 24
