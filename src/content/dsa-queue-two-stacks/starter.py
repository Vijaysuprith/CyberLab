class TwoStackQueue:
    """A first-in, first-out queue built only from two Python lists used as
    stacks (append and pop from the end, nothing else).
    push(x): add x at the back.
    pop():   remove and return the front item, or None if the queue is empty.
    peek():  return the front item without removing it, or None if empty.
    size():  how many items are waiting."""

    def __init__(self):
        self.inbox = []    # new items land here
        self.outbox = []   # items leave from here

    def push(self, x):
        self.inbox.append(x)

    def pop(self):
        # TODO: this takes the newest item off inbox, so the queue behaves
        # like a stack (last in, first out). The oldest item should leave first.
        if self.inbox:
            return self.inbox.pop()
        return None

    def peek(self):
        # TODO: same problem as pop.
        if self.inbox:
            return self.inbox[-1]
        return None

    def size(self):
        return len(self.inbox) + len(self.outbox)
