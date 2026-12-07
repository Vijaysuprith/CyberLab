class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next


def reverse_list(head):
    prev = None
    curr = head
    while curr:
        nxt = curr.next     # remember the rest before we cut the link
        curr.next = prev    # flip this node's pointer backwards
        prev = curr         # step both pointers forward
        curr = nxt
    return prev             # the old tail is the new head
