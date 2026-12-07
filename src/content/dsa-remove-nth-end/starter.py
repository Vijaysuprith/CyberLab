class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next


def remove_nth_from_end(head, n):
    """Remove the n-th node counting from the end (n = 1 is the last node)
    and return the head of the shortened list. 1 <= n <= length of the list.
    Unlink the node; keep every other node object as it is."""
    fast = slow = head
    for _ in range(n):
        fast = fast.next
    # TODO: this works in the middle of the list, but what happens when the
    # node to remove is the very first one? (fast is already None here.)
    while fast.next:
        fast = fast.next
        slow = slow.next
    slow.next = slow.next.next
    return head
