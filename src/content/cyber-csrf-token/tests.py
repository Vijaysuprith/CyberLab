import re as _re

def __sess(user="asha", balance=500):
    return {"user": user, "balance": balance}

def __token(html):
    m = _re.search(r'name="csrf_token" value="([^"]*)"', html)
    assert m, f'the form needs <input type="hidden" name="csrf_token" value="...">, got:\n{html}'
    return m.group(1)

def t1():
    s = __sess()
    tok = __token(render_form(s))
    got = handle_transfer(s, "POST", {"to": "ravi", "amount": "120", "csrf_token": tok})
    assert got == (200, "sent 120 to ravi"), f"a real form submission must still work, got {got}"
    assert s["balance"] == 380, f"balance should drop to 380, it is {s['balance']}"
__t("The real form still sends money", t1)

def t2():
    s = __sess()
    render_form(s)
    got = handle_transfer(s, "POST", {"to": "attacker", "amount": "500"})
    assert got[0] == 403, f"a forged POST with no token (what evil.example's auto-submitting form sends) must get 403, got {got}"
    assert s["balance"] == 500, "the forged request must not move any money"
__t("A forged POST without a token is refused", t2)

def t3():
    s = __sess()
    render_form(s)
    got = handle_transfer(s, "POST", {"to": "attacker", "amount": "50", "csrf_token": "guess123"})
    assert got[0] == 403 and s["balance"] == 500, f"a wrong token must get 403 and move nothing, got {got}"
__t("A wrong token is refused", t3)

def t4():
    victim, attacker = __sess("asha"), __sess("mallory")
    render_form(victim)
    stolen = __token(render_form(attacker))
    got = handle_transfer(victim, "POST", {"to": "mallory", "amount": "100", "csrf_token": stolen})
    assert got[0] == 403 and victim["balance"] == 500, (
        f"the attacker's own valid token must not work in the victim's session (tokens are per session), got {got}")
__t("A token from another session is refused", t4, True)

def t5():
    s = __sess()
    got = handle_transfer(s, "POST", {"to": "attacker", "amount": "10", "csrf_token": ""})
    assert got[0] == 403 and s["balance"] == 500, (
        f"the session never got a token yet; an empty token must not match 'nothing', got {got}")
    got = handle_transfer(s, "POST", {"to": "attacker", "amount": "10", "csrf_token": None})
    assert got[0] == 403, f"a missing/None token must get 403, got {got}"
__t("Empty token before any form was shown is refused", t5, True)

def t6():
    a, b = __sess(), __sess()
    ta, tb = __token(render_form(a)), __token(render_form(b))
    assert ta != tb, "two sessions got the same token; tokens must be random per session"
    assert len(ta) >= 32, f"use a long random token (secrets.token_urlsafe(32) gives 43 chars), got {len(ta)} chars"
    assert __token(render_form(a)) == ta, "showing the form again in the same session should reuse the session's token"
__t("Tokens are long, random and stable per session", t6, True)

def t7():
    s = __sess()
    tok = __token(render_form(s))
    assert handle_transfer(s, "GET", {"to": "x", "amount": "1", "csrf_token": tok})[0] == 405, "GET must never move money"
    assert handle_transfer({}, "POST", {"to": "x", "amount": "1", "csrf_token": tok})[0] == 401, "no login, no transfer"
    assert handle_transfer(s, "POST", {"to": "ravi", "amount": "9999", "csrf_token": tok})[0] == 400, "over-balance is 400"
__t("Login, method and amount checks still work", t7, True)

def t8():
    assert "compare_digest" in __src, "compare tokens with hmac.compare_digest so timing does not leak how many characters matched"
    assert "secrets." in __src, "generate tokens with the secrets module, not random"
__t("Uses secrets and a constant-time compare", t8, True)
