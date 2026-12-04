// Data Science & ML challenges. Code lives in ./<slug>/starter.py, tests.py and solution.py.
import type { Challenge } from './challenges'

export const DATA_CHALLENGES: Challenge[] = [
  {
    slug: 'ml-spam-filter',
    title: 'Train an SMS spam filter',
    domain: 'data',
    side: 'ml',
    kind: 'code',
    track: 'Machine learning',
    level: 'Medium',
    points: 200,
    minutes: 30,
    live: true,
    summary: 'Turn text into numbers, train a classifier with scikit-learn, and score at least 90% on messages it has never seen.',
    lesson: [
      'Every "Congratulations, you won" SMS your phone hides was caught by a text classifier. It learned from labelled examples which words show up in spam and which show up in normal messages, then applies that to new messages.',
      'Models cannot read words, only numbers. TF-IDF turns each message into a vector: one number per word, high when the word is frequent in this message but rare across all messages. Naive Bayes then learns how likely each word is in spam versus ham.',
      'The test that matters is unseen data. A model that only remembers its training messages is useless; the hidden tests train on 300 messages and grade you on 200 new ones.',
    ],
    hood: {
      text: [
        'TfidfVectorizer lowercases text, splits it into words (and optionally word pairs), and builds the vocabulary from the training messages only. Words it never saw are simply ignored at prediction time.',
        'MultinomialNB multiplies the per-word probabilities (in log space, so they add) and picks the label with the higher total. It trains in milliseconds and is a strong baseline for short texts.',
        'make_pipeline(vectorizer, model) glues the two together, so .fit() and .predict() take raw text and the same preprocessing runs at both steps.',
      ],
    },
    task: {
      statement: [
        'Write train_spam_model(texts, labels). texts is a list of SMS messages; labels is a list of "spam" or "ham".',
        'Return a fitted model whose .predict(list_of_texts) returns one label per message.',
      ],
      example: 'model = train_spam_model(train_texts, train_labels)\nmodel.predict(["free recharge of rs 999 click bit.ly/x9a", "see you at 5pm"])\n# -> ["spam", "ham"]',
      rules: ['Use scikit-learn (it loads automatically the first time).', 'Hidden tests need at least 90% accuracy on 200 unseen messages.', 'Capital letters must not fool the model.'],
    },
    hints: [
      'You need two steps: turn text into numbers, then classify the numbers.',
      'from sklearn.feature_extraction.text import TfidfVectorizer and from sklearn.naive_bayes import MultinomialNB.',
      'model = make_pipeline(TfidfVectorizer(), MultinomialNB()); model.fit(texts, labels); return model.',
    ],
    flip: {
      title: 'Where text classifiers go wrong',
      points: [
        'Data leakage: fitting the vectorizer on all data, test set included, makes scores look better than reality.',
        'Imbalance: if 95% of messages are ham, a model that always says "ham" is 95% accurate and catches nothing. Check precision and recall too.',
        'Spammers adapt: s p a c e d words, look-alike characters and images defeat word counts, so real filters retrain constantly.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'A Plan for Spam',
          year: '2002',
          text: 'Paul Graham\'s essay showed that a simple statistical filter over word probabilities could catch almost all spam with almost no false alarms, and statistical filters spread into email clients and servers soon after.',
          url: 'https://www.paulgraham.com/spam.html',
        },
      ],
      tools: ['scikit-learn', 'pandas', 'Hugging Face transformers (for larger models)', 'MLflow for tracking experiments'],
      refs: [
        { label: 'scikit-learn: Naive Bayes', url: 'https://scikit-learn.org/stable/modules/naive_bayes.html' },
        { label: 'scikit-learn: text feature extraction', url: 'https://scikit-learn.org/stable/modules/feature_extraction.html#text-feature-extraction' },
      ],
    },
    editorial: [
      'A pipeline of TfidfVectorizer (with word pairs via ngram_range=(1, 2)) and MultinomialNB clears 90% comfortably. TfidfVectorizer lowercases by default, which handles the capital-letters test.',
      'Try swapping MultinomialNB for LogisticRegression and compare. On short texts the two are close; Naive Bayes trains faster, logistic regression often wins with more data.',
    ],
  },
  {
    slug: 'data-clean-marks',
    title: 'Clean a messy marks sheet',
    domain: 'data',
    side: 'analysis',
    kind: 'code',
    track: 'Data wrangling',
    level: 'Easy',
    points: 100,
    minutes: 20,
    live: true,
    summary: 'Fix names, drop duplicates and turn text marks into numbers with pandas, without touching the original data.',
    lesson: [
      'Real data arrives messy: extra spaces, inconsistent capitals, "absent" typed where a number should be, the same row pasted twice. Every analysis after this step inherits its mistakes.',
      'pandas gives you the tools: string methods on whole columns at once, to_numeric to convert text to numbers, and drop_duplicates and dropna to remove bad rows.',
    ],
    hood: {
      text: [
        'df["name"].str.strip().str.title() runs on every row in one call. Order matters: fix the names first, otherwise " asha" and "Asha" are not duplicates yet.',
        'pd.to_numeric(column, errors="coerce") turns anything that is not a number into NaN (missing), so one dropna removes "absent", empty cells and None together.',
        'Filtering returns a slice with the old row labels; reset_index(drop=True) numbers them 0, 1, 2 again.',
      ],
    },
    task: {
      statement: [
        'Write clean_marks(df) for a DataFrame with columns name, subject, marks.',
        'Return a new DataFrame: names trimmed and in Title Case, marks as numbers, rows with missing, non-numeric or out-of-range marks removed, exact duplicates removed, sorted by name with a fresh index.',
      ],
      example: '   name      subject  marks          name   subject  marks\n0  "  asha "  Maths   "78"     ->  0  Asha    Maths    78\n1  Kiran     Maths   "91"         1  Kiran   Maths    91\n2  kiran     Maths   "91"   (duplicate after fixing the name)\n3  PRIYA     Maths   absent  (dropped)',
      rules: ['Marks from 0 to 100 inclusive are valid.', 'Do not modify the DataFrame you are given.', 'Keep the columns name, subject, marks in that order.'],
    },
    hints: [
      'Start with out = df.copy() so the caller\'s data stays untouched.',
      'Fix names, convert marks with pd.to_numeric(..., errors="coerce"), then filter.',
      'Finish with drop_duplicates(), sort_values("name") and reset_index(drop=True).',
    ],
    flip: {
      title: 'Common cleaning mistakes',
      points: [
        'Dropping duplicates before normalising text, so near-duplicates survive.',
        'Filling missing marks with 0, which silently drags averages down; decide deliberately between dropping, filling and flagging.',
        'Editing the caller\'s DataFrame in place, which breaks code that uses the raw data later.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Genes renamed because of spreadsheets',
          year: '2020',
          text: 'The HUGO Gene Nomenclature Committee renamed 27 human genes, such as MARCH1 to MARCHF1 and SEPT1 to SEPTIN1, because spreadsheet software kept converting their symbols into dates and corrupting research data.',
          url: 'https://www.theregister.com/2020/08/06/excel_gene_names/',
        },
      ],
      tools: ['pandas', 'OpenRefine', 'Great Expectations (data validation)', 'dbt tests'],
      refs: [
        { label: 'pandas: working with missing data', url: 'https://pandas.pydata.org/docs/user_guide/missing_data.html' },
        { label: 'pandas: working with text data', url: 'https://pandas.pydata.org/docs/user_guide/text.html' },
      ],
    },
    editorial: [
      'Copy, normalise names, coerce marks to numbers, drop missing, keep 0 to 100, drop duplicates, sort, reset the index. The order of name-fixing before de-duplication is what the hidden "Zoe" test checks.',
      'In real projects, write these rules down as checks that run every time new data arrives, rather than cleaning by hand once.',
    ],
  },
  {
    slug: 'data-outliers-iqr',
    title: 'Flag suspicious transactions with the IQR rule',
    domain: 'data',
    side: 'analysis',
    kind: 'code',
    track: 'Statistics',
    level: 'Easy',
    points: 100,
    minutes: 15,
    live: true,
    summary: 'Replace a mean-and-standard-deviation check that big outliers fool with Tukey\'s quartile fences.',
    lesson: [
      'An outlier check built on the mean and standard deviation has a weakness: the outliers themselves pull the mean and inflate the standard deviation, so two big frauds can hide each other.',
      'Quartiles do not move much when a few extreme values appear. Tukey\'s fences flag anything more than 1.5 times the interquartile range (IQR) below the first quartile or above the third.',
    ],
    hood: {
      text: [
        'Q1 is the value below which 25% of the data falls, Q3 the value below which 75% falls; IQR = Q3 - Q1 is the width of the middle half.',
        'Lower fence = Q1 - 1.5 x IQR, upper fence = Q3 + 1.5 x IQR. np.percentile(values, [25, 75]) gives both quartiles in one call.',
      ],
    },
    task: {
      statement: ['Write iqr_outliers(values): return the 0-based positions of values outside Tukey\'s fences, in ascending order, as plain ints.'],
      example: 'iqr_outliers([120, 130, 125, 128, 122, 9800, 127, 124])  ->  [5]',
      rules: ['Use numpy\'s default percentile method.', 'Accept lists or tuples.', 'Values exactly on a fence are not outliers.'],
    },
    hints: [
      'Convert to a numpy array of floats first.',
      'q1, q3 = np.percentile(v, [25, 75]); iqr = q3 - q1.',
      'np.flatnonzero((v < lo) | (v > hi)) gives the positions; wrap each in int().',
    ],
    flip: {
      title: 'When the IQR rule misleads',
      points: [
        'Skewed data such as salaries or transaction amounts has a long right tail, so many normal large values get flagged; a log transform first often helps.',
        'An outlier is a question, not an answer: a huge purchase can be fraud or a wedding.',
        'With tiny samples the quartiles themselves are unstable.',
      ],
    },
    industry: {
      incidents: [],
      tools: ['numpy', 'pandas describe()', 'box plots in matplotlib or seaborn', 'Isolation Forest for many features'],
      refs: [
        { label: 'numpy.percentile', url: 'https://numpy.org/doc/stable/reference/generated/numpy.percentile.html' },
        { label: 'Box plot and Tukey\'s fences', url: 'https://en.wikipedia.org/wiki/Box_plot' },
      ],
    },
    editorial: [
      'Four lines: quartiles, IQR, fences, positions outside. The hidden test with two large values next to each other is exactly where mean plus two standard deviations fails.',
      'Box plots draw these same fences as their whiskers, so you can sanity-check your answer visually.',
    ],
  },
  {
    slug: 'data-region-summary',
    title: 'Summarise sales by region',
    domain: 'data',
    side: 'analysis',
    kind: 'code',
    track: 'Data wrangling',
    level: 'Medium',
    points: 150,
    minutes: 25,
    live: true,
    summary: 'Group, aggregate and rank with pandas: revenue, order count and best-selling product per region.',
    lesson: [
      'Most business questions are group-by questions: revenue per region, signups per week, failures per server. pandas does the split, apply and combine in one chain.',
      'The trick in this task is that "top product" needs a second, finer grouping (region and product) before you can pick a winner per region.',
    ],
    hood: {
      text: [
        'df.assign(revenue=df["units"] * df["price"]) adds a column to a copy without touching the original.',
        'groupby("region").agg(revenue=("revenue", "sum"), orders=("revenue", "size")) uses named aggregation: new column name = (source column, function).',
        'Sorting by region, revenue (descending) and product, then drop_duplicates("region"), keeps the first and therefore best product per region, with ties broken alphabetically.',
      ],
    },
    task: {
      statement: [
        'Write region_summary(df) for columns region, product, units, price.',
        'Return one row per region (index named region) with columns revenue, orders and top_product, sorted by revenue from highest to lowest.',
      ],
      example: '        revenue  orders  top_product\nregion\nSouth      5500       3       Router\nNorth      4700       3       Switch\nEast       3800       2        Cable',
      rules: ['revenue = sum of units x price.', 'Ties for top product go to the alphabetically first product.', 'Do not change the DataFrame you are given.'],
    },
    hints: [
      'Compute a revenue column first with assign().',
      'Group by both region and product to get revenue per product, then pick the best per region.',
      'Build the region table with named aggregation, then attach top_product; pandas aligns it by the region index.',
    ],
    flip: {
      title: 'How summaries mislead',
      points: [
        'Totals hide averages: a region with more orders can have lower revenue per order.',
        'Missing prices turn into NaN revenue and silently drop out of sums.',
        'A top product by revenue may not be the top by units; say which one you mean.',
      ],
    },
    industry: { incidents: [], tools: ['pandas', 'SQL GROUP BY', 'Power BI / Tableau', 'Polars for large data'], refs: [{ label: 'pandas: group by', url: 'https://pandas.pydata.org/docs/user_guide/groupby.html' }] },
    editorial: [
      'Two groupings: (region, product) for the winner, region for the totals. Sorting with an explicit tie-breaker makes the result deterministic, which is what the hidden tie test checks.',
      'The same pattern in SQL is GROUP BY plus a window function such as ROW_NUMBER() OVER (PARTITION BY region ORDER BY revenue DESC, product).',
    ],
  },
  {
    slug: 'ml-precision-recall',
    title: 'Precision, recall and F1 by hand',
    domain: 'data',
    side: 'ml',
    kind: 'code',
    track: 'Machine learning',
    level: 'Easy',
    points: 100,
    minutes: 15,
    live: true,
    summary: 'See why 95% accuracy can mean a useless model, by computing the metrics that matter yourself.',
    lesson: [
      'If only 5 in 100 messages are spam, a model that never flags anything is 95% accurate and catches zero spam. Accuracy hides that.',
      'Precision asks: of everything flagged, how much was right? Recall asks: of everything that should have been flagged, how much did we catch? F1 is their harmonic mean, high only when both are high.',
    ],
    hood: {
      text: [
        'Count true positives (TP), false positives (FP) and false negatives (FN). Precision = TP / (TP + FP); recall = TP / (TP + FN); F1 = 2 x P x R / (P + R).',
        'When a denominator is zero (nothing predicted positive, or no real positives), the convention here is 0.0, the same default scikit-learn uses with zero_division=0.',
      ],
    },
    task: {
      statement: ['Write precision_recall_f1(y_true, y_pred, positive=1) returning (precision, recall, f1) as floats.'],
      example: 'precision_recall_f1([1, 0, 1, 1, 0, 0], [1, 1, 0, 1, 0, 0])\n# TP=2, FP=1, FN=1  ->  (0.667, 0.667, 0.667)',
      rules: ['Compute by hand, without sklearn.', 'Labels can be any value, such as "spam"; use the positive argument.', 'Return 0.0 instead of dividing by zero.'],
    },
    hints: [
      'One loop over zip(y_true, y_pred) can count TP, FP and FN.',
      'TP: both equal positive. FP: predicted positive, actually not. FN: actually positive, predicted not.',
      'Guard each division: tp / (tp + fp) if tp + fp else 0.0.',
    ],
    flip: {
      title: 'Choosing the metric is a decision',
      points: [
        'Cancer screening wants high recall: missing a case is worse than a false alarm that a second test clears.',
        'A spam filter wants high precision: losing a real message is worse than seeing some spam.',
        'Moving the decision threshold trades one for the other; plot the precision-recall curve before choosing.',
      ],
    },
    industry: { incidents: [], tools: ['sklearn.metrics', 'confusion matrices', 'precision-recall curves'], refs: [{ label: 'scikit-learn: precision, recall and F-measures', url: 'https://scikit-learn.org/stable/modules/model_evaluation.html#precision-recall-f-measure-metrics' }] },
    editorial: [
      'Count TP, FP and FN in one pass, then three guarded divisions. The "useless model" test is the whole lesson: 95% accuracy, 0 recall.',
      'Next time use sklearn.metrics.precision_recall_fscore_support, which also handles many classes.',
    ],
  },
  {
    slug: 'ml-gradient-descent',
    title: 'Linear regression with gradient descent',
    domain: 'data',
    side: 'ml',
    kind: 'code',
    track: 'Machine learning',
    level: 'Medium',
    points: 200,
    minutes: 30,
    live: true,
    summary: 'Write the training loop behind almost every model: compute the error, find its slope, step downhill, repeat.',
    lesson: [
      'Neural networks, logistic regression and linear regression all learn the same way: start with guesses for the weights, measure how wrong the predictions are, and nudge each weight in the direction that reduces the error.',
      'Here you fit y = 3x1 - 2x2 + 5 from noisy data with nothing but numpy, and watch the loop recover the true numbers.',
    ],
    hood: {
      text: [
        'Loss = mean of (prediction - y) squared. Its gradient with respect to w is (2/n) X^T (prediction - y); with respect to b it is (2/n) times the sum of the errors.',
        'Each epoch: w = w - lr x grad_w and b = b - lr x grad_b. Too large a learning rate overshoots and diverges; too small crawls.',
      ],
    },
    task: {
      statement: ['Write fit_linear(X, y, lr=0.1, epochs=2000) that returns (w, b) after batch gradient descent on mean squared error.'],
      example: 'w, b = fit_linear(X, y)\n# w close to [3, -2], b close to 5',
      rules: ['numpy only: no sklearn, no np.linalg solvers.', 'w must have one value per feature.', 'More epochs must lower the loss.'],
    },
    hints: [
      'The starter already computes error = X @ w + b - y each epoch.',
      'grad_w = (2 / n) * X.T @ error and grad_b = (2 / n) * error.sum().',
      'Update both inside the loop: w -= lr * grad_w; b -= lr * grad_b.',
    ],
    flip: {
      title: 'When gradient descent struggles',
      points: [
        'Features on very different scales (age vs income) make the loss surface a narrow valley; standardise features first.',
        'A learning rate that is too high makes the loss explode to infinity.',
        'Real models use mini-batches and optimisers such as Adam, but the update rule is this one at heart.',
      ],
    },
    industry: { incidents: [], tools: ['numpy', 'PyTorch / TensorFlow autograd', 'scikit-learn SGDRegressor'], refs: [{ label: 'scikit-learn: stochastic gradient descent', url: 'https://scikit-learn.org/stable/modules/sgd.html' }] },
    editorial: [
      'Two lines inside the loop are the whole algorithm. Vectorised numpy keeps it fast: no Python loop over rows.',
      'Check yourself: compare against np.linalg.lstsq outside the challenge; both should agree to two decimals.',
    ],
  },
]
