from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error
from sklearn.model_selection import train_test_split

FEATURES = ["area_sqft", "bedrooms", "distance_km"]


def fit_rent(df, features=FEATURES, seed=0):
    X = df[list(features)]
    y = df["rent"]
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=seed)
    model = LinearRegression().fit(X_train, y_train)
    mae = mean_absolute_error(y_test, model.predict(X_test))
    return model, float(mae)
