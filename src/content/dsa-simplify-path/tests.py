def _check(path, want):
    got = simplify_path(path)
    assert got == want, f"simplify_path({path!r}): expected {want!r}, got {got!r}"

def t1():
    _check("/home/", "/home")
    _check("/home//priya/./notes", "/home/priya/notes")
__t("Trailing slash, double slash and '.'", t1)

def t2():
    _check("/home/priya/../rahul/docs", "/home/rahul/docs")
    _check("/a/./b/../../c/", "/c")
__t("'..' goes up one folder", t2)

def t3():
    _check("/../", "/")
    _check("/var/www/../../../../etc/passwd", "/etc/passwd")
__t("You cannot go above the root", t3)

def t4():
    _check("/home/.../files", "/home/.../files")
    _check("/..hidden/.a/b..", "/..hidden/.a/b..")
__t("'...' and names with dots are ordinary folders", t4, True)

def t5():
    _check("/", "/")
    _check("//////", "/")
    _check("/./././.", "/")
    _check("/a/..", "/")
__t("Paths that simplify to the root", t5, True)

def t6():
    depth = 50_000
    path = "/" + "/".join(f"d{i}" for i in range(depth)) + "/.." * (depth - 1) + "/./x"
    _check(path, "/d0/x")
__t("50,000 folders deep and back", t6, True)
