class RBNode:
    def __init__(self, key, color="R", left=None, right=None):
        self.key = key
        self.color = color       # "R" for red, "B" for black
        self.left = left
        self.right = right


def is_red_black(root):
    """root is an RBNode or None (None is a NIL leaf, which counts as black).
    Return True if the tree is a binary search tree (distinct keys) that
    keeps every red-black rule:
      1. every node is red ("R") or black ("B")
      2. the root is black
      3. every leaf (None) is black
      4. a red node has two black children
      5. every path from a node down to a None below it passes through the
         same number of black nodes
    An empty tree is valid."""
    # TODO: this checks rules 2 and 4 only. It never looks at key order,
    # at unknown colours, or at black counts along each path.
    if root is None:
        return True
    if root.color != "B":
        return False
    stack = [root]
    while stack:
        node = stack.pop()
        for child in (node.left, node.right):
            if child is None:
                continue
            if node.color == "R" and child.color == "R":
                return False
            stack.append(child)
    return True
