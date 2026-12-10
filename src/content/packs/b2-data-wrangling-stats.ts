// Batch 2, Data wrangling and Statistics: schemas, fuzzy matching, JSON, one-hot, day-over-day,
// Spearman, t intervals, the bootstrap and the chi-square test.
// Code lives in ../<slug>/starter.py, tests.py and solution.py.
import type { Challenge } from '../challenges'

export default [
  {
    slug: 'data-validate-schema',
    title: 'Validate a CSV against a schema',
    domain: 'data',
    side: 'analysis',
    kind: 'code',
    track: 'Data wrangling',
    level: 'Medium',
    points: 200,
    minutes: 30,
    live: true,
    summary: 'Check every cell of an uploaded CSV against a schema and report exactly which row and column is wrong, and why.',
    lesson: [
      'The placement cell asks every department to upload a CSV of eligible students: roll number, branch, CGPA, backlogs, date of birth. One file has "8,7" as a CGPA, another has "EEE" for a branch that does not exist, a third has a date of birth of 30 February. If these reach the company shortlist, someone eligible gets left out.',
      'A schema writes down what each column must look like: its type, whether it may be empty, a range, a list of allowed values or a pattern. Validation checks every cell against it before anything else runs, and reports the row, the column and the reason, so the person who made the file can fix it.',
      'The useful habit is to fail loudly and precisely. "Upload failed" helps nobody; "row 14, cgpa: type" tells the department exactly what to correct.',
    ],
    hood: {
      text: [
        'csv.reader splits each line on commas but respects quotes, so "Rao, Asha" stays one field. It returns every value as text; the types only exist once you convert them. That is where the traps are: float("nan") and float("inf") succeed, int("1.5") fails but float("1.5") works, and "2003-02-30" looks like a date until you ask datetime to build it.',
        'Each check is a small function from text to typed value that raises ValueError on bad input. Range checks then compare the converted value, so "10.5" > 10 is a number comparison, not a string one ("10.5" < "9" as text). Patterns need re.fullmatch: re.match only anchors the start, so "21CS0451" would pass a three-digit pattern.',
        'Spreadsheets cause the classic failures. In 2016 a study in Genome Biology found that about one fifth of papers with gene lists in supplementary Excel files had gene names silently turned into dates (SEPT2 becomes 2-Sep). Type checks on load are how you catch a column that changed meaning.',
      ],
    },
    task: {
      statement: [
        'Write validate_csv(text, schema). text is a whole CSV file; schema maps a column name to a rule dict with "type" ("str", "int", "float" or "date"), and optional "required", "min", "max", "allowed" and "pattern".',
        'Return a sorted list of (row_number, column, problem) tuples, where the header is row 1 and problem is "missing", "type", "range", "allowed" or "pattern".',
      ],
      example: 'roll_no,name,branch,cgpa,backlogs,dob\n21CS045,Asha R,CSE,10.5,0,2003-04-12\n21EC012,Kiran,EEE,nan,1.5,2003-02-30\n\nvalidate_csv(text, SCHEMA)\n->  [(2, "cgpa", "range"), (3, "backlogs", "type"), (3, "branch", "allowed"),\n     (3, "cgpa", "type"), (3, "dob", "type")]',
      rules: [
        'Strip spaces around every value. An empty required cell is "missing"; an empty optional cell is fine.',
        'int: optional sign and digits only. float: any finite number (no nan or inf). date: YYYY-MM-DD and a real calendar date.',
        'At most one problem per cell, checked in the order missing, type, range, allowed, pattern. Patterns must match the whole value.',
        'Raise ValueError if a schema column is not in the header. Extra columns and column order do not matter.',
      ],
    },
    hints: [
      'Read the header with csv.reader, check every schema column is in it, and remember each column\'s position.',
      'Write one helper that converts text to the column\'s type and raises ValueError when it cannot: re.fullmatch(r"[+-]?\\d+") for int, float() plus math.isfinite for float, a regex plus datetime.strptime for date.',
      'For each row (enumerate(reader, start=2)) and each schema column: empty -> missing if required, else skip; convert or report "type"; then check min/max, allowed and re.fullmatch(pattern) in that order, reporting only the first failure.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Trusting float(): it accepts "nan", "inf" and "1e309", which then sail through every range check because comparisons with nan are always False.',
        'Comparing numbers as strings, so "10.5" counts as less than "9" and an out-of-range CGPA is accepted.',
        'Using re.match or re.search for patterns, which accept "21CS0451" or "x21CS045" because only part of the value has to match.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'England\'s missing COVID-19 cases',
          year: '2020',
          text: 'Public Health England said 15,841 positive cases from 25 September to 2 October 2020 were left out of the daily figures because some files exceeded the maximum file size the reporting system could load. Press reports traced it to the old Excel .xls format, which holds 65,536 rows per sheet. A row-count check on load would have caught it.',
          url: 'https://www.gov.uk/government/news/phe-statement-on-delayed-reporting-of-covid-19-cases',
        },
        {
          name: 'Gene names turned into dates',
          year: '2016',
          text: 'Ziemann, Eren and El-Osta screened supplementary Excel gene lists from 18 journals (2005 to 2015) and found erroneous gene name conversions in about a fifth of the papers.',
          url: 'https://link.springer.com/10.1186/s13059-016-1044-7',
        },
      ],
      tools: ['Python csv module', 'pandera (DataFrame schemas)', 'Great Expectations', 'JSON Schema / Frictionless Table Schema'],
      refs: [
        { label: 'GOV.UK: PHE statement on delayed reporting of COVID-19 cases (October 2020)', url: 'https://www.gov.uk/government/news/phe-statement-on-delayed-reporting-of-covid-19-cases' },
        { label: 'The Register: Excel row limit behind missing test results', url: 'https://www.theregister.com/2020/10/05/excel_england_coronavirus_contact_error/' },
        { label: 'Ziemann et al., Gene name errors are widespread in the scientific literature, Genome Biology 17 (2016)', url: 'https://link.springer.com/10.1186/s13059-016-1044-7' },
        { label: 'Python docs: csv module', url: 'https://docs.python.org/3/library/csv.html' },
      ],
    },
    editorial: [
      'Parse with csv.reader, map each schema column to its position once, then walk every row and every schema column. Each cell goes through a short pipeline: strip, empty check, typed conversion, then range, allowed and pattern, stopping at the first failure. Collect tuples and sort at the end.',
      'For r rows and c schema columns this is O(r * c) conversions and checks, each O(length of the value), and O(e) extra space for e errors. Compiling the regexes once instead of per cell is the only optimisation worth making; the 3,000-row hidden test runs in a few milliseconds.',
    ],
    terms: ['dataset', 'regex'],
  },
  {
    slug: 'data-fuzzy-duplicates',
    title: 'Find near-duplicate company names',
    domain: 'data',
    side: 'analysis',
    kind: 'code',
    track: 'Data wrangling',
    level: 'Hard',
    points: 300,
    minutes: 45,
    live: true,
    summary: 'Normalise messy company names and group the ones that are the same company spelled differently.',
    lesson: [
      'The placement cell keeps a sheet of every company that has visited campus. Over ten years volunteers have typed "Infosys Ltd", "INFOSYS LIMITED", "Infosys" and "Infosys Ltd." as four different companies, and "Hindustan Unilever" once as "Hindustan Unilevr". Any count of "companies that visited" is now wrong.',
      'Exact de-duplication cannot help, because no two of these strings are equal. You need two steps. First normalise: lower-case, drop punctuation and drop words that do not identify the company, such as "Pvt" and "Ltd". Then compare what is left with a similarity score and treat close-enough pairs as the same.',
      'Finally, "same company" must be transitive. If A matches B and B matches C, all three belong together even when A and C on their own score a little lower. That turns pairwise matches into groups, which is a graph problem.',
    ],
    hood: {
      text: [
        'difflib.SequenceMatcher finds the longest matching block of characters, then recursively matches the pieces on either side. ratio() is 2 * M / T, where M is the number of matched characters and T the total length of both strings: 1.0 for identical strings, 0.0 for nothing in common. The result can depend on the order of the two arguments, so always pass them in a fixed order (for example alphabetical).',
        'ratio() is slow, so difflib also offers real_quick_ratio() and quick_ratio(), which the docs describe as upper bounds on ratio(). If an upper bound is already below the threshold, the pair cannot match and you skip the expensive call. set_seq2() caches its analysis of the second string, so fix b and loop over many a.',
        'Grouping is union-find: each name starts as its own set, every matching pair merges two sets, and at the end names with the same root form a group. With path compression each find is nearly constant time in practice. Comparing all pairs is still O(n^2), which is why tools such as OpenRefine use blocking: only compare strings that share some cheap key.',
      ],
    },
    task: {
      statement: [
        'Write normalise(name): lower-case, delete "." and "\'", turn every other run of non-alphanumeric characters into a space, drop the words in SUFFIXES (pvt, private, ltd, limited, llp, inc, co, company, corp, corporation) and join the rest with single spaces.',
        'Write find_near_duplicates(names, threshold=0.9): two names match if their normalised forms are equal or SequenceMatcher(None, a, b).ratio() >= threshold with a < b alphabetically. Matching is transitive. Return the groups of 2 or more original names, each group sorted and the list of groups sorted.',
      ],
      example: 'normalise("A.B.C. Software Pvt. Ltd")  ->  "abc software"\n\nfind_near_duplicates(["Infosys Ltd", "Wipro Limited", "INFOSYS LIMITED", "Infosys", "Wipro"])\n->  [["INFOSYS LIMITED", "Infosys", "Infosys Ltd"], ["Wipro", "Wipro Limited"]]',
      rules: [
        'Standard library only (difflib, re).',
        'The answer must not depend on the order of the input list.',
        'A hidden test has 300 names, so skip pairs early where you can.',
      ],
    },
    hints: [
      'normalise: s = name.lower().replace(".", "").replace("\'", ""), then re.split(r"[^a-z0-9]+", s), drop empty tokens and suffixes, " ".join.',
      'Comparing each pair once and putting matches in a list of groups is not enough: A~B and B~C must end in one group. Use union-find (a parent list with a find function) and union every matching pair.',
      'Compare distinct normalised keys only, in sorted order so a < b. Use one SequenceMatcher: set_seq2(b), then for each earlier a set_seq1(a) and check real_quick_ratio(), quick_ratio() and only then ratio() against the threshold.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Comparing raw names: "Infosys Ltd" and "Infosys Limited" score below 0.9 because the suffix dominates two short strings.',
        'Greedy grouping (each name joins the first group it matches) splits chains and makes the answer depend on input order.',
        'Setting the threshold too low: "Bajaj Auto" and "Bajaj Finance" share a word but are different companies. Check a sample of matches by eye before merging records.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Company name approval in India',
          year: '2019',
          text: 'Rule 8 of the Companies (Incorporation) Rules, 2014, as substituted in May 2019, tells the registrar to treat a proposed name as too similar to an existing one after ignoring words like Private, Pvt and Limited, singular and plural forms, and differences in case, spacing and punctuation: "ABC Ltd." and "A.B.C. Ltd." count as the same. That is a normalisation step written into law.',
          url: 'https://ca2013.com/rule-8-companies-incorporation-rules-2014/',
        },
      ],
      tools: ['Python difflib', 'RapidFuzz', 'OpenRefine clustering', 'dedupe / Splink (record linkage)'],
      refs: [
        { label: 'Python docs: difflib.SequenceMatcher (ratio, quick_ratio, set_seq2)', url: 'https://docs.python.org/3/library/difflib.html' },
        { label: 'OpenRefine: clustering in depth (fingerprints, nearest neighbour, blocking)', url: 'https://openrefine.org/docs/technical-reference/clustering-in-depth' },
        { label: 'Companies (Incorporation) Rules, 2014, rule 8 (text as amended in 2019)', url: 'https://ca2013.com/rule-8-companies-incorporation-rules-2014/' },
      ],
    },
    editorial: [
      'Normalise every name, union names whose keys are identical, then compare each pair of distinct keys once in sorted order with cheap upper bounds first and ratio() last. Union-find turns matching pairs into groups; collect the original names per root, keep groups of two or more and sort.',
      'With k distinct keys of length L this is O(k^2) comparisons, each up to O(L^2) for ratio() but usually cut short by the upper bounds, plus near-constant union-find work. For tens of thousands of names you would add blocking (compare only keys sharing a token or prefix) or switch to a C library such as RapidFuzz.',
    ],
    terms: ['hash-map', 'graph'],
  },
  {
    slug: 'data-flatten-json',
    title: 'Flatten nested JSON into a table',
    domain: 'data',
    side: 'analysis',
    kind: 'code',
    track: 'Data wrangling',
    level: 'Medium',
    points: 200,
    minutes: 25,
    live: true,
    summary: 'Turn nested payment-webhook JSON into flat dotted columns, then into a DataFrame.',
    lesson: [
      'The fest committee takes registration fees online. The payment gateway sends a JSON message for every payment, and the amount sits four levels deep: payload, then payment, then entity, then amount. The treasurer wants a spreadsheet with one row per payment.',
      'Flattening joins the path of keys into one column name: {"payload": {"payment": {"entity": {"amount": 49900}}}} becomes "payload.payment.entity.amount": 49900. Every record becomes a flat dict, and a list of flat dicts is exactly what a DataFrame wants.',
      'Real records do not all have the same keys. A UPI payment has a "upi" block, a card payment has a "card" block. The table has to keep a column for each, and put NaN where a record does not have that field.',
    ],
    hood: {
      text: [
        'JSON objects load as Python dicts, which keep insertion order. A recursive walk visits each key; if the value is a dict it recurses with the key added to a prefix, otherwise it writes prefix + key into the output. The recursion depth equals the nesting depth, and each value is visited once.',
        'pandas.json_normalize does this for you: sep sets the joiner (default "."), and max_level limits how many levels of dicts get flattened, keeping deeper ones as dict values. Lists are not expanded unless you point record_path at them, because a list of five items could mean five rows or five columns.',
        'pd.DataFrame(list_of_dicts, columns=...) aligns records by key and fills gaps with NaN. Passing the column order explicitly keeps the first-seen order of fields instead of depending on how pandas merges keys.',
      ],
    },
    task: {
      statement: [
        'Write flatten_record(obj, sep=".", max_level=None) returning a flat dict: nested dict keys are joined with sep; max_level=k flattens only k levels (None means all); lists and other values are kept as they are; an empty dict adds no key; keys go through str().',
        'Write to_table(records, sep=".", max_level=None) returning a DataFrame with one row per record and columns in first-seen order, NaN where a record lacks a column.',
      ],
      example: 'flatten_record({"id": "pay_A1", "payload": {"payment": {"entity": {"amount": 49900, "upi": {"vpa": "asha@okbank"}}}}})\n->  {"id": "pay_A1", "payload.payment.entity.amount": 49900,\n     "payload.payment.entity.upi.vpa": "asha@okbank"}\n\nflatten_record({"a": {"b": {"c": 1}}}, max_level=1)  ->  {"a.b": {"c": 1}}',
      rules: [
        'Do not use pd.json_normalize (tests check your source).',
        'Do not modify the input.',
        'A hidden test has 30 levels of nesting and 4,000 records.',
      ],
    },
    hints: [
      'Write an inner function walk(d, prefix, level) that loops over d.items().',
      'If the value is a dict and (max_level is None or level < max_level), call walk(value, prefix + key + sep, level + 1); otherwise store out[prefix + key] = value.',
      'For the table, flatten every record, build the column list by walking the flat dicts in order and adding unseen keys, then pd.DataFrame(rows, columns=columns).',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Flattening one level only, so "payload.payment" holds a whole dict and the amount is still buried.',
        'Building columns from the first record only, which silently drops fields such as "card" that appear later.',
        'Exploding lists into numbered columns (notes.0, notes.1) without a reason: the column count then depends on the longest list in the data.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Payment gateway webhooks',
          year: '2026',
          text: 'Razorpay\'s documentation shows the payment.captured webhook nesting the payment under payload.payment.entity, with method-specific objects such as upi, card and acquirer_data inside it. Loading these events into a table for reconciliation is a flattening job.',
          url: 'https://razorpay.com/docs/webhooks/payments/',
        },
      ],
      tools: ['pandas.json_normalize', 'jq', 'DuckDB / BigQuery JSON functions', 'Python json module'],
      refs: [
        { label: 'pandas 2.2: json_normalize (sep, max_level, record_path)', url: 'https://pandas.pydata.org/pandas-docs/version/2.2/reference/api/pandas.json_normalize.html' },
        { label: 'Razorpay docs: payment webhook payloads', url: 'https://razorpay.com/docs/webhooks/payments/' },
      ],
    },
    editorial: [
      'A recursive walk with a key prefix and a level counter flattens one record in a single pass over its values. Collect the flat dicts, compute the first-seen column order with a set and a list, and hand both to the DataFrame constructor.',
      'Time is O(total number of values) for the walk, plus the cost of joining keys, which is O(depth) per leaf; space is the size of the output. Recursion depth equals nesting depth, so data nested hundreds of levels deep would need an explicit stack, but real API payloads are a handful of levels.',
    ],
    terms: ['json', 'dataframe', 'recursion'],
  },
  {
    slug: 'data-one-hot',
    title: 'One-hot encode categories by hand',
    domain: 'data',
    side: 'analysis',
    kind: 'code',
    track: 'Data wrangling',
    level: 'Easy',
    points: 100,
    minutes: 15,
    live: true,
    summary: 'Turn a text category into 0/1 columns, and keep the same columns for new data the model has never seen.',
    lesson: [
      'You want to predict mess-food ratings, and one input is the hostel: Ganga, Kaveri or Narmada. A model only does arithmetic, so it needs numbers. Coding them 1, 2, 3 would tell it that Narmada is "three times" Ganga, which means nothing.',
      'One-hot encoding gives each category its own column holding 1 if the row belongs to it and 0 otherwise. Ganga becomes [1, 0, 0], Kaveri [0, 1, 0], Narmada [0, 0, 1]. No order, no fake distances.',
      'The catch comes later. A model trained on three hostel columns must always get the same three columns in the same order. If next week\'s data only has Narmada students, or a new hostel Yamuna appears, building columns from that data alone breaks the model. You fix the category list at training time and reuse it.',
    ],
    hood: {
      text: [
        'Each new column is a vectorised comparison: (df["hostel"] == "Ganga") gives a boolean Series in one pass, and .astype(int) turns it into 0/1. With k categories that is k passes over n rows. A missing value compares unequal to everything, so it naturally becomes all zeros.',
        'pandas.get_dummies does this in one call, and since pandas 2.0 its default dtype is bool rather than uint8. It builds categories from whatever data you pass it, which is exactly the train/test trap. scikit-learn\'s OneHotEncoder remembers the training categories; its default handle_unknown="error" raises on a new category, and handle_unknown="ignore" encodes it as all zeros.',
        'For a column with thousands of categories (PIN codes, product IDs) one-hot creates thousands of mostly-zero columns. Libraries store those as sparse matrices that keep only the positions of the 1s.',
      ],
    },
    task: {
      statement: [
        'Write one_hot(df, column, categories=None). Replace df[column] with one 0/1 column per category named f"{column}_{category}", after the other columns.',
        'categories gives the list to use, in that order; if None, use the sorted distinct non-missing values of the column. Missing and unknown values get 0 everywhere.',
      ],
      example: 'roll  hostel   cgpa              roll  cgpa  hostel_Ganga  hostel_Kaveri  hostel_Narmada\n1     Kaveri   8.1       ->      1     8.1   0             1              0\n2     Ganga    7.4               2     7.4   1             0              0\n4     Narmada  6.8               4     6.8   0             0              1',
      rules: [
        'Do not use pd.get_dummies or scikit-learn (tests check your source).',
        'Do not modify the DataFrame you are given.',
        'Values must be 0 and 1 (int or bool both pass).',
      ],
    },
    hints: [
      'Start with out = df.drop(columns=[column]); drop returns a new DataFrame.',
      'If categories is None: sorted(df[column].dropna().unique().tolist()).',
      'For each cat: out[f"{column}_{cat}"] = (df[column] == cat).astype(int). Unknown values and NaN never equal any category, so they get zeros for free.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Encoding the test set separately, so it has fewer or differently ordered columns than the training set and the model reads the wrong numbers.',
        'Turning NaN into a category called "nan" by converting the column to strings first.',
        'Keeping all k columns plus an intercept in plain linear regression: the columns always add up to 1 (the "dummy variable trap"), so one is often dropped (drop="first" in scikit-learn).',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'pandas changes the get_dummies default',
          year: '2023',
          text: 'pandas 2.0 (April 2023) changed the default dtype of get_dummies from uint8 to bool. Code that summed or multiplied dummy columns, or that saved them expecting integers, behaved differently after the upgrade.',
          url: 'https://pandas.pydata.org/docs/whatsnew/v2.0.0.html',
        },
      ],
      tools: ['scikit-learn OneHotEncoder', 'pandas get_dummies', 'pandas Categorical', 'scipy.sparse matrices'],
      refs: [
        { label: 'scikit-learn 1.4: OneHotEncoder (categories, handle_unknown)', url: 'https://scikit-learn.org/1.4/modules/generated/sklearn.preprocessing.OneHotEncoder.html' },
        { label: 'pandas 2.0.0 release notes: get_dummies default dtype is bool', url: 'https://pandas.pydata.org/docs/whatsnew/v2.0.0.html' },
      ],
    },
    editorial: [
      'Decide the category list (given, or sorted distinct non-missing values), drop the original column from a copy, and add one vectorised equality column per category. Equality against NaN or an unseen value is False, so the unknown-value rule needs no special case.',
      'Time is O(n * k) for n rows and k categories, and the output has n * k new cells. That is fine for a handful of categories; for thousands, use a sparse encoder so memory grows with n rather than n * k.',
    ],
    terms: ['feature', 'train-test-split', 'dataframe'],
  },
  {
    slug: 'data-day-over-day',
    title: 'Compute day-over-day change with shift',
    domain: 'data',
    side: 'analysis',
    kind: 'code',
    track: 'Data wrangling',
    level: 'Easy',
    points: 100,
    minutes: 20,
    live: true,
    summary: 'Compare each day with the day before, without being fooled by unsorted rows or missing days.',
    lesson: [
      'The canteen\'s UPI QR code takes payments all day, and the manager exports daily totals. She wants one extra column: how much higher or lower each day was than the day before, in rupees and in percent. A sudden drop might mean a holiday, or that the QR code stopped working.',
      'shift(1) moves a column down one row, so each row can see the value above it. Subtract, divide, done, but only if each row above really is the previous day. Exports come out of order, and days with no data (a Sunday the canteen was shut) are simply missing.',
      'So the work is: sort by date, shift, and then check the gap. If the row above is two days back, there is no "yesterday" to compare with, and the honest answer is NaN, not a change across two days.',
    ],
    hood: {
      text: [
        'shift(1) does not look at dates at all. It returns a new Series whose first value is NaN and whose element i is the old element i - 1. Subtracting two Series aligns them on the index, so after sorting you must work with positions that match, which reset_index or a shifted copy of the same frame gives you.',
        'Parsed dates are datetime64 values; subtracting the shifted dates gives Timedeltas, and comparing with pd.Timedelta(days=1) gives a boolean mask of rows whose previous row is exactly one day earlier. Series.where(mask) keeps values where the mask is True and puts NaN elsewhere.',
        'pandas also has pct_change(), but its old default forward-filled missing values before dividing, so a gap could quietly turn into a 0% change. The fill_method values such as "pad" and "ffill" are deprecated in pandas 2.1, which is a good reason to understand the calculation yourself.',
      ],
    },
    task: {
      statement: [
        'Write day_over_day(df) for a DataFrame with columns date ("YYYY-MM-DD" text, no repeats, any order) and value.',
        'Return a new DataFrame with columns date, value, change, pct, sorted by date with index 0..n-1. change = value - previous calendar day\'s value; pct = change / previous value * 100, rounded to 2 decimals.',
      ],
      example: 'date        value          date        value  change  pct\n2025-04-11  220     ->     2025-04-10  210    NaN     NaN\n2025-04-10  210            2025-04-11  220    10.0    4.76\n2025-04-13  260            2025-04-13  260    NaN     NaN    (12th missing)\n2025-04-14  247            2025-04-14  247    -13.0   -5.0',
      rules: [
        'If the previous calendar day is not in the data, change and pct are NaN.',
        'If the previous value is 0, pct is NaN, not infinity.',
        'Do not modify df; extra input columns are not part of the output.',
      ],
    },
    hints: [
      'Copy the two columns, add a parsed date column with pd.to_datetime(..., format="%Y-%m-%d"), sort by it and reset the index.',
      'prev = out["value"].shift(1); consecutive = (d - d.shift(1)) == pd.Timedelta(days=1); prev = prev.where(consecutive).',
      'change = value - prev; pct = (change / prev.where(prev != 0) * 100).round(2). Return only the four columns.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Shifting before sorting, so "yesterday" is whatever row happened to be above.',
        'Ignoring gaps: comparing Monday with Friday and calling it a one-day change.',
        'Dividing by a zero day and putting inf into a chart, which breaks the axis scale and every average after it.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'UPI outage',
          year: '2025',
          text: 'On 12 April 2025 NPCI said UPI transactions were "being declined partially due to some intermittent technical issues". A day-over-day comparison of transaction counts is a simple way to make a disruption like this stand out on a dashboard.',
          url: 'https://www.newsonair.gov.in/upi-transactions-are-being-declined-partially-due-to-some-intermittent-technical-issues-says-npci',
        },
        {
          name: 'UPI passes 10 billion transactions in a month',
          year: '2023',
          text: 'NPCI data showed UPI crossing 10 billion transactions in a single month for the first time in August 2023, about 10.24 billion by 30 August. Growth figures like this are period-over-period changes of the same kind you compute here.',
          url: 'https://www.business-standard.com/amp/finance/news/india-clocks-10-billion-upi-transactions-for-the-first-time-in-a-month-123083101324_1.html',
        },
      ],
      tools: ['pandas shift, diff and pct_change', 'SQL LAG() window function', 'Grafana / Prometheus offset queries', 'Excel formulas with OFFSET'],
      refs: [
        { label: 'pandas: Series.shift', url: 'https://pandas.pydata.org/docs/reference/api/pandas.Series.shift.html' },
        { label: 'pandas 2.1.2 release notes: pct_change fill_method values deprecated', url: 'https://pandas.pydata.org/docs/whatsnew/v2.1.2.html' },
        { label: 'All India Radio News: NPCI statement on UPI declines, 12 April 2025', url: 'https://www.newsonair.gov.in/upi-transactions-are-being-declined-partially-due-to-some-intermittent-technical-issues-says-npci' },
      ],
    },
    editorial: [
      'Parse, sort, shift the values and the dates together, mask out rows whose previous row is not exactly one day earlier, then compute change and percent with a zero guard. Every step is a vectorised column operation.',
      'Sorting is O(n log n) and everything else O(n), with O(n) extra space for the copy. An alternative is to reindex onto a full daily date_range so missing days become NaN rows; then a plain shift(1) is correct, but you must drop the inserted rows again before returning.',
    ],
    terms: ['dataframe'],
  },
  {
    slug: 'data-spearman',
    title: 'Spearman rank correlation with ties',
    domain: 'data',
    side: 'analysis',
    kind: 'code',
    track: 'Statistics',
    level: 'Medium',
    points: 200,
    minutes: 25,
    live: true,
    summary: 'Rank both lists, give tied values their average rank, and correlate the ranks.',
    lesson: [
      'Two judges score ten dance teams at the college fest out of 10. Did they broadly agree? Their scales differ (one is strict, one generous) and lots of teams get the same score. What matters is whether they put the teams in the same order.',
      'Spearman\'s rho answers that. Replace every value with its rank (1 for the smallest), then compute the ordinary Pearson correlation of the ranks. Any relationship that always goes up, straight or curved, gives exactly 1; always down gives -1.',
      'Ties are where people go wrong. Three teams scored 7 sit in positions 4, 5 and 6, so each gets rank 5. The famous shortcut formula 1 - 6 * sum(d^2) / (n(n^2 - 1)) only holds when there are no ties at all.',
    ],
    hood: {
      text: [
        'Ranking is a sort: order the indices by value, walk the sorted order, and whenever a run of equal values covers positions i..j (0-based), give each of them rank (i + j) / 2 + 1. That is O(n log n) for the sort and O(n) for the walk.',
        'With average ranks, the ranks of n items always sum to n(n + 1)/2, so their mean is (n + 1)/2 with or without ties. Their spread is not fixed, though: ties shrink the variance of the ranks, and the shortcut formula assumes the no-ties variance. That is why it gives a different number on tied data.',
        'Charles Spearman introduced rank correlation in "The Proof and Measurement of Association between Two Things" (American Journal of Psychology, 1904). Because it only uses order, it is unaffected by any increasing transformation of the data, such as a log or changing units, and an extreme value only counts as the largest rank, however far out it is.',
      ],
    },
    task: {
      statement: [
        'Write average_ranks(values): ranks from 1 to n in the original order, ties sharing the average of their positions.',
        'Write spearman(x, y): the Pearson correlation of average_ranks(x) and average_ranks(y). Raise ValueError if the lengths differ, n < 2, or either list is constant.',
      ],
      example: 'average_ranks([10, 20, 20, 30])   ->  [1.0, 2.5, 2.5, 4.0]\nspearman([1, 2, 3, 4, 5], [1, 8, 27, 64, 125])  ->  1.0\nspearman(judge1, judge2)           ->  0.8872   (ten teams, many tied scores)',
      rules: [
        'Standard library only: no scipy, numpy, pandas or statistics (tests check your source).',
        'Results are compared with a tolerance of about 1e-8.',
        'A hidden test has 20,000 pairs with many ties, so rank in O(n log n).',
      ],
    },
    hints: [
      'order = sorted(range(n), key=lambda i: values[i]) gives the indices from smallest to largest value.',
      'Walk order with two pointers: extend j while values[order[j + 1]] equals values[order[i]]; every index in that run gets rank (i + j) / 2 + 1; continue from j + 1.',
      'For rho, reuse the Pearson formula on the ranks: subtract the mean rank (n + 1) / 2, sum the products and the squares, divide by sqrt(sxx * syy). Check for zero spread before dividing.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Using 1 - 6 * sum(d^2) / (n(n^2 - 1)) on tied data; it is only exact without ties.',
        'Giving tied values consecutive ranks (4, 5, 6) in whatever order the sort left them, which makes the answer depend on input order.',
        'Reading rho near 0 as "no relationship": a U-shaped pattern has rho near 0 although y clearly depends on x.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Spearman\'s 1904 paper',
          year: '1904',
          text: 'Charles Spearman\'s "The Proof and Measurement of Association between Two Things" in the American Journal of Psychology (vol. 15, pp. 72 to 101) introduced correlating ranks instead of raw values, the measure now named after him.',
          url: 'https://doi.org/10.2307/1412159',
        },
      ],
      tools: ['scipy.stats.spearmanr', 'pandas DataFrame.corr(method="spearman")', 'pandas Series.rank(method="average")', 'R cor(method = "spearman")'],
      refs: [
        { label: 'Spearman (1904), The Proof and Measurement of Association between Two Things, Am. J. Psychol. 15(1)', url: 'https://doi.org/10.2307/1412159' },
        { label: 'Wikipedia: Spearman\'s rank correlation coefficient (ties and the shortcut formula)', url: 'https://en.wikipedia.org/wiki/Spearman%27s_rank_correlation_coefficient' },
        { label: 'pandas: Series.rank (method="average")', url: 'https://pandas.pydata.org/docs/reference/api/pandas.Series.rank.html' },
      ],
    },
    editorial: [
      'Rank each list with one sort and one linear walk that hands each run of ties its average position, then apply the Pearson formula to the two rank lists, centring on (n + 1) / 2.',
      'Sorting dominates: O(n log n) time and O(n) space for the index order and the ranks. Because rho only sees order, it is a good default when data is skewed, has outliers, or is itself a score or ranking rather than a measurement.',
    ],
    terms: ['sorting'],
  },
  {
    slug: 'data-confidence-interval',
    title: 'A 95% confidence interval for a mean',
    domain: 'data',
    side: 'analysis',
    kind: 'code',
    track: 'Statistics',
    level: 'Medium',
    points: 200,
    minutes: 25,
    live: true,
    summary: 'Put error bars on a sample mean with the t distribution, and see why 1.96 is wrong for small samples.',
    lesson: [
      'Your hostel tests a new power bank on 8 phones and gets an average of 12.2 hours of extra battery. Would the next hundred phones also average 12.2? Probably not exactly. A confidence interval gives a range, say 11.7 to 12.7 hours, built so that the method captures the true average 95% of the time.',
      'The width depends on three things: how spread out the measurements are (the standard deviation), how many you took (more data, narrower range), and how sure you want to be. Mean plus or minus a critical value times s / sqrt(n).',
      'Everyone remembers 1.96 as the critical value. That number comes from the normal distribution and assumes you know the true spread. With 8 phones you only have an estimate of it, so you must use the larger t value (2.365 for 7 degrees of freedom). Using 1.96 makes the interval too narrow and over-confident.',
    ],
    hood: {
      text: [
        'The interval is mean +/- t * s / sqrt(n), where s divides the squared deviations by n - 1 and t is the 0.975 quantile of Student\'s t distribution with n - 1 degrees of freedom. s / sqrt(n) is the standard error: how much the sample mean itself wobbles from sample to sample.',
        'The t distribution has heavier tails than the normal because s is itself uncertain when n is small. With 1 degree of freedom t is 12.706; with 5 it is 2.571; with 30 it is 2.042; and it approaches 1.96 as n grows. William Sealy Gosset worked this out for small brewing samples at Guinness and published it in Biometrika in 1908 under the name "Student".',
        '"95% confidence" describes the procedure, not one interval: if you repeated the experiment many times, about 95% of the intervals would contain the true mean. The hidden test checks exactly that by simulation.',
      ],
    },
    task: {
      statement: [
        'Write t_critical(df): T95 for the largest tabulated degrees of freedom that is <= df (df=35 uses the 30 row, df=500 the 120 row); raise ValueError if df < 1. The T95 table is in the starter code.',
        'Write mean_ci(values) returning (low, high) = mean +/- t_critical(n - 1) * s / sqrt(n), with the sample standard deviation s. Raise ValueError if n < 2.',
      ],
      example: 'mean_ci([12.1, 11.4, 13.0, 12.6, 11.9, 12.8, 12.2, 11.7])\n->  (11.7492, 12.6758)     mean 12.2125, s 0.554, t(7) = 2.365',
      rules: [
        'No scipy or statistics module (tests check your source).',
        'Use the T95 table as given; results are compared to about 1e-6.',
        'Identical values give a zero-width interval, not an error.',
      ],
    },
    hints: [
      'Degrees of freedom not in the table: max(k for k in T95 if k <= df).',
      's = sqrt(sum((v - mean)^2) / (n - 1)). Dividing by n is the population formula and is too small for a sample.',
      'half = t_critical(n - 1) * s / sqrt(n); return (mean - half, mean + half).',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Using 1.96 for small samples: with 10 values the interval is about 13% too narrow and covers the truth noticeably less than 95% of the time.',
        'Saying "there is a 95% chance the true mean is in this interval". The true mean is fixed; the 95% is about how often the method works.',
        'Applying it to skewed data with very few points (waiting times, incomes); the t interval assumes the sample mean is roughly normal. The bootstrap is one alternative.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Student\'s t at the Guinness brewery',
          year: '1908',
          text: 'William Sealy Gosset, who worked at Arthur Guinness and Son in Dublin, published "The probable error of a mean" in Biometrika (vol. 6, 1908) under the pseudonym "Student", working out how to reason from the small samples brewers had.',
          url: 'https://en.wikipedia.org/wiki/William_Sealy_Gosset',
        },
      ],
      tools: ['scipy.stats.t.interval', 'statsmodels DescrStatsW.tconfint_mean', 'R t.test()', 'Excel CONFIDENCE.T'],
      refs: [
        { label: 'Wikipedia: William Sealy Gosset', url: 'https://en.wikipedia.org/wiki/William_Sealy_Gosset' },
        { label: 'NIST/SEMATECH e-Handbook: confidence limits for the mean', url: 'https://www.itl.nist.gov/div898/handbook/eda/section3/eda352.htm' },
      ],
    },
    editorial: [
      'One pass for the mean, one for the sum of squared deviations, a table lookup for t, and two additions. The only decision is the degrees of freedom: n - 1, and for values between table rows the next lower row, which gives a slightly wider, safe interval.',
      'O(n) time and O(1) extra space. The simulation test (1,000 samples of 10) shows the point of the whole exercise: with t the interval covers the true mean close to 95% of the time, while 1.96 with the population formula falls well short.',
    ],
    terms: ['standard-deviation', 'mean-median'],
  },
  {
    slug: 'data-bootstrap',
    title: 'Bootstrap a confidence interval',
    domain: 'data',
    side: 'analysis',
    kind: 'code',
    track: 'Statistics',
    level: 'Medium',
    points: 200,
    minutes: 25,
    live: true,
    summary: 'Resample your data with replacement thousands of times to get an interval for a mean or median without any formula.',
    lesson: [
      'You timed 15 food deliveries to the hostel gate: mostly around 30 minutes, but two took 52 and 61. You want a range for the typical delivery time. The t formula assumes roughly normal data, and for the median there is no simple formula at all.',
      'The bootstrap uses the data itself as a stand-in for the population. Draw 15 values from your 15 with replacement (some repeat, some are left out), compute the statistic, and do it a few thousand times. The spread of those results shows how much your statistic would wobble with a different sample.',
      'The percentile interval is then just the middle 95% of the bootstrap statistics: the 2.5th and 97.5th percentiles. It works for means, medians, ratios, almost anything you can compute.',
    ],
    hood: {
      text: [
        'With numpy you do not loop. rng.integers(0, n, size=(n_boot, n)) draws every index for every resample at once; values[idx] is an (n_boot, n) matrix whose rows are resamples; .mean(axis=1) or np.median(..., axis=1) gives all the bootstrap statistics in one vectorised call. 2,000 x 15 is only 30,000 numbers.',
        'Sampling with replacement is the whole point. Without replacement each resample is just a shuffle of the same 15 values and has exactly the same mean, so the interval collapses to a single point.',
        'np.random.default_rng(seed) makes the run repeatable. numpy\'s compatibility policy only promises the same stream for the same numpy build, so a different numpy version may give slightly different bootstrap numbers. Report the method and n_boot, not ten decimal places. Bradley Efron introduced the method in 1979 in The Annals of Statistics.',
      ],
    },
    task: {
      statement: [
        'Write bootstrap_ci(values, stat="mean", n_boot=2000, alpha=0.05, seed=0) returning (low, high) as floats.',
        'Use rng = np.random.default_rng(seed), draw all indices with one call rng.integers(0, n, size=(n_boot, n)), compute stat ("mean" or "median") of each row, and return np.percentile(stats, [100 * alpha / 2, 100 * (1 - alpha / 2)]).',
      ],
      example: 'bootstrap_ci([28, 31, 25, 45, 33, 29, 52, 27, 30, 35, 26, 61, 32, 29, 34])\n->  about (30.2, 39.67)    mean 34.47 minutes; note the interval is not symmetric',
      rules: [
        'Follow the steps exactly, so the same seed gives the same interval as the tests\' reference.',
        'Raise ValueError for fewer than 2 values or a stat other than "mean" and "median".',
        'numpy is allowed; no scipy.',
      ],
    },
    hints: [
      'x = np.asarray(values, dtype=float); n = len(x).',
      'idx = rng.integers(0, n, size=(n_boot, n)); resamples = x[idx] gives one resample per row.',
      'stats = resamples.mean(axis=1) or np.median(resamples, axis=1); lo, hi = np.percentile(stats, [...]); return (float(lo), float(hi)).',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Resampling without replacement (rng.choice(x, n, replace=False)), which gives a zero-width interval.',
        'Too few resamples: with 100 the 2.5th percentile is decided by two or three values and jumps around from seed to seed.',
        'Bootstrapping data that are not independent, such as consecutive days of a time series; plain resampling breaks the day-to-day pattern and makes the interval too narrow.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Efron introduces the bootstrap',
          year: '1979',
          text: 'Bradley Efron\'s "Bootstrap methods: another look at the jackknife" (The Annals of Statistics 7(1), pp. 1 to 26) introduced resampling the observed data to estimate the variability of a statistic.',
          url: 'https://doi.org/10.1214/aos/1176344552',
        },
      ],
      tools: ['numpy.random.Generator', 'scipy.stats.bootstrap', 'scikit-learn resample', 'R boot package'],
      refs: [
        { label: 'Efron (1979), Bootstrap methods: another look at the jackknife, Ann. Statist. 7(1)', url: 'https://doi.org/10.1214/aos/1176344552' },
        { label: 'numpy: random compatibility policy', url: 'https://numpy.org/doc/2.0/reference/random/compatibility.html' },
        { label: 'numpy 1.26: percentile', url: 'https://numpy.org/doc/1.26/reference/generated/numpy.percentile.html' },
      ],
    },
    editorial: [
      'Generate an (n_boot, n) matrix of random indices, gather the resamples, reduce each row to its statistic, and take two percentiles. Three numpy calls and no Python loop.',
      'Time and memory are O(n_boot * n): 2,000 resamples of 1,000 values is two million numbers, about 16 MB of floats. For bigger data, process the resamples in chunks. The coverage test on skewed data shows the percentile interval is good but not perfect for small samples; refinements like BCa exist for that.',
    ],
    terms: ['mean-median', 'standard-deviation'],
  },
  {
    slug: 'data-chi-square',
    title: 'Chi-square test of independence',
    domain: 'data',
    side: 'analysis',
    kind: 'code',
    track: 'Statistics',
    level: 'Hard',
    points: 300,
    minutes: 40,
    live: true,
    summary: 'Build a contingency table from raw rows, compute expected counts and the chi-square statistic, and decide whether two categories are related.',
    lesson: [
      'The placement cell has a sheet with one row per student: hostel or day scholar, and placed or not. Of 50 day scholars 20 were placed; of 50 hostellers 30 were. Is where you stay related to getting placed, or could a gap like that appear by chance?',
      'The chi-square test compares what you counted with what you would expect if the two things were unrelated. If 50% of all students were placed, independence predicts 25 placed in each group. The statistic adds up (observed - expected)^2 / expected over every cell: zero when they match, large when they do not.',
      'Large compared with what? With the chi-square distribution for the right degrees of freedom. If the statistic is above the 5% critical value, the data are unlikely under independence. That is evidence of a relationship, not proof of a cause: hostellers might also differ in branch or year.',
    ],
    hood: {
      text: [
        'Under independence, P(row i and column j) = P(row i) * P(column j), so the expected count is N * (row_total / N) * (col_total / N) = row_total * col_total / N. The row and column totals are fixed by the data, so only (r - 1) * (c - 1) cells are free to vary: those are the degrees of freedom.',
        'Karl Pearson introduced the statistic in the Philosophical Magazine in 1900. It is approximately chi-square distributed only when expected counts are not tiny; a common rule of thumb is at least 5 per cell. Below that, an exact test (Fisher\'s for 2 x 2) is safer.',
        'Library defaults differ. scipy.stats.chi2_contingency applies Yates\' continuity correction by default when there is 1 degree of freedom, moving each observed count 0.5 towards its expected value. For the hostel table above, that turns 4.0 (significant) into 3.24 (not significant), so always check which version a tool reports.',
      ],
    },
    task: {
      statement: [
        'Write chi_square_test(df, row_col, col_col). Drop rows with a missing value in either column; rows of the table are the sorted values of row_col, columns the sorted values of col_col.',
        'Return a dict with "observed" and "expected" (lists of lists), "chi2" (no Yates correction), "dof" = (r - 1)(c - 1), "critical" = CHI2_95[dof], "reject" = chi2 > critical and "low_expected" = any expected count below 5.',
      ],
      example: 'stay (rows: Day scholar, Hostel) x placed (columns: No, Yes)\nobserved [[30, 20], [20, 30]]   expected [[25, 25], [25, 25]]\n->  {"chi2": 4.0, "dof": 1, "critical": 3.841, "reject": True, "low_expected": False, ...}',
      rules: [
        'No scipy (tests check your source). pandas is allowed; pd.crosstab is fine for counting.',
        'Raise ValueError if either column has fewer than 2 categories, or dof is not in the CHI2_95 table.',
        'chi2 is compared to about 1e-9.',
      ],
    },
    hints: [
      'Count each (row value, column value) pair with a dict or pd.crosstab, then lay the counts out in sorted row and column order, with 0 for pairs that never occur.',
      'row_tot[i] = sum of row i, col_tot[j] = sum of column j, N = total; expected[i][j] = row_tot[i] * col_tot[j] / N.',
      'chi2 = sum over all cells of (O - E)^2 / E. dof = (r - 1) * (c - 1), critical = CHI2_95[dof]; check dof is in the table before looking it up.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Expecting every cell to hold N / cells. Expected counts come from the row and column totals, not a flat split.',
        'Using r * c - 1 degrees of freedom (that is the goodness-of-fit formula), which makes the critical value far too high.',
        'Running the test on percentages instead of counts, or on tables with expected counts below 5, where the chi-square approximation is unreliable.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Pearson\'s chi-square criterion',
          year: '1900',
          text: 'Karl Pearson published the chi-square criterion in the Philosophical Magazine in 1900 ("On the criterion that a given system of deviations from the probable ... can be reasonably supposed to have arisen from random sampling"). It is still one of the most used tests for categorical data.',
          url: 'https://jhanley.biostat.mcgill.ca/bios601/Proportion/Pearson1900.pdf',
        },
      ],
      tools: ['scipy.stats.chi2_contingency', 'pandas crosstab', 'statsmodels Table', 'R chisq.test()'],
      refs: [
        { label: 'SciPy: chi2_contingency (correction=True applies Yates when dof is 1)', url: 'https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.chi2_contingency.html' },
        { label: 'Pearson (1900), Philosophical Magazine (scan)', url: 'https://jhanley.biostat.mcgill.ca/bios601/Proportion/Pearson1900.pdf' },
        { label: 'NIST/SEMATECH e-Handbook: critical values of the chi-square distribution', url: 'https://www.itl.nist.gov/div898/handbook/eda/section3/eda3674.htm' },
      ],
    },
    editorial: [
      'Drop missing rows, count pairs into an r x c grid in sorted order, compute row and column totals, fill the expected grid from the margins, and sum (O - E)^2 / E. Degrees of freedom and the table lookup finish the decision, and a scan of the expected grid sets the low-count flag.',
      'Counting is O(N) over the raw rows; everything after that is O(r * c) and independent of N. Memory is O(r * c) for the two grids. With 30,000 rows and a 4 x 3 table, the work is almost all in the single counting pass.',
    ],
    terms: ['dataset'],
  },
] satisfies Challenge[]
