import hmac
import secrets


def render_form(session):
    """Return the HTML for the 'send money to a friend' form of the hostel mess wallet.

    session is a dict kept on the server for one logged-in browser,
    e.g. {"user": "asha", "balance": 500}.
    """
    # TODO: the form needs a hidden csrf_token field tied to this session
    return (
        '<form method="POST" action="/transfer">\n'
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
    # TODO: any site the student visits can make the browser POST here
    try:
        amount = int(form.get("amount", ""))
    except ValueError:
        return (400, "bad amount")
    if amount <= 0 or amount > session["balance"] or not form.get("to"):
        return (400, "bad amount")
    session["balance"] -= amount
    return (200, f"sent {amount} to {form['to']}")
