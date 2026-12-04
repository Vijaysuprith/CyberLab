import random as _r

__HAM = ["are we still on for {t} {d}", "can you send the {n} notes", "running late, see you at {t}",
         "happy birthday {p}! party at {t}", "did you finish the {n} assignment", "mom says dinner at {t}",
         "lab is cancelled {d}, check the group", "thanks for the {n} help yesterday", "call me when free {d}",
         "meeting moved to {t} {d}", "bring the charger please", "the bus is full, taking an auto"]
__SPAM = ["congratulations you won rs {m} claim now at {u}", "urgent your account is blocked verify at {u}",
          "free recharge of rs {m} click {u} today", "you are selected for a cash prize of {m} reply yes",
          "loan approved instantly no documents call {c}", "win an iphone limited offer visit {u}",
          "your kyc expires today update now {u}", "earn {m} daily from home whatsapp {c}"]
def __fill(s, r):
    return s.format(t=r.choice(["5pm", "6:30", "noon", "9am"]), d=r.choice(["today", "tomorrow", "monday", "friday"]),
                    n=r.choice(["dbms", "networks", "maths", "os"]), p=r.choice(["asha", "kiran", "ravi"]),
                    m=r.choice(["5000", "10,000", "1 lakh", "999"]), u=r.choice(["bit.ly/x9a", "tinyurl.com/q2", "free-gift.in"]),
                    c=r.choice(["98450xxxxx", "70220xxxxx"]))
def __data(n, seed):
    r = _r.Random(seed); X, y = [], []
    for _ in range(n):
        spam = r.random() < 0.35
        X.append(__fill(r.choice(__SPAM if spam else __HAM), r)); y.append("spam" if spam else "ham")
    return X, y

def t1():
    X, y = __data(300, 1)
    m = train_spam_model(X, y)
    got = list(m.predict(["urgent your account is blocked verify at bit.ly/x9a", "see you at 5pm today"]))
    assert got == ["spam", "ham"], f"expected ['spam', 'ham'], got {got}"
__t("Classifies two obvious messages", t1)

def t2():
    X, y = __data(300, 2); Xt, yt = __data(200, 99)
    m = train_spam_model(X, y)
    pred = list(m.predict(Xt))
    acc = sum(p == t for p, t in zip(pred, yt)) / len(yt)
    assert acc >= 0.9, f"accuracy on 200 unseen messages is {acc:.0%}; need at least 90%"
__t("At least 90% accuracy on unseen messages", t2, True)

def t3():
    X, y = __data(300, 3)
    m = train_spam_model(X, y)
    pred = list(m.predict(["FREE RECHARGE of rs 999 click free-gift.in today"]))
    assert pred == ["spam"], f"capital letters should not fool the model; got {pred}"
__t("Not fooled by capital letters", t3, True)

def t4():
    X, y = __data(300, 4)
    m = train_spam_model(X, y)
    out = m.predict(["hello"])
    assert len(out) == 1 and out[0] in ("spam", "ham"), f"predict should return one label per message, got {out!r}"
__t("Returns one label per message", t4, True)
