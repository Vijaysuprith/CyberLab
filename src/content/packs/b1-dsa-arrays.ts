import type { Challenge } from '../challenges'

// Batch 1, DSA: arrays & hashing (code in ../<slug>/*.py)
export default [
  {
    slug: 'dsa-group-anagrams',
    title: 'Group anagrams',
    domain: 'dsa',
    side: 'ds',
    kind: 'code',
    track: 'Arrays & hashing',
    level: 'Medium',
    points: 200,
    minutes: 25,
    live: true,
    summary: 'Put clue words that are rearrangements of each other into the same envelope by giving each word one shared key.',
    lesson: [
      'The treasure hunt team at your college fest has a pile of clue words from volunteers: "listen", "silent", "enlist", "google", "inlets"... The rule of the game is that every rearrangement of the same letters goes into one envelope, so a team that cracks one clue gets all its twins together.',
      'The slow way is to compare each new word with every envelope you have made so far. Worse, the quick check people reach for, "same set of letters", is wrong: "aab" and "abb" use the same letters but not the same number of each. Anagrams must match letter for letter, counts included.',
      'The trick is to stop comparing words with each other. Give every word a key that all its anagrams share, such as its letters in sorted order ("listen" -> "eilnst"), and drop the word into a dict under that key. Grouping by a computed key is exactly what GROUP BY in SQL and a "bucket" in any analytics job do.',
    ],
    hood: {
      text: [
        'sorted("listen") builds a new list of the six characters in order, and "".join turns it back into the string "eilnst". That string is immutable, so it is hashable and can be a dict key. Every anagram of "listen" produces the same six characters in the same order, so it hashes to the same slot and lands in the same list.',
        'The dict maps key -> list of words. Appending to a list is amortised O(1): the list keeps spare capacity and only copies itself into a bigger block of memory once in a while. Since Python 3.7 a dict also remembers insertion order, so list(groups.values()) comes out in the order each group was first seen, with no extra bookkeeping.',
        'Sorting each word costs O(k log k) for a word of length k. For lowercase letters you can instead count them into a tuple of 26 numbers and use that tuple as the key, which is O(k). Either way the key is computed once per word, so n words cost O(n * k log k) or O(n * k), never n x n comparisons.',
      ],
    },
    task: {
      statement: [
        'Write group_anagrams(words). words is a list of lowercase strings.',
        'Return a list of groups (each a list of words) where every group holds exactly the words that are anagrams of each other.',
        'Groups appear in the order their first word appears in the input, and words inside a group keep their input order.',
      ],
      example: 'group_anagrams(["eat", "tea", "tan", "ate", "nat", "bat"])\n  ->  [["eat", "tea", "ate"], ["tan", "nat"], ["bat"]]\ngroup_anagrams(["aab", "abb", "aba"])\n  ->  [["aab", "aba"], ["abb"]]     # same letters, different counts',
      rules: [
        'Two words are anagrams when they have the same letters with the same counts; the empty string is an anagram of itself.',
        'Repeated words stay in the output, once for each time they appear.',
        'Up to several thousand words. Work out a key for each word once; do not compare words with each other.',
        'Standard library only.',
      ],
    },
    hints: [
      'What do "listen", "silent" and "enlist" have in common that you could write down as a single value?',
      'Sorting a word\'s letters gives the same string for all of its anagrams. Use it as a dict key.',
      'key = "".join(sorted(w)); groups.setdefault(key, []).append(w); return list(groups.values()). Dicts keep insertion order.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Using set(word) as the key: "aab" and "abb" both become {"a", "b"} and get grouped wrongly.',
        'Using sorted(word) directly as the key: it is a list, which is mutable and not hashable, so the dict raises TypeError. Join it into a string or wrap it in tuple().',
        'Comparing every word with every group: correct but O(n x groups), which crawls once the list grows to thousands of words.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Programming Pearls anagram signatures',
          year: '1999',
          text: 'Column 2 of Jon Bentley\'s Programming Pearls (second edition) finds all anagram sets in a dictionary by giving each word a "signature" of its sorted letters and then bringing equal signatures together. The GNU awk manual ships an implementation of the same idea.',
          url: 'https://www.gnu.org/s/gawk/manual/html_node/Anagram-Program.html',
        },
      ],
      tools: ['Python dict.setdefault and collections.defaultdict', 'itertools.groupby (after sorting by key)', 'SQL GROUP BY', 'pandas DataFrame.groupby'],
      refs: [
        { label: 'GNU awk manual: finding anagrams from a dictionary', url: 'https://www.gnu.org/s/gawk/manual/html_node/Anagram-Program.html' },
        { label: 'Python docs: time complexity of built-ins', url: 'https://wiki.python.org/moin/TimeComplexity' },
      ],
    },
    editorial: [
      'Walk the words once. For each word compute key = "".join(sorted(w)) and append the word to groups[key], creating the list the first time a key is seen. Return list(groups.values()); because dicts keep insertion order, the groups come out in order of first appearance and each list is already in input order.',
      'Time O(n * k log k) for n words of length up to k (O(n * k) with a 26-letter count key); space O(n * k) for the keys and lists. The pairwise version is O(n^2 * k), which is the difference between milliseconds and minutes on a large word list.',
    ],
    terms: ['hash-map', 'sorting', 'time-complexity'],
  },
  {
    slug: 'dsa-contains-duplicate',
    title: 'Spot a duplicate roll number',
    domain: 'dsa',
    side: 'ds',
    kind: 'code',
    track: 'Arrays & hashing',
    level: 'Easy',
    points: 100,
    minutes: 12,
    live: true,
    summary: 'Find the first roll number that was submitted twice in a placement registration list, in one pass with a set.',
    lesson: [
      'It is placement season and the placement cell has exported the registration form for a company drive: 50,000 rows, one roll number each. Someone always submits twice (once from the phone, once from the lab), and the coordinator wants to know the first roll number that shows up a second time before the list goes to the company.',
      'The direct way is to compare each row with every row above it. That is correct, but 50,000 rows means over a billion comparisons. Most of that work is repeated: you keep searching for the same roll numbers again and again.',
      'Instead, remember what you have already read. Keep a set of roll numbers; for each new row ask "is this already in the set?" and then add it. A set answers that in about constant time, so the whole list takes one pass. This is the same check a database runs on every insert into a column with a UNIQUE constraint.',
    ],
    hood: {
      text: [
        'A Python set is a hash table that stores only keys. hash("1RV23CS045") is turned into a slot number in an internal array; "x in seen" hashes x, jumps to that slot and compares only the few entries it finds there. That is why membership in a set is O(1) on average while "x in some_list" walks the whole list, O(n).',
        'When two keys land in the same slot, CPython probes other slots in a fixed pseudo-random order until it finds the key or an empty slot. The table is resized before it gets too full, so probe sequences stay short and adding n items costs O(n) in total (amortised).',
        'Strings cache their hash after the first time it is computed, so asking about the same roll number again is cheap. Equal strings always have equal hashes, which is what makes the lookup correct; different strings usually, but not always, have different hashes, which is why the set still compares the actual strings in the slot.',
      ],
    },
    task: {
      statement: [
        'Write first_repeat(rolls). rolls is a list of roll-number strings in the order the forms arrived.',
        'Return the first roll number that appears for the second time while reading from the start (the earliest second appearance), or None if all are unique.',
      ],
      example: 'first_repeat(["1RV23CS045", "1RV23CS101", "1RV23EC007", "1RV23CS045"])  ->  "1RV23CS045"\nfirst_repeat(["A1", "B2", "C3", "B2", "A1"])  ->  "B2"     # B2 repeats first\nfirst_repeat(["A1", "B2"])                    ->  None',
      rules: [
        'Compare roll numbers exactly as given (the forms are already cleaned; "1rv23cs045" and "1RV23CS045" are different strings).',
        'Up to 50,000 rows. Read the list in one or two passes, not row against row.',
        'Do not change the input list. Standard library only.',
      ],
    },
    hints: [
      'When you read a row, all you need to know is whether you have seen that roll number before.',
      'Keep a set of the roll numbers read so far. Check it before adding the current one.',
      'for r in rolls: if r in seen: return r; seen.add(r). After the loop, return None.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Sorting and checking neighbours: it finds a duplicate, but the alphabetically first one, not the first to repeat in arrival order.',
        'Keeping the seen roll numbers in a list: "r in seen_list" scans the whole list, so the loop is O(n^2) again.',
        'Answering len(set(rolls)) != len(rolls): it tells you a duplicate exists, but not which one, and it always reads the whole list even when the repeat is in row 2.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'UNIQUE constraints in PostgreSQL',
          year: 'Current',
          text: 'PostgreSQL automatically creates a unique index when a UNIQUE constraint or primary key is defined, and checks every insert against it, so a second row with the same roll number is rejected at the moment it arrives. Only B-tree indexes can be unique, so here the "seen" structure is a sorted tree rather than a hash table, but the job is the same.',
          url: 'https://www.postgresql.org/docs/current/indexes-unique.html',
        },
      ],
      tools: ['Python set and frozenset', 'collections.Counter', 'PostgreSQL UNIQUE constraints', 'pandas DataFrame.duplicated'],
      refs: [
        { label: 'PostgreSQL docs: unique indexes', url: 'https://www.postgresql.org/docs/current/indexes-unique.html' },
        { label: 'Python docs: time complexity of built-ins', url: 'https://wiki.python.org/moin/TimeComplexity' },
      ],
    },
    editorial: [
      'One pass with a set. For each roll number, if it is already in the set, it is the first one to appear a second time, so return it; otherwise add it. If the loop ends, every roll number was unique and the answer is None.',
      'Time O(n) on average (each check and add is O(1)), space O(n) for the set. The nested-loop version is O(n^2) time and O(1) space; sorting first is O(n log n) and answers a slightly different question.',
    ],
    terms: ['hash-set', 'big-o', 'time-complexity'],
  },
  {
    slug: 'dsa-product-except-self',
    title: 'Product of everything except me',
    domain: 'dsa',
    side: 'ds',
    kind: 'code',
    track: 'Arrays & hashing',
    level: 'Medium',
    points: 200,
    minutes: 25,
    live: true,
    summary: 'For every stage in an amplifier chain, find the total gain with that stage bypassed, using prefix and suffix products instead of division.',
    lesson: [
      'In the analog electronics lab your group has built a chain of amplifier stages, each with an integer gain (a negative gain means the stage inverts the signal). The lab manual asks a "what if" for every stage: what is the total gain of the chain if this one stage is bypassed?',
      'The neat answer is "total gain divided by my gain". It breaks the moment a stage is dead (gain 0): you cannot divide by zero, and if you just write 0 you get the dead stage itself wrong, because bypassing the only dead stage brings the rest of the chain back. Recomputing the product of the others for every stage avoids division, but that is n x n multiplications.',
      'Split the question instead. The answer for stage i is (product of everything before i) x (product of everything after i). One pass from the left collects the first part for every i, one pass from the right collects the second. Two passes, no division, and zeros need no special case.',
    ],
    hood: {
      text: [
        'The output list is allocated once, n slots of 1. The left pass writes into out[i] the running product of gains[0..i-1] before multiplying gains[i] into the running value; the right pass multiplies out[i] by the running product of gains[i+1..n-1]. Only two extra variables are used, so apart from the output the extra memory is O(1).',
        'Python integers have no fixed size: a big int is stored as an array of machine-sized "digits", and multiplication grows that array as needed. In C or Java a 64-bit product of a long chain would silently overflow, which is one more reason to avoid tricks that build the whole total first. Here each answer is exact.',
        'The same left/right decomposition works for any associative operation, such as "maximum of everyone except me" or "bitwise OR of everyone except me", where there is no inverse operation to divide by at all.',
      ],
    },
    task: {
      statement: [
        'Write gain_without(gains). gains is a list of integer stage gains.',
        'Return a new list out where out[i] is the product of every gain except gains[i].',
      ],
      example: 'gain_without([2, 3, 4, 5])   ->  [60, 40, 30, 24]\ngain_without([3, 0, 2, 5])   ->  [0, 30, 0, 0]      # bypassing the dead stage leaves 3*2*5\ngain_without([7])            ->  [1]                # empty product',
      rules: [
        'Gains can be negative or zero. The product of no numbers is 1.',
        'Aim for O(n) time without division; do not change the input list.',
        'Up to 30,000 stages. Read the list a few times at most, not once per stage.',
        'Standard library only.',
      ],
    },
    hints: [
      'Everything except stage i is the stages to its left together with the stages to its right.',
      'Walk left to right keeping a running product, and store it in out[i] before you multiply gains[i] in. Then do the same from the right.',
      'left = 1; for i: out[i] = left; left *= gains[i]. right = 1; for i from n-1 down to 0: out[i] *= right; right *= gains[i].',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Dividing the total by gains[i]: crashes on a zero, and patching it with "0 if gain is 0" is wrong when there is exactly one zero.',
        'Multiplying gains[i] into the running product before storing it, which includes the stage itself in its own answer.',
        'Starting out as [0] * n instead of [1] * n, so every product collapses to 0.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'The jackknife (leave-one-out) in statistics',
          year: '1949',
          text: 'Maurice Quenouille developed the jackknife from 1949, and John Tukey expanded it and named it in 1958. It estimates how reliable a statistic is by recomputing it with each observation left out in turn: the same "everything except me" question this challenge answers for products.',
          url: 'https://en.wikipedia.org/wiki/Jackknife_resampling',
        },
      ],
      tools: ['itertools.accumulate(gains, operator.mul)', 'math.prod', 'numpy.cumprod', 'scikit-learn LeaveOneOut'],
      refs: [
        { label: 'Wikipedia: jackknife resampling', url: 'https://en.wikipedia.org/wiki/Jackknife_resampling' },
        { label: 'Python docs: itertools.accumulate', url: 'https://docs.python.org/3/library/itertools.html#itertools.accumulate' },
      ],
    },
    editorial: [
      'Prefix and suffix products. Fill out with 1s. Sweep left to right with left = 1: set out[i] = left, then left *= gains[i]. Sweep right to left with right = 1: out[i] *= right, then right *= gains[i]. Now out[i] is the product of everything before i times everything after i.',
      'Time O(n) with two passes; extra space O(1) beyond the output list. The recompute-for-each-stage version is O(n^2) time, and the divide-the-total version is O(n) but needs special cases for zeros and a fixed-width integer type could overflow on the total.',
    ],
    terms: ['array', 'time-complexity', 'space-complexity'],
  },
  {
    slug: 'dsa-prefix-sum',
    title: 'Answer range-sum queries with prefix sums',
    domain: 'dsa',
    side: 'ds',
    kind: 'code',
    track: 'Arrays & hashing',
    level: 'Easy',
    points: 100,
    minutes: 15,
    live: true,
    summary: 'Precompute running totals of a canteen\'s daily takings once, then answer each "total from day l to day r" query with one subtraction.',
    lesson: [
      'The college canteen records its takings every day of the semester, with the odd negative day when refunds outweigh sales. The accounts office sends a stream of questions: "total from day 12 to day 40?", "total for the fest week?", "total from day 3 to day 170?". Thousands of them.',
      'Adding up the days for each question works, but a long range means adding a hundred-odd numbers, and the same days are added again for every overlapping question. Thousands of queries over a semester means millions of additions of numbers you have already added.',
      'Add everything up once instead. Keep a running total: prefix[i] is the sum of the first i days. The total from day l to day r is then prefix[r + 1] - prefix[l]: everything up to r, minus everything before l. One pass to build, one subtraction per question.',
    ],
    hood: {
      text: [
        'prefix is a list one longer than sales, with prefix[0] = 0 for "no days yet". Each entry is built from the previous one plus one day, so building it costs n additions. The extra leading 0 means a query starting at day 0 needs no special case: prefix[r + 1] - prefix[0].',
        'A Python list is a contiguous array of pointers to int objects, so prefix[i] is a single index into that array, O(1). The trade is memory for time: n + 1 extra integers so that each query costs two reads and a subtraction instead of up to n additions.',
        'The same idea in two dimensions is the summed-area table (also called an integral image): each cell stores the sum of the rectangle above and to its left, and any rectangle\'s sum takes four lookups. If the data keeps changing, a Fenwick tree keeps prefix sums updatable in O(log n) per change.',
      ],
    },
    task: {
      statement: [
        'Write range_totals(sales, queries). sales is a list of integers (one per day); queries is a list of (l, r) pairs.',
        'Return a list with, for each query in order, sales[l] + sales[l+1] + ... + sales[r] (both ends included).',
      ],
      example: 'range_totals([1200, 900, 1500, 700, 1100], [(0, 2), (1, 3), (4, 4)])\n  ->  [3600, 3100, 1100]',
      rules: [
        'Every query has 0 <= l <= r < len(sales). Takings can be negative or zero.',
        'Up to 40,000 days and 20,000 queries. Read sales a few times in total, not once per query.',
        'Do not change the input. Standard library only.',
      ],
    },
    hints: [
      'If you knew the total up to every day, how would you get the total between two days?',
      'Build prefix with prefix[0] = 0 and prefix[i + 1] = prefix[i] + sales[i].',
      'The answer for (l, r) is prefix[r + 1] - prefix[l]. itertools.accumulate(sales, initial=0) builds prefix in one line.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Off by one: prefix[r] - prefix[l] drops day r. With the leading 0, the right end is r + 1.',
        'Building prefix without the leading 0, then special-casing l == 0 and getting it wrong for one of the cases.',
        'Rebuilding the prefix list inside the query loop, which brings back the O(n x queries) cost.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Summed-area tables and the integral image',
          year: '1984',
          text: 'Frank Crow introduced summed-area tables to computer graphics in 1984 for texture mapping. Under the name "integral image" the same 2-D prefix sum became central to the Viola-Jones face detector (2001), which can add up any rectangle of pixels with four lookups.',
          url: 'https://en.wikipedia.org/wiki/Summed-area_table',
        },
        {
          name: 'Running totals in SQL',
          year: 'Current',
          text: 'A window function such as sum(amount) OVER (ORDER BY day) in PostgreSQL returns a running total for every row, a prefix sum computed by the database.',
          url: 'https://www.postgresql.org/docs/current/tutorial-window.html',
        },
      ],
      tools: ['itertools.accumulate', 'numpy.cumsum', 'pandas Series.cumsum', 'SQL window functions', 'Fenwick (binary indexed) tree'],
      refs: [
        { label: 'Wikipedia: summed-area table', url: 'https://en.wikipedia.org/wiki/Summed-area_table' },
        { label: 'PostgreSQL docs: window functions tutorial', url: 'https://www.postgresql.org/docs/current/tutorial-window.html' },
        { label: 'Fenwick (1994), A new data structure for cumulative frequency tables', url: 'https://researchr.org/publication/Fenwick94' },
      ],
    },
    editorial: [
      'Build prefix once: start with [0] and append prefix[-1] + x for every day x. Then answer every query (l, r) as prefix[r + 1] - prefix[l] and collect the results in order.',
      'Time O(n + q) for n days and q queries; space O(n) for the prefix list. Summing each range directly is O(n x q) in the worst case. If sales could change between queries, a Fenwick tree gives O(log n) updates and queries instead.',
    ],
    terms: ['array', 'time-complexity', 'space-complexity'],
  },
  {
    slug: 'dsa-subarray-sum-k',
    title: 'Count subarrays that sum to k',
    domain: 'dsa',
    side: 'ds',
    kind: 'code',
    track: 'Arrays & hashing',
    level: 'Medium',
    points: 200,
    minutes: 30,
    live: true,
    visual: 'two-sum-hash',
    summary: 'Count the runs of consecutive days whose net cash is exactly k, using running totals and a dict of totals seen so far.',
    lesson: [
      'You are the treasurer of the hostel mess fund. Each day has a net figure: collections minus spending, so it can be positive, zero or negative. The warden asks how many stretches of consecutive days netted exactly k rupees, for example how many stretches balanced to exactly 0.',
      'Trying every start and every end is O(n^2). The sliding window trick you may know (grow the right edge, shrink the left while the total is too big) is faster but only works when every day is positive: a negative day can bring an "already too big" total back down to k, and the window has already thrown that start away.',
      'Use running totals. If the total up to today is T, a stretch ending today sums to k exactly when the total just before it started was T - k. So for each day, count how many earlier running totals equal T - k. A dict from running total to how many times it has occurred answers that in O(1): it is Two Sum on prefix sums.',
    ],
    hood: {
      text: [
        'Write P[0] = 0 and P[i] = nets[0] + ... + nets[i-1]. The stretch from day i to day j sums to P[j + 1] - P[i]. Setting that equal to k gives P[i] = P[j + 1] - k, so the number of stretches ending at day j is the number of earlier prefix totals equal to P[j + 1] - k.',
        'The dict maps prefix total -> count. It starts as {0: 1} because the empty prefix (before day 0) is a real starting point: without it, stretches that start on day 0 are missed. Each day does one lookup and one increment, both average O(1) hash-table operations.',
        'Counts, not positions, are stored, because with zeros and negatives the same running total can occur many times, and each earlier occurrence starts a different valid stretch. Three zero days give six stretches that sum to 0, and the dict counts all of them without listing them.',
      ],
    },
    task: {
      statement: [
        'Write count_stretches(nets, k). nets is a list of integers; k is an integer.',
        'Return the number of contiguous, non-empty stretches nets[i..j] whose total is exactly k.',
      ],
      example: 'count_stretches([200, 300, 500, 100, 400], 500)  ->  3    # [200, 300], [500], [100, 400]\ncount_stretches([300, -100, 100, 300], 300)      ->  4\ncount_stretches([0, 0, 0], 0)                    ->  6',
      rules: [
        'Values and k can be negative or zero. Count stretches by position: equal-looking stretches at different places count separately.',
        'Up to 30,000 days. Read nets a few times in total, not once per start day.',
        'Standard library only.',
      ],
    },
    hints: [
      'Any stretch total is the difference of two running totals.',
      'For the running total T after today, how many earlier running totals equal T - k? Keep a count of each running total in a dict.',
      'seen = {0: 1}; for each x: total += x; count += seen.get(total - k, 0); seen[total] = seen.get(total, 0) + 1. Look up before you add.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Using a sliding window: it is correct only when every value is positive and silently undercounts with zeros or negatives.',
        'Forgetting the initial {0: 1}, which misses every stretch that starts on the first day.',
        'Adding the current total to the dict before looking up total - k: with k = 0 that counts an empty stretch for every day.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Prefix sums as a building block',
          year: '1990',
          text: 'Guy Blelloch\'s report "Prefix Sums and Their Applications" (CMU-CS-90-190) presented the all-prefix-sums operation as a basic building block for parallel algorithms. Turning a question about ranges into a question about two running totals, as this challenge does, is the reason it is so widely useful.',
          url: 'https://www.cs.cmu.edu/~scandal/papers/CMU-CS-90-190.html',
        },
      ],
      tools: ['Python dict and collections.Counter', 'itertools.accumulate', 'pandas Series.cumsum', 'SQL window functions'],
      refs: [
        { label: 'Blelloch (1990), Prefix Sums and Their Applications', url: 'https://www.cs.cmu.edu/~scandal/papers/CMU-CS-90-190.html' },
        { label: 'Python docs: time complexity of built-ins', url: 'https://wiki.python.org/moin/TimeComplexity' },
      ],
    },
    editorial: [
      'Keep a running total and a dict seen of how many times each running total has occurred, starting with seen = {0: 1}. For each value, add it to the total, add seen.get(total - k, 0) to the answer (each earlier prefix equal to total - k starts a stretch that sums to k and ends here), and then record the current total.',
      'Time O(n) on average, space O(n) for the dict. Checking every start and end with a running sum is O(n^2) time and O(1) space; the sliding window is O(n) but only correct for strictly positive values.',
    ],
    terms: ['hash-map', 'sliding-window', 'time-complexity'],
  },
  {
    slug: 'dsa-max-subarray',
    title: 'Best stretch of days (Kadane)',
    domain: 'dsa',
    side: 'ds',
    kind: 'code',
    track: 'Arrays & hashing',
    level: 'Medium',
    points: 200,
    minutes: 25,
    live: true,
    summary: 'Find the run of consecutive days with the largest total profit, in one pass with Kadane\'s algorithm.',
    lesson: [
      'Your club ran a food stall through the fest season. Some days made a profit, some made a loss. For the club report you want the best run of consecutive days: the stretch whose total profit is largest, with its first and last day.',
      'Checking every start and end is O(n^2), or worse if you re-add each stretch. But look at it from today: the best run ending today is either today alone, or today added to the best run ending yesterday. If the best run ending yesterday is negative, carrying it only drags today down, so you start fresh.',
      'That one decision per day is Kadane\'s algorithm: keep the best run ending here and the best run seen anywhere, and update both as you walk once through the days. It is one of the smallest examples of dynamic programming, where each answer is built from the previous one.',
    ],
    hood: {
      text: [
        'The state is a handful of variables: cur (the best total of a run that ends at the current day), cur_start (where that run starts), and best, best_start, best_end. Each day does one comparison and one addition, so the memory used does not grow with the number of days at all: O(1) extra space.',
        'Why is dropping a negative prefix safe? Any run that ends at day i and starts before cur_start would include a stretch whose total was negative, and removing that stretch only increases the sum. So the best run ending at day i never needs to look further back than the point where cur last went negative.',
        'Initialising with the first day rather than 0 matters. Starting best at 0 quietly allows an "empty run", so a season of all losses reports 0 instead of the least bad day. The problem asks for a non-empty run, so best must start from a real day.',
      ],
    },
    task: {
      statement: [
        'Write best_stretch(profits). profits is a non-empty list of integers.',
        'Return (best, start, end): the largest total of any non-empty run of consecutive days, and the first and last day (start <= end) of a run with that total.',
      ],
      example: 'best_stretch([-200, 100, -300, 400, -100, 200, 100, -500, 400])  ->  (600, 3, 6)\nbest_stretch([-300, -50, -200])  ->  (-50, 1, 1)     # all losses: the least bad day',
      rules: [
        'Profits can be negative or zero. If several runs share the best total, any of them is accepted.',
        'Up to 50,000 days. Aim for one pass, O(n) time and O(1) extra space.',
        'Standard library only.',
      ],
    },
    hints: [
      'Think about the best run that ends exactly on today. How does it relate to the best run that ended yesterday?',
      'It is either today alone or yesterday\'s best run plus today. Pick today alone whenever yesterday\'s run is negative.',
      'Start best and cur at profits[0]. For each later day: if cur < 0, restart (cur = p, cur_start = i), else cur += p; if cur > best, record best, cur_start and i.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Starting best at 0: an all-loss season reports 0 and an empty run instead of the least bad day.',
        'Resetting cur to 0 after recording best but forgetting to move cur_start, so the reported start day is wrong.',
        'Restarting whenever today is negative rather than when the running total is negative: a small dip inside a great run breaks it in two.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'From image patterns to a one-minute algorithm',
          year: '1977-1984',
          text: 'Ulf Grenander posed the problem in 1977 as a simplified model for finding patterns in digitised images. Michael Shamos found an O(n log n) divide-and-conquer method, and Jay Kadane designed the linear-time algorithm after hearing it at a Carnegie Mellon seminar. Jon Bentley told the story in "Programming Pearls: Algorithm Design Techniques", Communications of the ACM, 1984.',
          url: 'https://en.wikipedia.org/wiki/Maximum_subarray_problem',
        },
        {
          name: 'Genomic sequence analysis',
          year: 'Current',
          text: 'Biologists score each position of a DNA or protein sequence and use maximum-subarray methods to pick out segments with unusual properties, such as GC-rich regions.',
          url: 'https://en.wikipedia.org/wiki/Maximum_subarray_problem',
        },
      ],
      tools: ['Python (a plain loop is enough)', 'numpy.cumsum (for the prefix-sum formulation)', 'pandas Series.cumsum'],
      refs: [
        { label: 'Wikipedia: maximum subarray problem', url: 'https://en.wikipedia.org/wiki/Maximum_subarray_problem' },
        { label: 'Saint Louis University notes on the maximum subarray problem (after Programming Pearls, ch. 8)', url: 'https://cs.slu.edu/~goldwasser/courses/slu/csci314/2012_Fall/lectures/maxsubarray' },
      ],
    },
    editorial: [
      'Kadane\'s algorithm. Set best = cur = profits[0] and all positions to 0. For each later day i: if cur < 0, start a new run at i (cur = profits[i], cur_start = i); otherwise extend it (cur += profits[i]). If cur > best, record best = cur, best_start = cur_start, best_end = i.',
      'Time O(n), one pass; extra space O(1). Trying every start with a running sum is O(n^2), and divide and conquer is O(n log n). Using prefix sums, the same answer is "largest P[j] - smallest earlier P[i]", which is another way to see why one pass suffices.',
    ],
    terms: ['dynamic-programming', 'array', 'time-complexity'],
  },
] satisfies Challenge[]
