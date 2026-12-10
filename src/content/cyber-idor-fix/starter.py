NOT_FOUND = (404, {"error": "invoice not found"})


def _load_invoice(db, user, invoice_id):
    """Look up an invoice for the logged-in user. Returns the invoice dict or None.

    invoice_id is the text from the URL, e.g. "1042" in /api/invoices/1042.
    """
    try:
        key = int(invoice_id)
    except (TypeError, ValueError):
        return None
    # TODO: this returns ANY invoice whose number you type into the URL.
    return db["invoices"].get(key)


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
