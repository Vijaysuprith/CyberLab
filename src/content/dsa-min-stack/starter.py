class MinStack:
    """A stack of fares that also knows the lowest fare currently on it.
    push(x), pop() -> x, top() -> x and get_min() -> smallest value all run in
    O(1). pop, top and get_min on an empty stack raise IndexError."""

    def __init__(self):
        self.items = []
        self.lowest = None

    def push(self, x):
        self.items.append(x)
        if self.lowest is None or x < self.lowest:
            self.lowest = x

    def pop(self):
        # TODO: when the lowest fare is popped, self.lowest is now out of date.
        # What was the minimum *before* that push? Remember it somewhere.
        return self.items.pop()

    def top(self):
        return self.items[-1]

    def get_min(self):
        if not self.items:
            raise IndexError("get_min from empty stack")
        return self.lowest
