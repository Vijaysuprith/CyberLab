class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


def serialize(root):
    """Turn the tree into a string. Values are integers (can be negative or
    repeat). Any format is fine as long as deserialize can rebuild the exact
    same shape and values from it. An empty tree (None) must work too."""
    # TODO: this writes only the values in preorder. Without markers for the
    # missing children, the shape of the tree is lost.
    out, stack = [], [root] if root else []
    while stack:
        node = stack.pop()
        out.append(str(node.val))
        if node.right: stack.append(node.right)
        if node.left: stack.append(node.left)
    return ",".join(out)


def deserialize(data):
    """Rebuild the tree that serialize turned into data. Return its root
    (None for an empty tree)."""
    # TODO: with only values to go on, this guesses the shape as a chain of
    # left children. Most trees are not shaped like that.
    root = None
    for token in reversed([t for t in data.split(",") if t]):
        root = TreeNode(int(token), left=root)
    return root
