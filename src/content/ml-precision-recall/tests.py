def __close(a, b):
    return all(abs(x - y) < 1e-9 for x, y in zip(a, b))

def t1():
    got = precision_recall_f1([1, 0, 1, 1, 0, 0], [1, 1, 0, 1, 0, 0])
    assert __close(got, (2/3, 2/3, 2/3)), f"TP=2, FP=1, FN=1 gives (0.667, 0.667, 0.667); got {got}"
__t("Basic case", t1)

def t2():
    y = [1] * 5 + [0] * 95
    got = precision_recall_f1(y, [0] * 100)
    assert __close(got, (0.0, 0.0, 0.0)), f"predicting nobody positive: accuracy is 95% but precision, recall and F1 are 0. Got {got}"
__t("High accuracy can hide a useless model", t2)

def t3():
    got = precision_recall_f1(["spam", "ham", "spam"], ["spam", "spam", "spam"], positive="spam")
    assert __close(got, (2/3, 1.0, 0.8)), f"got {got}"
__t("Custom positive label", t3, True)

def t4():
    got = precision_recall_f1([0, 0, 0], [0, 0, 0])
    assert __close(got, (0.0, 0.0, 0.0)), f"no positives anywhere: all zero, no ZeroDivisionError. Got {got}"
__t("No positives at all", t4, True)

def t5():
    import random
    r = random.Random(7)
    yt = [r.randint(0, 1) for _ in range(500)]; yp = [r.randint(0, 1) for _ in range(500)]
    tp = sum(1 for t, p in zip(yt, yp) if t == 1 and p == 1)
    fp = sum(1 for t, p in zip(yt, yp) if t == 0 and p == 1)
    fn = sum(1 for t, p in zip(yt, yp) if t == 1 and p == 0)
    pr, rc = tp / (tp + fp), tp / (tp + fn)
    assert __close(precision_recall_f1(yt, yp), (pr, rc, 2 * pr * rc / (pr + rc))), "mismatch on a random set"
__t("Matches on 500 random labels", t5, True)

def t6():
    assert "sklearn" not in __src, "compute it by hand this time; sklearn.metrics comes later"
__t("Written without sklearn", t6, True)
