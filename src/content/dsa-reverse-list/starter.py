class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next


def reverse_list(head):
    """Reverse the singly linked list starting at head, in place, and return
    the new head (the old last node). Return None for an empty list.
    Re-point the existing nodes; do not build new ones."""
    prev = None
    curr = head
    while curr:
        nxt = curr.next
        curr.next = prev
        prev = curr
        curr = nxt
    # TODO: the loop above is right, but look at what is returned.
    # When the loop ends, curr is None. Which variable holds the new head?
    return curr
