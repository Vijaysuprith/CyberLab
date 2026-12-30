// Batch 6, Data Science & ML (harder): Welch's t-test, Simpson's paradox, Holt's trend method, byte-pair
// encoding, language identification, logistic regression, ROC AUC, k-fold cross-validation, PCA, Gaussian
// naive Bayes, backpropagation and scaled dot-product attention, all from scratch.
// Code lives in ../<slug>/starter.py, tests.py and solution.py.
import type { Challenge } from '../challenges'

export default [
  {
    slug: 'data-welch-t',
    title: "Welch's t-test by hand",
    domain: 'data',
    side: 'analysis',
    kind: 'code',
    track: 'Statistics',
    level: 'Hard',
    points: 300,
    minutes: 50,
    live: true,
    summary: 'Compare two group means when their spreads differ: the t statistic, Welch-Satterthwaite degrees of freedom and an exact p-value, with no scipy.',
    lesson: [
      'Your department wants to know if students with 9 am labs sleep less. You have 7 lab students who all report around 7 to 8 hours, and 9 students without labs whose answers swing from 4 hours to 9.4. A senior runs a t-test in a spreadsheet and gets one p-value; you get another. The difference is whether the test assumed both groups have the same spread.',
      'Student\'s classic two-sample t-test pools the two variances into one. When the groups differ in size and spread, that pooled number is wrong for both, and the p-value can be far too confident. Welch\'s version (1947) gives each group its own variance and then works out how many degrees of freedom the combined estimate is really worth.',
      'Those degrees of freedom are usually not a whole number, so you cannot look the answer up in a printed table. You need the t distribution itself for any df, which means computing a special function: the regularised incomplete beta. That is what scipy does underneath, and here you build it yourself.',
    ],
    hood: {
      text: [
        'With sample variances v1, v2 (divide by n - 1) and sizes n1, n2, let s1 = v1 / n1 and s2 = v2 / n2. Then t = (mean1 - mean2) / sqrt(s1 + s2). The Welch-Satterthwaite equation approximates the degrees of freedom as df = (s1 + s2)^2 / (s1^2 / (n1 - 1) + s2^2 / (n2 - 1)). It always lies between min(n1, n2) - 1 and n1 + n2 - 2, and equals n1 + n2 - 2 when sizes and variances are equal.',
        'For Student\'s t with df degrees of freedom, the two-sided tail P(|T| >= |t|) equals I_x(df/2, 1/2) with x = df / (df + t^2), where I is the regularised incomplete beta function. One-sided tails are half of that, or one minus half, depending on the sign of t.',
        'I_x(a, b) is computed from a continued fraction (Lentz\'s method, as in Numerical Recipes): a front factor x^a (1 - x)^b / (a B(a, b)), built from math.lgamma to avoid overflow, times a fraction that converges in a few dozen terms. When x is above (a + 1) / (a + b + 2) the fraction converges slowly, so you use the symmetry I_x(a, b) = 1 - I_{1-x}(b, a) instead.',
      ],
    },
    task: {
      statement: [
        'Write welch_t_test(a, b, alternative="two-sided") returning {"t": t, "df": df, "p": p} for the difference mean(a) - mean(b). Use only the standard library (math.lgamma is allowed); no scipy.',
        'alternative is "two-sided" (P(|T| >= |t|)), "greater" (P(T >= t)) or "less" (P(T <= t)).',
      ],
      example: 'welch_t_test([7.1, 6.4, 8.0, 7.7, 6.9, 7.5, 8.2],\n             [6.0, 5.8, 6.6, 7.0, 5.5, 6.1, 9.4, 4.0, 6.3])\n->  {"t": 2.0524, "df": 11.578, "p": 0.06345}     # pooled df would say 14',
      rules: [
        'Sample variances divide by n - 1. df may be fractional; do not round it.',
        'p must match scipy.stats.ttest_ind(a, b, equal_var=False) to about 8 significant figures, including for df in the thousands and for small p.',
        'Raise ValueError if either group has fewer than 2 values, both variances are 0, or alternative is unknown.',
      ],
    },
    hints: [
      'Get t and df first and check them against the example; only then worry about the p-value.',
      'Write betainc(a, b, x) with the continued fraction, and a front factor exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a log x + b log(1 - x)). Use the symmetry when x > (a + 1) / (a + b + 2).',
      'Two-sided p = betainc(df / 2, 0.5, df / (df + t * t)). For "greater", take half of that when t > 0 and one minus half when t <= 0; "less" is "greater" with -t.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Using n1 + n2 - 2 degrees of freedom with unpooled variances, which mixes two tests and gives a p-value that belongs to neither.',
        'Replacing the t distribution with the normal distribution, which is noticeably too confident for small groups (df around 3 to 15).',
        'Running an equal-variance pre-test and then choosing Student or Welch based on it; the literature recommends using Welch directly.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Welch generalises Student\'s problem',
          year: '1947',
          text: 'B. L. Welch published "The generalization of Student\'s problem when several different population variances are involved" in Biometrika 34, giving the test and degrees-of-freedom approximation used today.',
          url: 'https://en.wikipedia.org/wiki/Welch%27s_t-test',
        },
        {
          name: 'Psychologists told to use Welch by default',
          year: '2017',
          text: 'Delacre, Lakens and Leys argued in the International Review of Social Psychology that equal variances seldom hold in practice, that Student\'s t can then be badly biased, and that Welch\'s test should be the default because it loses little when variances are equal.',
          url: 'https://doaj.org/article/0281c8775a014ae2a55e7f89b78969af',
        },
      ],
      tools: ['scipy.stats.ttest_ind(equal_var=False)', 'R t.test (Welch is the default, var.equal = FALSE)', 'Excel T.TEST with type 3', 'statsmodels'],
      refs: [
        { label: 'Wikipedia: Welch\'s t-test', url: 'https://en.wikipedia.org/wiki/Welch%27s_t-test' },
        { label: 'Wikipedia: Welch-Satterthwaite equation', url: 'https://en.wikipedia.org/wiki/Welch%E2%80%93Satterthwaite_equation' },
        { label: 'SciPy docs: scipy.stats.ttest_ind (equal_var=False performs Welch\'s t-test)', url: 'https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.ttest_ind.html' },
        { label: 'R documentation: t.test (var.equal defaults to FALSE, Welch df)', url: 'https://search.r-project.org/R/refmans/stats/html/t.test.html' },
      ],
    },
    editorial: [
      'Compute the two means and sample variances in two passes, form s1 = v1 / n1 and s2 = v2 / n2, then t and the Welch-Satterthwaite df. The p-value comes from one function, the regularised incomplete beta, evaluated by a continued fraction with the symmetry flip for fast convergence; every alternative is a small transformation of that one number.',
      'The statistic is O(n1 + n2) time and O(1) extra space. The continued fraction needs a number of terms that grows roughly with the square root of the parameters, so even df in the tens of thousands converges in a few hundred iterations, well under a millisecond.',
    ],
    terms: ['mean-median', 'standard-deviation'],
  },
  {
    slug: 'data-simpsons-paradox',
    title: "Spot Simpson's paradox in admissions data",
    domain: 'data',
    side: 'analysis',
    kind: 'code',
    track: 'Statistics',
    level: 'Medium',
    points: 200,
    minutes: 30,
    live: true,
    summary: 'Compare overall admission rates with department-adjusted ones and detect when the gap between two groups reverses.',
    lesson: [
      'The placement cell posts a chart: hostel students got offers at a higher rate than day scholars, so the hostel must help. A friend splits the same numbers by branch and finds day scholars ahead in almost every branch. Both charts are computed correctly. How can both be true?',
      'This is Simpson\'s paradox: a trend in combined data reverses inside every (or most) subgroups, because the groups are spread differently across subgroups with very different base rates. The famous case is UC Berkeley\'s 1973 graduate admissions: men were admitted at 44% and women at 35% overall, yet department by department there was no bias against women. Women had applied more to departments that admitted few applicants of either sex.',
      'The fix is not to pick the chart you like. Compute rates within each stratum and compare the groups as if they had the same mix of strata (standardisation). If the standardised gap points the other way from the raw gap, the raw gap was driven by where people applied, not by how they were treated.',
    ],
    hood: {
      text: [
        'An overall rate is a weighted average of the stratum rates, weighted by where that group applied: overall_g = sum_d (applied_{d,g} / applied_g) * rate_{d,g}. Two groups with identical stratum rates can still differ overall if one puts more weight on low-rate strata.',
        'Direct standardisation replaces each group\'s own weights with one shared set, here each department\'s share of all applicants: adjusted_g = sum_d w_d * rate_{d,g}. Now the only thing that differs between groups is the rate inside each department, so the comparison is like for like.',
        'Standardisation only makes sense over strata where every group is present; a department one group never applied to has no rate to weight. The weights are renormalised over the departments that remain. Repeated rows for the same department and group must be summed as counts first: averaging percentages is how the confusion starts.',
      ],
    },
    task: {
      statement: [
        'Write simpson_report(df) for a DataFrame with columns dept, group, applied, admitted (any number of rows per dept and group). Return a dict with "overall" {group: rate}, "by_dept" {dept: {group: rate}}, "adjusted" {group: standardised rate} and "paradox" (bool).',
      ],
      example: 'Berkeley 1973, six largest departments\noverall   ->  {"men": 0.445, "women": 0.304}\nadjusted  ->  {"men": 0.387, "women": 0.430}\nparadox   ->  True',
      rules: [
        'Sum rows with the same (dept, group) before computing any rate. by_dept only lists groups with applied > 0.',
        'adjusted uses weights w_d = all applicants to d / all applicants to the departments used, over departments that every group applied to.',
        'paradox is True only with exactly two groups whose overall and adjusted differences have opposite signs (both non-zero).',
        'Raise ValueError for a missing column, no rows, negative counts or admitted > applied.',
      ],
    },
    hints: [
      'df.groupby(["dept", "group"])[["applied", "admitted"]].sum() gives you clean counts in one step.',
      'Overall rates come from summing counts by group, never from averaging department rates.',
      'For the adjustment, find the departments where every group has applicants, take their total applicants as weights, divide by the sum, and form sum(weight * rate) for each group.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Averaging department percentages with equal weight, which treats a department with 25 applicants like one with 900.',
        'Concluding discrimination (or its absence) from the aggregate rate alone without looking at how the groups are spread across strata.',
        'Assuming the stratified answer is always right: whether to adjust depends on the causal story, and adjusting for a variable caused by the treatment can create bias.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'UC Berkeley graduate admissions',
          year: '1973',
          text: 'Of 8,442 men and 4,321 women who applied, about 44% and 35% were admitted. Bickel, Hammel and O\'Connell showed in Science (1975) that department by department the data did not show bias against women: women applied more often to departments with low admission rates for everyone.',
          url: 'https://www2.math.upenn.edu/~kazdan/210/notes-misc/gradadmit.html',
        },
      ],
      tools: ['pandas groupby and pivot_table', 'R datasets::UCBAdmissions', 'Excel / Google Sheets pivot tables', 'statsmodels (stratified tables)'],
      refs: [
        { label: 'Bickel, Hammel and O\'Connell, Sex bias in graduate admissions: data from Berkeley, Science 187 (1975) 398-404', url: 'https://www2.math.upenn.edu/~kazdan/210/notes-misc/gradadmit.html' },
        { label: 'R documentation: UCBAdmissions (six largest departments, 1973)', url: 'https://search.r-project.org/R/refmans/datasets/html/UCBAdmissions.html' },
        { label: 'R source: UCBAdmissions counts', url: 'https://svn.r-project.org/browse/R/trunk/src/library/datasets/data/UCBAdmissions.R' },
      ],
    },
    editorial: [
      'Validate the columns and counts, then group once by (dept, group) and sum. Overall rates divide each group\'s summed admitted by summed applied; per-department rates come straight from the grouped table. For the adjustment, keep departments that every group applied to, normalise their total applicants into weights, and take the weighted average of each group\'s rates. The paradox flag compares the signs of the raw and adjusted differences.',
      'The groupby is O(n log n) for n rows (or O(n) with hashing), and everything after it is O(D * G) for D departments and G groups. Memory is the grouped table, O(D * G).',
    ],
    terms: ['dataframe', 'mean-median'],
  },
  {
    slug: 'ts-holt-trend',
    title: "Holt's linear trend method",
    domain: 'data',
    side: 'analysis',
    kind: 'code',
    track: 'Time series',
    level: 'Hard',
    points: 300,
    minutes: 45,
    live: true,
    summary: 'Forecast a growing series by smoothing a level and a slope, add a damped trend, and tune both smoothing constants by one-step error.',
    lesson: [
      'The canteen\'s monthly UPI takings have risen almost every month since the new hostel block opened. Simple exponential smoothing forecasts a flat line at the latest level, so every month it is too low and the vendor runs short of stock. You need a forecast that knows the series is climbing.',
      'Holt\'s linear method (1957) keeps two smoothed quantities: a level (where the series is now) and a trend (how much it grows per step). Each new reading nudges the level towards itself and nudges the trend towards the latest change in level. The forecast is a straight line: level plus k times trend.',
      'Straight lines overshoot in the long run, because nothing grows forever at the same rate. Gardner and McKenzie\'s damped trend (1985) multiplies the trend by phi < 1 at every step, so long forecasts flatten out. Choosing alpha, beta and phi is a fitting problem: pick the values whose one-step-ahead forecasts would have been closest to what actually happened.',
    ],
    hood: {
      text: [
        'The equations (Hyndman and Athanasopoulos, Forecasting: Principles and Practice): forecast y_{t+h|t} = l_t + h b_t; level l_t = alpha y_t + (1 - alpha)(l_{t-1} + b_{t-1}); trend b_t = beta (l_t - l_{t-1}) + (1 - beta) b_{t-1}. The level is a weighted average of the new reading and the forecast for it; the trend is a weighted average of the newest slope and the old one.',
        'With damping, replace b_{t-1} by phi b_{t-1} in both updates and forecast l_t + (phi + phi^2 + ... + phi^h) b_t. The sum converges, so as h grows the forecast tends to l_t + phi b_t / (1 - phi). phi = 1 is the undamped method.',
        'The method needs starting values. A simple convention is l_0 = y_0 and b_0 = y_1 - y_0; libraries often estimate them along with the smoothing constants instead. Fitting minimises the sum of squared one-step errors (y_t - fitted_t)^2; a grid over alpha and beta is slow but transparent, and real libraries use a numerical optimiser on the same objective.',
      ],
    },
    task: {
      statement: [
        'Write holt(y, alpha, beta, h=0, phi=1.0) returning {"level": [n values], "trend": [n values], "fitted": [n - 1 one-step forecasts for t = 1..n-1], "forecast": [h values]}.',
        'Write fit_holt(y, alphas, betas, phi=1.0) returning (alpha, beta, sse) for the grid point with the smallest sum of squared one-step errors.',
      ],
      example: 'holt([10, 12, 15, 16, 20], 0.5, 0.5, h=2)\n->  level    [10, 12, 14.5, 16.375, 19.21875]\n    trend    [2, 2, 2.25, 2.0625, 2.453125]\n    fitted   [12, 14, 16.75, 18.4375]\n    forecast [21.671875, 24.125]',
      rules: [
        'Start with l_0 = y[0], b_0 = y[1] - y[0]. fitted_t = l_{t-1} + phi * b_{t-1}.',
        'fit_holt keeps the first best point on a tie, with alphas in the outer loop.',
        'Raise ValueError if len(y) < 2, alpha or beta is outside [0, 1], phi is outside (0, 1], or h < 0.',
      ],
    },
    hints: [
      'Keep the previous level and trend in two variables; compute the fitted value before you update them.',
      'Update the level first, then use the change between the new and old level to update the trend.',
      'For damped forecasts keep a running sum damp += phi ** k and forecast level + damp * trend. fit_holt is two loops calling holt and summing (y[t] - fitted[t-1]) ** 2.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Updating the trend with the old level after overwriting it, so the slope is always zero.',
        'Scoring the fit on the same reading that was used to update the level, which measures nothing; score the forecast made before the reading arrived.',
        'Extrapolating an undamped trend years ahead from a short history, which produces confident nonsense.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Holt\'s ONR memorandum',
          year: '1957',
          text: 'Charles Holt described exponentially weighted forecasting of trends and seasonals in a Carnegie Institute of Technology memorandum for the US Office of Naval Research. It was reprinted in the International Journal of Forecasting in 2004.',
          url: 'https://econpapers.repec.org/RePEc:eee:intfor:v:20:y:2004:i:1:p:5-10',
        },
        {
          name: 'The damped trend',
          year: '1985',
          text: 'Gardner and McKenzie introduced the damped trend in Management Science (Forecasting trends in time series). Hyndman and Athanasopoulos note that phi is usually restricted to between 0.8 and 0.98.',
          url: 'https://f0nzie.github.io/hyndman-bookdown-rsuite/sec-7-trendmethods.html',
        },
      ],
      tools: ['statsmodels Holt / ExponentialSmoothing', 'R forecast::holt', 'R fable ETS', 'pandas for the series itself'],
      refs: [
        { label: 'Hyndman and Athanasopoulos, Forecasting: Principles and Practice, Trend methods', url: 'https://f0nzie.github.io/hyndman-bookdown-rsuite/sec-7-trendmethods.html' },
        { label: 'Holt, Forecasting seasonals and trends by exponentially weighted moving averages, reprinted in IJF 20(1) (2004)', url: 'https://econpapers.repec.org/RePEc:eee:intfor:v:20:y:2004:i:1:p:5-10' },
      ],
    },
    editorial: [
      'Run one loop over the series carrying (level, trend): record the one-step forecast, update the level as a blend of the reading and the forecast, then update the trend from the change in level, applying phi to the old trend when damping. Forecasts accumulate the damping sum. fit_holt is an exhaustive grid search over the same function with the one-step SSE as the score.',
      'holt is O(n + h) time and O(n) space for the stored level and trend lists (O(1) if you only need the forecast). The grid search is O(A * B * n) for A alphas and B betas, which is fine for a 10 by 10 grid and a few thousand readings.',
    ],
    terms: ['loss-function'],
  },
  {
    slug: 'nlp-language-id',
    title: 'Detect the language with character n-grams',
    domain: 'data',
    side: 'ml',
    kind: 'code',
    track: 'Text & NLP',
    level: 'Medium',
    points: 200,
    minutes: 35,
    live: true,
    summary: 'Tell English, Hinglish and Tanglish apart with a character-trigram naive Bayes model and smoothed log-likelihoods.',
    lesson: [
      'Your college fest\'s feedback form gets replies in English, in Hindi typed in the Roman alphabet ("bhai stall bahut accha tha") and in Tamil typed the same way ("saapadu romba nalla irundhuchu"). Before anyone can read or translate them, a script has to sort them. Checking for Devanagari or Tamil script is useless: everything is in Latin letters.',
      'Languages have fingerprints at the level of letter sequences. English is full of "the", "ing" and "th"; romanised Hindi has "hai", "aa", "kya"; romanised Tamil has "nga", "dhu" and words ending in "u". Count overlapping three-letter windows (character trigrams) in samples of each language and you have a profile.',
      'To classify a new message, ask which language\'s profile makes its trigrams most likely, the multinomial naive Bayes rule. Work in log space so long messages do not underflow, and smooth the counts so a trigram never seen in one language does not make that language impossible.',
    ],
    hood: {
      text: [
        'Normalise first: lowercase, collapse every run of non-letters to one space, and pad with a space on each side, so word starts and ends become n-grams of their own (" hi", "hi "). Then slide a window of n characters along the string.',
        'For each language L with total n-gram count N_L, and a vocabulary of V distinct n-grams seen anywhere in training, the add-alpha estimate is P(g | L) = (count_L(g) + alpha) / (N_L + alpha V). The score of a text is the sum of log P(g | L) over its n-grams (each occurrence counts), which is exactly scikit-learn\'s MultinomialNB with a uniform prior.',
        'n-grams that never appeared in training carry no information about any language and are skipped. Larger n captures more context but needs more data per language; production tools such as fastText train a linear classifier on n-gram features instead of only counting them.',
      ],
    },
    task: {
      statement: [
        'Write char_ngrams(text, n=3), train(samples, n=3, alpha=1.0) where samples is {language: [sentences]}, log_likelihoods(model, text) returning {language: score}, and predict(model, text).',
      ],
      example: 'char_ngrams("Hi, UPI!", 3)\n->  [" hi", "hi ", "i u", " up", "upi", "pi "]\n\npredict(model, "bhai kal ka assignment bhej do yaar")  ->  "hindi"\npredict(model, "enna da inniku class irukka")         ->  "tamil"',
      rules: [
        'Letters are characters where str.isalpha() is True. No letters gives [].',
        'log P(g | L) = log((count + alpha) / (N_L + alpha * V)); skip n-grams not in V; no prior term.',
        'predict breaks ties by the alphabetically first language.',
        'Raise ValueError if samples is empty, alpha <= 0, the training text has no letters, or a text has no known n-gram.',
      ],
    },
    hints: [
      'Build char_ngrams with a loop that appends letters and appends a single space only when the previous character was not a space.',
      'In train, count n-grams per language with collections.Counter, then take the union of all keys as the vocabulary V.',
      'Precompute log probabilities for every n-gram in V per language; scoring is then a sum of dictionary lookups.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'No smoothing: one unseen trigram gives probability 0 and log(0) = -inf, so the language is ruled out by a single typo.',
        'Multiplying probabilities instead of adding logs, which underflows to 0 for every language on a paragraph of text.',
        'Training on very unequal amounts of text per language and then reading raw counts as evidence, instead of normalised probabilities.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'fastText language identification',
          year: '2016',
          text: 'Facebook Research released fastText language identification models (lid.176) that recognise 176 languages, trained on data from Wikipedia, Tatoeba and SETimes.',
          url: 'https://fasttext.cc/docs/en/language-identification',
        },
      ],
      tools: ['fastText lid.176', 'langdetect (Python)', 'scikit-learn CountVectorizer(analyzer="char") + MultinomialNB', 'Lingua'],
      refs: [
        { label: 'fastText: Language identification', url: 'https://fasttext.cc/docs/en/language-identification' },
        { label: 'Joulin et al., Bag of Tricks for Efficient Text Classification (2016)', url: 'https://arxiv.org/abs/1607.01759' },
        { label: 'scikit-learn docs: MultinomialNB', url: 'https://scikit-learn.org/1.4/modules/generated/sklearn.naive_bayes.MultinomialNB.html' },
      ],
    },
    editorial: [
      'Normalise and pad once in char_ngrams. Training is counting: one Counter per language, a shared vocabulary, and a table of smoothed log probabilities. Scoring filters the text\'s n-grams to the vocabulary and sums the table entries per language; predict takes the maximum with an alphabetical tie-break.',
      'Training is O(T) for T characters of training text plus O(L * V) to build the table for L languages. Scoring a text of length m is O(L * m). Memory is O(L * V), a few thousand entries per language for trigrams.',
    ],
    terms: ['classification', 'feature'],
  },
  {
    slug: 'nlp-bpe',
    title: 'Learn byte-pair encoding merges',
    domain: 'data',
    side: 'ml',
    kind: 'code',
    track: 'Text & NLP',
    level: 'Hard',
    points: 300,
    minutes: 45,
    live: true,
    summary: 'Learn subword merges from word counts the way Sennrich et al. did, then segment words the model has never seen.',
    lesson: [
      'You are building a chatbot for your college\'s help desk. Students type "recharged", "rechargeable", "UPI-ing" and words no fixed vocabulary contains. A word-level model maps every one of them to an unknown token; a character-level model sees everything but has to learn spelling from scratch and makes sequences very long.',
      'Byte-pair encoding sits in between. Start from characters, then repeatedly glue together the most frequent adjacent pair of symbols across the corpus. Frequent words become one token, common pieces like "ing" and "re" become tokens, and rare words fall back to smaller pieces, so nothing is ever out of vocabulary.',
      'Sennrich, Haddow and Birch adapted this compression trick for neural machine translation in 2016, and modern language models still tokenise text with variants of it. Learning the merges is a short loop over a dictionary of word counts; the subtle parts are counting pairs correctly and applying merges in the right order.',
    ],
    hood: {
      text: [
        'Each word is a tuple of symbols ending with an end-of-word marker, "low" -> (l, o, w, </w>), so the model can tell "er" at the end of a word from "er" in the middle. Pair counts are weighted by word frequency and never cross word boundaries, so the whole corpus reduces to a dictionary {word: count}.',
        'Each step picks the most frequent pair, adds the merged symbol to the vocabulary and rewrites every word, scanning left to right without overlaps ("a a a" -> "aa a"). The vocabulary size is the number of characters plus the number of merges, the algorithm\'s only hyperparameter. Ties need a rule; here the smallest pair in tuple order wins, so results are reproducible.',
        'To segment a new word, split it into characters plus </w> and apply the learned merges in the order they were learned. A merge can only create symbols that later merges use, so applying them in order gives the same result as greedily applying the earliest-learned pair present. The paper\'s example: a model that never saw "lowest" still splits it into known pieces.',
      ],
    },
    task: {
      statement: [
        'Write learn_bpe(word_counts, num_merges) returning the list of merged pairs in order, and segment(word, merges) returning the list of tokens.',
      ],
      example: 'merges = learn_bpe({"low": 5, "lower": 2, "newest": 6, "widest": 3}, 5)\n->  [("e", "s"), ("es", "t"), ("est", "</w>"), ("l", "o"), ("lo", "w")]\n\nsegment("lowest", merges)  ->  ["low", "est</w>"]',
      rules: [
        'Count every adjacent pair inside each word, weighted by the word\'s count; overlaps count ("a a a" has (a, a) twice).',
        'Pick the highest count; break ties with the smallest pair in Python tuple order. Merge left to right without overlaps. Stop early when no pair is left.',
        'Raise ValueError for num_merges < 0 or an empty word.',
      ],
    },
    hints: [
      'Keep the vocabulary as {tuple_of_symbols: count}; a Counter of pairs is rebuilt from it at every step.',
      'min(pairs, key=lambda p: (-pairs[p], p)) picks the most frequent pair with the tie-break built in.',
      'Write one merge helper that walks a tuple with an index, emitting the joined symbol and skipping two positions on a match; use it in both learn_bpe and segment.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Counting each distinct word once instead of weighting by frequency, so rare words decide the vocabulary.',
        'Replacing substrings in a joined string ("low er" contains "w e"), which merges across symbol boundaries; work on symbol tuples.',
        'Applying merges at segmentation time in frequency order or by longest match instead of the learned order, which produces segmentations the model never saw in training.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Subword units for neural machine translation',
          year: '2016',
          text: 'Sennrich, Haddow and Birch (ACL 2016) adapted byte pair encoding, a 1994 compression algorithm by Gage, to learn subword units, and reported gains of 1.1 and 1.3 BLEU over a back-off dictionary baseline on WMT 15 English-German and English-Russian.',
          url: 'https://aclanthology.org/P16-1162/',
        },
        {
          name: 'GPT-2\'s tokenizer',
          year: '2019',
          text: 'OpenAI\'s GPT-2 tokenises text with a byte-level version of BPE and a vocabulary of 50,257 tokens.',
          url: 'https://huggingface.co/GPT2',
        },
      ],
      tools: ['subword-nmt', 'Hugging Face tokenizers', 'SentencePiece', 'tiktoken'],
      refs: [
        { label: 'Sennrich, Haddow and Birch, Neural Machine Translation of Rare Words with Subword Units (arXiv 1508.07909)', url: 'https://arxiv.org/abs/1508.07909' },
        { label: 'ACL Anthology P16-1162', url: 'https://aclanthology.org/P16-1162/' },
        { label: 'Hugging Face model card: GPT-2 (byte-level BPE, 50,257 tokens)', url: 'https://huggingface.co/GPT2' },
      ],
    },
    editorial: [
      'Convert the counts into {symbol tuple: count} with </w> appended. Each step rebuilds a pair Counter weighted by counts, chooses the best pair with the deterministic tie-break, and rewrites every word with a left-to-right merge helper, adding counts when two words collapse to the same tuple. segment replays the merges in order on one word.',
      'A step costs O(S) for S total symbols in the vocabulary, so learning is O(M * S) for M merges; real implementations update only the words that contain the chosen pair to make this far faster. Segmenting a word of length m is O(M * m) with the replay approach.',
    ],
    terms: ['hash-map', 'greedy'],
  },
  {
    slug: 'ml-logistic-regression',
    title: 'Logistic regression from scratch',
    domain: 'data',
    side: 'ml',
    kind: 'code',
    track: 'Machine learning',
    level: 'Hard',
    points: 300,
    minutes: 55,
    live: true,
    summary: 'Fit L2-regularised logistic regression with Newton\'s method and match scikit-learn\'s coefficients, with a sigmoid that never overflows.',
    lesson: [
      'The placement cell wants a model that gives each final-year student a probability of an offer from CGPA and internships. A straight line can output 1.7 or -0.3, which are not probabilities. Logistic regression passes a linear score through the sigmoid, 1 / (1 + e^-z), so the output is always between 0 and 1.',
      'There is no closed form for the best weights. You minimise the log loss (cross-entropy) plus an L2 penalty that keeps weights from blowing up, the same objective scikit-learn\'s LogisticRegression uses: C times the summed log loss plus half the squared weight norm, with the intercept left unpenalised.',
      'Gradient descent works but crawls. The loss is smooth and convex, so Newton\'s method, which uses the curvature (Hessian) as well as the slope, reaches machine precision in a handful of steps. Getting it right means exact gradients, a numerically stable sigmoid and log loss, and a step size check so a big Newton step never makes things worse.',
    ],
    hood: {
      text: [
        'With p_i = sigmoid(x_i . w + b), the objective is J = C sum_i [log(1 + e^{z_i}) - y_i z_i] + 0.5 ||w||^2. Its gradient is C X^T (p - y) + w for the weights and C sum(p - y) for the intercept. At the optimum the gradient is zero, which is the check the tests use.',
        'Stack a column of ones onto X to get A and a parameter vector theta = (w, b). The Hessian is C A^T diag(p (1 - p)) A + diag(1, ..., 1, 0), positive definite thanks to the penalty. Newton\'s step solves H d = g and moves theta to theta - d; backtracking halves the step until the objective actually decreases.',
        'Numerics: e^{-z} overflows for z below about -709, so compute the sigmoid as 1 / (1 + e^{-z}) for z >= 0 and e^z / (1 + e^z) for z < 0, and the loss as logaddexp(0, z) - y z. On perfectly separable data unregularised weights run to infinity; the L2 term keeps the answer finite.',
      ],
    },
    task: {
      statement: [
        'Write fit_logistic(X, y, C=1.0, max_iter=100, tol=1e-10) returning (w, b) that minimise C * sum(log loss) + 0.5 * ||w||^2 with an unpenalised intercept, without scikit-learn.',
        'Write predict_proba(X, w, b) returning sigmoid(X @ w + b) without overflow.',
      ],
      example: 'X = zeros((10, 2)); y = [1]*8 + [0]*2\nfit_logistic(X, y, C=0.01)\n->  (array([0., 0.]), 1.3863)     # b = log(8/2): the intercept is not shrunk',
      rules: [
        'Labels are 0 and 1. The answer must match scikit-learn\'s LogisticRegression(C=C) to about 1e-5.',
        'No overflow warnings for scores like +-1000 or for separable data with large C.',
        'Raise ValueError for labels other than 0/1, mismatched lengths, or C <= 0.',
      ],
    },
    hints: [
      'Write the objective and its gradient first and check the gradient with finite differences on a tiny problem.',
      'Add a column of ones to X and keep a vector reg = [1, ..., 1, 0] so the penalty skips the intercept in both the gradient and the Hessian.',
      'Newton: H = C * (A.T * (p * (1 - p))) @ A + diag(reg); step = solve(H, grad); halve t while J(theta - t * step) is not lower than J(theta); stop when max|grad| < tol.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Penalising the intercept, which drags predicted probabilities towards 0.5 whenever C is small.',
        'Computing 1 / (1 + exp(-z)) directly, which overflows for very negative z and poisons the gradient with inf and nan.',
        'Reading coefficients of unscaled features as importance: a feature measured in rupees and one in lakhs get weights 100,000 times apart for the same effect.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Ad click prediction at Google',
          year: '2013',
          text: 'McMahan et al. (KDD 2013) described Google\'s system for predicting ad click-through rates, which makes predictions many billions of times a day; they write that regularised logistic regression is a natural fit and train it online with FTRL-Proximal.',
          url: 'https://research.google/pubs/ad-click-prediction-a-view-from-the-trenches/',
        },
      ],
      tools: ['scikit-learn LogisticRegression', 'statsmodels Logit', 'R glm(family = binomial)', 'Spark MLlib LogisticRegression'],
      refs: [
        { label: 'scikit-learn docs: LogisticRegression (C is the inverse regularisation strength, lbfgs default)', url: 'https://scikit-learn.org/1.4/modules/generated/sklearn.linear_model.LogisticRegression.html' },
        { label: 'McMahan et al., Ad Click Prediction: a View from the Trenches (KDD 2013)', url: 'https://research.google/pubs/ad-click-prediction-a-view-from-the-trenches/' },
      ],
    },
    editorial: [
      'Validate inputs, augment X with a ones column, and run Newton\'s method from zero: compute p with a stable sigmoid, the gradient with the masked penalty, the Hessian, solve for the step, and backtrack on the stable objective until it decreases. Stop when the largest gradient entry is below the tolerance; this usually takes 5 to 10 iterations.',
      'Each iteration costs O(n d^2) to form the Hessian and O(d^3) to solve it, with O(d^2) memory, which is ideal for many rows and tens of features. With thousands of features, quasi-Newton methods such as L-BFGS (scikit-learn\'s default) avoid the d by d matrix.',
    ],
    terms: ['classification', 'loss-function', 'gradient-descent', 'overfitting'],
  },
  {
    slug: 'ml-roc-auc',
    title: 'Compute ROC AUC by hand',
    domain: 'data',
    side: 'ml',
    kind: 'code',
    track: 'Machine learning',
    level: 'Medium',
    points: 200,
    minutes: 35,
    live: true,
    summary: 'Build ROC curve points with correct tie handling and compute AUC two ways: the trapezoid area and the rank-sum probability.',
    lesson: [
      'A fintech internship hands you a fraud model that gives every UPI payment a score. The team keeps arguing about the threshold: block at 0.9 and fraud slips through, block at 0.5 and genuine customers get angry. Before choosing a threshold you want to know how good the ranking itself is.',
      'The ROC curve plots the true positive rate against the false positive rate as the threshold slides from the top score to the bottom. The area under it, AUC, summarises the whole curve: 1.0 is a perfect ranking and 0.5 is a coin toss.',
      'AUC has a cleaner meaning too: it is the probability that a randomly chosen fraud is scored higher than a randomly chosen genuine payment, with ties counting half. That turns it into a rank statistic you can compute in O(n log n), and it is the same quantity the Mann-Whitney U (Wilcoxon) test estimates.',
    ],
    hood: {
      text: [
        'Sort by score, highest first, and walk down: each positive raises the true positive count and each negative the false positive count. A point is emitted only after a whole group of equal scores, because a threshold cannot separate tied items. A tied group with both classes becomes a diagonal segment, the average of the optimistic and pessimistic orderings.',
        'The trapezoid rule over those points gives the area. With ties handled as above, it equals the pairwise probability exactly: P(score_pos > score_neg) + 0.5 * P(score_pos = score_neg).',
        'The rank version: give every score its rank from 1 to n, with tied scores sharing the average of their ranks. U = (sum of the positives\' ranks) - P(P + 1)/2 counts the (positive, negative) pairs won by the positive, ties as half, so AUC = U / (P * N). Because only the order matters, any increasing transformation of the scores leaves the AUC unchanged.',
      ],
    },
    task: {
      statement: [
        'Write roc_points(y_true, scores) returning (fpr, tpr) lists that start at (0, 0) with one point per distinct score, auc_trapezoid(fpr, tpr), and auc_rank(y_true, scores) using average ranks in O(n log n).',
      ],
      example: 'y = [1, 0, 1, 1, 0, 0]; s = [0.9, 0.8, 0.7, 0.6, 0.55, 0.3]\nroc_points(y, s)  ->  fpr [0, 0, 1/3, 1/3, 1/3, 2/3, 1]\n                      tpr [0, 1/3, 1/3, 2/3, 1, 1, 1]\nauc_rank(y, s)    ->  0.7778     # 7 of 9 pairs ranked correctly',
      rules: [
        'Labels are 0/1 or booleans. Tied scores form one ROC point and count half in the rank version.',
        'Results must match scikit-learn\'s roc_curve(drop_intermediate=False) and roc_auc_score.',
        'Raise ValueError unless both classes are present, labels are 0/1 and lengths match.',
      ],
    },
    hints: [
      'np.argsort(-scores, kind="mergesort") then np.cumsum of the labels gives true positive counts at every position.',
      'Keep only the last position of each run of equal scores: np.nonzero(np.diff(sorted_scores))[0] plus the final index.',
      'For average ranks, sort once and walk groups of equal values, giving each member (first + last) / 2 + 1.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Emitting a point after every sample, so tied scores produce a staircase whose area depends on the arbitrary sort order.',
        'Comparing every positive with every negative in Python loops, which is O(P * N) and freezes on a million transactions.',
        'Treating a high AUC as proof the model is useful at the threshold you deploy; with 1-in-100 fraud, precision at that threshold can still be poor.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Hanley and McNeil explain the area',
          year: '1982',
          text: 'In Radiology 143(1), Hanley and McNeil showed that the area under the ROC curve is the probability that a randomly chosen diseased subject is rated with more suspicion than a randomly chosen healthy one, the quantity the Wilcoxon statistic estimates.',
          url: 'https://math.ucdavis.edu/~saito/data/roc/hanley-mcneil-auc.pdf',
        },
      ],
      tools: ['scikit-learn roc_curve / roc_auc_score', 'R pROC', 'scipy.stats.mannwhitneyu'],
      refs: [
        { label: 'Fawcett, An introduction to ROC analysis, Pattern Recognition Letters 27 (2006) 861-874', url: 'https://www2.cs.uh.edu/~acl/cs6397/Doc/2006-PRL-An%20Intro%20to%20ROC%20analysis.pdf' },
        { label: 'Hanley and McNeil, The meaning and use of the area under a ROC curve, Radiology 143 (1982) 29-36', url: 'https://math.ucdavis.edu/~saito/data/roc/hanley-mcneil-auc.pdf' },
      ],
    },
    editorial: [
      'Validate, sort descending with a stable sort, take cumulative true and false positive counts, keep the last index of each tied group, and divide by P and N with (0, 0) in front. The trapezoid sum over consecutive points is one vectorised expression. For the rank AUC, sort ascending, assign average ranks per tie group, and apply U / (P * N).',
      'Both are dominated by the sort: O(n log n) time and O(n) space. The pairwise definition is O(P * N) and is only useful as a check on small inputs.',
    ],
    terms: ['classification', 'precision', 'recall', 'confusion-matrix', 'sorting'],
  },
  {
    slug: 'ml-cross-validation',
    title: 'k-fold cross-validation by hand',
    domain: 'data',
    side: 'ml',
    kind: 'code',
    track: 'Machine learning',
    level: 'Medium',
    points: 200,
    minutes: 30,
    live: true,
    summary: 'Split rows into folds exactly like KFold and score a model with the scaler fitted inside each fold, so nothing leaks from the test rows.',
    lesson: [
      'Your hackathon team claims 92% accuracy on predicting which students will drop a course. The judge asks how you measured it. You scaled all the features, then split into train and test, then trained. The judge says your test set already influenced your model, and the number is too optimistic.',
      'One train/test split is also noisy: a lucky split can add or remove several points of accuracy. k-fold cross-validation splits the rows into k folds, trains on k - 1 of them and tests on the remaining one, k times, so every row is tested exactly once and you see the spread of scores, not one number.',
      'The rule that makes it honest: everything learned from data, including the mean and standard deviation used for scaling, must be learned from the training folds only. scikit-learn enforces this with Pipeline; here you write the loop yourself and match it exactly.',
    ],
    hood: {
      text: [
        'KFold without shuffling cuts rows 0..n-1 into k contiguous blocks. The first n % k folds get n // k + 1 rows and the rest get n // k, so sizes differ by at most one. Shuffling (with a fixed seed) is usually better when rows are ordered by time or class, but the cut rule is the same.',
        'Inside a fold, the scaler\'s mean and population standard deviation come from the training rows; the test rows are transformed with those same numbers. A feature that is constant in the training rows gets a scale of 1, so nothing divides by zero. If you scale on all rows first, information about the test fold (its outliers, its drift) has already shaped the features.',
        'Kohavi\'s 1995 study ran over half a million experiments and recommended ten-fold stratified cross-validation for model selection on real-world data. The mean of the fold scores estimates performance; their spread tells you how much to trust the difference between two models.',
      ],
    },
    task: {
      statement: [
        'Write kfold_indices(n, k) returning k (train_idx, test_idx) pairs exactly like scikit-learn\'s KFold(k), and cv_accuracy(make_model, X, y, k=5, scale=True) returning the k fold accuracies.',
      ],
      example: 'kfold_indices(10, 3) test folds\n->  [0, 1, 2, 3], [4, 5, 6], [7, 8, 9]\n\ncv_accuracy(NearestCentroid, X, y, k=5)\n->  same numbers as cross_val_score(make_pipeline(StandardScaler(), NearestCentroid()), X, y, cv=KFold(5))',
      rules: [
        'make_model() returns a fresh object with fit(X, y) and predict(X); call it once per fold.',
        'Scale with the training rows\' mean and ddof=0 standard deviation, using 1 where the std is 0. scale=False uses raw features.',
        'Raise ValueError unless 2 <= k <= n, or if X and y differ in length.',
      ],
    },
    hints: [
      'Compute the fold sizes first: [n // k + (1 if i < n % k else 0) for i in range(k)], then walk a start pointer.',
      'train_idx is everything before and after the test block: np.concatenate([idx[:start], idx[start + size:]]).',
      'In each fold compute mu and sd from X[train] only, set sd[sd == 0] = 1, and transform both X[train] and X[test] with them before fitting.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Scaling, imputing or selecting features on the full dataset before splitting, the most common form of data leakage.',
        'Reusing one fitted model across folds, so later folds are evaluated on a model that has already seen their rows.',
        'Tuning hyperparameters on the same cross-validation scores you then report; use nested cross-validation or a separate final test set.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Kohavi\'s cross-validation study',
          year: '1995',
          text: 'Ron Kohavi (IJCAI 1995) ran over half a million runs of C4.5 and naive Bayes and concluded that ten-fold stratified cross-validation is the best method for model selection on real-world datasets, even when more folds are affordable.',
          url: 'https://ijcai.org/proceedings/1995/147',
        },
        {
          name: 'Leakage across science',
          year: '2023',
          text: 'Kapoor and Narayanan (Patterns, 2023) found data leakage reported in 17 fields, affecting 294 papers; one type they list is pre-processing on the training and test set together.',
          url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10499856',
        },
      ],
      tools: ['scikit-learn KFold / StratifiedKFold / cross_val_score', 'scikit-learn Pipeline', 'R caret / rsample', 'MLflow for tracking fold scores'],
      refs: [
        { label: 'Kohavi, A Study of Cross-Validation and Bootstrap for Accuracy Estimation and Model Selection (IJCAI 1995)', url: 'https://ijcai.org/proceedings/1995/147' },
        { label: 'Kapoor and Narayanan, Leakage and the reproducibility crisis in machine-learning-based science (Patterns, 2023)', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10499856' },
        { label: 'scikit-learn docs: KFold', url: 'https://scikit-learn.org/1.4/modules/generated/sklearn.model_selection.KFold.html' },
      ],
    },
    editorial: [
      'kfold_indices computes the k sizes, then slices contiguous test blocks and concatenates the rest for training. cv_accuracy loops over those folds, fits the scaling statistics on the training rows only, transforms both parts, builds a fresh model, fits and records accuracy. This is exactly what cross_val_score does with a Pipeline, so the numbers agree to the last digit.',
      'Index generation is O(k n) for the train arrays. The total cost is k model fits on about (k - 1) n / k rows each plus O(n d) per fold for scaling; memory is one fold\'s copy of the data at a time.',
    ],
    terms: ['cross-validation', 'data-leakage', 'normalisation', 'train-test-split', 'accuracy'],
  },
  {
    slug: 'ml-pca',
    title: 'PCA with numpy',
    domain: 'data',
    side: 'ml',
    kind: 'code',
    track: 'Machine learning',
    level: 'Hard',
    points: 300,
    minutes: 45,
    live: true,
    summary: 'Find principal components with the SVD, match scikit-learn\'s variances and components, choose k by variance share and reconstruct the data.',
    lesson: [
      'The exam cell has marks for 200 students in six subjects. Maths, physics and programming rise and fall together; so do English, economics and design. Six columns, but really about two things going on. You want a picture of all students on one 2-D plot without throwing away the structure.',
      'Principal component analysis finds new axes: the first is the direction along which the students differ most, the second the most-varying direction at right angles to it, and so on. Projecting onto the first two gives the best possible 2-D picture in the least-squares sense.',
      'Everything comes from one matrix factorisation. Centre the data, take its singular value decomposition, and the right singular vectors are the components while the squared singular values give the variance each one explains. The details that trip people up are centring, the n - 1 divisor, the sign of each component and choosing how many to keep.',
    ],
    hood: {
      text: [
        'With centred data Xc (n by d), the sample covariance is S = Xc^T Xc / (n - 1). Its eigenvectors are the principal directions and its eigenvalues the variances along them. The SVD Xc = U Sigma V^T gives the same thing without forming S: the rows of V^T are the components and sigma_i^2 / (n - 1) the explained variances, already sorted largest first.',
        'Eigenvectors are only defined up to sign, so different libraries can return v or -v. Fixing a convention, such as making the largest-magnitude entry of each component positive, makes results comparable. The explained variance ratio is each variance over the total, and keeping enough components to pass a share like 95% is a common way to choose k.',
        'Projection is Z = Xc V_k^T and reconstruction is Z V_k + mean. The squared reconstruction error equals (n - 1) times the sum of the variances of the components you dropped, which is the precise sense in which PCA throws away as little as possible (Pearson, 1901).',
      ],
    },
    task: {
      statement: [
        'Write pca_fit(X, n_components) returning {"mean", "components", "explained_variance", "explained_variance_ratio"} using numpy only, plus transform(model, X) and inverse_transform(model, Z).',
        'n_components is an int k, or a float in (0, 1): keep the fewest components whose cumulative ratio is greater than it.',
      ],
      example: 'm = pca_fit(marks, 3)\nm["components"].shape          ->  (3, 6)\nm["explained_variance"]        ->  same as PCA(3, svd_solver="full").explained_variance_\ntransform(m, marks).shape      ->  (200, 3)',
      rules: [
        'Centre on column means; explained variance uses n - 1. Components are rows, largest variance first, each with its largest-|entry| positive.',
        'Integer k must be between 1 and min(n_rows, n_cols).',
        'Raise ValueError for fewer than 2 rows, a bad n_components, or all-constant columns.',
      ],
    },
    hints: [
      'Centre first: Xc = X - X.mean(axis=0). Then U, s, Vt = np.linalg.svd(Xc, full_matrices=False).',
      'var = s ** 2 / (n - 1), ratio = var / var.sum(). For a float, np.searchsorted(np.cumsum(ratio), frac, side="right") + 1 gives k.',
      'For each kept row of Vt, find j = argmax(abs(row)) and negate the row if row[j] < 0.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Skipping the centring step, so the first component points at the mean of the data instead of along its spread.',
        'Running PCA on features with very different units (marks out of 100 and attendance as a fraction) without standardising, so the largest-unit column dominates.',
        'Fitting PCA on the full dataset before a train/test split, which leaks test information into the features.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Pearson\'s lines and planes of closest fit',
          year: '1901',
          text: 'Karl Pearson\'s paper "On lines and planes of closest fit to systems of points in space" in the Philosophical Magazine introduced the idea of fitting the line or plane that minimises perpendicular distances, the basis of PCA.',
          url: 'https://zenodo.org/records/1430636/files/article.pdf',
        },
        {
          name: 'Eigenfaces',
          year: '1991',
          text: 'Turk and Pentland built a near-real-time face recognition system that projected face images onto principal components of a training set, which they called eigenfaces.',
          url: 'https://www.media.mit.edu/publications/eigenfaces-for-recognition-2',
        },
      ],
      tools: ['scikit-learn PCA', 'numpy.linalg.svd', 'R prcomp', 'pandas for preparing the feature table'],
      refs: [
        { label: 'scikit-learn docs: PCA (explained_variance_, n_components as a fraction)', url: 'https://scikit-learn.org/1.4/modules/generated/sklearn.decomposition.PCA.html' },
        { label: 'Pearson, On lines and planes of closest fit to systems of points in space (1901)', url: 'https://zenodo.org/records/1430636/files/article.pdf' },
        { label: 'Turk and Pentland, Eigenfaces for Recognition (1991)', url: 'https://www.media.mit.edu/publications/eigenfaces-for-recognition-2' },
      ],
    },
    editorial: [
      'Validate, centre, take the thin SVD, and compute variances and ratios from the singular values. Decide k from the int or the cumulative ratio, slice the first k rows of V^T and apply the sign rule. transform and inverse_transform are one matrix product each around the stored mean.',
      'The thin SVD costs O(n d min(n, d)) time and O(n d) memory; for n much larger than d this is about the cost of forming the covariance matrix and is numerically more accurate. Randomised SVD is used when only a few components of a very large matrix are needed.',
    ],
    terms: ['feature', 'normalisation', 'dataset'],
  },
  {
    slug: 'ml-naive-bayes',
    title: 'Gaussian naive Bayes from scratch',
    domain: 'data',
    side: 'ml',
    kind: 'code',
    track: 'Machine learning',
    level: 'Medium',
    points: 200,
    minutes: 35,
    live: true,
    summary: 'Fit per-class means, variances and priors with scikit-learn\'s smoothing rule, and compute posteriors in log space with log-sum-exp.',
    lesson: [
      'The hostel mess committee logs every complaint with the dal\'s temperature, how long students waited and what they spent at the canteen afterwards, and tags it "fine", "cold" or "late". They want new complaints tagged automatically, with a confidence, from the same three numbers.',
      'Gaussian naive Bayes assumes that inside each class every feature follows a bell curve with its own mean and variance, independently of the others. Training is just computing means, variances and class frequencies. Prediction uses Bayes\' rule: prior times the product of the feature densities, normalised across classes.',
      'The maths is short; the engineering is not. Multiplying densities underflows to zero for points far from the data, a feature that is constant inside a class has zero variance, and you want results identical to scikit-learn\'s GaussianNB, which adds a small epsilon to every variance and works in log space.',
    ],
    hood: {
      text: [
        'For class c with prior pi_c, means mu_cj and variances s_cj, the joint log-likelihood of x is log pi_c - 0.5 sum_j log(2 pi s_cj) - 0.5 sum_j (x_j - mu_cj)^2 / s_cj. Adding logs instead of multiplying densities keeps the numbers in a safe range even when every density is below 1e-300.',
        'To get posteriors, subtract the log of the sum of exponentials across classes. log-sum-exp is computed by pulling out the maximum: m + log(sum(exp(v - m))), so the largest term becomes exp(0) = 1 and nothing overflows or underflows to all zeros.',
        'scikit-learn\'s variances are per-class population variances (divide by the class count) plus epsilon = var_smoothing * the largest variance of any feature over all rows (var_smoothing defaults to 1e-9). The epsilon is tiny for real features but stops a constant feature from producing a zero variance and a division by zero.',
      ],
    },
    task: {
      statement: [
        'Write fit_gnb(X, y, var_smoothing=1e-9) returning {"classes", "priors", "means", "vars", "epsilon"}, predict_log_proba(model, X) returning normalised log posteriors (n_rows by n_classes), and predict(model, X).',
      ],
      example: 'm = fit_gnb(X, y)\nm["vars"]                     ->  same as GaussianNB().fit(X, y).var_\npredict_log_proba(m, [[500, 900, 4000]])\n->  finite numbers whose exp() sums to 1',
      rules: [
        'classes are sorted unique labels; priors are class frequencies.',
        'vars = per-class variance with ddof=0 plus epsilon = var_smoothing * max over features of the variance of all rows.',
        'Raise ValueError unless X is 2-D, non-empty, with one row per label.',
      ],
    },
    hints: [
      'np.unique(y) gives sorted classes; X[y == c] selects a class\'s rows.',
      'Build a (n_rows, n_classes) matrix of joint log-likelihoods with one vectorised expression per class.',
      'Normalise each row with m = jll.max(axis=1, keepdims=True); jll - (m + log(exp(jll - m).sum(axis=1, keepdims=True))).',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Multiplying densities directly, which underflows to 0 for every class and turns the posteriors into 0/0 = nan.',
        'Using the sample variance (ddof=1) or no smoothing, which gives results that disagree with scikit-learn and breaks on constant features.',
        'Trusting the probabilities too much: the independence assumption is usually false, so naive Bayes often ranks well but is badly calibrated.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'A Plan for Spam',
          year: '2002',
          text: 'Paul Graham\'s essay described a Bayesian combination of per-word spam probabilities and reported missing fewer than 5 per 1,000 spams with 0 false positives on his own mail, which helped popularise Bayesian spam filters.',
          url: 'https://www.paulgraham.com/spam.html',
        },
      ],
      tools: ['scikit-learn GaussianNB / MultinomialNB', 'Apache SpamAssassin (Bayes plugin)', 'Weka NaiveBayes', 'scipy.special.logsumexp'],
      refs: [
        { label: 'scikit-learn docs: GaussianNB (var_smoothing, var_, epsilon_)', url: 'https://scikit-learn.org/1.4/modules/generated/sklearn.naive_bayes.GaussianNB.html' },
        { label: 'Paul Graham, A Plan for Spam (August 2002)', url: 'https://www.paulgraham.com/spam.html' },
      ],
    },
    editorial: [
      'Fitting is a loop over classes computing means, population variances and frequencies, with one global epsilon added to every variance. Prediction builds the joint log-likelihood matrix class by class, then normalises each row with log-sum-exp; predict is the argmax of the joint log-likelihood.',
      'Training is O(n d) time for n rows and d features, and the model is O(C d) numbers for C classes. Prediction is O(n C d). Nothing is iterative, which is why naive Bayes trains in milliseconds and makes a strong baseline.',
    ],
    terms: ['classification', 'standard-deviation', 'feature'],
  },
  {
    slug: 'dl-backprop',
    title: 'Backpropagation for one hidden layer',
    domain: 'data',
    side: 'ml',
    kind: 'code',
    track: 'Deep learning basics',
    level: 'Hard',
    points: 300,
    minutes: 50,
    live: true,
    summary: 'Derive and code the gradients of a tanh network with a softmax cross-entropy loss, verify them numerically and train XOR.',
    lesson: [
      'In the deep learning elective everyone calls loss.backward() in PyTorch and the gradients appear. Then the viva asks you to write the gradient of the loss for the first layer\'s weights on the board, and the room goes quiet.',
      'Backpropagation is the chain rule applied in reverse order through the computation. A forward pass computes the hidden activations, the output scores and the loss, keeping the intermediate values. The backward pass starts from the loss and multiplies by one local derivative per step until it reaches each weight.',
      'The test of any hand-derived gradient is a finite-difference check: nudge one weight by a tiny amount, see how the loss changes, and compare. If your gradients pass, plain gradient descent can learn XOR, the classic problem a network without a hidden layer cannot solve.',
    ],
    hood: {
      text: [
        'Forward: z1 = X W1 + b1, h = tanh(z1), logits = h W2 + b2, and the loss is the mean over n rows of -log softmax(logits)[y]. Compute log-softmax as logits - max - log(sum(exp(logits - max))) so that logits in the thousands do not overflow.',
        'Backward: the gradient of mean cross-entropy with respect to the logits is (softmax - one_hot(y)) / n. Then dW2 = h^T dlogits and db2 = column sums. The error flows back through W2 as dh = dlogits W2^T, and through tanh using its derivative 1 - h^2: dz1 = dh * (1 - h^2). Finally dW1 = X^T dz1 and db1 = column sums.',
        'Every gradient has the same shape as its parameter, which is a useful sanity check. The central difference (L(w + eps) - L(w - eps)) / (2 eps) has error of order eps^2, so with eps = 1e-6 a correct analytic gradient agrees to about 1e-8.',
      ],
    },
    task: {
      statement: [
        'Write loss_and_grads(params, X, y) returning (loss, {"W1", "b1", "W2", "b2"} gradients) for the network above, and sgd_step(params, grads, lr) returning new parameters param - lr * grad.',
      ],
      example: 'loss, g = loss_and_grads(params, X, y)\ng["W1"].shape == params["W1"].shape     ->  True\n|g["W1"] - finite_difference| < 1e-7    ->  True',
      rules: [
        'params: W1 (n_in, n_hidden), b1 (n_hidden,), W2 (n_hidden, n_out), b2 (n_out,). y holds integer labels 0 .. n_out - 1.',
        'The loss is averaged over the rows; the softmax must be stable for huge logits. No autograd libraries.',
        'Raise ValueError for labels outside 0 .. n_out - 1 or mismatched shapes. sgd_step must not modify its inputs.',
      ],
    },
    hints: [
      'Do the forward pass and keep h and the log-probabilities; you need both going backward.',
      'dlogits = exp(log_probs); subtract 1 at [arange(n), y]; divide by n. That one line is the whole softmax plus cross-entropy derivative.',
      'Do not forget the tanh step: dz1 = (dlogits @ W2.T) * (1 - h ** 2).',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Skipping the activation derivative, which turns the hidden layer\'s gradient into that of a linear layer and fails the gradient check.',
        'Summing the loss but averaging the gradient (or the reverse), so the gradient is off by a factor of n and learning rates stop transferring between batch sizes.',
        'Computing softmax with a raw exp, which overflows to inf and nan as soon as the logits grow during training.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Learning representations by back-propagating errors',
          year: '1986',
          text: 'Rumelhart, Hinton and Williams described back-propagation for networks of neurone-like units in Nature 323, showing that hidden units learn useful internal features, which earlier, simpler methods could not create.',
          url: 'https://ui.adsabs.harvard.edu/abs/1986Natur.323..533R/abstract',
        },
      ],
      tools: ['PyTorch autograd', 'TensorFlow GradientTape', 'JAX grad', 'NumPy for hand-written layers'],
      refs: [
        { label: 'Rumelhart, Hinton and Williams, Learning representations by back-propagating errors, Nature 323 (1986) 533', url: 'https://ui.adsabs.harvard.edu/abs/1986Natur.323..533R/abstract' },
      ],
    },
    editorial: [
      'Validate the labels and shapes, run the forward pass storing h and a stable log-softmax, compute the mean loss, then go backward in reverse order: the softmax-cross-entropy gradient, the output layer, through W2, through tanh, and the input layer. sgd_step builds a new dictionary so the old parameters stay intact.',
      'Forward and backward each cost O(n (n_in h + h n_out)) for n rows and h hidden units, the same order as the forward pass alone, which is why backpropagation made training practical. Memory is O(n h) for the stored activations.',
    ],
    terms: ['gradient-descent', 'loss-function', 'learning-rate'],
  },
  {
    slug: 'dl-attention',
    title: 'Scaled dot-product attention',
    domain: 'data',
    side: 'ml',
    kind: 'code',
    track: 'Deep learning basics',
    level: 'Hard',
    points: 300,
    minutes: 50,
    live: true,
    summary: 'Implement softmax(QK^T / sqrt(d_k))V with batches, causal masks and stable softmax, then split it across heads for multi-head attention.',
    lesson: [
      'Your final-year project uses a transformer to summarise lecture transcripts, and every tutorial ends with "and then attention does the rest". When the model starts producing NaNs on long transcripts, you need to know exactly what that one line computes.',
      'Attention lets every token gather information from the others. Each token produces a query (what am I looking for), a key (what do I contain) and a value (what I pass on). The weight one token gives another is a softmax over query-key dot products, and its output is the weighted average of the values.',
      'Vaswani et al. (2017) scale the dot products by 1 / sqrt(d_k), mask future tokens in the decoder so a model cannot peek at the words it is predicting, and run several attention heads side by side on slices of the model dimension. Each piece is a few lines of numpy; getting shapes, masks and numerics right is the real work.',
    ],
    hood: {
      text: [
        'Attention(Q, K, V) = softmax(Q K^T / sqrt(d_k)) V, with the softmax over the keys for each query. If query and key entries are independent with mean 0 and variance 1, their dot product has variance d_k; dividing by sqrt(d_k) brings it back to about 1, so the softmax does not saturate into regions with tiny gradients.',
        'A mask sets disallowed scores to -inf before the softmax, so their weights become exactly 0. The causal mask allows key j for query i only when j <= i. The softmax subtracts each row\'s maximum before exponentiating; a row with every entry masked has no valid key, which is an error rather than a silent NaN.',
        'Multi-head attention projects X with Wq, Wk and Wv, splits the d_model columns into h heads of d_model / h, runs attention in each head (with d_k = d_model / h), concatenates the heads and applies Wo. The paper\'s base model uses d_model = 512 and 8 heads of 64. Without a mask, attention ignores order: permuting the tokens permutes the outputs the same way, which is why transformers add positional encodings.',
      ],
    },
    task: {
      statement: [
        'Write attention(Q, K, V, mask=None) returning (output, weights) for any leading batch dimensions, causal_mask(n), and multi_head_attention(X, Wq, Wk, Wv, Wo, n_heads, causal=False).',
      ],
      example: 'attention([[1, 0]], [[1, 0], [0, 1]], [[10, 0], [0, 10]])\n->  weights [[0.670, 0.330]]   # softmax([1/sqrt(2), 0]); without scaling: [0.731, 0.269]\n    output  [[6.70, 3.30]]',
      rules: [
        'mask: booleans broadcastable to the score shape, True = may attend. Masked weights must be exactly 0.',
        'No overflow for scores in the hundreds of thousands. Raise ValueError for a fully masked query row or shapes of Q, K and V that do not fit.',
        'multi_head_attention: heads are consecutive column blocks; raise ValueError if d_model is not divisible by n_heads.',
      ],
    },
    hints: [
      'np.swapaxes(K, -1, -2) transposes the last two axes for any number of batch dimensions, and @ broadcasts over the rest.',
      'Stable masked softmax: scores = np.where(mask, scores, -np.inf); subtract scores.max(axis=-1, keepdims=True); exp; divide by the row sum.',
      'Split heads with M.reshape(n, h, d // h).transpose(1, 0, 2), call attention once on all heads, then transpose back and reshape to (n, d).',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Forgetting the 1 / sqrt(d_k) scaling, which makes the softmax nearly one-hot for large d_k and slows or stalls training.',
        'Masking with a large negative number but then letting a fully masked row become uniform or NaN, so padding tokens leak into the output.',
        'Splitting heads with a reshape that interleaves columns from different heads, which runs but computes something other than multi-head attention.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Attention Is All You Need',
          year: '2017',
          text: 'Vaswani et al. introduced the Transformer, built only from attention, and reported 28.4 BLEU on WMT 2014 English-to-German and a single-model 41.8 BLEU on English-to-French after training for 3.5 days on eight GPUs.',
          url: 'https://arxiv.org/abs/1706.03762',
        },
      ],
      tools: ['PyTorch torch.nn.functional.scaled_dot_product_attention', 'PyTorch nn.MultiheadAttention', 'Keras MultiHeadAttention', 'Hugging Face Transformers'],
      refs: [
        { label: 'Vaswani et al., Attention Is All You Need (arXiv 1706.03762)', url: 'https://arxiv.org/abs/1706.03762' },
      ],
    },
    editorial: [
      'Compute scores with one batched matmul and the scale, apply the mask with np.where after checking every row keeps at least one key, run a max-subtracted softmax along the last axis and multiply by V. Multi-head attention is three projections, a reshape and transpose into (heads, n, d_head), one batched attention call, and the inverse reshape followed by Wo.',
      'For n tokens and model width d, the projections cost O(n d^2) and the attention itself O(n^2 d) time with O(h n^2) memory for the weights. That quadratic term in sequence length is why long inputs are expensive and why fused kernels such as FlashAttention avoid storing the full weight matrix.',
    ],
    terms: ['feature'],
  },
] satisfies Challenge[]
