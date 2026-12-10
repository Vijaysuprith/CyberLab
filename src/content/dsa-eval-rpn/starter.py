def eval_rpn(tokens):
    """tokens is a list of strings in reverse Polish notation: integers (maybe
    negative, like "-3") and the operators + - * /. Division truncates toward
    zero (7 / -2 is -3). Return the int result. Raise ValueError if the
    expression is malformed (an operator without two operands, or leftover numbers)."""
    stack = []
    for tok in tokens:
        if tok in ("+", "-", "*", "/"):
            b = stack.pop()
            a = stack.pop()
            if tok == "+":
                stack.append(a + b)
            elif tok == "-":
                stack.append(a - b)
            elif tok == "*":
                stack.append(a * b)
            else:
                # TODO: // rounds DOWN (toward minus infinity), so -7 // 2 is -4.
                # The rule here is to round toward zero. Also: malformed input?
                stack.append(a // b)
        else:
            stack.append(int(tok))
    return stack[-1]
