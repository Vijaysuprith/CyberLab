import re

_TOKEN = re.compile(r"\d+(?:[.,]\d+)+|[^\W_]+(?:['-][^\W_]+)*")


def tokenize(text):
    text = text.lower().replace("\u2019", "'")
    return _TOKEN.findall(text)
