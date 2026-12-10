class TwoStackQueue:
    def __init__(self):
        self.inbox = []    # new items land here (newest on top)
        self.outbox = []   # items leave from here (oldest on top)

    def push(self, x):
        self.inbox.append(x)

    def _refill(self):
        # Only when outbox is empty: pour inbox over, which reverses it.
        if not self.outbox:
            while self.inbox:
                self.outbox.append(self.inbox.pop())

    def pop(self):
        self._refill()
        return self.outbox.pop() if self.outbox else None

    def peek(self):
        self._refill()
        return self.outbox[-1] if self.outbox else None

    def size(self):
        return len(self.inbox) + len(self.outbox)
