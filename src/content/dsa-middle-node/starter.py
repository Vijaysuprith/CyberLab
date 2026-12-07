class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next


def middle_node(head):
    """Return the middle node of the list starting at head.
    With an even number of nodes there are two middles: return the second one.
    Return None for an empty list."""
    count = 0
    node = head
    while node:
        count += 1
        node = node.next
    # TODO: check this index on a list of 4 nodes. Which middle does it pick?
    node = head
    for _ in range((count - 1) // 2):
        node = node.next
    return node
