class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


from collections import deque


def right_side_view(root):
    view = []
    level = deque([root] if root else [])
    while level:                              # breadth-first, one level per loop
        view.append(level[-1].val)            # the last node queued on this level
        for _ in range(len(level)):
            node = level.popleft()
            if node.left: level.append(node.left)
            if node.right: level.append(node.right)
    return view
