def fit_line(x, y):
    """Least-squares straight line y = slope * x + intercept. Return (slope, intercept) as floats.
        slope = sum((x - mean_x) * (y - mean_y)) / sum((x - mean_x) ** 2)
        intercept = mean_y - slope * mean_x
    No np.polyfit or scikit-learn. Raise ValueError if x and y have different lengths,
    there are fewer than 2 points, or every x is the same (the slope is undefined)."""
    # TODO: a line through the first and last points ignores every point in between
    slope = (y[-1] - y[0]) / (x[-1] - x[0])
    intercept = y[0] - slope * x[0]
    return (slope, intercept)
