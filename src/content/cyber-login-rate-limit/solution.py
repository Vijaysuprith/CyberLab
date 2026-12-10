class LoginRateLimiter:
    """Token bucket rate limiter, one bucket per key."""

    def __init__(self, capacity, refill_rate):
        self.capacity = capacity
        self.refill_rate = refill_rate
        self.buckets = {}  # key -> [tokens, last_time]

    def _refill(self, key, now):
        b = self.buckets.get(key)
        if b is None:
            b = self.buckets[key] = [float(self.capacity), now]
            return b
        elapsed = now - b[1]
        if elapsed > 0:
            b[0] = min(float(self.capacity), b[0] + elapsed * self.refill_rate)
            b[1] = now
        return b

    def allow(self, key, now):
        b = self._refill(key, now)
        if b[0] >= 1.0 - 1e-9:
            b[0] -= 1.0
            return True
        return False

    def retry_after(self, key, now):
        b = self._refill(key, now)
        if b[0] >= 1.0 - 1e-9:
            return 0.0
        return (1.0 - b[0]) / self.refill_rate
