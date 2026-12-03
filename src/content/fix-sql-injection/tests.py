import sqlite3 as _sq

def __db():
    c = _sq.connect(":memory:")
    c.execute("CREATE TABLE users (id INTEGER PRIMARY KEY, username TEXT, email TEXT, is_admin INTEGER)")
    c.executemany("INSERT INTO users (username, email, is_admin) VALUES (?, ?, ?)", [
        ("admin", "admin@lab.local", 1),
        ("vijay", "vijay@lab.local", 0),
        ("vidya", "vidya@lab.local", 0),
        ("o'brien", "ob@lab.local", 0),
    ])
    return c

def t1():
    got = find_user(__db(), "vijay")
    assert got == (2, "vijay", "vijay@lab.local"), f"got {got}"
__t("Finds a normal user", t1)

def t2():
    got = find_user(__db(), "' OR '1'='1")
    assert got is None, f"the injection still returned a row: {got}"
__t("Blocks ' OR '1'='1", t2)

def t3():
    got = find_user(__db(), "admin' --")
    assert got is None, f"the comment trick returned {got}"
__t("Blocks the comment trick admin' --", t3, True)

def t4():
    got = find_user(__db(), "o'brien")
    assert got == (4, "o'brien", "ob@lab.local"), f"names with an apostrophe must work, got {got}"
__t("Handles a real apostrophe in a name", t4, True)

def t5():
    got = search_users(__db(), "vi")
    assert got == [(2, "vijay"), (3, "vidya")], f"got {got}"
__t("Prefix search still works", t5, True)

def t6():
    got = search_users(__db(), "' UNION SELECT id, email FROM users --")
    assert got == [], f"UNION injection leaked rows: {got}"
__t("Blocks a UNION injection in search", t6, True)

def t7():
    assert __src.count("?") >= 2, "pass values as parameters with ? placeholders"
    assert "f\"SELECT" not in __src and "f'SELECT" not in __src, "do not build SQL with f-strings"
__t("Uses ? placeholders, no string-built SQL", t7, True)
