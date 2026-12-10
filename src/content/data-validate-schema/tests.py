SCHEMA = {
    "roll_no": {"type": "str", "required": True, "pattern": r"\d{2}[A-Z]{2}\d{3}"},
    "branch": {"type": "str", "required": True, "allowed": ["CSE", "ECE", "ME", "CIVIL"]},
    "cgpa": {"type": "float", "required": True, "min": 0, "max": 10},
    "backlogs": {"type": "int", "min": 0},
    "dob": {"type": "date"},
}

CLEAN = """roll_no,name,branch,cgpa,backlogs,dob
21CS045,Asha R,CSE,8.7,0,2003-04-12
21EC012,Kiran,ECE,7.25,1,2002-11-30
21ME077,Priya,ME,6.9,,2003-01-05
"""

def t1():
    got = validate_csv(CLEAN, SCHEMA)
    assert got == [], f"every row follows the schema (backlogs may be empty: it is not required), expected [], got {got}"
__t("A clean file has no errors", t1)

def t2():
    text = """roll_no,name,branch,cgpa,backlogs,dob
21CS045,Asha R,CSE,,0,2003-04-12
,Kiran,ECE,7.25,1,2002-11-30
"""
    got = validate_csv(text, SCHEMA)
    want = [(2, "cgpa", "missing"), (3, "roll_no", "missing")]
    assert got == want, f"empty required cells are 'missing'; the header is row 1. Expected {want}, got {got}"
__t("Required cells that are empty", t2)

def t3():
    text = """roll_no,name,branch,cgpa,backlogs,dob
21CS045,Asha R,CSE,eight,0,2003-04-12
21EC012,Kiran,ECE,7.25,1.5,2002-11-30
21ME077,Priya,ME,nan,2,2003-02-30
21CV003,Ravi,CIVIL,inf,two,12/05/2003
"""
    got = validate_csv(text, SCHEMA)
    want = [(2, "cgpa", "type"), (3, "backlogs", "type"), (4, "cgpa", "type"), (4, "dob", "type"),
            (5, "backlogs", "type"), (5, "cgpa", "type"), (5, "dob", "type")]
    assert got == want, (
        "'eight', 'nan' and 'inf' are not usable CGPAs (float() accepts nan and inf, so check math.isfinite); "
        "'1.5' and 'two' are not ints; 2003-02-30 does not exist and 12/05/2003 is not YYYY-MM-DD. "
        f"Expected {want}, got {got}")
__t("Type errors, including nan, 1.5 and 30 February", t3)

def t4():
    text = """roll_no,name,branch,cgpa,backlogs,dob
21CS045,Asha R,CSE,10.5,0,2003-04-12
21EC012,Kiran,EEE,7.25,-1,2002-11-30
21me077,Priya,ME,6.9,0,2003-01-05
21CS0451,Ravi,cse,9,0,2003-03-03
"""
    got = validate_csv(text, SCHEMA)
    want = [(2, "cgpa", "range"), (3, "backlogs", "range"), (3, "branch", "allowed"),
            (4, "roll_no", "pattern"), (5, "branch", "allowed"), (5, "roll_no", "pattern")]
    assert got == want, (
        "10.5 > max 10 and -1 < min 0 are 'range'; EEE and lower-case cse are not in allowed; "
        "21me077 and 21CS0451 do not fully match the pattern (use re.fullmatch, not re.match). "
        f"Expected {want}, got {got}")
__t("Range, allowed values and full-match patterns", t4)

def t5():
    text = """branch,roll_no,cgpa,remarks
CSE,21CS045,8.1,ok
"""
    try:
        validate_csv(text, SCHEMA)
    except ValueError:
        pass
    else:
        raise AssertionError("the header has no backlogs or dob column: raise ValueError instead of reporting every row")
    small = {"roll_no": {"required": True}, "cgpa": {"type": "float", "max": 10}}
    got = validate_csv(text, small)
    assert got == [], f"column order does not matter and extra columns are ignored; expected [], got {got}"
__t("Missing columns raise; order and extra columns do not matter", t5, True)

def t6():
    text = 'roll_no,name,branch,cgpa,backlogs,dob\n 21CS045 ,"Rao, Asha",CSE, 8.7 ,+0, 2003-04-12\n21EC012,Kiran,ECE,1e1,007,2004-02-29\n21ME077,Priya,ME,6.9,3\n'
    got = validate_csv(text, SCHEMA)
    assert got == [], (
        "spaces around values are stripped, a quoted comma stays in one field, '1e1' is the float 10.0 (allowed: max is "
        "inclusive), '+0' and '007' are ints, 2004-02-29 is a real leap day, and a short row's missing dob is just empty. "
        f"Expected [], got {got}")
__t("Spaces, quotes, leap days and short rows", t6, True)

def t7():
    rows = ["roll_no,name,branch,cgpa,backlogs,dob"]
    want = []
    for i in range(3000):
        cg = "11" if i % 97 == 0 else f"{(i % 90) / 10 + 1:.1f}"
        rows.append(f"21CS{i % 1000:03d},S{i},CSE,{cg},{i % 4},2003-01-{i % 28 + 1:02d}")
        if i % 97 == 0:
            want.append((i + 2, "cgpa", "range"))
    got = validate_csv("\n".join(rows) + "\n", SCHEMA)
    assert got == want, f"3,000 rows with a bad CGPA every 97th row: expected {len(want)} errors, got {len(got)}"
__t("3,000 rows", t7, True)
