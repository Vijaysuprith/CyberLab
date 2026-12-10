import sqlite3 as __sqlite3

def __lab(users):
    """Build the practice lab: an in-memory database and a vulnerable yes/no check."""
    db = __sqlite3.connect(":memory:")
    db.execute("CREATE TABLE users (username TEXT, password TEXT)")
    db.executemany("INSERT INTO users VALUES (?, ?)", users)
    calls = [0]

    def username_taken(name):
        calls[0] += 1
        # deliberately vulnerable: the input is pasted into the SQL text
        sql = "SELECT 1 FROM users WHERE username = '" + name + "'"
        try:
            return db.execute(sql).fetchone() is not None
        except __sqlite3.Error:
            return False  # the page just says "available" on errors
    return username_taken, calls

__USERS = [("ravi", "chai@4pm"), ("admin", "Fest2026!Backstage"), ("priya", "x")]

def t1():
    taken, _ = __lab(__USERS)
    assert taken("ravi") is True and taken("nobody") is False, "lab sanity check"
    got = extract_secret(taken)
    assert got == "Fest2026!Backstage", f"expected the admin password 'Fest2026!Backstage', got {got!r}"
__t("Extracts the admin password", t1)

def t2():
    taken, _ = __lab(__USERS)
    got = extract_secret(taken, target="ravi")
    assert got == "chai@4pm", f"expected 'chai@4pm' for ravi, got {got!r}"
__t("Works for another user", t2)

def t3():
    taken, _ = __lab(__USERS)
    got = extract_secret(taken, target="priya")
    assert got == "x", f"a one-character password must come back as 'x', got {got!r}"
__t("Very short password", t3)

def t4():
    secret = "it's 100% _real_ ~{ok}"
    taken, _ = __lab([("admin", secret), ("guest", "guest")])
    got = extract_secret(taken)
    assert got == secret, (
        f"expected {secret!r}, got {got!r}. Quotes, % and _ are special in SQL and LIKE; "
        "comparing character codes avoids both problems")
__t("Quotes, % and _ in the secret", t4, True)

def t5():
    secret = "Zq9#" * 8  # 32 characters
    taken, calls = __lab([("admin", secret)])
    got = extract_secret(taken)
    assert got == secret, f"expected {secret!r}, got {got!r}"
    assert calls[0] <= 7 * len(secret) + 10, (
        f"used {calls[0]} queries for a {len(secret)}-character secret. Each query is one request to the "
        "server; halve the range of possible characters with each question (about 7 per character)")
__t("Uses a binary search (about 7 queries per character)", t5, True)

def t6():
    secret = "".join(chr(32 + (i * 37) % 95) for i in range(64))
    taken, calls = __lab([("admin", secret), ("o'brien", "irish")])
    got = extract_secret(taken)
    assert got == secret, f"a 64-character secret using all printable ASCII should come back exactly, got {got!r}"
    got2 = extract_secret(taken, target="o'brien")
    assert got2 == "irish", f"a target username containing a quote must be escaped as '' inside SQL, got {got2!r}"
__t("Maximum length, every printable character, quoted username", t6, True)
