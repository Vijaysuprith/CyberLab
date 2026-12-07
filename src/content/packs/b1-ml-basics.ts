import type { Challenge } from '../challenges'

// Batch 1, Machine learning basics: splitting, scaling, k-NN, linear regression, confusion matrix and softmax.
export default [
  {
    slug: 'ml-train-test-split',
    title: 'Split data into train and test, stratified',
    domain: 'data',
    side: 'ml',
    kind: 'code',
    track: 'Machine learning',
    level: 'Easy',
    points: 100,
    minutes: 15,
    live: true,
    summary: 'Hold back a fair test set that keeps every class in proportion, so a rare class does not vanish from your evaluation.',
    lesson: [
      'Your fraud model for a college UPI wallet project has 970 normal payments and 30 fraudulent ones. You shuffle, take the last 20% as a test set, and the model scores 100%. Then you notice the test set happens to contain no fraud at all, so the score tells you nothing about the one thing the model was built for.',
      'A plain random split only keeps class proportions on average. With a rare class and a small dataset, luck decides how many rare rows land in the test set: sometimes many, sometimes none. A stratified split removes that luck by splitting each class separately: 20% of the normal payments and 20% of the frauds go to test.',
      'Here you write that split yourself. It returns row indices, not copies of the data, which is how scikit-learn and most training code pass splits around. The hidden tests compare your per-class counts with scikit-learn\'s own train_test_split(..., stratify=y).',
    ],
    hood: {
      text: [
        'Group the row indices by label in one pass (a dict from label to a list of indices). For each class, shuffle its list with a seeded random.Random, then cut it: the first round(n x test_size) indices go to test and the rest to train. Seeding the generator is what makes the split reproducible, the same job random_state does in scikit-learn.',
        'Rounding is where small classes go wrong. A class with 2 rows and test_size 0.2 gives round(0.4) = 0, so it would never be tested. The rule here clamps the test count to at least 1 and at most n - 1 for any class with 2 or more rows; a class with a single row cannot be in both parts, so it stays in train. scikit-learn refuses to stratify at all when a class has only one member.',
        'The test set has to stay untouched until the end. Anything learned from it, even a scaler\'s mean or a choice of hyperparameter, leaks information and makes the final score optimistic. A separate validation split (or cross-validation on the training part) is the place to tune.',
      ],
    },
    task: {
      statement: [
        'Write stratified_split(y, test_size=0.2, seed=0) that returns (train_idx, test_idx): two lists of row indices into y, each sorted ascending.',
        'For each class with n rows, put round(n * test_size) of them in test, but at least 1 and at most n - 1 when n >= 2. A class with one row goes to train. Shuffle within each class using random.Random(seed).',
      ],
      example: 'y = [0] * 80 + [1] * 20\ntrain_idx, test_idx = stratified_split(y, test_size=0.25, seed=1)\n# test_idx: 20 rows of class 0 and 5 rows of class 1\n# train_idx: the other 75 rows; no index appears in both',
      rules: [
        'Every index 0..len(y)-1 appears in exactly one list.',
        'Labels can be any hashable value, such as strings.',
        'The same seed must give the same split.',
      ],
    },
    hints: [
      'Build a dict that maps each label to the list of row indices with that label.',
      'Shuffle each list with one rng = random.Random(seed), then slice: rows[:k] to test and rows[k:] to train.',
      'k = round(n * test_size), then k = min(max(k, 1), n - 1) when n >= 2, else 0. Sort both lists before returning.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Splitting without stratify on imbalanced data, so the test set has too few (or zero) rare-class rows to measure anything.',
        'Scaling, encoding or selecting features on the full dataset before splitting: the test rows have already influenced the model.',
        'Rows that belong together (several photos of one person, several transactions of one account) landing on both sides of the split. Group them first, for example with GroupShuffleSplit.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Do ImageNet classifiers generalise to ImageNet?',
          year: '2019',
          text: 'Researchers built new test sets for CIFAR-10 and ImageNet by following the original collection process. Published models lost 3% to 15% accuracy on the new CIFAR-10 set and 11% to 14% on the new ImageNet set, a reminder that a test set reused for years stops being a fair stranger.',
          url: 'https://arxiv.org/abs/1902.10811',
        },
      ],
      tools: ['sklearn.model_selection.train_test_split', 'StratifiedKFold', 'StratifiedShuffleSplit', 'GroupShuffleSplit'],
      refs: [
        { label: 'scikit-learn 1.4: train_test_split', url: 'https://scikit-learn.org/1.4/modules/generated/sklearn.model_selection.train_test_split.html' },
        { label: 'scikit-learn 1.4: StratifiedShuffleSplit', url: 'https://scikit-learn.org/1.4/modules/generated/sklearn.model_selection.StratifiedShuffleSplit.html' },
        { label: 'Recht et al., Do ImageNet Classifiers Generalize to ImageNet? (ICML 2019)', url: 'https://proceedings.mlr.press/v97/recht19a.html' },
      ],
    },
    editorial: [
      'One pass groups indices by label, one shuffle per class, one slice per class, then two sorts. That is O(n log n) time because of the final sort (O(n) without it) and O(n) extra space for the index lists.',
      'In real projects call train_test_split(X, y, test_size=0.2, stratify=y, random_state=42). For model selection, StratifiedKFold applies the same idea to every fold of cross-validation.',
    ],
    terms: ['train-test-split', 'data-leakage', 'label'],
  },
  {
    slug: 'ml-standard-scaler',
    title: 'Write a standard scaler',
    domain: 'data',
    side: 'ml',
    kind: 'code',
    track: 'Machine learning',
    level: 'Easy',
    points: 100,
    minutes: 15,
    live: true,
    summary: 'Rebuild scikit-learn\'s StandardScaler with numpy, including the standard deviation it actually uses and the constant-column edge case.',
    lesson: [
      'A placement-prediction dataset has CGPA (6 to 10), number of backlogs (0 to 5) and family income in rupees (lakhs). Any model that measures distance between students, or takes gradient steps, will see income as thousands of times more important than CGPA, only because its numbers are bigger.',
      'Standardising fixes that. For each column, subtract its mean and divide by its standard deviation. Every feature now has mean 0 and standard deviation 1, so "one unit" means "one typical spread" for all of them.',
      'scikit-learn\'s StandardScaler does this with a fit / transform split: fit learns the mean and spread from training data, transform applies those same numbers to any data later. You will rebuild it and match it to the last decimal, which means using the same kind of standard deviation it uses.',
    ],
    hood: {
      text: [
        'The scaler computes z = (x - u) / s column by column, where u is the training mean and s the training standard deviation. The scikit-learn docs state it uses a biased estimator for s, equivalent to numpy.std(x, ddof=0): divide the squared deviations by n, not n - 1. numpy\'s std already defaults to ddof=0, but pandas\' .std() defaults to ddof=1, so mixing the two gives slightly different numbers.',
        'A constant column has s = 0 and (x - u) / 0 is NaN. StandardScaler leaves such a column unscaled by setting its scaling factor to 1, so the output is all zeros. numpy.where(s == 0, 1.0, s) does the same in one vectorised step.',
        'fit must store its statistics (mean_ and scale_) and transform must only read them. If transform recomputed the mean on test data, every test batch would be centred on itself and the model would see inputs that do not mean the same thing as during training.',
      ],
    },
    task: {
      statement: [
        'Complete the class MyStandardScaler with fit(X) (stores mean_ and scale_, one value per column, and returns self), transform(X) and fit_transform(X).',
        'Use the population standard deviation (ddof=0) and a scale_ of 1.0 for any column with zero spread.',
      ],
      example: 's = MyStandardScaler().fit([[0, 0], [0, 0], [1, 1], [1, 1]])\ns.mean_              ->  [0.5, 0.5]\ns.transform([[2, 2]])  ->  [[3.0, 3.0]]   # (2 - 0.5) / 0.5',
      rules: ['numpy only, no sklearn (the tests compare you against it).', 'transform reuses the statistics from fit.', 'No NaN for constant columns.'],
    },
    hints: [
      'X.mean(axis=0) gives one mean per column.',
      'The starter passes ddof=1. Which one does StandardScaler use? Check the hood section.',
      'std = X.std(axis=0); self.scale_ = np.where(std == 0, 1.0, std).',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Fitting the scaler on the whole dataset before the train/test split: the test rows leak into the mean and spread.',
        'Calling fit_transform on the test set instead of transform, so it is scaled with its own statistics.',
        'Scaling things that should not be scaled, such as the target of a classifier or one-hot columns you want to keep as 0/1.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'scikit-learn\'s "Importance of Feature Scaling" example',
          year: '2024',
          text: 'On the UCI wine dataset, proline ranges up to about 1,000 while hue stays between 1 and 10, so an unscaled k-NN model is driven by proline alone. In the same example a PCA plus logistic regression pipeline scores 35.19% test accuracy without scaling and 96.30% with a StandardScaler in front.',
          url: 'https://scikit-learn.org/1.4/auto_examples/preprocessing/plot_scaling_importance.html',
        },
      ],
      tools: ['sklearn.preprocessing.StandardScaler', 'MinMaxScaler', 'RobustScaler', 'sklearn.pipeline.Pipeline'],
      refs: [
        { label: 'scikit-learn 1.4: StandardScaler', url: 'https://scikit-learn.org/1.4/modules/generated/sklearn.preprocessing.StandardScaler.html' },
        { label: 'scikit-learn 1.4: Importance of Feature Scaling', url: 'https://scikit-learn.org/1.4/auto_examples/preprocessing/plot_scaling_importance.html' },
        { label: 'pandas 2.2: Series.std (ddof defaults to 1)', url: 'https://pandas.pydata.org/pandas-docs/version/2.2/reference/api/pandas.Series.std.html' },
      ],
    },
    editorial: [
      'fit is two column reductions (mean and std), O(n x d) time and O(d) memory for the stored statistics; transform is one broadcast subtraction and division, also O(n x d). No Python loops over rows.',
      'In practice put the scaler inside a Pipeline with the model, so cross-validation refits it on each training fold automatically and it can never see the validation rows.',
    ],
    terms: ['normalisation', 'standard-deviation', 'feature', 'data-leakage'],
  },
  {
    slug: 'ml-knn',
    title: 'k-nearest neighbours from scratch',
    domain: 'data',
    side: 'ml',
    kind: 'code',
    track: 'Machine learning',
    level: 'Medium',
    points: 200,
    minutes: 30,
    live: true,
    summary: 'Classify points by asking their k closest neighbours to vote, with clear tie rules, and match scikit-learn\'s KNeighborsClassifier.',
    lesson: [
      'A new student joins your hostel wing and you want to guess which club they will join. Look at the five seniors whose timetable, home state and hobbies are most like theirs, and go with what most of those five chose. That is k-nearest neighbours: no formula is learned, the training data itself is the model.',
      '"Most like" needs a distance. With numeric features, Euclidean distance (straight-line distance) is the usual start. The k in k-NN controls how many neighbours vote: k = 1 copies the closest point and is thrown off by any mislabelled row, while a larger k smooths decisions out but can blur small groups away.',
      'Votes can tie, and distances can tie. A good implementation states what it does in both cases, so the same input always gives the same answer. You will write a vectorised version and check it against scikit-learn.',
    ],
    hood: {
      text: [
        'For n_test test rows and n_train training rows, broadcasting X_test[:, None, :] - X_train[None, :, :] builds an (n_test, n_train, d) array of differences; squaring and summing over the last axis gives every squared distance at once. The square root is not needed for ranking, because sqrt keeps order.',
        'np.argsort(row, kind="stable") ranks training rows by distance, keeping the earlier row first when distances are equal. The first k indices are the neighbours. Counting their labels in a dict and remembering the rank at which each label was first seen lets you break vote ties by "closest neighbour wins".',
        'Cover and Hart showed in 1967 that, with enough data, the error of the 1-nearest-neighbour rule is at most twice the lowest error any classifier could reach (the Bayes error). The cost is at prediction time: a brute-force search is O(n_train x d) per query, which is why libraries offer KD-trees and ball trees.',
      ],
    },
    task: {
      statement: [
        'Write knn_predict(X_train, y_train, X_test, k=3) returning a list with one predicted label per row of X_test.',
        'Use Euclidean distance. Equal distances: the training row that comes first wins. Tied vote: among the labels with the most votes, pick the one with the closest neighbour.',
      ],
      example: 'X = [[0, 0], [1, 0], [2, 0], [3, 0], [10, 0]]\ny = ["a", "b", "b", "b", "a"]\nknn_predict(X, y, [[0.2, 0]], k=3)  ->  ["b"]   # neighbours a, b, b',
      rules: ['numpy only, no sklearn.', 'Labels can be any value, such as strings.', 'Must handle 500 training rows and 200 test rows quickly.'],
    },
    hints: [
      'The starter already ranks distances; it just stops after order[0].',
      'Take order[:k], count each label, and remember the rank where each label first appeared.',
      'Pick min(votes, key=lambda lab: (-count[lab], first_rank[lab])). For speed, compute all distances with broadcasting before the loop.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Forgetting to scale features: a column in rupees outvotes a column in years, and the "nearest" neighbours are only nearest in rupees.',
        'Using an even k for two classes without a tie rule, so results change with row order.',
        'Testing on the training data with k = 1: every point is its own nearest neighbour, so the accuracy is always 100% and means nothing.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Cover and Hart, "Nearest neighbor pattern classification"',
          year: '1967',
          text: 'This IEEE Transactions on Information Theory paper proved that, for large samples, the nearest-neighbour rule\'s error is bounded by twice the Bayes error, which is why such a simple method remains a standard baseline.',
          url: 'https://doi.org/10.1109/TIT.1967.1053964',
        },
      ],
      tools: ['sklearn.neighbors.KNeighborsClassifier', 'KDTree / BallTree', 'FAISS for large vector search', 'numpy broadcasting'],
      refs: [
        { label: 'scikit-learn 1.4: Nearest neighbours', url: 'https://scikit-learn.org/1.4/modules/neighbors.html' },
        { label: 'scikit-learn 1.4: Importance of Feature Scaling (k-NN on wine)', url: 'https://scikit-learn.org/1.4/auto_examples/preprocessing/plot_scaling_importance.html' },
        { label: 'Cover and Hart (1967), DOI 10.1109/TIT.1967.1053964', url: 'https://doi.org/10.1109/TIT.1967.1053964' },
      ],
    },
    editorial: [
      'Compute the full distance matrix with broadcasting, argsort each row stably, and vote over the first k. Time is O(n_test x n_train x d) for distances plus O(n_test x n_train log n_train) for the sorts; np.argpartition can cut the sort to linear time when n_train is large. Memory is O(n_test x n_train x d) for the broadcast, so very large inputs should be processed in chunks.',
      'There is no training step at all, which is both the charm and the cost of k-NN: prediction does all the work. For millions of points, approximate nearest-neighbour indexes trade a little accuracy for a big speed-up.',
    ],
    terms: ['classification', 'feature', 'normalisation', 'overfitting'],
  },
  {
    slug: 'ml-linear-regression',
    title: 'Predict house rent with linear regression',
    domain: 'data',
    side: 'ml',
    kind: 'code',
    track: 'Machine learning',
    level: 'Easy',
    points: 100,
    minutes: 15,
    live: true,
    summary: 'Fit scikit-learn\'s LinearRegression to flat listings, then measure its error honestly on flats it has never seen.',
    lesson: [
      'You and three friends are hunting for a flat near campus for your final year. Listings give the area in square feet, the number of bedrooms and the distance to college, and you want to know whether Rs 24,000 a month is fair or too much.',
      'Linear regression assumes rent is roughly a base amount plus a fixed number of rupees per square foot, plus something per bedroom, minus something per kilometre. It picks those numbers so the squared prediction errors on known listings are as small as possible, and the learned coefficients are readable: "about Rs 12 per extra square foot".',
      'The trap is judging the model on the same flats it learned from. Here you hold back 20% of the listings, fit on the rest, and report the mean absolute error (MAE) on the held-back flats: the typical number of rupees the model is off by on a flat it has not seen.',
    ],
    hood: {
      text: [
        'LinearRegression solves ordinary least squares: find w and b that minimise the sum of (X w + b - y) squared. After fit, coef_ holds one weight per feature column, in the order of the columns you passed, and intercept_ holds b.',
        'train_test_split(X, y, test_size=0.2, random_state=seed) shuffles the rows with a fixed seed and returns X_train, X_test, y_train, y_test in that order. Passing the same random_state gives the same split every time, which is what lets the tests recompute your exact MAE.',
        'MAE = mean of |prediction - actual|. With rent noise that has a standard deviation of Rs 1,500, even a perfect model has a test MAE near Rs 1,200, because the average absolute value of normal noise is about 0.8 of its standard deviation. A training MAE well below that would be a sign of overfitting, not skill.',
      ],
    },
    task: {
      statement: [
        'Write fit_rent(df, features=FEATURES, seed=0) where df is a pandas DataFrame with the feature columns and a "rent" column.',
        'Split with train_test_split(X, y, test_size=0.2, random_state=seed), fit LinearRegression on the training part only, and return (model, mae) with mae the mean absolute error on the test part.',
      ],
      example: 'model, mae = fit_rent(df)\ndict(zip(FEATURES, model.coef_))  ->  {"area_sqft": ~12, "bedrooms": ~3000, "distance_km": ~-900}\nmae  ->  ~1200   # rupees, on held-out flats',
      rules: ['Use only the columns listed in features.', 'Fit on the training split only.', 'scikit-learn, pandas and numpy are all allowed.'],
    },
    hints: [
      'The starter already imports train_test_split; it just never calls it.',
      'X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=seed).',
      'Fit on (X_train, y_train) and compute mean_absolute_error(y_test, model.predict(X_test)).',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Reporting the training error: the model has already seen those rents, so the number is optimistic.',
        'Reading coefficients as causes. Bedrooms and area are correlated, so the bedroom coefficient means "extra rent for one more bedroom at the same area", not "what a bedroom is worth".',
        'Extrapolating: a model fitted on 350 to 1,800 sq ft flats has no evidence about a 5,000 sq ft villa.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'scikit-learn removes the Boston housing dataset',
          year: '2022',
          text: 'load_boston was deprecated in scikit-learn 1.0 and removed in 1.2 because the dataset includes an engineered variable that assumed racial self-segregation had a positive effect on house prices. The maintainers point learners to the California housing data instead, a reminder to ask how a dataset was built before fitting it.',
          url: 'https://scikit-learn.org/1.1/modules/generated/sklearn.datasets.load_boston.html',
        },
      ],
      tools: ['sklearn.linear_model.LinearRegression', 'sklearn.metrics.mean_absolute_error', 'statsmodels OLS', 'pandas'],
      refs: [
        { label: 'scikit-learn 1.4: LinearRegression', url: 'https://scikit-learn.org/1.4/modules/generated/sklearn.linear_model.LinearRegression.html' },
        { label: 'scikit-learn 1.4: train_test_split', url: 'https://scikit-learn.org/1.4/modules/generated/sklearn.model_selection.train_test_split.html' },
        { label: 'scikit-learn 1.1: load_boston deprecation notice', url: 'https://scikit-learn.org/1.1/modules/generated/sklearn.datasets.load_boston.html' },
      ],
    },
    editorial: [
      'Split, fit on train, score on test: four lines. LinearRegression solves least squares with a direct solver, roughly O(n x d^2) time for n rows and d features, which is instant for a few thousand listings.',
      'A natural next step is to compare the MAE with a baseline that always predicts the median rent; a model is only useful if it clearly beats that.',
    ],
    terms: ['regression', 'train-test-split', 'loss-function', 'overfitting'],
  },
  {
    slug: 'ml-confusion-matrix',
    title: 'Build a confusion matrix',
    domain: 'data',
    side: 'ml',
    kind: 'code',
    track: 'Machine learning',
    level: 'Easy',
    points: 100,
    minutes: 15,
    live: true,
    summary: 'Count every kind of right and wrong answer a classifier gives, in exactly the layout scikit-learn uses.',
    lesson: [
      'Your transaction classifier at a fintech internship reports 99.8% accuracy. Your manager asks one question: how many of the actual frauds did it catch? A single accuracy number cannot answer that, but a confusion matrix can.',
      'A confusion matrix is a table of counts. Each row is what the sample really was, each column is what the model said. The diagonal holds the correct answers; every cell off the diagonal is a specific kind of mistake, such as "fraud called normal" or "normal called fraud", and those mistakes usually cost very different amounts.',
      'Precision, recall, F1 and accuracy are all computed from this table, so getting its layout right matters. You will build it by hand and match scikit-learn cell for cell, including its label ordering rules.',
    ],
    hood: {
      text: [
        'scikit-learn defines C[i, j] as the number of samples whose true label is the i-th class and whose predicted label is the j-th class: rows are truth, columns are predictions. For binary labels [0, 1] this gives [[TN, FP], [FN, TP]], so confusion_matrix(...).ravel() unpacks as tn, fp, fn, tp.',
        'When labels is not given, the classes are every value that appears in y_true or y_pred, in sorted order. A label the model predicted but that never really occurred still gets its own row (of zeros) and column. Passing labels reorders the matrix or keeps only a subset; pairs involving other labels are left out.',
        'Building it is one pass: map each label to an index with a dict, then add 1 to cell [index(true)][index(pred)] for each pair. That is O(n + c^2) time for n samples and c classes.',
      ],
    },
    task: {
      statement: [
        'Write confusion(y_true, y_pred, labels=None) that returns the matrix as a list of lists of ints, with rows for true labels and columns for predicted labels.',
        'If labels is None, use the sorted union of labels in y_true and y_pred. Skip pairs whose true or predicted label is not in labels.',
      ],
      example: 'confusion([0, 1, 0, 1], [1, 1, 1, 0])  ->  [[0, 2], [1, 1]]\n# TN=0, FP=2, FN=1, TP=1',
      rules: ['Count by hand, no sklearn.', 'Labels can be strings or numbers.', 'Must match sklearn.metrics.confusion_matrix.'],
    },
    hints: [
      'The starter has the right setup; look carefully at which index it uses for the row.',
      'Row = true label, column = predicted label: m[pos[t]][pos[p]] += 1.',
      'Before counting, check that both t and p are in pos, so a labels subset does not raise KeyError.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Transposing the matrix. Not every tool or textbook puts the truth in rows, so check the axis labels before reading FP and FN off a chart.',
        'Reading raw counts on imbalanced data: a column-normalised or row-normalised matrix (the normalize argument) shows rates that are easier to compare.',
        'Letting the label order change between runs; pass labels explicitly when you compare matrices from different models or data sets.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Credit card fraud dataset on Kaggle',
          year: '2013',
          text: 'A widely used public dataset of card transactions by European cardholders in September 2013 has 492 frauds among 284,807 transactions, 0.172%. A model that predicts "not fraud" every time is over 99.8% accurate and catches nothing, which only the confusion matrix makes obvious.',
          url: 'https://paperswithcode.com/dataset/kaggle-credit-card-fraud-dataset',
        },
      ],
      tools: ['sklearn.metrics.confusion_matrix', 'ConfusionMatrixDisplay', 'classification_report', 'pandas.crosstab'],
      refs: [
        { label: 'scikit-learn 1.4: confusion_matrix', url: 'https://scikit-learn.org/1.4/modules/generated/sklearn.metrics.confusion_matrix.html' },
        { label: 'Credit card fraud dataset description', url: 'https://paperswithcode.com/dataset/kaggle-credit-card-fraud-dataset' },
      ],
    },
    editorial: [
      'A label-to-index dict plus one loop over zip(y_true, y_pred) is all it takes: O(n) to count, O(c^2) to allocate the matrix, and the dict makes each lookup O(1) instead of a list.index scan.',
      'Once you have the matrix, every common metric is a line away: accuracy is the trace over the total, recall for class i is C[i][i] over row i, precision is C[i][i] over column i.',
    ],
    terms: ['confusion-matrix', 'accuracy', 'precision', 'recall', 'classification'],
  },
  {
    slug: 'ml-softmax',
    title: 'A numerically stable softmax',
    domain: 'data',
    side: 'ml',
    kind: 'code',
    track: 'Machine learning',
    level: 'Easy',
    points: 100,
    minutes: 15,
    live: true,
    summary: 'Turn raw model scores into probabilities without overflowing, for a single example or a whole batch.',
    lesson: [
      'A digit recogniser for scanned exam roll numbers outputs ten raw scores, one per digit. To say "92% sure this is a 7", those scores have to become probabilities that are positive and add up to 1. Softmax does exactly that, and it sits at the end of almost every classifier network.',
      'The formula is short: raise e to each score and divide by the total. Written literally, it breaks as soon as scores get large. In float64, exp(1000) is infinity, and infinity divided by infinity is NaN, so a confident model suddenly outputs garbage.',
      'The fix is one line of algebra, and you will apply it along the right axis so a batch of examples, one per row, is handled in a single vectorised call.',
    ],
    hood: {
      text: [
        'softmax(z)_i = exp(z_i) / sum_j exp(z_j). Multiplying the top and bottom by exp(-c) for any constant c changes nothing, so softmax(z) = softmax(z - c). Choosing c = max(z) makes the largest shifted score 0: no exp can overflow, and at least one term in the sum is exactly 1, so the denominator can never underflow to 0. SciPy\'s softmax documents that it uses this kind of shifting to avoid overflow.',
        'For a batch shaped (examples, classes), the max and the sum must be taken per row: z.max(axis=-1, keepdims=True) keeps a column of shape (examples, 1) that broadcasts back against z. Forgetting keepdims, or reducing over the whole array, quietly mixes examples together.',
        'Transformers apply softmax to attention scores: Attention(Q, K, V) = softmax(Q K^T / sqrt(d_k)) V. The original paper divides by sqrt(d_k) because large dot products push softmax into regions with extremely small gradients, the same "scores too large" problem seen from the training side.',
      ],
    },
    task: {
      statement: [
        'Write softmax(z, axis=-1) that returns an array of the same shape as z with exp(z) / sum(exp(z)) computed along axis.',
        'It must not produce inf or NaN for very large or very negative scores, and must accept lists as well as numpy arrays.',
      ],
      example: 'softmax([1.0, 2.0, 3.0])        ->  [0.090, 0.245, 0.665]\nsoftmax([1000.0, 1001.0, 1002.0])  ->  [0.090, 0.245, 0.665]   # not [nan, nan, nan]',
      rules: ['numpy only, no scipy.', 'Each slice along axis sums to 1.', 'Output shape equals input shape.'],
    },
    hints: [
      'softmax(z) equals softmax(z - c) for any constant c. Which c keeps every exp at most 1?',
      'Subtract z.max(axis=axis, keepdims=True) before calling np.exp.',
      'Divide by e.sum(axis=axis, keepdims=True), not e.sum(), so each row is normalised on its own.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Computing log(softmax(z)) in two steps for a loss: tiny probabilities round to 0 and log(0) is -inf. Use a log-softmax (z - max - log(sum(exp(z - max)))) instead.',
        'Normalising over the wrong axis, so probabilities add up to 1 down a column of different examples instead of across one example\'s classes.',
        'Treating softmax outputs as calibrated confidence. A 0.99 from an overconfident network is not a 99% chance of being right without calibration.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Attention Is All You Need',
          year: '2017',
          text: 'The Transformer paper defines scaled dot-product attention as softmax(Q K^T / sqrt(d_k)) V, scaling the scores because large dot products push softmax into regions with extremely small gradients.',
          url: 'https://arxiv.org/abs/1706.03762',
        },
      ],
      tools: ['scipy.special.softmax', 'scipy.special.log_softmax', 'torch.nn.functional.softmax', 'numpy'],
      refs: [
        { label: 'SciPy: scipy.special.softmax', url: 'https://docs.scipy.org/doc/scipy/reference/generated/scipy.special.softmax.html' },
        { label: 'Vaswani et al., Attention Is All You Need (2017)', url: 'https://arxiv.org/abs/1706.03762' },
      ],
    },
    editorial: [
      'Shift by the max, exponentiate, divide by the sum, all along one axis with keepdims=True. Three vectorised passes over the data: O(n) time and O(n) extra memory for n scores.',
      'In training code you rarely call softmax directly before the loss; frameworks fuse log-softmax with cross-entropy so the same max-shift trick also protects the logarithm.',
    ],
    terms: ['classification', 'loss-function'],
  },
] satisfies Challenge[]
