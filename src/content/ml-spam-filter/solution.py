from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.naive_bayes import MultinomialNB
from sklearn.pipeline import make_pipeline


def train_spam_model(texts, labels):
    model = make_pipeline(TfidfVectorizer(lowercase=True, ngram_range=(1, 2)), MultinomialNB())
    model.fit(texts, labels)
    return model
