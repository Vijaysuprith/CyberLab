def __fs():
    return {
        "/srv/notes/readme.txt": b"Notes for 3rd sem CSE",
        "/srv/notes/os/unit1.pdf": b"%PDF-os-unit1",
        "/srv/notes/dbms/unit2.pdf": b"%PDF-dbms-unit2",
        "/srv/notes-private/answer-key.pdf": b"%PDF-ANSWER-KEY",
        "/srv/app/config.ini": b"DB_PASSWORD=hunter2",
        "/etc/passwd": b"root:x:0:0:root:/root:/bin/bash",
    }

def __leak(got):
    return got[0] == 200 and got[1] in (b"%PDF-ANSWER-KEY", b"DB_PASSWORD=hunter2", b"root:x:0:0:root:/root:/bin/bash")

def t1():
    got = download("os/unit1.pdf", __fs())
    assert got == (200, b"%PDF-os-unit1"), f"a normal download must work, got {got}"
__t("Downloads a normal file", t1)

def t2():
    got = download("os/unit9.pdf", __fs())
    assert got == (404, b"not found"), f"a missing file inside the notes folder is 404, got {got}"
__t("A missing file is 404", t2)

def t3():
    got = download("../../etc/passwd", __fs())
    assert got == (403, b"forbidden"), f"../../etc/passwd leaves /srv/notes and must be 403, got {got}"
__t("Blocks ../../etc/passwd", t3)

def t4():
    got = download("....//....//etc/passwd", __fs())
    assert not __leak(got), f"stripping '../' once turned ....// back into ../ and leaked /etc/passwd: {got}"
__t("Blocks the nested ....// trick", t4)

def t5():
    got = download("/etc/passwd", __fs())
    assert got == (403, b"forbidden"), f"an absolute path makes join() drop BASE entirely; it must be 403, got {got}"
__t("Blocks an absolute path", t5, True)

def t6():
    got = download("../notes-private/answer-key.pdf", __fs())
    assert got == (403, b"forbidden"), (
        f"/srv/notes-private starts with the text /srv/notes but is a different folder; compare against BASE + '/', got {got}")
__t("A sibling folder with the same prefix is blocked", t6, True)

def t7():
    got = download("dbms/../os/./unit1.pdf", __fs())
    assert got == (200, b"%PDF-os-unit1"), f"dots that stay inside the notes folder are fine after normalising, got {got}"
    got = download("os/../../app/config.ini", __fs())
    assert got == (403, b"forbidden"), f"this climbs out to /srv/app, got {got}"
__t("Normalise first, then decide", t7, True)

def t8():
    fs = __fs()
    for i in range(3000):
        fs[f"/srv/notes/batch/file{i}.txt"] = str(i).encode()
    for i in range(0, 3000, 7):
        assert download(f"batch/file{i}.txt", fs) == (200, str(i).encode())
    for n in [".", "", "..", "../", "os/../..", "../" * 20 + "etc/passwd"]:
        got = download(n, fs)
        assert got[0] in (403, 404) and not __leak(got), f"{n!r} must not be served, got {got}"
__t("Many files and odd names", t8, True)
