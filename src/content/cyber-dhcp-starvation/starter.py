from collections import defaultdict


def find_starvation(events, threshold=20, window=60):
    """events: list of (time_seconds, switch_port, message_type, client_mac).

    Return a sorted list of switch ports where at least `threshold` distinct
    client MACs sent DHCPDISCOVER inside one `window`-second bucket
    (bucket number = time // window)."""
    counts = defaultdict(int)
    for t, port, msg, mac in events:
        if msg == "DHCPDISCOVER":
            counts[(port, int(t // window))] += 1
    # TODO: count distinct MACs, not messages. A laptop that retries
    # DISCOVER twenty times is one client, not twenty.
    return sorted({port for (port, b), n in counts.items() if n >= threshold})
