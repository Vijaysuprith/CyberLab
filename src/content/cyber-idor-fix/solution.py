NOT_FOUND = (404, {"error": "invoice not found"})


def _load_invoice(db, user, invoice_id):
    """Return the invoice only if this user may see it, else None."""
    try:
        key = int(invoice_id)
    except (TypeError, ValueError):
        return None
    inv = db["invoices"].get(key)
    if inv is None:
        return None
    if inv["owner"] == user.get("id") or user.get("role") == "accounts":
        return inv
    return None  # same answer as a missing invoice, so ids cannot be probed


def get_invoice(db, user, invoice_id):
    """GET /api/invoices/<id>. user is the session user dict or None if not logged in."""
    if user is None:
        return (401, {"error": "login required"})
    inv = _load_invoice(db, user, invoice_id)
    if inv is None:
        return NOT_FOUND
    return (200, {"id": inv["id"], "amount": inv["amount"], "item": inv["item"]})


def download_invoice(db, user, invoice_id):
    """GET /api/invoices/<id>/pdf. Returns (200, bytes) with the PDF."""
    if user is None:
        return (401, {"error": "login required"})
    inv = _load_invoice(db, user, invoice_id)
    if inv is None:
        return NOT_FOUND
    return (200, inv["pdf"])
