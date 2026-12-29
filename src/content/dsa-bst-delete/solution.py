class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


def delete(root, key):
    parent, node = None, root
    while node and node.val != key:           # find the node and remember its parent
        parent = node
        node = node.left if key < node.val else node.right
    if node is None:
        return root                           # key not in the tree
    if node.left and node.right:              # case 3: two children
        succ_parent, succ = node, node.right
        while succ.left:                      # smallest value in the right subtree
            succ_parent, succ = succ, succ.left
        node.val = succ.val                   # copy it up ...
        if succ_parent is node:               # ... and unlink the successor (it has no left child)
            succ_parent.right = succ.right
        else:
            succ_parent.left = succ.right
        return root
    child = node.left or node.right           # case 1 (leaf: None) and case 2 (one child)
    if parent is None:
        return child                          # deleting the root
    if parent.left is node:
        parent.left = child
    else:
        parent.right = child
    return root
