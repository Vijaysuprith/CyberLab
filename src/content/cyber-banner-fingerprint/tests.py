# Banners captured from the practice range 10.10.0.0/24 (all lab machines).

def _check(banner, want, why):
    got = fingerprint(banner)
    assert got == want, f"{(banner.splitlines() or [banner])[0]!r}: expected {want}, got {got}. {why}"

def t1():
    _check("SSH-2.0-OpenSSH_8.9p1 Ubuntu-3ubuntu0.5\r\n", ("ssh", "OpenSSH", "8.9p1"),
           "SSH-protoversion-softwareversion SP comments: product and version are split by '_'.")
    _check("SSH-2.0-dropbear_2020.81\r\n", ("ssh", "dropbear", "2020.81"), "")
__t("SSH identification strings", t1)

def t2():
    _check("HTTP/1.1 200 OK\r\nDate: Tue, 03 Dec 2026 10:00:00 GMT\r\nServer: Apache/2.4.52 (Ubuntu)\r\nContent-Type: text/html\r\n\r\n",
           ("http", "Apache", "2.4.52"), "Read the Server header: name/version, ignore the comment in brackets.")
__t("HTTP Server header", t2)

def t3():
    _check("220 (vsFTPd 3.0.3)\r\n", ("ftp", "vsFTPd", "3.0.3"), "Strip the brackets around tokens.")
    _check("220 ProFTPD 1.3.5e Server (Debian) [::ffff:10.10.0.21]\r\n", ("ftp", "ProFTPD", "1.3.5e"), "")
__t("FTP greetings", t3)

def t4():
    _check("220 mx.lab.local ESMTP Exim 4.96 Tue, 03 Dec 2026 10:00:00 +0000\r\n", ("smtp", "Exim", "4.96"),
           "The product follows the ESMTP keyword, the version follows the product.")
    _check("220 mail.lab.local ESMTP Postfix (Ubuntu)\r\n", ("smtp", "Postfix", None), "Postfix hides its version by default.")
__t("SMTP greetings", t4, True)

def t5():
    _check("220 ftp-relay.lab.local ESMTP Postfix\r\n", ("smtp", "Postfix", None),
           "A host name containing 'ftp' does not make it an FTP server; the ESMTP keyword wins.")
__t("An SMTP host called ftp-relay is still SMTP", t5, True)

def t6():
    _check("HTTP/1.1 404 Not Found\r\nserver: nginx\r\n\r\n", ("http", "nginx", None),
           "Header names are case-insensitive; 'server_tokens off' leaves only the name.")
    _check("HTTP/1.0 200 OK\r\nContent-Length: 0\r\n\r\n", ("http", None, None), "No Server header at all.")
__t("Hidden versions and missing headers", t6, True)

def t7():
    _check("SSH-2.0-RouterOS\r\n", ("ssh", "RouterOS", None), "No '_' means no version.")
    _check("220---------- Welcome to Pure-FTPd [privsep] [TLS] ----------\r\n", ("ftp", "Pure-FTPd", None),
           "'[privsep]' is not a version: versions start with a digit.")
__t("Products without a version", t7, True)

def t8():
    for b in ["", "   ", "+OK Dovecot ready.\r\n", "\x00\x00\x00\n"]:
        _check(b, ("unknown", None, None), "Unrecognised or empty banners are 'unknown', never a crash.")
__t("Unknown and empty banners", t8, True)
