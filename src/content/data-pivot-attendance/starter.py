import pandas as pd


def attendance_register(log):
    """log has one row per scan: date ("YYYY-MM-DD"), roll_no, status ("P" or "A",
    any case, maybe with spaces). A student can be scanned more than once a day.
    Return a register: one row per roll_no (sorted), one column per date (sorted),
    1 if the student was marked present at least once that day, else 0.
    Do not change log."""
    # TODO: pivot() refuses duplicate (roll_no, date) pairs and leaves gaps as NaN
    return log.pivot(index="roll_no", columns="date", values="status")
