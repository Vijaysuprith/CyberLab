class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next


def is_palindrome(head):
    """head is the first ListNode of a singly linked list (or None).
    Return True if the values read the same forwards and backwards.
    You may re-point next fields while you work, but the list must be back
    in its original order when you return."""
    if head is None:
        return True
    tail = head
    while tail.next is not None:
        tail = tail.next
    # TODO: this only compares the first and the last value. Every pair
    # (2nd and 2nd-last, 3rd and 3rd-last, ...) has to match too.
    return head.val == tail.val
