class CircuitOpenError(Exception):
    """Raised instead of calling the service while the breaker is open."""


class CircuitBreaker:
    """Wraps calls to a flaky service.

    failure_threshold: consecutive failures (while closed) that open the circuit
    reset_timeout:     seconds to stay open before allowing one trial call
    clock:             a function returning the current time in seconds
    excluded:          exception types that are re-raised but never count as a failure
                       (or as a success): they are the caller's mistake, not the service's

    state is "closed", "open" or "half_open" (open, and reset_timeout has passed).
    call(fn, *args, **kwargs):
      closed:    call fn. A success resets the failure count; a failure adds one and
                 opens the circuit at the threshold. Re-raise fn's exception.
      open:      raise CircuitOpenError without calling fn.
      half_open: call fn once as a trial. Success closes the circuit (count back to 0);
                 failure opens it again for a fresh reset_timeout.
    """

    def __init__(self, failure_threshold, reset_timeout, clock, excluded=()):
        self.failure_threshold = failure_threshold
        self.reset_timeout = reset_timeout
        self.clock = clock
        self.excluded = excluded
        self.state = "closed"
        self.failures = 0

    def call(self, fn, *args, **kwargs):
        if self.state == "open":
            raise CircuitOpenError("circuit open")      # TODO: half-open after reset_timeout
        try:
            return fn(*args, **kwargs)                  # TODO: a success should reset the count
        except Exception:
            self.failures += 1
            if self.failures >= self.failure_threshold:
                self.state = "open"
            raise
