def decode(s):
    stack = []            # (text built before this '[', its repeat count)
    current = []          # pieces of the text inside the innermost open bracket
    count = 0
    for ch in s:
        if ch.isdigit():
            count = count * 10 + int(ch)      # counts can have several digits
        elif ch == "[":
            stack.append(("".join(current), count))
            current, count = [], 0
        elif ch == "]":
            before, k = stack.pop()
            current = [before + "".join(current) * k]
        else:
            current.append(ch)
    return "".join(current)
