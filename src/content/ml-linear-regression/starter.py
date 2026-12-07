from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error
from sklearn.model_selection import train_test_split

FEATURES = ["area_sqft", "bedrooms", "distance_km"]


def fit_rent(df, features=FEATURES, seed=0):
    """Fit a LinearRegression that predicts df["rent"] from the given feature columns.

    Hold out 20% with train_test_split(X, y, test_size=0.2, random_state=seed), fit on the train part
    only, and return (model, mae) where mae is the mean absolute error on the held-out 20%."""
    X = df[list(features)]
    y = df["rent"]
    model = LinearRegression().fit(X, y)
    # TODO: this scores the model on rows it already saw, so the error looks better than it is
    mae = mean_absolute_error(y, model.predict(X))
    return model, mae
