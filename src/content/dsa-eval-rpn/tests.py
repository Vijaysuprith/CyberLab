class _Counted(list):
    """A list that counts how many tokens your code reads and stops past a budget."""
    reads = 0
    budget = None
    def _read(self, k):
        _Counted.reads += k
        if _Counted.budget is not None and _Counted.reads > _Counted.budget:
            b = _Counted.budget
            _Counted.budget = None
            raise AssertionError(f"stopped after reading more than {b:,} tokens from a list of {len(self):,}: "
                                 "rescanning the expression after every operator is O(n^2). One pass with a stack is enough.")
    def __getitem__(self, i):
        if isinstance(i, slice):
            r = super().__getitem__(i)
            self._read(len(r))
            return r
        self._read(1)
        return super().__getitem__(i)
    def __iter__(self):
        self._read(len(self))
        return super().__iter__()
    def __contains__(self, x):
        self._read(len(self))
        return super().__contains__(x)
    def index(self, *a):
        self._read(len(self))
        return super().index(*a)

def _bad(tokens):
    try:
        got = eval_rpn(tokens)
    except ValueError:
        return
    except Exception as e:
        raise AssertionError(f"{tokens} is malformed: raise ValueError, not {type(e).__name__}")
    raise AssertionError(f"{tokens} is malformed: raise ValueError, but got the answer {got!r}")

def t1():
    got = eval_rpn(["2", "1", "+", "3", "*"])
    assert got == 9, f"(2 + 1) * 3 = 9: expected 9, got {got}"
    got = eval_rpn(["5", "3", "-"])
    assert got == 2, f"5 3 - means 5 - 3 (the first operand is deeper in the stack): expected 2, got {got}"
__t("Adds, subtracts, multiplies in the right order", t1)

def t2():
    got = eval_rpn(["4", "13", "5", "/", "+"])
    assert got == 6, f"4 + 13 / 5 = 4 + 2 = 6: expected 6, got {got}"
    got = eval_rpn(["-7", "2", "/"])
    assert got == -3, f"-7 / 2 = -3.5, truncated toward zero is -3 (not -4): expected -3, got {got}"
    got = eval_rpn(["7", "-2", "/"])
    assert got == -3, f"7 / -2 truncates toward zero to -3: expected -3, got {got}"
__t("Division truncates toward zero", t2)

def t3():
    tokens = ["10", "6", "9", "3", "+", "-11", "*", "/", "*", "17", "+", "5", "+"]
    got = eval_rpn(tokens)
    assert got == 22, f"((10 * (6 / ((9 + 3) * -11))) + 17) + 5 = 22: expected 22, got {got}"
__t("A longer expression with a negative number", t3)

def t4():
    got = eval_rpn(["42"])
    assert got == 42, f"a lone number is its own value: expected 42, got {got}"
    _bad(["+"])
    _bad(["1", "+"])
    _bad(["1", "2"])
    _bad([])
__t("A single number and malformed input", t4, True)

def t5():
    big = str(10 ** 30 + 7)
    got = eval_rpn([big, "-3", "/"])
    want = -((10 ** 30 + 7) // 3)
    assert got == want, f"{big} / -3 truncated toward zero is {want}; going through float (int(a / b)) loses digits, got {got}"
__t("Huge numbers stay exact", t5, True)

def t6():
    n = 30_000
    plain = ["1"] * n + ["+"] * (n - 1)          # deep stack: 1 1 1 ... + + +
    plain += ["2", "*"]
    for i in range(10_000):
        plain += [str(i % 7 + 1), "-" if i % 2 else "+"]
    tokens = _Counted(plain)
    _Counted.reads = 0
    _Counted.budget = 3 * len(tokens)
    try:
        got = eval_rpn(tokens)
    finally:
        _Counted.budget = None
    want = 2 * n
    for i in range(10_000):
        want = want - (i % 7 + 1) if i % 2 else want + (i % 7 + 1)
    assert got == want, f"expected {want}, got {got}"
__t("80,000 tokens in one pass", t6, True)
