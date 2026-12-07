def render_search(query):
    """Return the search results header for the college notes portal.

    The page shows the query twice: once as text and once inside the
    search box so the student can edit it. Both places must be safe.
    """
    # TODO: someone added a quick fix for <script>, but it is not enough.
    shown = query.replace("<", "&lt;").replace(">", "&gt;")
    return (
        f"<p>Results for: {shown}</p>\n"
        f'<input type="text" name="q" value="{shown}">'
    )
