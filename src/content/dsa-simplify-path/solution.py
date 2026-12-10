def simplify_path(path):
    stack = []
    for part in path.split("/"):
        if part == "" or part == ".":
            continue                  # empty (from '//') or 'this folder'
        if part == "..":
            if stack:
                stack.pop()           # go up; at the root there is nothing to pop
        else:
            stack.append(part)
    return "/" + "/".join(stack)
