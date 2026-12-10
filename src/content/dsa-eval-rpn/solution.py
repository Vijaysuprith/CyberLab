def _div(a, b):
    q = abs(a) // abs(b)               # exact integer maths, no float rounding
    return q if (a < 0) == (b < 0) else -q

_OPS = {
    "+": lambda a, b: a + b,
    "-": lambda a, b: a - b,
    "*": lambda a, b: a * b,
    "/": _div,
}

def eval_rpn(tokens):
    stack = []
    for tok in tokens:
        op = _OPS.get(tok)
        if op is None:
            stack.append(int(tok))
            continue
        if len(stack) < 2:
            raise ValueError(f"operator {tok!r} needs two operands")
        b = stack.pop()                # the right operand is on top
        a = stack.pop()
        stack.append(op(a, b))
    if len(stack) != 1:
        raise ValueError("expression leaves %d values on the stack" % len(stack))
    return stack[0]
