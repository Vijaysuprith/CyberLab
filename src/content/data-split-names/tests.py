import pandas as _pd

def __cols(out, *names):
    return [list(out[n].tolist()) for n in names]

def t1():
    df = _pd.DataFrame({"roll_no": ["21CS01", "21CS02"], "full_name": ["Asha Rao", "Kiran Kumar Reddy"]})
    out = split_names(df)
    first, middle, last = __cols(out, "first", "middle", "last")
    assert first == ["Asha", "Kiran"], f"first should be the first word; got {first}"
    assert last == ["Rao", "Reddy"], f"last should be the last word; got {last}"
    assert middle == ["", "Kumar"], f"middle is everything between first and last; got {middle}"
__t("Two and three part names", t1)

def t2():
    df = _pd.DataFrame({"full_name": ["  Rahul   Dev  Sharma ", "Meera\tNair"]})
    out = split_names(df)
    assert out["full_name"].tolist() == ["Rahul Dev Sharma", "Meera Nair"], \
        f"full_name should be trimmed with single spaces; got {out['full_name'].tolist()}"
    got = list(zip(out["first"].tolist(), out["middle"].tolist(), out["last"].tolist()))
    assert got == [("Rahul", "Dev", "Sharma"), ("Meera", "", "Nair")], \
        f"runs of spaces or tabs are one separator, not empty words; got {got}"
__t("Extra spaces between and around words", t2)

def t3():
    df = _pd.DataFrame({"full_name": ["Priya", "Sanjay Gupta"]})
    out = split_names(df)
    got = list(zip(out["first"].tolist(), out["middle"].tolist(), out["last"].tolist()))
    assert got[0] == ("Priya", "", ""), f"a one-word name is a first name with empty middle and last; got {got[0]}"
__t("A one-word name", t3)

def t4():
    df = _pd.DataFrame({"full_name": ["K. S. Ravi Kumar", None, "   ", "A P J Abdul Kalam"]})
    out = split_names(df)
    got = list(zip(out["full_name"].tolist(), out["first"].tolist(), out["middle"].tolist(), out["last"].tolist()))
    want = [("K. S. Ravi Kumar", "K.", "S. Ravi", "Kumar"), ("", "", "", ""), ("", "", "", ""),
            ("A P J Abdul Kalam", "A", "P J Abdul", "Kalam")]
    assert got == want, f"initials are words like any other; missing or blank names give empty strings; got {got}"
__t("Initials, missing and blank names", t4, True)

def t5():
    df = _pd.DataFrame({"roll_no": ["21ME09", "21ME10"], "full_name": [" Anil  Kumble", "Sachin Ramesh Tendulkar"]},
                       index=[7, 3])
    before = df.copy()
    out = split_names(df)
    assert df.equals(before), "do not modify the DataFrame you are given; work on a copy"
    assert list(out.columns) == ["roll_no", "full_name", "first", "middle", "last"], \
        f"keep the original columns in order and add first, middle, last at the end; got {list(out.columns)}"
    assert list(out.index) == [7, 3], f"keep the original index; got {list(out.index)}"
__t("Keeps columns and index, leaves the input alone", t5, True)

def t6():
    import random
    rng = random.Random(11)
    words = ["Asha", "Ravi", "Kumar", "Devi", "Singh", "Rao", "Iyer", "Nair", "K.", "S.", "Mohan", "Lakshmi"]
    names, want = [], []
    for _ in range(5000):
        k = rng.randint(1, 5)
        w = [rng.choice(words) for _ in range(k)]
        names.append(" " * rng.randint(0, 2) + (" " * rng.randint(1, 3)).join(w) + " " * rng.randint(0, 2))
        want.append((w[0], " ".join(w[1:-1]), w[-1] if k > 1 else ""))
    out = split_names(_pd.DataFrame({"full_name": names}))
    got = list(zip(out["first"].tolist(), out["middle"].tolist(), out["last"].tolist()))
    wrong = [i for i in range(len(want)) if got[i] != want[i]]
    assert not wrong, f"{len(wrong)} of 5000 names split wrongly, e.g. {names[wrong[0]]!r} -> {got[wrong[0]]}, expected {want[wrong[0]]}"
__t("5,000 generated names", t6, True)
