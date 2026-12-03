import sqlite3


def find_user(conn, username):
    query = "SELECT id, username, email FROM users WHERE username = ?"
    return conn.execute(query, (username,)).fetchone()


def search_users(conn, prefix):
    query = "SELECT id, username FROM users WHERE username LIKE ? || '%' ORDER BY id"
    return conn.execute(query, (prefix,)).fetchall()
