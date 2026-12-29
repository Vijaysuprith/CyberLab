class RBNode:
    def __init__(self, key, color="R", left=None, right=None):
        self.key = key
        self.color = color       # "R" for red, "B" for black
        self.left = left
        self.right = right


def is_red_black(root):
    if root is None:
        return True                                  # an empty tree is one black NIL
    if root.color != "B":
        return False                                 # rule 2
    target = None                                    # black count every path must match
    stack = [(root, float("-inf"), float("inf"), 0)]
    while stack:
        node, lo, hi, blacks = stack.pop()
        if node is None:                             # reached a NIL leaf (rule 3: black)
            if target is None:
                target = blacks
            elif blacks != target:
                return False                         # rule 5
            continue
        if node.color not in ("R", "B"):
            return False                             # rule 1
        if not lo < node.key < hi:
            return False                             # BST order, checked against every ancestor
        if node.color == "R":
            for child in (node.left, node.right):
                if child is not None and child.color == "R":
                    return False                     # rule 4
        blacks += node.color == "B"
        stack.append((node.left, lo, node.key, blacks))
        stack.append((node.right, node.key, hi, blacks))
    return True
