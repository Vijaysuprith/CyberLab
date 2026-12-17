import random as _random

def t1():
    got = tokenize("Fest registrations close TONIGHT! Hurry.")
    want = ["fest", "registrations", "close", "tonight", "hurry"]
    assert got == want, f"lower-case words, punctuation dropped: expected {want}, got {got}"
__t("Lower-case words, no punctuation", t1)

def t2():
    got = tokenize("Don't miss the state-of-the-art robotics demo")
    want = ["don't", "miss", "the", "state-of-the-art", "robotics", "demo"]
    assert got == want, f"an apostrophe or hyphen between letters stays inside the word: expected {want}, got {got}"
__t("Apostrophes and hyphens inside words", t2)

def t3():
    got = tokenize("Entry fee Rs. 1,20,000 for 3.5 days; CGPA 8.25.")
    want = ["entry", "fee", "rs", "1,20,000", "for", "3.5", "days", "cgpa", "8.25"]
    assert got == want, (
        f"numbers with . or , between digits stay whole, but a full stop after a word or number is punctuation: expected {want}, got {got}")
__t("Numbers with commas and decimals", t3)

def t4():
    got = tokenize("It\u2019s 'quoted' -- and -dashed- text_with_underscores")
    want = ["it's", "quoted", "and", "dashed", "text", "with", "underscores"]
    assert got == want, (
        f"curly apostrophe becomes ', quotes and dashes at the edges are separators, underscores split words: expected {want}, got {got}")
__t("Curly quotes, edge punctuation, underscores", t4)

def t5():
    got = tokenize("Covid-19 cases: 2,000+ in Pune \U0001F637 vs 1.2k in Goa")
    want = ["covid-19", "cases", "2,000", "in", "pune", "vs", "1.2", "k", "in", "goa"]
    assert got == want, f"emoji and + are separators; expected {want}, got {got}"
    assert tokenize("") == [] and tokenize("  ... !!! ") == [], "no letters or digits means no tokens"
__t("Emoji, symbols and empty input", t5, True)

def t6():
    got = tokenize("Caf\u00e9 r\u00e9sum\u00e9 na\u00efve M\u00fcnchen")
    want = ["caf\u00e9", "r\u00e9sum\u00e9", "na\u00efve", "m\u00fcnchen"]
    assert got == want, f"accented letters are letters too: expected {want}, got {got}"
__t("Accented letters", t6, True)

def t7():
    rng = _random.Random(4)
    words = ["placement", "drive", "on", "monday", "isn't", "e-mail", "2,500", "9.1", "wi-fi"]
    seq = [rng.choice(words) for _ in range(20000)]
    text = " ".join(w + rng.choice(["", ",", ".", "!", " -", "?"]) for w in seq)
    got = tokenize(text)
    assert got == seq, f"20,000 words with punctuation after them should come back exactly; first difference at {next((i for i, (a, b) in enumerate(zip(got, seq)) if a != b), min(len(got), len(seq)))}"
__t("20,000 words with trailing punctuation", t7, True)
