def __fresh():
    return Profile(42, "Ananya", "ananya@college.example")

def __snapshot(p):
    return dict(vars(p))

def t1():
    p = __fresh()
    ignored = update_profile(p, {"name": "Ananya R", "bio": "Robotics club", "city": "Pune", "phone": "98xxxxxx01"})
    assert (p.name, p.bio, p.city, p.phone) == ("Ananya R", "Robotics club", "Pune", "98xxxxxx01"), (
        "the four editable fields must still be saved")
    assert ignored == [], f"nothing should be ignored in a normal edit, got {ignored}"
__t("A normal profile edit still works", t1)

def t2():
    p = __fresh()
    ignored = update_profile(p, {"bio": "hi", "role": "admin", "is_admin": True})
    assert p.role == "student" and p.is_admin is False, (
        f"a student promoted themselves (role={p.role!r}, is_admin={p.is_admin!r}). Only allow-listed fields may be set")
    assert p.bio == "hi", "the allowed field in the same request must still be saved"
    assert ignored == ["is_admin", "role"], f"return the ignored field names, sorted. got {ignored}"
__t("role and is_admin cannot be set", t2)

def t3():
    p = __fresh()
    update_profile(p, {"wallet_balance": 99999, "email_verified": True, "user_id": 1})
    assert p.wallet_balance == 0, "the wallet balance was changed from a profile form"
    assert p.email_verified is False, "email_verified must only change after the email link is clicked"
    assert p.user_id == 42, "changing user_id would let one account take over another's records"
__t("Balance, verification flag and id are protected", t3)

def t4():
    p = __fresh()
    before = __snapshot(p)
    ignored = update_profile(p, {"Role": "admin", "is_admin ": True, "NAME": "x", "email": "attacker@evil.example"})
    assert __snapshot(p) == before, (
        "field names must match the allow-list exactly; near-misses and email (needs re-verification) are ignored")
    assert ignored == ["NAME", "Role", "email", "is_admin "], f"got {ignored}"
__t("Look-alike field names are ignored", t4, True)

def t5():
    p = __fresh()
    before = __snapshot(p)
    update_profile(p, {"__class__": int, "__dict__": {}, "allow": 1, "debug": True})
    after = __snapshot(p)
    assert type(p) is Profile, "the request replaced the object's class"
    assert after == before, f"unknown fields must not add new attributes either: added {set(after) - set(before)}"
__t("Dunder and unknown keys cannot touch the object", t5, True)

def t6():
    p = __fresh()
    assert update_profile(p, {}) == [], "an empty form changes nothing and ignores nothing"
    form = {f"junk{i}": i for i in range(5000)}
    form["city"] = "Mysuru"
    ignored = update_profile(p, form)
    assert p.city == "Mysuru" and len(ignored) == 5000 and not hasattr(p, "junk1"), "a large hostile form must be filtered"
__t("Empty and very large forms", t6, True)
