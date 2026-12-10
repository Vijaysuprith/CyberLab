class MinStack:
    def __init__(self):
        self.items = []     # (value, min of this item and everything below it)

    def push(self, x):
        low = x if not self.items or x < self.items[-1][1] else self.items[-1][1]
        self.items.append((x, low))

    def pop(self):
        if not self.items:
            raise IndexError("pop from empty stack")
        return self.items.pop()[0]

    def top(self):
        if not self.items:
            raise IndexError("top from empty stack")
        return self.items[-1][0]

    def get_min(self):
        if not self.items:
            raise IndexError("get_min from empty stack")
        return self.items[-1][1]
