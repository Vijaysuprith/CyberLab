import html


def render_search(query):
    """Return the search results header for the college notes portal."""
    shown = html.escape(query, quote=True)
    return (
        f"<p>Results for: {shown}</p>\n"
        f'<input type="text" name="q" value="{shown}">'
    )
