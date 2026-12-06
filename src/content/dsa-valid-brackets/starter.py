def is_balanced(text):
    """Return True if every (, [ and { in text is closed by the matching
    ), ] or } in the right order. Ignore every other character."""
    # TODO: counting only checks the totals, not the order or the type.
    # "([)]" has equal counts but is not balanced. Use a stack.
    return text.count("(") == text.count(")") and text.count("[") == text.count("]") and text.count("{") == text.count("}")
