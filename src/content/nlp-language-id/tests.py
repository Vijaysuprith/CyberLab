import math as _math

_TRAIN = {
    "english": [
        "i am going to the hostel now", "the food was really good today", "when will you come back",
        "i do not know man", "please send the assignment", "what is the plan for tonight",
        "i will pay you back later", "what did they teach in class yesterday", "the bus is late again",
        "is the lab open on saturday",
    ],
    "hindi": [
        "main abhi hostel ja raha hoon", "aaj khana bahut accha tha", "tum kab wapas aaoge",
        "mujhe pata nahi yaar", "bhai assignment bhej do", "aaj raat ka kya plan hai",
        "paise baad mein de dunga", "kal class mein kya padhaya", "bus phir se late hai",
        "kya lab shanivar ko khula hai",
    ],
    "tamil": [
        "naan ippo hostel ku poren", "inniku saapadu romba nalla irundhuchu", "nee eppo thirumbi varuva",
        "enakku theriyaadhu da", "assignment anuppu da", "inniku night enna plan",
        "kaasu apram tharen", "nethu class la enna solli koduthaanga", "bus thirumba late aagudhu",
        "sanikizhamai lab open ah",
    ],
}

def __ngrams(text, n=3):
    s = "".join(c if c.isalpha() else " " for c in str(text).lower())
    s = " ".join(s.split())
    if not s:
        return []
    s = " " + s + " "
    return [s[i:i + n] for i in range(len(s) - n + 1)]

def t1():
    got = char_ngrams("Hi, UPI!", 3)
    want = [" hi", "hi ", "i u", " up", "upi", "pi "]
    assert list(got) == want, (
        f"lowercase, turn every run of non-letters into one space, strip, pad one space each side, slide a window of 3. "
        f"Expected {want}, got {got}")
    assert list(char_ngrams("123 !!", 3)) == [], "no letters, no n-grams"
    assert list(char_ngrams("ok", 2)) == [" o", "ok", "k "], f"n=2 on 'ok': expected [' o', 'ok', 'k '], got {char_ngrams('ok', 2)}"
__t("Character n-grams with word boundaries", t1)

def t2():
    m = train(_TRAIN)
    tests = {"bhai kal ka assignment bhej do yaar": "hindi", "enna da inniku class irukka": "tamil",
             "send me the notes before the exam": "english", "mujhe nahi pata kab aaoge": "hindi",
             "naan apram varen da": "tamil", "what time does the lab open": "english"}
    for text, lang in tests.items():
        got = predict(m, text)
        assert got == lang, f"predict({text!r}) should be {lang!r}, got {got!r}: scores {log_likelihoods(m, text)}"
__t("Hinglish, Tanglish or English", t2)

def t3():
    m = train(_TRAIN, n=3, alpha=1.0)
    text = "Bhai, notes bhej do!"
    vocab = set(g for texts in _TRAIN.values() for t in texts for g in __ngrams(t))
    grams = [g for g in __ngrams(text) if g in vocab]
    for lang, texts in _TRAIN.items():
        c = {}
        for t in texts:
            for g in __ngrams(t):
                c[g] = c.get(g, 0) + 1
        tot = sum(c.values())
        want = sum(_math.log((c.get(g, 0) + 1.0) / (tot + 1.0 * len(vocab))) for g in grams)
        got = log_likelihoods(m, text)[lang]
        assert abs(got - want) < 1e-9, (
            f"{lang}: sum over the text's known n-grams of log((count + alpha) / (total + alpha * V)), V = all n-grams "
            f"seen in training; n-grams never seen in training are skipped. Expected {want:.6f}, got {got:.6f}")
__t("Add-alpha smoothed log-likelihoods", t3)

def t4():
    from sklearn.feature_extraction.text import CountVectorizer
    from sklearn.naive_bayes import MultinomialNB
    import numpy as np
    docs, labels = [], []
    for lang, texts in _TRAIN.items():
        docs.append("\n".join(texts))
        labels.append(lang)
    vec = CountVectorizer(analyzer=lambda d: [g for line in d.split("\n") for g in __ngrams(line, 2)])
    X = vec.fit_transform(docs)
    nb = MultinomialNB(alpha=0.5, fit_prior=False).fit(X, labels)
    m = train(_TRAIN, n=2, alpha=0.5)
    for text in ("kya scene hai", "romba late aachu", "see you at the canteen"):
        x = vec.transform([text])
        ref = dict(zip(nb.classes_, np.asarray(x @ nb.feature_log_prob_.T).ravel()))
        got = log_likelihoods(m, text)
        for lang in ref:
            assert abs(got[lang] - ref[lang]) < 1e-9, (
                f"bigrams, alpha=0.5: this is multinomial naive Bayes; scikit-learn's MultinomialNB gives {ref[lang]:.6f} "
                f"for {lang} on {text!r}, got {got[lang]:.6f}")
__t("Matches scikit-learn's MultinomialNB", t4, True)

def t5():
    m = train({"b": ["xyz"], "a": ["xyz"]})
    assert predict(m, "xyz") == "a", "equal scores: pick the alphabetically first language"
    for fn, args in ((predict, (m, "123")), (predict, (m, "qqq")), (train, ({"x": ["999"]},)), (train, (_TRAIN, 3, 0.0))):
        try:
            fn(*args)
        except ValueError:
            continue
        raise AssertionError(f"{fn.__name__} should raise ValueError for text with no known n-grams, training text with no letters, or alpha <= 0")
__t("Ties, unknown text and bad input", t5, True)

def t6():
    import random
    rnd = random.Random(5)
    big = {lang: [" ".join(rnd.choice(texts).split() + rnd.choice(texts).split()) for _ in range(400)]
           for lang, texts in _TRAIN.items()}
    m = train(big, n=4, alpha=0.1)
    right = sum(predict(m, t) == lang for lang, texts in _TRAIN.items() for t in texts)
    assert right == 30, f"with 4-grams trained on 1,200 mixed sentences every training sentence should be recognised, got {right}/30"
__t("1,200 sentences, 4-grams", t6, True)
