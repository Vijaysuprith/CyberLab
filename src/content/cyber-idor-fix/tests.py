def _db():
    inv = {}
    owners = ["s101", "s102", "s103"]
    for n in range(1040, 1052):
        owner = owners[n % 3]
        inv[n] = {"id": n, "owner": owner, "amount": 450 + n % 7 * 50, "item": f"Fest pass #{n}",
                  "pdf": f"%PDF invoice {n} for {owner}".encode()}
    return {"invoices": inv}

_ASHA = {"id": "s101", "role": "student"}    # owns 1041, 1044, 1047, 1050
_RAVI = {"id": "s102", "role": "student"}    # owns 1042, 1045, 1048, 1051
_ACCT = {"id": "a7", "role": "accounts"}

def _mine(db, user):
    return sorted(k for k, v in db["invoices"].items() if v["owner"] == user["id"])

def t1():
    db = _db()
    k = _mine(db, _ASHA)[0]
    code, body = get_invoice(db, _ASHA, str(k))
    assert code == 200 and body["id"] == k, f"Asha must see her own invoice {k}, got {(code, body)}"
    code, pdf = download_invoice(db, _ASHA, str(k))
    assert code == 200 and pdf == db["invoices"][k]["pdf"], f"Asha must download her own PDF, got {code}"
__t("Owners can read and download their own invoices", t1)

def t2():
    db = _db()
    other = _mine(db, _RAVI)[0]
    got = get_invoice(db, _ASHA, str(other))
    assert got == (404, {"error": "invoice not found"}), (
        f"invoice {other} belongs to Ravi; Asha changing the number in the URL must not see it. "
        f"Return the same 404 as a missing invoice. Got {got}")
__t("Changing the id in the URL does not show someone else's invoice", t2)

def t3():
    db = _db()
    other = _mine(db, _RAVI)[1]
    got = download_invoice(db, _ASHA, str(other))
    assert got == (404, {"error": "invoice not found"}), (
        f"the PDF endpoint leaks too: Asha downloaded Ravi's invoice {other}. Put the owner check where "
        f"both endpoints load the invoice. Got {got[0]}")
__t("The PDF download endpoint is protected too", t3)

def t4():
    db = _db()
    missing = get_invoice(db, _ASHA, "9999")
    other = get_invoice(db, _ASHA, str(_mine(db, _RAVI)[0]))
    assert missing == other, (
        f"a missing invoice and someone else's invoice must look identical ({missing} vs {other}), "
        "otherwise an attacker can map which invoice numbers exist")
__t("Other people's invoices look exactly like missing ones", t4, True)

def t5():
    db = _db()
    for k in db["invoices"]:
        code, body = get_invoice(db, _ACCT, str(k))
        assert code == 200 and body["id"] == k, f"the accounts office may read every invoice, failed on {k}: {code}"
    assert get_invoice(db, None, "1040") == (401, {"error": "login required"}), "not logged in is still 401"
__t("Accounts staff see everything; logged-out users get 401", t5, True)

def t6():
    db = _db()
    seen = 0
    for k in range(1000, 1100):
        for path in (get_invoice, download_invoice):
            code, _ = path(db, _RAVI, str(k))
            if code == 200:
                assert db["invoices"][k]["owner"] == "s102", f"Ravi enumerated invoice {k} via {path.__name__}"
                seen += 1
    assert seen == 2 * len(_mine(db, _RAVI)), f"Ravi should get exactly his own invoices, got {seen // 2}"
    for bad in ("abc", "", None, "1e3", "-1"):
        code, _ = get_invoice(db, _RAVI, bad)
        assert code == 404, f"id {bad!r} should be 404, got {code}"
__t("Enumerating 100 ids returns only your own", t6, True)
