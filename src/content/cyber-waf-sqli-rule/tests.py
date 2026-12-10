_BENIGN = [
    "Ananya O'Brien", "D'Souza", "rock & roll night", "Select a course", "union bank of india",
    "C# and .NET workshop", "100% attendance", "Q&A: what is 2+2?", "fest-2026_final.pdf",
    "it's 5 or 6 people", "a=b in maths", "Room 12; Block C", "SELECT committee meeting at 5",
    "drop by the stall", "Love it -- great fest", "#hackathon #mlsc",
]

def _miss(values):
    return [v for v in values if not looks_like_sqli(v)]

def _false(values):
    return [v for v in values if looks_like_sqli(v)]

def t1():
    attacks = ["' or 1=1 --", "admin'--", "' UNION SELECT username, password FROM users--", "1; DROP TABLE students"]
    assert _miss(attacks) == [], f"these textbook payloads were not caught: {_miss(attacks)}"
__t("Catches textbook payloads", t1)

def t2():
    assert _false(_BENIGN) == [], f"normal form input was blocked (false positives): {_false(_BENIGN)}"
__t("Lets normal input through", t2)

def t3():
    attacks = ["' Or 'a'='a", "' oR 1=1#", "x' AND 2>1 --", "1' UnIoN/**/SeLeCt null,version()--",
               "-1 union/**/all/**/select 1,2,3", "') or ('1'='1"]
    assert _miss(attacks) == [], f"case changes and /**/ comments slipped through: {_miss(attacks)}"
__t("Case changes and inline comments", t3)

def t4():
    attacks = ["%27%20OR%201%3D1--", "%2527%2520union%2520select%25201--", "1+union+select+password+from+users",
               "%27%09or%09%271%27%3D%271"]
    assert _miss(attacks) == [], (
        f"URL-encoded (even double-encoded) payloads slipped through: {_miss(attacks)}. Decode before matching.")
__t("URL-encoded and double-encoded payloads", t4, True)

def t5():
    attacks = ["1 and sleep(5)", "1' AND BENCHMARK(5000000,MD5(1))--", "1'; WAITFOR DELAY '0:0:5'--",
               "x'; SELECT pg_sleep(5)--", "5 or 1=1", "1;delete from users", "a'; update marks set score=100 --"]
    assert _miss(attacks) == [], f"time-based, numeric and stacked payloads slipped through: {_miss(attacks)}"
__t("Time-based, numeric and stacked queries", t5, True)

def t6():
    assert looks_like_sqli("") is False, "empty input is fine"
    big = "Notes on DBMS normalisation and indexing. " * 2000
    assert looks_like_sqli(big) is False, "a long normal essay must pass"
    assert looks_like_sqli(big + "' or 1=1 --") is True, "an attack at the end of a long value must be caught"
__t("Empty and very long values", t6, True)
