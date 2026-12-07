def t1():
    got = parse_dates(["2024-08-15", "15/08/2024", "15-08-2024", "15.08.2024", "15 Aug 2024"])
    assert got == ["2024-08-15"] * 5, f"all five are Independence Day 2024, got {got}"
__t("The same date written five ways", t1)

def t2():
    got = parse_dates(["05/08/2024", "2024-01-26", "02.10.2023"])
    assert got == ["2024-08-05", "2024-01-26", "2023-10-02"], f"05/08/2024 is 5 August (day first), got {got}"
__t("Day comes before month", t2)

def t3():
    got = parse_dates(["14 Nov 2023", "26/01/2024", "2023-12-25"])
    assert got == ["2023-11-14", "2024-01-26", "2023-12-25"], f"each value can use a different format; got {got}"
__t("Formats change from row to row", t3)

def t4():
    got = parse_dates(["", None, "  ", "tomorrow", "31/02/2024", "15 Aug"])
    assert got == [None] * 6, f"blank, missing, junk, 31 February and a date with no year should all be None, got {got}"
__t("Blanks, junk and impossible dates become None", t4, True)

def t5():
    got = parse_dates(["  2024-03-09 ", "9/3/2024", "09 mar 2024", "29.02.2024"])
    assert got == ["2024-03-09", "2024-03-09", "2024-03-09", "2024-02-29"], f"trim spaces; single-digit day and month are fine; 2024 is a leap year. Got {got}"
__t("Spaces, short numbers and leap days", t5, True)

def t6():
    import random
    from datetime import date, timedelta
    rng = random.Random(11)
    fmts = ["%Y-%m-%d", "%d/%m/%Y", "%d-%m-%Y", "%d.%m.%Y", "%d %b %Y"]
    days = [date(2020, 1, 1) + timedelta(days=rng.randrange(2000)) for _ in range(1500)]
    vals = [d.strftime(rng.choice(fmts)) for d in days]
    got = parse_dates(vals)
    want = [d.isoformat() for d in days]
    bad = [(v, g, w) for v, g, w in zip(vals, got, want) if g != w]
    assert not bad, f"{len(bad)} of 1500 dates wrong, e.g. {bad[:3]} (value, got, expected)"
__t("1,500 dates in random formats", t6, True)
