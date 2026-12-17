import re

SIGNATURES = {
    "sqlmap": "sqlmap",
    "nikto": "nikto",
    "nmap": "nmap scripting engine",
    "masscan": "masscan",
    "zgrab": "zgrab",
    "gobuster": "gobuster",
    "wpscan": "wpscan",
}

LINE = re.compile(r'^(\S+) \S+ \S+ \[[^\]]*\] "[^"]*" (\d{3}) \S+ "[^"]*" "([^"]*)"\s*$')


def find_scanners(lines, max_404=20):
    """Return {ip: sorted labels} for every IP that looks like a scanner."""
    labels = {}
    misses = {}
    for line in lines:
        m = LINE.match(line)
        if not m:
            continue
        ip, status, ua = m.group(1), m.group(2), m.group(3).lower()
        for name, needle in SIGNATURES.items():
            if needle in ua:
                labels.setdefault(ip, set()).add(name)
        if status == "404":
            misses[ip] = misses.get(ip, 0) + 1
    for ip, n in misses.items():
        if n >= max_404:
            labels.setdefault(ip, set()).add("404-burst")
    return {ip: sorted(v) for ip, v in sorted(labels.items())}
