def _ssh(when, msg, host="hostel-gw"):
    return f"{when} {host} sshd[2211]: {msg}"

def t1():
    lines = ['{"ts": "2026-03-05T10:01:02+05:30", "event": "login", "user": "riya", "src": "203.0.113.5", "result": "FAIL"}',
             '{"ts": "2026-03-05T04:40:00Z", "event": "login", "user": "riya", "src": "203.0.113.5", "result": "OK"}']
    got = normalise(lines)
    want = [{"@timestamp": "2026-03-05T04:31:02Z", "event.dataset": "vpn", "user.name": "riya",
             "source.ip": "203.0.113.5", "event.outcome": "failure"},
            {"@timestamp": "2026-03-05T04:40:00Z", "event.dataset": "vpn", "user.name": "riya",
             "source.ip": "203.0.113.5", "event.outcome": "success"}]
    assert got == want, (
        "10:01:02 at +05:30 is 04:31:02 UTC; result OK is success and FAIL is failure. "
        f"Expected {want}, got {got}")
__t("VPN JSON converted to UTC", t1)

def t2():
    lines = [_ssh("Mar  5 10:01:02", "Failed password for invalid user admin from 198.51.100.20 port 50122 ssh2"),
             _ssh("Mar  5 10:01:09", "Accepted publickey for priya from 192.0.2.44 port 40022 ssh2: ED25519 SHA256:abc"),
             _ssh("Mar  5 10:02:00", "pam_unix(sshd:session): session opened for user priya by (uid=0)"),
             _ssh("Mar 15 09:00:00", "Failed password for root from 198.51.100.20 port 50200 ssh2")]
    got = normalise(lines)
    want = [
        {"@timestamp": "2026-03-05T04:31:02Z", "event.dataset": "sshd", "user.name": "admin",
         "source.ip": "198.51.100.20", "event.outcome": "failure"},
        {"@timestamp": "2026-03-05T04:31:09Z", "event.dataset": "sshd", "user.name": "priya",
         "source.ip": "192.0.2.44", "event.outcome": "success"},
        {"@timestamp": "2026-03-15T03:30:00Z", "event.dataset": "sshd", "user.name": "root",
         "source.ip": "198.51.100.20", "event.outcome": "failure"}]
    assert got == want, (
        "syslog days below 10 are padded with a space ('Mar  5'); the time is local (+05:30); 'invalid user X' "
        "means the name tried was X; session lines are not logins. "
        f"Expected {want}, got {got}")
__t("sshd syslog lines", t2)

def t3():
    lines = ['198.51.100.7 - - [05/Mar/2026:23:10:00 +0000] "POST /login HTTP/1.1" 401 512 "-" "curl/8.0"',
             '198.51.100.7 - aarav [05/Mar/2026:23:10:05 +0000] "POST /login?next=/fees HTTP/1.1" 302 0 "-" "Mozilla/5.0"',
             '198.51.100.7 - - [05/Mar/2026:23:10:06 +0000] "GET /login HTTP/1.1" 200 900 "-" "Mozilla/5.0"',
             '198.51.100.7 - - [05/Mar/2026:23:10:07 +0000] "POST /login HTTP/1.1" 500 10 "-" "Mozilla/5.0"',
             '192.0.2.9 - - [06/Mar/2026:04:45:00 +0530] "POST /login HTTP/1.1" 403 10 "-" "Mozilla/5.0"']
    got = normalise(lines)
    want = [
        {"@timestamp": "2026-03-05T23:10:00Z", "event.dataset": "apache", "user.name": None,
         "source.ip": "198.51.100.7", "event.outcome": "failure"},
        {"@timestamp": "2026-03-05T23:10:05Z", "event.dataset": "apache", "user.name": "aarav",
         "source.ip": "198.51.100.7", "event.outcome": "success"},
        {"@timestamp": "2026-03-05T23:15:00Z", "event.dataset": "apache", "user.name": None,
         "source.ip": "192.0.2.9", "event.outcome": "failure"}]
    assert got == want, (
        "keep only POST /login (ignore the query string); 200/302 are success, 401/403 failure, anything else is "
        "skipped; '-' as the user means None; each Apache line carries its own offset (+0530 here). "
        f"Expected {want}, got {got}")
__t("Apache combined lines", t3)

def t4():
    lines = [_ssh("Mar  5 10:00:00", "Failed password for root from 203.0.113.1 port 1 ssh2"),
             '{"ts": "2026-03-05T04:29:00Z", "event": "login", "user": "dev", "src": "203.0.113.2", "result": "OK"}',
             '203.0.113.3 - - [05/Mar/2026:04:30:00 +0000] "POST /login HTTP/1.1" 401 1 "-" "x"',
             '{"ts": "2026-03-05T04:30:00Z", "event": "login", "user": "dev", "src": "203.0.113.2", "result": "TIMEOUT"}']
    got = [(r["@timestamp"], r["event.dataset"], r["event.outcome"]) for r in normalise(lines)]
    want = [("2026-03-05T04:29:00Z", "vpn", "success"), ("2026-03-05T04:30:00Z", "sshd", "failure"),
            ("2026-03-05T04:30:00Z", "apache", "failure"), ("2026-03-05T04:30:00Z", "vpn", "unknown")]
    assert got == want, (
        "merge all three sources by real UTC time; equal times keep the order of the input lines; an unknown VPN "
        f"result is 'unknown'. Expected {want}, got {got}")
__t("Merged and sorted by real time", t4)

def t5():
    lines = [_ssh("Dec 31 23:59:58", "Failed password for root from 203.0.113.8 port 1 ssh2"),
             _ssh("Jan  1 00:00:03", "Failed password for root from 203.0.113.8 port 2 ssh2"),
             "garbage line", "", '{"ts": "not a time", "event": "login"}', '{broken json',
             '{"ts": "2026-01-01T00:00:00", "event": "login", "user": "x", "src": "203.0.113.9", "result": "OK"}',
             '{"ts": "2027-01-01T00:00:00+05:30", "event": "logout", "user": "x"}',
             '203.0.113.3 - - [31/Feb/2026:04:30:00 +0000] "POST /login HTTP/1.1" 401 1 "-" "x"']
    got = [r["@timestamp"] for r in normalise(lines, year=2026)]
    want = ["2026-12-31T18:29:58Z", "2026-12-31T18:30:03Z"]
    assert got == want, (
        "when syslog months go backwards (Dec then Jan) the year has rolled over; bad lines, logouts, JSON times "
        "without an offset and impossible dates (31 Feb) are skipped, never crash. "
        f"Expected {want}, got {got}")
__t("Year rollover and broken lines", t5, True)

def t6():
    lines = []
    for i in range(6000):
        s = i % 60
        if i % 3 == 0:
            lines.append(_ssh(f"Mar  5 10:{(i // 60) % 60:02d}:{s:02d}", f"Failed password for u{i % 7} from 203.0.113.{i % 250} port {i} ssh2"))
        elif i % 3 == 1:
            lines.append('{"ts": "2026-03-05T04:%02d:%02dZ", "event": "login", "user": "u%d", "src": "198.51.100.%d", "result": "OK"}' % ((i // 60) % 60, s, i % 7, i % 250))
        else:
            lines.append('192.0.2.%d - - [05/Mar/2026:04:%02d:%02d +0000] "POST /login HTTP/1.1" 401 1 "-" "x"' % (i % 250, (i // 60) % 60, s))
    got = normalise(lines)
    assert len(got) == 6000, f"every one of the 6,000 lines is a login; got {len(got)} records"
    stamps = [r["@timestamp"] for r in got]
    assert stamps == sorted(stamps), "records must come out sorted by @timestamp"
    assert got[0]["@timestamp"] == "2026-03-05T04:00:01Z" and got[0]["event.dataset"] == "vpn", (
        f"the earliest record is the VPN login at 04:00:01Z (the sshd lines are IST, so 10:00:00 is 04:30:00Z); got {got[0]}")
    ssh0 = [r for r in got if r["event.dataset"] == "sshd" and r["source.ip"] == "203.0.113.0"]
    assert ssh0 and ssh0[0]["@timestamp"] == "2026-03-05T04:30:00Z", (
        f"the first sshd line (Mar  5 10:00:00 IST) is 04:30:00Z; got {ssh0[:1]}")
__t("6,000 mixed lines", t6, True)
