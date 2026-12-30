class CircuitOpenError(Exception):
    """Raised instead of calling the service while the breaker is open."""


class CircuitBreaker:
    def __init__(self, failure_threshold, reset_timeout, clock, excluded=()):
        if failure_threshold < 1 or reset_timeout < 0:
            raise ValueError("failure_threshold >= 1 and reset_timeout >= 0")
        self.failure_threshold = failure_threshold
        self.reset_timeout = reset_timeout
        self.clock = clock
        self.excluded = tuple(excluded)
        self._state = "closed"
        self.failures = 0
        self.opened_at = None

    @property
    def state(self):
        if self._state == "open" and self.clock() - self.opened_at >= self.reset_timeout:
            return "half_open"                 # the wait is over: the next call is a trial
        return self._state

    def _trip(self):
        self._state = "open"
        self.opened_at = self.clock()

    def call(self, fn, *args, **kwargs):
        state = self.state
        if state == "open":
            raise CircuitOpenError("circuit open: failing fast")
        try:
            result = fn(*args, **kwargs)
        except self.excluded:
            raise                              # a caller's mistake says nothing about the service
        except Exception:
            if state == "half_open":
                self._trip()                   # the trial failed: wait a whole timeout again
            else:
                self.failures += 1
                if self.failures >= self.failure_threshold:
                    self._trip()
            raise
        self._state = "closed"                 # success: closed, and the count starts again
        self.failures = 0
        return result
