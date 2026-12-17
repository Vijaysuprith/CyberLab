_CHROME = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36"

def _line(ip, path, ua, status=200, size=512, ref="-"):
    return f'{ip} - - [03/Dec/2026:10:00:00 +0530] "GET {path} HTTP/1.1" {status} {size} "{ref}" "{ua}"'

def t1():
    lines = [_line("203.0.113.9", "/notes.php?id=1%27", "sqlmap/1.8#stable (https://sqlmap.org)"),
             _line("192.0.2.15", "/", _CHROME)]
    got = find_scanners(lines)
    assert got == {"203.0.113.9": ["sqlmap"]}, f"the sqlmap User-Agent should label 203.0.113.9 only, got {got}"
__t("Spots sqlmap by its User-Agent", t1)

def t2():
    lines = [_line("198.51.100.30", "/admin/", "Mozilla/5.00 (Nikto/2.1.6) (Evasions:None) (Test:007012)", 404),
             _line("198.51.100.31", "/", "Mozilla/5.0 (compatible; Nmap Scripting Engine; https://nmap.org/book/nse.html)"),
             _line("198.51.100.32", "/", "masscan/1.0 (https://github.com/robertdavidgraham/masscan)")]
    got = find_scanners(lines)
    want = {"198.51.100.30": ["nikto"], "198.51.100.31": ["nmap"], "198.51.100.32": ["masscan"]}
    assert got == want, f"match signatures case-insensitively (Nikto, Nmap Scripting Engine). Expected {want}, got {got}"
__t("Case-insensitive matching finds Nikto, Nmap and masscan", t2)

def t3():
    lines = [_line("192.0.2.40", "/blog/how-sqlmap-and-nikto-work", _CHROME),
             _line("192.0.2.41", "/", _CHROME, ref="https://search.example/?q=nmap+scripting+engine")]
    got = find_scanners(lines)
    assert got == {}, (
        "only the User-Agent (the last quoted field) counts. A student reading a blog post about sqlmap, "
        f"or arriving from a search for Nmap, is not a scanner. Got {got}")
__t("Tool names in the path or referrer do not count", t3)

def t4():
    lines = [_line("203.0.113.80", f"/backup{i}.zip", _CHROME, 404, 0) for i in range(20)]
    lines += [_line("203.0.113.81", f"/old{i}.php", _CHROME, 404, 0) for i in range(19)]
    got = find_scanners(lines)
    assert got == {"203.0.113.80": ["404-burst"]}, (
        "a scanner with a faked browser User-Agent still leaves a trail of 404s: 20 or more 404s earns "
        f"'404-burst' (19 is not enough). Got {got}")
__t("Many 404s give a 404-burst label", t4)

def t5():
    lines = [_line("203.0.113.90", f"/wp-content/plugins/p{i}/readme.txt", "WPScan v3.8.25 (https://wpscan.com/wordpress-security-scanner)", 404, 0) for i in range(25)]
    lines.append(_line("203.0.113.90", "/", "gobuster/3.6"))
    lines.append("this is not a log line")
    lines.append('203.0.113.91 - - [03/Dec/2026:10:00:00 +0530] "GET / HTTP/1.1" 200')
    got = find_scanners(lines)
    assert got == {"203.0.113.90": ["404-burst", "gobuster", "wpscan"]}, (
        "one IP can earn several labels; return them sorted. Malformed lines are skipped without crashing. "
        f"Got {got}")
__t("Several labels per IP, sorted; malformed lines skipped", t5, True)

def t6():
    lines = [_line("192.0.2.50", "/", "Mozilla/5.0 zgrab/0.x"),
             _line("192.0.2.50", "/", "Mozilla/5.0 zgrab/0.x"),
             _line("192.0.2.51", "/x", _CHROME, 404),
             _line("192.0.2.52", "/", "sqlmap/1.8#stable (https://sqlmap.org)", 500)]
    got = find_scanners(lines, max_404=1)
    want = {"192.0.2.50": ["zgrab"], "192.0.2.51": ["404-burst"], "192.0.2.52": ["sqlmap"]}
    assert got == want, (
        f"each label appears once per IP, max_404 is respected and the dict keys are IPs. Expected {want}, got {got}")
__t("No duplicate labels; max_404 is a parameter", t6, True)
