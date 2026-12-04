from sklearn.dummy import DummyClassifier


def train_spam_model(texts, labels):
    """texts: list of SMS messages; labels: 'spam' or 'ham'.
    Return a fitted model whose .predict(list_of_texts) returns labels.
    Hidden tests train on 300 messages and need at least 90% accuracy on 200 unseen ones."""
    # TODO: this always predicts the most common label
    model = DummyClassifier(strategy="most_frequent")
    model.fit([[0]] * len(texts), labels)

    class Wrapper:
        def predict(self, new_texts):
            return model.predict([[0]] * len(new_texts))

    return Wrapper()
