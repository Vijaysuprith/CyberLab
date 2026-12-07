def __plain(m):
    return [[int(v) for v in row] for row in m]

def t1():
    got = __plain(confusion([0, 1, 0, 1], [1, 1, 1, 0]))
    assert got == [[0, 2], [1, 1]], f"rows are true labels, columns predicted: expected [[0, 2], [1, 1]], got {got}"
__t("The scikit-learn docs example", t1)

def t2():
    yt = [1, 1, 1, 0, 0, 0, 0, 0, 1, 0]
    yp = [1, 0, 1, 0, 0, 1, 0, 0, 0, 0]
    (tn, fp), (fn, tp) = __plain(confusion(yt, yp))
    assert (tn, fp, fn, tp) == (5, 1, 2, 2), f"for labels [0, 1] the cells read [[TN, FP], [FN, TP]]: expected TN=5 FP=1 FN=2 TP=2, got TN={tn} FP={fp} FN={fn} TP={tp}"
__t("Binary layout is [[TN, FP], [FN, TP]]", t2)

def t3():
    yt = ["cat", "dog", "dog", "fox", "cat", "fox"]
    yp = ["cat", "cat", "dog", "dog", "cat", "fox"]
    got = __plain(confusion(yt, yp))
    assert got == [[2, 0, 0], [1, 1, 0], [0, 1, 1]], f"labels sorted cat, dog, fox; expected [[2, 0, 0], [1, 1, 0], [0, 1, 1]], got {got}"
__t("Three string classes, sorted", t3)

def t4():
    got = __plain(confusion([0, 1, 1], [0, 1, 0], labels=[1, 0]))
    assert got == [[1, 1], [0, 1]], f"labels=[1, 0] puts class 1 in the first row and column: expected [[1, 1], [0, 1]], got {got}"
    got = __plain(confusion(["a", "b", "c", "a"], ["a", "c", "c", "b"], labels=["a", "b"]))
    assert got == [[1, 1], [0, 0]], f"pairs involving 'c' are skipped when labels=['a', 'b']: expected [[1, 1], [0, 0]], got {got}"
__t("The labels argument reorders and selects", t4, True)

def t5():
    got = __plain(confusion(["ham", "ham"], ["ham", "spam"]))
    assert got == [[1, 1], [0, 0]], f"'spam' was only predicted, never true, but it still gets a row and column: expected [[1, 1], [0, 0]], got {got}"
__t("A label seen only in predictions still counts", t5, True)

def t6():
    import random
    from sklearn.metrics import confusion_matrix
    r = random.Random(3)
    yt = [r.choice("ABCD") for _ in range(5000)]
    yp = [t if r.random() < 0.7 else r.choice("ABCD") for t in yt]
    assert __plain(confusion(yt, yp)) == confusion_matrix(yt, yp).tolist(), "should match sklearn.metrics.confusion_matrix on 5,000 random labels"
__t("Matches sklearn on 5,000 labels", t6, True)

def t7():
    assert "sklearn" not in __src, "count it yourself this time"
__t("Written without sklearn", t7, True)
