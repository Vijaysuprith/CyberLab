import hmac
import secrets


def render_form(session):
    """Return the transfer form with a hidden per-session CSRF token."""
    if "csrf" not in session:
        session["csrf"] = secrets.token_urlsafe(32)
    return (
        '<form method="POST" action="/transfer">\n'
        f'  <input type="hidden" name="csrf_token" value="{session["csrf"]}">\n'
        '  <input name="to"> <input name="amount">\n'
        '  <button>Send</button>\n'
        '</form>'
    )


def handle_transfer(session, method, form):
    """Handle a request to /transfer. Return (status_code, message)."""
    if not session.get("user"):
        return (401, "login required")
    if method != "POST":
        return (405, "use POST")
    expected = session.get("csrf")
    sent = form.get("csrf_token")
    if not expected or not isinstance(sent, str) or not hmac.compare_digest(sent.encode(), expected.encode()):
        return (403, "bad csrf token")
    try:
        amount = int(form.get("amount", ""))
    except ValueError:
        return (400, "bad amount")
    if amount <= 0 or amount > session["balance"] or not form.get("to"):
        return (400, "bad amount")
    session["balance"] -= amount
    return (200, f"sent {amount} to {form['to']}")
