SIGNATURES = {
    "sqlmap": "sqlmap",
    "nikto": "nikto",
    "nmap": "nmap scripting engine",
    "masscan": "masscan",
    "zgrab": "zgrab",
    "gobuster": "gobuster",
    "wpscan": "wpscan",
}


def find_scanners(lines, max_404=20):
    """Spot vulnerability scanners in an Apache/nginx access log (Combined Log Format).

    A line looks like:
    203.0.113.9 - - [03/Dec/2026:10:00:00 +0530] "GET /notes.php?id=1 HTTP/1.1" 200 512 "-" "sqlmap/1.8#stable (https://sqlmap.org)"

    The User-Agent is the last quoted field. An IP gets a label for every tool in
    SIGNATURES whose text appears in its User-Agent (in any upper/lower case), and the
    label "404-burst" if it received at least max_404 responses with status 404.
    Skip lines that do not match the format.

    Return a dict {ip: sorted list of labels}, with only the IPs that got a label.
    """
    found = {}
    for line in lines:
        ip = line.split(" ")[0]
        # TODO: this searches the whole line, so a student reading /blog/what-is-sqlmap
        # gets flagged, while "Mozilla/5.00 (Nikto/2.1.6)" is missed because of its capital N.
        # It also never counts 404s.
        for name, needle in SIGNATURES.items():
            if needle in line:
                found.setdefault(ip, []).append(name)
    return found
