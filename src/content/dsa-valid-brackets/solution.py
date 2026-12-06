PAIRS = {")": "(", "]": "[", "}": "{"}


def is_balanced(text):
    stack = []
    for ch in text:
        if ch in "([{":
            stack.append(ch)              # remember the opener
        elif ch in PAIRS:
            if not stack or stack.pop() != PAIRS[ch]:
                return False              # closer with no opener, or the wrong type
    return not stack                      # anything left open is an error
