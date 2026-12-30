import calendar

def _ep(s):
    return calendar.timegm((int(s[0:4]), int(s[5:7]), int(s[8:10]), int(s[11:13]), int(s[14:16]), int(s[17:19])))

T0 = _ep("2026-03-05T04:30:00Z")

def t1():
    body = f"0|/var/www/html/up.php|1201|r/rrw-r--r--|33|33|512|{T0 + 50}|{T0 + 10}|{T0 + 10}|{T0 + 10}"
    got = build_timeline(bodyfile=body)
    want = [("2026-03-05T04:30:10Z", "fs", "m.cb /var/www/html/up.php"),
            ("2026-03-05T04:30:50Z", "fs", ".a.. /var/www/html/up.php")]
    assert got == want, (
        "the body file order is atime|mtime|ctime|crtime, and times that are equal merge into one event whose flags "
        f"read m (modified), a (accessed), c (changed), b (born). Expected {want}, got {got}")
__t("Body file times merge into macb flags", t1)

def t2():
    hist = "\n".join(["ls", f"#{T0 + 100}", "cd /tmp", f"#{T0 + 160}", "wget http://203.0.113.20/k.sh",
                      f"#{T0 + 170}", "for f in *; do", "  echo $f", "done", ""])
    got = build_timeline(history=hist)
    want = [("2026-03-05T04:31:40Z", "bash", "cd /tmp"),
            ("2026-03-05T04:32:40Z", "bash", "wget http://203.0.113.20/k.sh"),
            ("2026-03-05T04:32:50Z", "bash", "for f in *; do\n  echo $f\ndone")]
    assert got == want, (
        "'#<digits>' lines carry the epoch for the entry after them, and mark where a multi-line entry ends; "
        f"'ls' before any timestamp has no time, so skip it. Expected {want}, got {got}")
__t("Bash history with timestamps", t2)

def t3():
    auth = "\n".join(["Mar  5 10:00:05 web01 sshd[911]: Accepted password for deploy from 198.51.100.4 port 51515 ssh2",
                      "Mar  5 10:03:00 web01 sudo:   deploy : TTY=pts/0 ; PWD=/tmp ; USER=root ; COMMAND=/bin/bash",
                      "this is not syslog"])
    got = build_timeline(authlog=auth)
    want = [("2026-03-05T04:30:05Z", "auth", "sshd[911]: Accepted password for deploy from 198.51.100.4 port 51515 ssh2"),
            ("2026-03-05T04:33:00Z", "auth", "sudo:   deploy : TTY=pts/0 ; PWD=/tmp ; USER=root ; COMMAND=/bin/bash")]
    assert got == want, (
        "auth.log times are local (+05:30) with no year; 10:00:05 IST is 04:30:05 UTC. The description is "
        f"everything after the host name. Expected {want}, got {got}")
__t("Auth log in local time", t3)

def t4():
    body = f"0|/tmp/k.sh|77|r/rrwxr-xr-x|0|0|900|{T0 + 165}|{T0 + 165}|{T0 + 165}|{T0 + 165}"
    hist = f"#{T0 + 165}\nchmod +x k.sh"
    auth = "Mar  5 10:02:45 web01 sudo: deploy : COMMAND=/bin/sh /tmp/k.sh"
    got = build_timeline(body, hist, auth)
    assert [s for _, s, _ in got] == ["auth", "bash", "fs"], (
        f"three events at the same second sort by source name (auth, bash, fs); got {got}")
    got = build_timeline(body, hist, auth, start=T0 + 166)
    assert got == [], f"start is inclusive and 04:32:45 is before start; got {got}"
    got = build_timeline(body, hist, auth, start=T0 + 165, end=T0 + 165)
    assert len(got) == 3, f"start and end are both inclusive; got {got}"
__t("Ties and the time window", t4)

def t5():
    body = "\n".join([
        f"0|/home/deploy/odd|name.txt|42|r/rrw-------|1000|1000|5|0|{T0}|0|0",
        f"0|/home/deploy/x|43|r/r|1000|1000|5|-1|abc|0|0",
        "short|line",
        f"d41d8cd98f00b204e9800998ecf8427e|/etc/cron.d/sync|44|r/rrw-r--r--|0|0|80|{T0 + 1}|{T0 + 1}|{T0 + 2}|0",
    ])
    auth = "Dec 31 23:59:59 web01 CRON[1]: tick\nJan  1 00:00:01 web01 CRON[2]: tock"
    got = build_timeline(bodyfile=body, authlog=auth, year=2025)
    want = [("2025-12-31T18:29:59Z", "auth", "CRON[1]: tick"), ("2025-12-31T18:30:01Z", "auth", "CRON[2]: tock"),
            ("2026-03-05T04:30:00Z", "fs", "m... /home/deploy/odd|name.txt"),
            ("2026-03-05T04:30:01Z", "fs", "ma.. /etc/cron.d/sync"), ("2026-03-05T04:30:02Z", "fs", "..c. /etc/cron.d/sync")]
    assert got == want, (
        "a name may contain '|', so take MD5 from the left and the 9 fixed fields from the right; zero times mean "
        "'not recorded'; lines that do not parse are skipped; Dec -> Jan in syslog means the year rolled over. "
        f"Expected {want}, got {got}")
__t("Pipes in names, zero times and year rollover", t5, True)

def t6():
    body = "\n".join(f"0|/srv/data/f{i}.csv|{i}|r/r|0|0|1|{T0 + i}|{T0 + i}|{T0 + i + 1}|{T0}" for i in range(3000))
    hist = "\n".join(f"#{T0 + 2 * i}\necho {i}" for i in range(1000))
    got = build_timeline(bodyfile=body, history=hist, start=T0 + 100, end=T0 + 199)
    fs = [e for e in got if e[1] == "fs"]
    bash = [e for e in got if e[1] == "bash"]
    assert len(bash) == 50, f"history entries at T0+100..T0+198 step 2 fall in the window: 50, got {len(bash)}"
    assert len(fs) == 200, f"each file gives 'ma..' at T0+i and '..c.' at T0+i+1, 100 of each in the window; got {len(fs)}"
    assert got == sorted(got, key=lambda e: e), "the whole timeline must be sorted"
    assert got[0] == ("2026-03-05T04:31:40Z", "bash", "echo 50"), f"first event should be bash 'echo 50', got {got[0]}"
__t("Thousands of events in a window", t6, True)
