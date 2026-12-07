def confusion(y_true, y_pred, labels=None):
    """Return the confusion matrix as a list of lists of ints.

    Row i is the TRUE label labels[i]; column j is the PREDICTED label labels[j]; cell [i][j] counts
    the samples that were really labels[i] and were predicted as labels[j].
    If labels is None, use every label that appears in y_true or y_pred, sorted.
    Pairs whose true or predicted label is not in labels are skipped. Count by hand."""
    if labels is None:
        labels = sorted(set(y_true) | set(y_pred))
    pos = {lab: i for i, lab in enumerate(labels)}
    m = [[0] * len(labels) for _ in labels]
    for t, p in zip(y_true, y_pred):
        # TODO: double-check which index is the row and which is the column
        m[pos[p]][pos[t]] += 1
    return m
