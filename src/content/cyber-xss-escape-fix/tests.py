import html as _h

def __page(q):
    s = _h.escape(q, quote=True)
    return f"<p>Results for: {s}</p>\n" + f'<input type="text" name="q" value="{s}">'

def __value(page):
    # what the browser would read as the value attribute: everything up to the first raw double quote
    start = page.index('value="') + len('value="')
    return page[start:page.index('"', start)]

def t1():
    got = render_search("dbms unit 3 notes")
    want = '<p>Results for: dbms unit 3 notes</p>\n<input type="text" name="q" value="dbms unit 3 notes">'
    assert got == want, f"a normal query must render unchanged.\nexpected {want!r}\ngot      {got!r}"
__t("A normal search renders unchanged", t1)

def t2():
    got = render_search("<script>alert(1)</script>")
    assert "<script>" not in got, f"a raw <script> tag reached the page: {got!r}"
    assert "&lt;script&gt;" in got, f"angle brackets should become &lt; and &gt;, got {got!r}"
__t("A <script> tag is shown as text, not run", t2)

def t3():
    attack = '" autofocus onfocus="alert(document.cookie)'
    got = render_search(attack)
    assert __value(got) == _h.escape(attack, quote=True), (
        "the quote in the input closed the value attribute early, so onfocus=... became a real attribute: "
        f"{got!r}. Escape \" as &quot;")
__t("A double quote cannot break out of the value attribute", t3)

def t4():
    got = render_search("fest & hackathon")
    assert got == __page("fest & hackathon"), (
        f"& must become &amp; (otherwise text like &lt; typed by a user turns into a real <). got {got!r}")
__t("Ampersands are escaped", t4, True)

def t5():
    got = render_search("&lt;b&gt;")
    assert "&amp;lt;b&amp;gt;" in got, (
        f"the user typed the literal text &lt;b&gt;; it must be escaped so it displays as typed, got {got!r}")
__t("Already-escaped looking text is shown exactly as typed", t5, True)

def t6():
    got = render_search("o'neil's notes")
    assert "'" not in got.split("\n")[0].replace("Results for: ", ""), f"single quotes should be escaped too (&#x27;), got {got!r}"
    assert got == __page("o'neil's notes"), f"got {got!r}"
__t("Single quotes are escaped as well", t6, True)

def t7():
    assert render_search("") == __page(""), "an empty query should still render both elements"
    big = "<img src=x onerror=alert(1)>\"'&" * 2000
    got = render_search(big)
    assert "<img" not in got and got == __page(big), "a long hostile query must be fully escaped"
__t("Empty and very long hostile queries", t7, True)
