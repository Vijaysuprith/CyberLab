import sqlite3


def find_user(conn, username):
    """Return (id, username, email) for this exact username, or None."""
    query = f"SELECT id, username, email FROM users WHERE username = '{username}'"
    return conn.execute(query).fetchone()


def search_users(conn, prefix):
    """Return [(id, username), ...] whose username starts with prefix, ordered by id."""
    query = "SELECT id, username FROM users WHERE username LIKE '" + prefix + "%' ORDER BY id"
    return conn.execute(query).fetchall()
