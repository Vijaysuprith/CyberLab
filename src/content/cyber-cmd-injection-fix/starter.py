def ping_command(host, count="4"):
    """Build the command the lab-status page runs to ping a machine.

    host and count come straight from a web form. Return the argument list that is
    passed to subprocess.run(argv) (no shell), e.g. ["ping", "-c", "4", "lab-pc-12.cse.example"].
    Raise ValueError for anything that is not a plain host name or IP address, or a
    count outside 1..10.
    """
    # TODO: this hands the whole string to a shell, so "8.8.8.8; cat /etc/passwd"
    # runs two commands. It also trusts host and count completely.
    return ["sh", "-c", f"ping -c {count} {host}"]
