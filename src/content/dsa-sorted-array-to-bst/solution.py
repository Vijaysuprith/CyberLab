class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


def sorted_to_bst(rolls):
    def build(lo, hi):                       # builds rolls[lo:hi]
        if lo >= hi:
            return None
        mid = (lo + hi) // 2                 # the middle value becomes the root
        node = TreeNode(rolls[mid])
        node.left = build(lo, mid)           # smaller half on the left
        node.right = build(mid + 1, hi)      # larger half on the right
        return node
    return build(0, len(rolls))              # recursion depth is only about log2(n)
