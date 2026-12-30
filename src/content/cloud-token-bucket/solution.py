EPS = 1e-9


class TokenBucket:
    def __init__(self, rate, capacity, now=0.0):
        if rate < 0 or capacity <= 0:
            raise ValueError("rate must be >= 0 and capacity > 0")
        self.rate = rate
        self.capacity = capacity
        self.tokens = float(capacity)      # a new bucket starts full
        self.last = now

    def _refill(self, now):
        if now > self.last:                # a clock that goes backwards adds nothing
            self.tokens = min(self.capacity, self.tokens + (now - self.last) * self.rate)
            self.last = now

    def allow(self, now, cost=1):
        self._refill(now)
        if self.tokens + EPS >= cost:
            self.tokens -= cost
            return True
        return False


def throttle(events, rate, burst):
    """One bucket per client; 200 for an allowed request, 429 for a throttled one."""
    buckets = {}
    out = []
    for t, client in events:
        b = buckets.get(client)
        if b is None:
            b = buckets[client] = TokenBucket(rate, burst, now=t)
        out.append(200 if b.allow(t) else 429)
    return out
