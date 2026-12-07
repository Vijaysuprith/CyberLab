class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next


def remove_nth_from_end(head, n):
    dummy = ListNode(0, head)     # a node in front of head, so removing head is not special
    fast = slow = dummy
    for _ in range(n):            # open a gap of n nodes between fast and slow
        fast = fast.next
    while fast.next is not None:  # move both until fast is on the last node
        fast = fast.next
        slow = slow.next
    slow.next = slow.next.next    # slow is just before the target: skip it
    return dummy.next
