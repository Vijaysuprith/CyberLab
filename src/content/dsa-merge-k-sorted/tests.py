from itertools import islice as _islice


def _ts(sec):
    """Seconds after 2026-12-03T00:00:00 -> an ISO timestamp string."""
    return f"2026-12-03T{sec // 3600:02d}:{sec // 60 % 60:02d}:{sec % 60:02d}"


def _check(files, want, why):
    got = list(merge_logs(files))
    if len(want) <= 8:
        assert got == want, f"expected {want}, got {got} ({why})"
        return
    assert len(got) == len(want), f"expected {len(want)} lines, got {len(got)} ({why})"
    bad = next((i for i in range(len(want)) if got[i] != want[i]), None)
    assert bad is None, f"line {bad}: expected {want[bad]!r}, got {got[bad]!r} ({why})"


def t1():
    web1 = [f"{_ts(1)} web-1 GET /", f"{_ts(4)} web-1 GET /schedule", f"{_ts(9)} web-1 POST /register"]
    web2 = [f"{_ts(2)} web-2 GET /", f"{_ts(3)} web-2 GET /results"]
    db = [f"{_ts(5)} db slow query 812ms"]
    want = [web1[0], web2[0], web2[1], web1[1], db[0], web1[2]]
    _check([web1, web2, db], want, "three servers' logs merged by time")
__t("Three log files", t1)


def t2():
    a = [f"{_ts(7)} zeta first", f"{_ts(7)} alpha second"]
    b = [f"{_ts(7)} beta from b"]
    want = [a[0], a[1], b[0]]
    _check([a, b], want, "same timestamp: files[0] before files[1], and file order inside a file, never the message text")
__t("Equal timestamps keep file order", t2)


def t3():
    a = [f"{_ts(1)} a"]
    _check([[], a, []], a, "empty files are skipped")
    _check([], [], "no files at all")
    _check([[], []], [], "only empty files")
__t("Empty files", t3)


def t4():
    def lazy_file(name, start, step, limit):
        """A huge log that complains if it is read more than `limit` lines ahead."""
        n = 0
        while True:
            n += 1
            assert n <= limit, f"{name} was read {n} lines deep, but only about 10 lines were asked for in total: read each file lazily, one line at a time"
            yield f"{_ts(start + n * step)} {name} line {n}"
    files = [lazy_file("gate", 0, 3, 12), lazy_file("canteen", 1, 3, 12), lazy_file("library", 2, 3, 12)]
    first = list(_islice(merge_logs(files), 10))
    assert len(first) == 10, f"expected the first 10 merged lines, got {len(first)}"
    assert first[0].endswith("gate line 1") and first[1].endswith("canteen line 1") and first[3].endswith("gate line 2"), f"the first lines should rotate gate, canteen, library, got {first[:4]}"
__t("Endless files: read lazily", t4, True)


def t5():
    import random
    rng = random.Random(3)
    files = []
    for f in range(60):
        t, lines = 0, []
        for n in range(rng.randint(0, 2500)):
            t += rng.choice([0, 0, 1, 2, 5])          # lots of equal timestamps
            lines.append(f"{_ts(t)} srv-{f:02d} event {rng.randint(0, 99)}")
        files.append(lines)
    tagged = [(line[:19], fi, n, line) for fi, lines in enumerate(files) for n, line in enumerate(lines)]
    want = [x[3] for x in sorted(tagged)]
    _check(files, want, "60 servers, tens of thousands of lines")
__t("60 files, tens of thousands of lines", t5, True)


def t6():
    files = [[f"{_ts(s)} only-file {s}" for s in range(0, 40000, 2)]]
    _check(files, files[0], "a single file comes back unchanged")
    files = [[f"{_ts(9)} f{i}"] for i in range(500)]
    _check(files, [f[0] for f in files], "500 one-line files with the same timestamp keep file order")
__t("One file, and many tiny files", t6, True)
