import type { Challenge } from '../challenges'

// Batch 6, DSA: harder strings, graphs, dynamic programming and backtracking (code in ../<slug>/*.py)
export default [
  {
    slug: 'dsa-longest-palindrome',
    title: 'Longest palindromic substring',
    domain: 'dsa',
    side: 'algo',
    kind: 'code',
    track: 'Strings',
    level: 'Medium',
    points: 200,
    minutes: 30,
    live: true,
    summary: 'Find the longest stretch of a string that reads the same forwards and backwards, by growing around every possible centre.',
    lesson: [
      'Someone in your class group sends "Malayalam" and "nitin" as the answer to every "name a palindrome" quiz at the college fest. The quiz team wants a harder round: given a long string of letters, find the longest piece in the middle of it that is a palindrome.',
      'The obvious way is to try every substring and check if it reads the same backwards. A string of n characters has about n^2 / 2 substrings and each check costs up to n, so that is O(n^3). At 4,000 characters that is billions of steps.',
      'Turn it around. Every palindrome has a middle: either one character ("aba") or the gap between two equal characters ("abba"). There are only 2n - 1 middles. From each one, step outwards while the two ends match. That is at most n steps per middle, O(n^2) in the worst case and much less on normal text.',
    ],
    hood: {
      text: [
        'Expanding from a centre uses two indices lo and hi. For an odd palindrome both start at c; for an even one lo = c and hi = c + 1. While lo >= 0, hi < n and s[lo] == s[hi], move lo left and hi right. When the loop stops, the palindrome is s[lo + 1:hi]. Only the indices of the best one need to be stored, so extra memory is O(1) apart from the answer.',
        'The worst case is a string of one repeated letter: every centre expands to the edge of the string, which gives about n^2 / 4 character comparisons. On random text most expansions stop after a step or two, so it runs close to linear time.',
        'A linear-time method exists. Manacher\'s algorithm (1975) reuses the mirror image of palindromes it has already found inside a bigger palindrome, so it never compares the same characters twice from scratch. It is worth learning after this one, but the centre-expansion idea is the base it builds on.',
      ],
    },
    task: {
      statement: [
        'Write longest_palindrome(s) and return the longest substring of s that is a palindrome.',
        'If several have the same longest length, return the one that starts first. Return "" for an empty string.',
      ],
      example: 'longest_palindrome("babad")             ->  "bab"     # "aba" is also 3 long, but starts later\nlongest_palindrome("cbbd")              ->  "bb"\nlongest_palindrome("forgeeksskeegfor")  ->  "geeksskeeg"\nlongest_palindrome("Malayalam")         ->  "alayala"  # case matters',
      rules: [
        'Compare characters exactly: case, spaces and punctuation all count.',
        'Aim for O(n^2) time or better and O(1) extra space. Strings go up to a few thousand characters.',
        'Standard library only.',
      ],
    },
    hints: [
      'Instead of picking a start and an end, pick a middle and grow outwards.',
      'There are 2n - 1 middles: each character (odd length) and each gap between neighbours (even length). Try both kinds for every index.',
      'For c in range(n): for (lo, hi) in ((c, c), (c, c + 1)): while lo >= 0 and hi < n and s[lo] == s[hi]: lo -= 1; hi += 1. The palindrome is s[lo + 1:hi]; keep it only if it is strictly longer than the best so far.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Only expanding around single characters, so even-length palindromes such as "bb" or "abba" are never found.',
        'Replacing the best answer on equal length (>= instead of >), which returns the last tie instead of the first.',
        'Off-by-one on the slice: after the loop, lo and hi have each gone one step too far, so the palindrome is s[lo + 1:hi].',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Manacher\'s linear-time algorithm',
          year: '1975',
          text: 'Glenn Manacher published "A New Linear-Time On-Line Algorithm for Finding the Smallest Initial Palindrome of a String" in the Journal of the ACM. Adapted, it finds the longest palindromic substring in linear time.',
          url: 'https://en.wikipedia.org/wiki/Longest_palindromic_substring',
        },
      ],
      tools: ['Python slicing (s[::-1]) for checking one candidate', 'Manacher\'s algorithm for linear time', 'Suffix automata and suffix trees for heavier string work'],
      refs: [
        { label: 'Wikipedia: Longest palindromic substring', url: 'https://en.wikipedia.org/wiki/Longest_palindromic_substring' },
        { label: 'JACM author page: Glenn K. Manacher', url: 'https://projects.csail.mit.edu/jacm/Authors/manacherglennk.html' },
      ],
    },
    editorial: [
      'Keep best_l and best_r (an empty best). For every index c, expand twice: once from (c, c) and once from (c, c + 1). Each expansion moves lo left and hi right while the characters match; after it, the palindrome is s[lo + 1:hi]. If it is longer than best_r - best_l, store it. Because centres are tried left to right and only a strictly longer palindrome replaces the best, ties keep the leftmost one. Return s[best_l:best_r].',
      'Time is O(n^2) in the worst case (one repeated letter) and close to O(n) on ordinary text; space is O(1) beyond the returned string. Checking every substring is O(n^3). Manacher\'s algorithm brings the worst case down to O(n) by reusing the mirror of palindromes already found.',
    ],
    terms: ['two-pointers', 'time-complexity'],
  },
  {
    slug: 'dsa-kmp',
    title: 'Pattern search with KMP',
    domain: 'dsa',
    side: 'algo',
    kind: 'code',
    track: 'Strings',
    level: 'Hard',
    points: 300,
    minutes: 50,
    live: true,
    summary: 'Find every place a pattern occurs in a text, reading each character once, with the Knuth-Morris-Pratt prefix table.',
    lesson: [
      'Your college\'s network lab gives you a tap on a test link: bytes arrive one at a time, and you need to flag every place where a suspicious string appears. You cannot rewind a live stream, and you do not want to keep all of it in memory just to search it.',
      'The naive search lines the pattern up at every position and compares character by character. When it fails near the end of the pattern, it slides one step and starts again from the first character, re-reading text it has already seen. On text like "aaaa...a" with a pattern like "aaa...ab" that is O(n * m).',
      'Knuth-Morris-Pratt never moves backwards in the text. Before searching, it studies the pattern alone and builds a prefix table: for each position, how much of the pattern\'s start is also the end of what has matched so far. On a mismatch, that table says how much of the match can be kept, so the search continues with the next text character.',
    ],
    hood: {
      text: [
        'The prefix table pi has one entry per pattern character. pi[i] is the length of the longest proper prefix of pattern[:i + 1] that is also its suffix. For "aabaaab" it is [0, 1, 0, 1, 2, 2, 3]: at the last character, "aab" is both the start and the end of "aabaaab".',
        'Building pi and searching are the same loop. Keep k, the length currently matched. On a new character ch: while k > 0 and ch != pattern[k], set k = pi[k - 1] (fall back to the next shorter border). Then if ch == pattern[k], k += 1. In the search, when k reaches m you have a match ending here; record i - m + 1 and set k = pi[m - 1] so overlapping matches are found too.',
        'Each step either moves forward one character or makes k smaller, and k can only grow by one per character, so the total work is O(n + m). The text is read strictly left to right, once, so it can be a generator or a socket stream. Memory is O(m) for the table.',
      ],
    },
    task: {
      statement: [
        'Write prefix_table(pattern) that returns the list pi described above.',
        'Write kmp_search(text, pattern) that returns the start index of every match of pattern in text, overlapping matches included, in increasing order. text can be any iterable of characters: a str or a generator that can be read only once. Raise ValueError if pattern is empty.',
      ],
      example: 'prefix_table("aabaaab")              ->  [0, 1, 0, 1, 2, 2, 3]\nkmp_search("abxabcabcaby", "abcaby")  ->  [6]\nkmp_search("aaaaa", "aa")             ->  [0, 1, 2, 3]\nkmp_search(iter("abab"), "ab")        ->  [0, 2]',
      rules: [
        'No str.find, str.index, str.count, startswith or the re module: the point is to match by hand.',
        'Read text once, left to right (use enumerate or a for loop; do not index or slice it).',
        'O(n + m) time and O(m) extra space. Texts go up to 300,000 characters.',
        'Standard library only.',
      ],
    },
    hints: [
      'When a match fails after k matching characters, you already know those k text characters: they are pattern[:k]. The question is how much of that can be the start of a new match.',
      'The answer is the longest proper prefix of pattern[:k] that is also its suffix, which is pi[k - 1]. Build pi with the same matching loop, running the pattern against itself starting at i = 1.',
      'Loop: while k and ch != pattern[k]: k = pi[k - 1]; if ch == pattern[k]: k += 1. In the search, when k == m: record i - m + 1 and set k = pi[k - 1].',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Resetting k to 0 on a mismatch instead of falling back through pi: the table and the search then miss borders such as "aab" inside "aabaaab".',
        'Using "if" instead of "while" for the fall-back: one step back may still not match, and you need to keep falling until it does or k is 0.',
        'Setting k = 0 after a full match, which loses overlapping matches like "aa" at every position of "aaaaa".',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Knuth, Morris and Pratt publish "Fast pattern matching in strings"',
          year: '1977',
          text: 'The paper appeared in the SIAM Journal on Computing, volume 6, issue 2. James H. Morris had conceived the idea earlier and Donald Knuth found it independently from automata theory; Morris and Vaughan Pratt wrote it up as a Berkeley technical report in 1970.',
          url: 'https://en.wikipedia.org/wiki/Knuth%E2%80%93Morris%E2%80%93Pratt_algorithm',
        },
        {
          name: 'Python bug 41972: bytes.find hangs',
          year: '2020',
          text: 'A user reported that searching a 32 MiB file for a long run of 0xff bytes plus one more byte never finished; Tim Peters measured about 3.5 hours. CPython fixed it with Crochemore and Perrin\'s Two-Way algorithm, which, like KMP, has a linear worst case, for long patterns.',
          url: 'https://bugs.python.org/issue41972',
        },
      ],
      tools: ['Python str.find and bytes.find', 'GNU grep', 'NIST DADS entry for KMP', 'Python re module'],
      refs: [
        { label: 'Wikipedia: Knuth-Morris-Pratt algorithm', url: 'https://en.wikipedia.org/wiki/Knuth%E2%80%93Morris%E2%80%93Pratt_algorithm' },
        { label: 'NIST Dictionary of Algorithms and Data Structures: Knuth-Morris-Pratt', url: 'https://xlinux.nist.gov/dads/HTML/knuthMorrisPratt.html' },
        { label: 'Python issue 41972: bytes.find consistently hangs in a particular scenario', url: 'https://bugs.python.org/issue41972' },
        { label: 'CPython commit: use the two-way algorithm for string searching (GH-22904)', url: 'https://android.googlesource.com/platform/external/python/cpython3/+/73a85c4e1d%5E%21' },
      ],
    },
    editorial: [
      'prefix_table: pi = [0] * m and k = 0; for i from 1 to m - 1, while k and pattern[i] != pattern[k], k = pi[k - 1]; if pattern[i] == pattern[k], k += 1; pi[i] = k. kmp_search: check the pattern is not empty, build pi, then for i, ch in enumerate(text) run the same two steps against the pattern. When k == m, append i - m + 1 and set k = pi[m - 1]. Return the list.',
      'Both loops are linear: k rises by at most one per character and every fall-back lowers it, so the total number of fall-backs is bounded by the number of characters. Time O(n + m), extra space O(m) for pi plus the output. The text is read once, so streams work. The naive search is O(n * m) in the worst case.',
    ],
    terms: ['algorithm', 'time-complexity', 'amortised'],
  },
  {
    slug: 'dsa-rabin-karp',
    title: 'Pattern search with a rolling hash',
    domain: 'dsa',
    side: 'algo',
    kind: 'code',
    track: 'Strings',
    level: 'Medium',
    points: 200,
    minutes: 35,
    live: true,
    summary: 'Hash every window of a string in O(1) per step with a rolling hash, then use it to find a pattern without being fooled by collisions.',
    lesson: [
      'Two lab records come in for the same experiment, and the faculty member wants to know which chunks of text appear in both. Comparing every chunk of one file against every chunk of the other, letter by letter, is slow. Comparing numbers is fast, so you turn each chunk into a number: a hash.',
      'The catch is computing the hash of every window. Hashing a window of k characters from scratch costs k steps, and there are n - k + 1 windows, so O(n * k). A rolling hash fixes that: when the window slides one place, take out the character that leaves, shift, and add the one that enters. One step per window.',
      'Equal hashes do not prove equal text. Two different windows can land on the same number (a collision), especially with a small modulus. Rabin-Karp uses the hash as a quick filter and then checks the actual characters whenever the hashes agree.',
    ],
    hood: {
      text: [
        'Treat a window as a number in base B: hash(w) = (ord(w[0]) * B^(k-1) + ord(w[1]) * B^(k-2) + ... + ord(w[k-1])) mod M. To slide from s[i-k:i] to s[i-k+1:i+1], subtract ord(s[i-k]) * B^(k-1), multiply by B and add ord(s[i]), all mod M. Precompute top = pow(B, k - 1, M) once.',
        'Python\'s % always returns a value in 0..M-1 for a positive M, even when the subtraction went negative, so no extra fix is needed. In C or Java you would add M before taking the remainder.',
        'With a large prime M such as 1,000,000,007 collisions are rare on ordinary text, and the expected time is O(n + m). An adversary who knows B and M can force many collisions, which pushes the verify step towards O(n * m); production code picks B at random or uses two moduli.',
      ],
    },
    task: {
      statement: [
        'Write rolling_hashes(s, k, base=256, mod=1_000_000_007) that returns the hash of every window s[i:i + k], left to right, using the formula above. Return [] if k <= 0 or k > len(s).',
        'Write rk_search(text, pattern, base=256, mod=1_000_000_007) that returns the start index of every match (overlapping ones included), using rolling_hashes and checking the characters on every hash hit. Raise ValueError for an empty pattern.',
      ],
      example: 'rolling_hashes("abcd", 2, base=10, mod=10**9)  ->  [1068, 1079, 1090]   # 97*10 + 98, ...\nrk_search("our UPI ref 4412 and UPI ref 9981", "UPI ref")  ->  [4, 21]\nrk_search("abcdefghij" * 3, "cde", mod=7)          ->  [2, 12, 22]   # even with collisions',
      rules: [
        'Each new hash must come from the previous one in O(1); do not rehash each window. Windows go up to 2,000 characters in strings of 100,000.',
        'rk_search must return only true matches, whatever the modulus.',
        'No str.find, str.index, str.count or the re module.',
        'Standard library only.',
      ],
    },
    hints: [
      'Write the hash out for "abc" and then for "bcd" with base 10. What do you subtract, and what do you multiply by?',
      'The leaving character was worth ord(c) * base^(k-1). Remove that, multiply what is left by base and add the new character. Precompute pow(base, k - 1, mod).',
      'h = ((h - ord(s[i - k]) * top) * base + ord(s[i])) % mod. In rk_search, keep i when hashes match and text[i:i + k] == pattern.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Removing the leaving character with base^k instead of base^(k-1): every hash after the first one is wrong.',
        'Trusting equal hashes without comparing characters, so collisions show up as fake matches.',
        'Recomputing pow(base, k - 1) or the whole window inside the loop, which quietly brings back O(n * k).',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Karp and Rabin publish randomized pattern matching',
          year: '1987',
          text: 'Richard Karp and Michael Rabin\'s "Efficient randomized pattern-matching algorithms" appeared in the IBM Journal of Research and Development, volume 31, issue 2. Plagiarism detection is one of its best known practical uses.',
          url: 'https://ieeexplore.ieee.org/document/5390135',
        },
        {
          name: 'Winnowing and MOSS',
          year: '2003',
          text: 'Schleimer, Wilkerson and Aiken\'s SIGMOD paper "Winnowing: Local Algorithms for Document Fingerprinting" picks a small set of hashes of overlapping chunks as a document\'s fingerprint, and reports experience with MOSS, a widely used plagiarism detection service for code.',
          url: 'https://sschleimer.warwick.ac.uk/Maths/winnowing.html',
        },
      ],
      tools: ['MOSS (Measure of Software Similarity)', 'Python pow(base, exp, mod)', 'Python hashlib for strong hashes of whole files'],
      refs: [
        { label: 'IEEE Xplore: Karp and Rabin, Efficient randomized pattern-matching algorithms (1987)', url: 'https://ieeexplore.ieee.org/document/5390135' },
        { label: 'Wikipedia: Rabin-Karp algorithm', url: 'https://en.wikipedia.org/wiki/Rabin-Karp' },
        { label: 'Schleimer, Wilkerson and Aiken: Winnowing (paper page)', url: 'https://sschleimer.warwick.ac.uk/Maths/winnowing.html' },
      ],
    },
    editorial: [
      'rolling_hashes: return [] for a bad k. Hash the first window with h = (h * base + ord(ch)) % mod, then for every i from k to n - 1 update h = ((h - ord(s[i - k]) * top) * base + ord(s[i])) % mod with top = pow(base, k - 1, mod), and append each value. rk_search: hash the pattern with the same function, walk the text hashes with enumerate, and keep i only when the hash matches and text[i:i + k] == pattern.',
      'rolling_hashes is O(n) time and O(n) space for the output list. rk_search is O(n + m) expected time plus O(m) for each hash hit, so with a good modulus it is close to linear; with mod = 7 almost every window is a hit and it degrades towards O(n * m), but stays correct. Rehashing every window from scratch is O(n * k).',
    ],
    terms: ['hashing', 'sliding-window', 'time-complexity'],
  },
  {
    slug: 'dsa-min-window',
    title: 'Minimum window containing all letters',
    domain: 'dsa',
    side: 'algo',
    kind: 'code',
    track: 'Strings',
    level: 'Hard',
    points: 300,
    minutes: 45,
    live: true,
    summary: 'Find the shortest stretch of a string that contains every character of another string, repeats included, with one sliding window.',
    lesson: [
      'You search the transcript of a two-hour placement-prep talk for "graph", "heap" and "trie", and you want the shortest part of the recording that mentions all three, so you can rewatch just that. A search engine building a result snippet has the same question: the shortest piece of a page that covers every word in the query.',
      'This challenge uses characters instead of words. Given s and t, find the shortest substring of s that contains every character of t, with repeats: if t is "aab" the window needs two a\'s. Checking every start and end is O(n^2) windows, too slow for a long text.',
      'A sliding window does it in one pass. Move the right edge until the window has everything t needs. Then move the left edge in as far as possible while it still has everything, record the length, and start growing on the right again. Each character enters and leaves the window at most once.',
    ],
    hood: {
      text: [
        'Keep need, a Counter of t, and missing = len(t), the number of required characters not yet in the window. When the right edge adds ch: if need[ch] > 0 it was required, so missing -= 1; either way need[ch] -= 1. A negative need[ch] means the window holds spare copies of ch.',
        'When missing reaches 0 the window is valid. Shrink from the left while need[s[left]] < 0 (that character is spare), adding one back to need each time. Now the window is as short as it can be with this right edge: compare it with the best. Then drop one more character from the left (a required one), so missing becomes 1, and continue growing on the right.',
        'left and right each move forward at most n times, and each move is O(1) dictionary work, so the scan is O(n + m). Memory is O(k) for the counts, where k is the number of different characters. Tao and Zhai\'s 2007 SIGIR study of proximity in search ranking tested measures like this, based on the shortest segment covering the query terms.',
      ],
    },
    task: {
      statement: [
        'Write min_window(s, t) that returns the shortest substring of s containing every character of t, counting repeats.',
        'If several windows have the shortest length, return the one that starts first. Return "" if there is none, or if s or t is empty.',
      ],
      example: 'min_window("ADOBECODEBANC", "ABC")  ->  "BANC"\nmin_window("abcabdebac", "aab")     ->  "abca"\nmin_window("abab", "ab")            ->  "ab"     # leftmost of the shortest\nmin_window("a", "aa")               ->  ""',
      rules: [
        'Characters are compared exactly (case and spaces count).',
        'O(n + m) time: s can be 150,000 characters long.',
        'Standard library only (collections.Counter is fine).',
      ],
    },
    hints: [
      'Grow the right edge until the window is valid, then shrink the left edge while it stays valid. A window that is valid stays valid if you make it bigger.',
      'Track how many required characters are still missing with one integer, and how many of each character the window still needs (it can go negative for spares) with a Counter.',
      'After adding s[right]: if need[ch] > 0: missing -= 1; need[ch] -= 1. When missing == 0: while need[s[left]] < 0: need[s[left]] += 1; left += 1; record the window if strictly shorter; then need[s[left]] += 1; missing += 1; left += 1.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Using a set of t\'s characters, which forgets that "aab" needs two a\'s.',
        'Checking "does the window contain all of t" with a full Counter comparison on every step: correct, but O(n * k) or worse.',
        'Replacing the best window on equal length, which returns the last shortest window instead of the first.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Proximity measures in search ranking',
          year: '2007',
          text: 'Tao Tao and ChengXiang Zhai\'s SIGIR paper "An exploration of proximity measures in information retrieval" compared ways to score how close query terms sit in a document, including span measures based on the shortest segment covering the query terms.',
          url: 'https://bibtex.github.io/SIGIR-2007-TaoZ.html',
        },
      ],
      tools: ['Python collections.Counter', 'Elasticsearch span_near query', 'Two-pointer sliding windows'],
      refs: [
        { label: 'Tao and Zhai, SIGIR 2007: An exploration of proximity measures in information retrieval', url: 'https://bibtex.github.io/SIGIR-2007-TaoZ.html' },
        { label: 'Elasticsearch reference: span_near query', url: 'https://www.elastic.co/guide/en/elasticsearch/reference/8.19/query-dsl-span-near-query.html' },
        { label: 'Python docs: collections.Counter', url: 'https://docs.python.org/3/library/collections.html#collections.Counter' },
      ],
    },
    editorial: [
      'Return "" for an empty s or t. need = Counter(t), missing = len(t), left = 0, best = (infinity, 0). For each right, ch: if need[ch] > 0, missing -= 1; need[ch] -= 1. When missing == 0, shrink while need[s[left]] < 0, then if right - left + 1 is strictly smaller than the best length, store it; finally give back s[left] (need += 1, missing += 1, left += 1). Return the stored slice or "".',
      'Each index is added once and removed at most once, so time is O(n + m) and space is O(k) for the counts. Trying every pair of edges with a fresh count is O(n^2) windows, and with a recount each time O(n^3).',
    ],
    terms: ['sliding-window', 'two-pointers', 'hash-map'],
  },
  {
    slug: 'dsa-union-find',
    title: 'Count network components with union-find',
    domain: 'dsa',
    side: 'algo',
    kind: 'code',
    track: 'Graphs',
    level: 'Medium',
    points: 200,
    minutes: 30,
    live: true,
    summary: 'Add network cables one at a time and report how many separate groups of machines there are after each one, with union-find.',
    lesson: [
      'The campus IT team is wiring up a new computer lab. Machines arrive, cables go in one at a time, and after every cable the team lead asks: how many separate networks do we have right now? Running a full BFS over the lab after every cable works for ten machines, not for fifty thousand.',
      'Union-find (also called a disjoint-set structure) answers this incrementally. Each group has one representative machine, its root. find(x) walks up from x to its root; union(a, b) joins two groups by pointing one root at the other. Two machines are already connected exactly when they have the same root.',
      'Start with n groups. Each cable either joins two different groups, so the count drops by one, or lands inside one group and changes nothing. With two small tricks, path compression and union by rank, every operation takes almost constant time.',
    ],
    hood: {
      text: [
        'The whole structure is one list: parent[x] is x\'s parent, and a root is its own parent. Without care the trees can turn into long chains (link 0-1, 0-2, 0-3 ... always putting the old root under the new one), and find becomes O(n), so n cables cost O(n^2).',
        'Union by rank keeps trees shallow: store an upper bound on each root\'s height and hang the shorter tree under the taller one. Path compression flattens them further: after find(x) reaches the root, point every node on the way straight at the root. Write find with a loop rather than recursion so a long chain cannot hit Python\'s recursion limit.',
        'With both tricks, any sequence of m operations on n items costs O(m * alpha(n)), where alpha is the inverse Ackermann function; Tarjan proved this bound in 1975. alpha(n) is below 5 for any n you could ever store, so in practice it is constant time per operation.',
      ],
    },
    task: {
      statement: [
        'Write components_after_each(n, links). Machines are 0..n-1 and start unconnected; links is a list of (a, b) cables added in order.',
        'Return a list with the number of connected components after each cable.',
      ],
      example: 'components_after_each(5, [(0, 1), (1, 2), (3, 4)])          ->  [4, 3, 2]\ncomponents_after_each(4, [(0, 1), (1, 0), (2, 3), (1, 3)])  ->  [3, 3, 2, 1]',
      rules: [
        'A cable can repeat, join a machine to itself, or join two machines already connected: then the count does not change.',
        'Near-constant time per cable: up to 60,000 machines and 120,000 cables.',
        'Standard library only.',
      ],
    },
    hints: [
      'Give each group one representative. Two machines are connected exactly when their representatives are equal.',
      'Store parent[x]. find follows parent pointers up to the root; union points one root at the other, but only if the roots differ, and only then does the count drop.',
      'Make find fast: loop up to the root, then loop again from x setting each parent to the root (path compression). In union, hang the root with the smaller rank under the larger one.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Decreasing the count for every cable, even when both ends already share a root.',
        'Linking x itself instead of x\'s root (parent[a] = b), which cuts a out of its old group.',
        'A recursive find with no balancing: a 60,000-long chain is O(n) per find and can raise RecursionError.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Tarjan proves the inverse Ackermann bound',
          year: '1975',
          text: 'Robert Tarjan\'s "Efficiency of a good but not linear set union algorithm" in the Journal of the ACM, volume 22, issue 2, showed that union-find with path compression and balancing runs in O(m alpha(n)) time. Galler and Fischer had first described disjoint-set forests in 1964.',
          url: 'https://projects.csail.mit.edu/jacm/References/tarjan1975:215.html',
        },
      ],
      tools: ['scipy.cluster.hierarchy.DisjointSet (path halving, merge by size)', 'Kruskal\'s minimum spanning tree algorithm', 'networkx connected_components'],
      refs: [
        { label: 'Tarjan 1975, Journal of the ACM 22(2):215-225 (bibliography entry)', url: 'https://projects.csail.mit.edu/jacm/References/tarjan1975:215.html' },
        { label: 'Wikipedia: Disjoint-set data structure', url: 'https://en.wikipedia.org/wiki/Disjoint-set_data_structure' },
        { label: 'SciPy docs: scipy.cluster.hierarchy.DisjointSet', url: 'https://docs.scipy.org/doc/scipy/reference/generated/scipy.cluster.hierarchy.DisjointSet.html' },
      ],
    },
    editorial: [
      'parent = list(range(n)), rank = [0] * n, count = n. find(x): walk to the root, then walk again from x pointing each node at the root. For each cable (a, b): ra, rb = find(a), find(b); if they differ, hang the lower-rank root under the other (raising the rank on a tie) and decrement count. Append count after every cable.',
      'Each cable costs O(alpha(n)) amortised, so the whole run is O(n + m alpha(n)), effectively linear. Space is O(n) for parent and rank. Re-running BFS after each cable is O(m (n + m)).',
    ],
    terms: ['graph', 'amortised', 'tree'],
  },
  {
    slug: 'dsa-word-ladder',
    title: 'Word ladder',
    domain: 'dsa',
    side: 'algo',
    kind: 'code',
    track: 'Graphs',
    level: 'Hard',
    points: 300,
    minutes: 45,
    live: true,
    summary: 'Find the shortest chain of words from one word to another, changing one letter at a time, with breadth-first search over wildcard buckets.',
    lesson: [
      'A word game goes round the hostel group: turn COLD into WARM, one letter at a time, and every step must be a real word. Lewis Carroll invented this puzzle and called it Doublets. The fewest steps wins.',
      'Behind the game is a graph. Every word is a node, and two words are joined when they differ in exactly one letter. The shortest ladder is the shortest path, and in a graph where every step costs the same, breadth-first search finds it.',
      'The hard part is building the edges. Comparing every pair of words is O(N^2 * L) for N words of length L, which is far too slow for a dictionary. Instead, group words by patterns with one letter blanked out: "hot" goes into "*ot", "h*t" and "ho*". Two words are neighbours exactly when they share a bucket.',
    ],
    hood: {
      text: [
        'Build a dict from pattern to words: for each word and each position i, key = word[:i] + "*" + word[i + 1:]. That is N * L keys, each built in O(L), so O(N * L^2) total. A word\'s neighbours are everything in its L buckets.',
        'BFS from the start word with a queue of (word, length so far) and a seen set. Mark a word as seen when it is added to the queue, not when it is taken out, or the same word gets queued many times. The first time the end word is reached, its length is the answer, because BFS visits words in order of distance.',
        'A useful trick: once a bucket has been expanded, pop it from the dict. Every word in it is already queued, so looking at it again from another word only wastes time. Bidirectional BFS, growing from both ends and stopping when they meet, cuts the search further on big dictionaries.',
      ],
    },
    task: {
      statement: [
        'Write ladder_length(begin, end, words) and return the number of words in the shortest ladder from begin to end, counting both, where each step changes exactly one letter and every word after begin is in words.',
        'Return 0 if there is no ladder (including when end is not in words). begin itself does not need to be in words.',
      ],
      example: 'ladder_length("hit", "cog", ["hot", "dot", "dog", "lot", "log", "cog"])  ->  5   # hit hot dot dog cog\nladder_length("hit", "cog", ["hot", "dot", "dog", "lot", "log"])         ->  0\nladder_length("a", "c", ["a", "b", "c"])                                 ->  2',
      rules: [
        'All words are lowercase and the same length as begin.',
        'Up to about 7,000 words: comparing every pair is too slow.',
        'Standard library only (collections.deque and defaultdict are fine).',
      ],
    },
    hints: [
      'Think of words as nodes and one-letter changes as edges. Shortest path with equal step costs is BFS.',
      'Avoid comparing pairs: put each word in L buckets keyed by the word with one letter replaced by "*". Words in the same bucket are one change apart.',
      'BFS from (begin, 1). For each word, for each bucket key, for each word in that bucket: if it is end, return length + 1; otherwise queue it if unseen. Pop each bucket after using it.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Returning the number of changes instead of the number of words: hit -> cog takes 4 changes but the ladder has 5 words.',
        'Marking a word as seen only when it is dequeued, so it can be queued many times and the search blows up.',
        'Using DFS, which finds a ladder but not the shortest one.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Lewis Carroll\'s Doublets',
          year: '1879',
          text: 'Carroll invented the game at Christmas 1877 and published the puzzles as "Doublets" in Vanity Fair from the 29 March 1879 issue; a book followed from Macmillan the same year.',
          url: 'https://en.wikipedia.org/wiki/Word_ladder',
        },
      ],
      tools: ['Python collections.deque for BFS', 'networkx shortest_path for general graphs', 'difflib.get_close_matches for "did you mean" on words'],
      refs: [
        { label: 'Wikipedia: Word ladder', url: 'https://en.wikipedia.org/wiki/Word_ladder' },
        { label: 'Python docs: collections.deque', url: 'https://docs.python.org/3/library/collections.html#collections.deque' },
        { label: 'Python docs: difflib.get_close_matches', url: 'https://docs.python.org/3/library/difflib.html#difflib.get_close_matches' },
      ],
    },
    editorial: [
      'Put words in a set; return 0 if end is missing. Build buckets: for each word and position i, append it to buckets[word[:i] + "*" + word[i + 1:]]. BFS with deque([(begin, 1)]) and seen = {begin}. For each dequeued word and each of its keys, take buckets.pop(key, ()) and for each word there, return length + 1 if it is end, else queue it with length + 1 if unseen. Return 0 when the queue empties.',
      'Building buckets is O(N * L^2) (L keys of length L per word), and BFS touches each word and bucket a constant number of times, so the total is O(N * L^2) time and O(N * L^2) space for the keys. Comparing all pairs is O(N^2 * L). Trying all 26 letters at each position is O(N * 26 * L^2) and also fine.',
    ],
    terms: ['bfs', 'graph', 'queue', 'hash-map'],
  },
  {
    slug: 'dsa-bellman-ford',
    title: 'Shortest paths with negative edges (Bellman-Ford)',
    domain: 'dsa',
    side: 'algo',
    kind: 'code',
    track: 'Graphs',
    level: 'Hard',
    points: 300,
    minutes: 50,
    live: true,
    summary: 'Find the cheapest cost from one node to every other when some edges are negative, and mark every node a negative cycle can drive to minus infinity.',
    lesson: [
      'A campus delivery app gives riders credits for some legs of a route (negative cost) and charges for others. You want the cheapest total from the hub to every hostel. Dijkstra\'s algorithm assumes no edge is negative: once it settles a node it never revisits it, so a later negative edge can make its answer wrong.',
      'Bellman-Ford makes no such assumption. It relaxes every edge, again and again: if dist[u] + w < dist[v], lower dist[v]. Any shortest path uses at most n - 1 edges, so n - 1 rounds are enough, as long as there is no cycle whose total is negative.',
      'If there is one, you can go round it forever and the cost keeps falling. One more round detects this: any edge that can still be relaxed is on or after a negative cycle. Every node reachable from such an edge has no cheapest cost; its answer is minus infinity.',
    ],
    hood: {
      text: [
        'After round i, dist[v] is at most the cost of the best path to v that uses at most i edges. That is why n - 1 rounds suffice. If a whole round changes nothing, the answer is final and you can stop early; on many graphs that happens after a few rounds.',
        'Detecting the damage takes two steps. First, an extra pass collects every v with dist[u] + w < dist[v] (u reachable). Second, a DFS or BFS from those nodes along the edges marks everything they reach as -inf, since a path can loop the cycle and then walk on. Nodes that were never reached stay at +inf, and a negative cycle that cannot be reached from the source changes nothing.',
        'Time is O(V * E) in the worst case and O(V + E) memory. The distributed version of this idea is distance-vector routing: in RIP each router tells its neighbours its distances and they relax. RFC 2453 uses 16 as "infinity" so that the slow "counting to infinity" after a link failure stops.',
      ],
    },
    task: {
      statement: [
        'Write shortest_paths(n, edges, src). Nodes are 0..n-1 and edges is a list of directed (u, v, w) with int weights, negative allowed.',
        'Return a list dist: dist[v] is the cheapest cost from src to v, float("inf") if v cannot be reached, and float("-inf") if a negative cycle reachable from src can make the cost to v as low as you like.',
      ],
      example: 'shortest_paths(5, [(0, 1, 4), (0, 2, 5), (1, 3, 3), (2, 1, -3), (3, 4, 2)], 0)\n    ->  [0, 2, 5, 5, 7]\nshortest_paths(4, [(0, 1, 1), (1, 2, -1), (2, 1, -1), (2, 3, 4)], 0)\n    ->  [0, -inf, -inf, -inf]',
      rules: [
        'A negative cycle that cannot be reached from src does not affect any answer.',
        'O(V * E) is expected; stop early when a round changes nothing. Up to 3,000 nodes and 12,000 edges.',
        'Standard library only.',
      ],
    },
    hints: [
      'Relax every edge, n - 1 times. A shortest path never needs more than n - 1 edges.',
      'After that, any edge that can still be relaxed means a negative cycle is in play. Collect the nodes at the end of those edges.',
      'Everything reachable from those nodes (follow edges with a stack) gets -inf. Skip edges whose start is still inf, so unreachable parts never change.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Stopping after n - 1 rounds and returning the numbers, even though a negative cycle means they are not shortest at all.',
        'Marking only the nodes on the cycle as -inf and forgetting the nodes you can reach after it.',
        'Relaxing edges out of unreachable nodes (inf + negative w is still inf in Python, but in other languages it overflows), or letting an unreachable negative cycle change the result.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'RIP: routing by Bellman-Ford',
          year: '1998',
          text: 'RFC 2453 (RIP version 2) says RIP "is a routing protocol based on the Bellman-Ford (or distance vector) algorithm". It uses a metric of 16 to mean unreachable, which bounds the "counting to infinity" problem after a network becomes inaccessible.',
          url: 'https://datatracker.ietf.org/doc/html/rfc2453',
        },
        {
          name: 'Shimbel, Ford, Bellman and Moore',
          year: '1958',
          text: 'The algorithm is named after Lester Ford Jr. (1956) and Richard Bellman (1958); Alfonso Shimbel proposed it in 1955 and Edward Moore published a variation in 1959.',
          url: 'https://en.wikipedia.org/wiki/Bellman%E2%80%93Ford_algorithm',
        },
      ],
      tools: ['networkx single_source_bellman_ford and negative_edge_cycle', 'RIP (distance-vector routing)', 'Python float("inf")'],
      refs: [
        { label: 'RFC 2453: RIP Version 2', url: 'https://datatracker.ietf.org/doc/html/rfc2453' },
        { label: 'Wikipedia: Bellman-Ford algorithm', url: 'https://en.wikipedia.org/wiki/Bellman%E2%80%93Ford_algorithm' },
        { label: 'networkx source: weighted shortest paths (Bellman-Ford)', url: 'https://networkx.org/documentation/stable/_modules/networkx/algorithms/shortest_paths/weighted.html' },
      ],
    },
    editorial: [
      'dist = [inf] * n, dist[src] = 0. Repeat up to n - 1 times: for every (u, v, w) with dist[u] finite and dist[u] + w < dist[v], lower dist[v]; break if nothing changed. Then build an adjacency list, put every v whose edge can still be relaxed on a stack, and pop: if the node is not already -inf, set it to -inf and push its neighbours. Return dist.',
      'Time O(V * E) worst case, often far less with the early stop; the final marking pass is O(V + E). Space O(V + E). With no negative edges Dijkstra with a heap is faster at O((V + E) log V), which is what the hidden test compares against.',
    ],
    terms: ['graph', 'dijkstra', 'dfs', 'time-complexity'],
  },
  {
    slug: 'dsa-bridges',
    title: 'Find critical network links (bridges)',
    domain: 'dsa',
    side: 'algo',
    kind: 'code',
    track: 'Graphs',
    level: 'Hard',
    points: 300,
    minutes: 55,
    live: true,
    summary: 'Find every link whose failure splits a network in two, in one depth-first search, using discovery times and low-links.',
    lesson: [
      'Your college\'s buildings are joined by fibre links. When the link to the library goes down during exam week, the whole block loses the Wi-Fi. The network admin wants a list of every such single point of failure: links that, if cut, disconnect part of the campus.',
      'In graph terms these are bridges: edges whose removal increases the number of connected components. The direct test removes each edge and runs a search to see if the network fell apart. With E links that is E searches, O(E * (V + E)).',
      'One DFS is enough. A tree edge from u down to a child v is a bridge exactly when nothing in v\'s subtree has a link back up to u or above. DFS can track, for every node, the earliest-discovered node its subtree can reach with a single back link. That number is called the low-link.',
    ],
    hood: {
      text: [
        'During DFS give each node a discovery time disc[u]. low[u] starts at disc[u]. For each neighbour v: if v is unvisited, it becomes a child; after its subtree is done, low[u] = min(low[u], low[v]), and if low[v] > disc[u] the edge u-v is a bridge. If v was already visited (a back edge), low[u] = min(low[u], disc[v]).',
        'Do not skip "the parent node"; skip the edge you arrived by. If two parallel cables join u and its parent, the second cable is a real back edge that keeps the link alive. Giving each edge an id and skipping only that id handles this.',
        'A long chain of 100,000 nodes would need 100,000 nested calls, far past Python\'s default recursion limit of 1,000. Use an explicit stack of (node, edge id used to arrive, iterator over neighbours) and do the "after the child is finished" update when a frame is popped. Time and memory are O(V + E).',
      ],
    },
    task: {
      statement: [
        'Write find_bridges(n, edges). Nodes are 0..n-1 and edges is a list of undirected (u, v) links; the same pair can appear more than once (parallel cables). The network may be disconnected.',
        'Return every bridge as a tuple (min(u, v), max(u, v)), in a sorted list.',
      ],
      example: 'find_bridges(5, [(0, 1), (1, 2), (2, 0), (1, 3), (3, 4)])  ->  [(1, 3), (3, 4)]\nfind_bridges(3, [(0, 1), (0, 1), (1, 2)])                  ->  [(1, 2)]   # two cables 0-1\nfind_bridges(4, [(0, 1), (1, 2), (2, 3), (3, 0)])          ->  []',
      rules: [
        'No self-loops in the input.',
        'O(V + E) time; up to 100,000 nodes in a single chain, so no deep recursion.',
        'Standard library only.',
      ],
    },
    hints: [
      'A tree edge parent-child is a bridge when the child\'s subtree has no other way back up to the parent or above.',
      'Record disc[u] when DFS first reaches u and low[u] = the smallest disc reachable from u\'s subtree using one back edge. The edge is a bridge if low[child] > disc[parent].',
      'Store (neighbour, edge id) in the adjacency list and skip only the edge id you arrived by. Run DFS with a stack of (node, arrival edge id, iterator); when a frame is finished, pop it and update its parent\'s low.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Skipping the parent node instead of the parent edge, so a pair of parallel cables is reported as a bridge.',
        'Using low[v] >= disc[u] (the test for articulation points, i.e. cut vertices) instead of low[v] > disc[u] for bridges.',
        'Recursive DFS on a long chain: RecursionError at around 1,000 levels in Python.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Tarjan\'s linear-time bridge finding',
          year: '1974',
          text: 'Robert Tarjan\'s "A note on finding the bridges of a graph" in Information Processing Letters, volume 2, issue 6, gave the first algorithm to find all bridges in time linear in the number of edges.',
          url: 'https://collaborate.princeton.edu/en/publications/a-note-on-finding-the-bridges-of-a-graph/',
        },
      ],
      tools: ['networkx bridges and has_bridges', 'networkx local_bridges', 'Python sys.getrecursionlimit to see why deep recursion fails'],
      refs: [
        { label: 'Wikipedia: Bridge (graph theory)', url: 'https://en.wikipedia.org/wiki/Bridge_(graph_theory)' },
        { label: 'Princeton: Tarjan, A note on finding the bridges of a graph (1974)', url: 'https://collaborate.princeton.edu/en/publications/a-note-on-finding-the-bridges-of-a-graph/' },
        { label: 'networkx source: algorithms/bridges', url: 'https://networkx.org/documentation/latest/_modules/networkx/algorithms/bridges.html' },
      ],
    },
    editorial: [
      'Build adj[u] = list of (v, edge id). For every unvisited start s, set disc and low, push (s, -1, iter(adj[s])). Loop on the top frame: take neighbours from its iterator, skipping the arrival edge id; an unvisited v gets disc = low = clock and a new frame (break to process it first); a visited v lowers low[u] to disc[v]. When the iterator is exhausted, pop the frame, lower the parent\'s low to low[u], and if low[u] > disc[parent] record the edge. Sort the result.',
      'Each node is pushed once and each edge is looked at twice (once from each end), so time is O(V + E) and space is O(V + E). Removing each edge and running a search is O(E * (V + E)), which is billions of steps at 100,000 links.',
    ],
    terms: ['dfs', 'graph', 'stack', 'tree'],
  },
  {
    slug: 'dsa-lis',
    title: 'Longest increasing subsequence',
    domain: 'dsa',
    side: 'algo',
    kind: 'code',
    track: 'Dynamic programming',
    level: 'Medium',
    points: 200,
    minutes: 35,
    live: true,
    summary: 'Find a longest strictly increasing subsequence of a list in O(n log n) with patience sorting and back-pointers.',
    lesson: [
      'You log your score in every weekly mock placement test. You want the longest run of tests, not necessarily back to back, where each score beat the one before. That is the longest increasing subsequence: pick items in their original order, skip any you like, and each kept value must be bigger than the last.',
      'The classic dynamic programme is best[i] = 1 + the largest best[j] for j < i with nums[j] < nums[i]. It is easy to write and O(n^2). For 100,000 values that is billions of comparisons.',
      'Patience sorting does it in O(n log n). Keep tails[L] = the smallest possible last value of an increasing subsequence of length L + 1 seen so far. tails stays sorted, so each new value finds its place with binary search: it either extends the longest one or replaces a tail with something smaller, which leaves more room later.',
    ],
    hood: {
      text: [
        'For each x, j = bisect_left(tails, x). If j == len(tails), x extends the longest subsequence; otherwise tails[j] = x. bisect_left (not bisect_right) is what makes it strictly increasing: an equal value replaces, it never extends.',
        'tails is not itself a subsequence. For [3, 4, 5, 1] it ends as [1, 4, 5], but 1 comes after 5 in the input. To recover a real answer, store tails_idx[j] = the index of the value now in tails[j], and for each i a back-pointer prev[i] = tails_idx[j - 1], the index it extended. Walk prev from the last tail and reverse.',
        'Each element costs one binary search, O(log n), so the whole thing is O(n log n) time and O(n) space. The same idea shows up in diff tools: patience diff, invented by Bram Cohen, matches lines that appear once in both files and keeps the longest run that is in order in both, using patience sorting.',
      ],
    },
    task: {
      statement: [
        'Write longest_increasing(nums) and return one longest strictly increasing subsequence of nums, as a list of values in their original order.',
        'If several have the same length, any of them is accepted. Return [] for an empty list.',
      ],
      example: 'longest_increasing([10, 9, 2, 5, 3, 7, 101, 18])  ->  [2, 3, 7, 18]   # or [2, 5, 7, 101], ...\nlongest_increasing([3, 4, 5, 1])                   ->  [3, 4, 5]\nlongest_increasing([7, 7, 7])                      ->  [7]',
      rules: [
        'Strictly increasing: equal values cannot both be in the answer.',
        'O(n log n): lists go up to 100,000 values.',
        'Standard library only (bisect is fine).',
      ],
    },
    hints: [
      'For each possible length, only the smallest ending value matters: a smaller tail can be extended by more future values.',
      'Keep tails sorted and place each value with bisect_left. The length of tails is the answer\'s length, but tails itself is not the answer.',
      'Keep tails_idx (index of each tail) and prev[i] = tails_idx[j - 1] (or -1 when j == 0). Rebuild from tails_idx[-1] by following prev, then reverse.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Returning tails, which has the right length but can mix values from different subsequences ([1, 4, 5] for [3, 4, 5, 1]).',
        'Using bisect_right, which lets equal values extend the sequence and gives a non-decreasing subsequence instead.',
        'Taking the longest run of adjacent increases (a substring) instead of a subsequence that can skip items.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Patience diff explained',
          year: '2017',
          text: 'Git offers --patience and --diff-algorithm=patience. James Coglan\'s 2017 write-up explains that patience diff, invented by Bram Cohen, pairs lines that occur exactly once in both versions and then uses patience sorting to find the longest increasing subsequence of those pairs.',
          url: 'https://blog.jcoglan.com/2017/09/19/the-patience-diff-algorithm',
        },
      ],
      tools: ['Python bisect.bisect_left', 'git diff --patience', 'git diff --histogram'],
      refs: [
        { label: 'Wikipedia: Patience sorting', url: 'https://en.wikipedia.org/wiki/Patience_sorting' },
        { label: 'Git docs: git diff (diff algorithms)', url: 'https://git-scm.com/docs/git-diff' },
        { label: 'James Coglan: The patience diff algorithm', url: 'https://blog.jcoglan.com/2017/09/19/the-patience-diff-algorithm' },
      ],
    },
    editorial: [
      'tails, tails_idx = [], []; prev = [-1] * n. For each i, x: j = bisect_left(tails, x); append (x, i) if j == len(tails), else overwrite position j; set prev[i] = tails_idx[j - 1] if j else -1. At the end, start from k = tails_idx[-1], collect nums[k] while following prev until -1, and reverse.',
      'O(n log n) time for n binary searches and O(n) space for tails, tails_idx and prev. The O(n^2) DP gives the same length and is fine for a few thousand items but not for 100,000.',
    ],
    terms: ['dynamic-programming', 'binary-search', 'time-complexity'],
  },
  {
    slug: 'dsa-edit-distance',
    title: 'Edit distance for a spell checker',
    domain: 'dsa',
    side: 'algo',
    kind: 'code',
    track: 'Dynamic programming',
    level: 'Medium',
    points: 200,
    minutes: 35,
    live: true,
    summary: 'Compute the Levenshtein distance between two strings with a dynamic-programming table, then use it to suggest the closest dictionary words.',
    lesson: [
      'You type "placment" into the college placement portal\'s search box and get nothing back. A friendlier portal would say "did you mean placement?". To do that, it needs a number for how far apart two words are.',
      'The Levenshtein distance is the fewest single-character inserts, deletes and substitutions that turn one string into the other. "kitten" to "sitting" is 3: substitute k with s, e with i, and insert g. A spell checker suggests dictionary words with the smallest distance.',
      'Trying every sequence of edits explodes. But the distance between two prefixes depends only on the distances between slightly shorter prefixes, so a table of (len(a) + 1) x (len(b) + 1) numbers, filled row by row, gives the answer.',
    ],
    hood: {
      text: [
        'Let D[i][j] be the distance between a[:i] and b[:j]. D[i][0] = i (delete everything) and D[0][j] = j (insert everything). Otherwise D[i][j] = min(D[i-1][j] + 1 (delete a[i-1]), D[i][j-1] + 1 (insert b[j-1]), D[i-1][j-1] + (0 if a[i-1] == b[j-1] else 1) (keep or substitute)).',
        'Each row only needs the row above, so two lists of length len(b) + 1 are enough: O(min(m, n)) memory if you put the shorter string on the inside. Time stays O(m * n).',
        'For suggestions, skip any dictionary word whose length differs by more than max_dist: the distance is at least the length difference, so it cannot qualify. Peter Norvig\'s well-known spelling corrector goes the other way round: it generates every string one or two edits from the typo and keeps the ones in the dictionary.',
      ],
    },
    task: {
      statement: [
        'Write edit_distance(a, b) that returns the Levenshtein distance (inserts, deletes and substitutions each cost 1).',
        'Write suggest(word, dictionary, max_dist=2) that returns the dictionary words within max_dist of word, closest first, ties in alphabetical order, each word once.',
      ],
      example: 'edit_distance("kitten", "sitting")  ->  3\nedit_distance("", "abc")            ->  3\nsuggest("algoritm", ["algorithm", "logarithm", "algorithms", "rhythm"])\n    ->  ["algorithm", "algorithms"]   # 1 and 2 edits; logarithm is 3',
      rules: [
        'Case matters; compare characters exactly.',
        'O(m * n) time per pair: strings go up to about 600 characters, so plain recursion without a table is far too slow.',
        'Standard library only.',
      ],
    },
    hints: [
      'Define the answer for prefixes: how far is a[:i] from b[:j]? The full answer is the bottom-right cell.',
      'The first row and column are 0, 1, 2, ... because turning a prefix into an empty string takes one delete per character.',
      'Each cell is min(up + 1, left + 1, diagonal + (a[i-1] != b[j-1])). Keep only the previous row. In suggest, sort (distance, word) pairs and keep words with distance <= max_dist.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Filling the first row and column with zeros, so "" and "abc" come out 0 apart.',
        'Charging 1 for the diagonal even when the characters match.',
        'Recursing on (i - 1, j), (i, j - 1) and (i - 1, j - 1) without memoisation: three calls per step is exponential time.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Levenshtein\'s paper on correcting codes',
          year: '1965',
          text: 'Vladimir Levenshtein\'s "Binary codes capable of correcting deletions, insertions, and reversals" appeared in Doklady Akademii Nauk SSSR in 1965 (English translation 1966). The edit distance now carries his name.',
          url: 'https://xlinux.nist.gov/dads/HTML/Levenshtein.html',
        },
        {
          name: 'Norvig\'s spelling corrector',
          year: '2007',
          text: 'Peter Norvig\'s essay "How to Write a Spelling Corrector", first written in February 2007, builds candidates one and two simple edits (deletes, transposes, replaces, inserts) away from a word and picks the most likely known word.',
          url: 'https://norvig.com/spell-correct.html',
        },
      ],
      tools: ['difflib.get_close_matches (Python standard library)', 'git diff (line-level differences)', 'Hunspell and other spell checkers'],
      refs: [
        { label: 'NIST DADS: Levenshtein distance', url: 'https://xlinux.nist.gov/dads/HTML/Levenshtein.html' },
        { label: 'Peter Norvig: How to Write a Spelling Corrector', url: 'https://norvig.com/spell-correct.html' },
        { label: 'Python docs: difflib', url: 'https://docs.python.org/3/library/difflib.html' },
      ],
    },
    editorial: [
      'edit_distance: swap so b is the shorter string, prev = list(range(len(b) + 1)). For each i, ca in a (from 1): cur = [i]; for each j, cb in b: cur.append(min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (ca != cb))); prev = cur. Return prev[-1]. suggest: for each word in set(dictionary), skip it if the length gap exceeds max_dist, otherwise compute the distance and keep (d, w) when d <= max_dist; sort and return the words.',
      'edit_distance is O(m * n) time and O(min(m, n)) space. suggest is O(D * m * n) for D dictionary words, less with the length filter; production spell checkers add indexes such as BK-trees or the generate-candidates trick to avoid scoring every word.',
    ],
    terms: ['dynamic-programming', 'memoization', 'time-complexity'],
  },
  {
    slug: 'dsa-knapsack',
    title: 'Pack a bag: 0/1 knapsack',
    domain: 'dsa',
    side: 'algo',
    kind: 'code',
    track: 'Dynamic programming',
    level: 'Medium',
    points: 200,
    minutes: 40,
    live: true,
    summary: 'Choose items with the highest total value that fit a weight limit, each used at most once, and report which items were chosen.',
    lesson: [
      'Going home on the train after semester exams, your bag limit is 15 kg and you want to take the things that matter most: the laptop, the textbooks you need next term, the sweets for family. Each item is in or out; you cannot take half a laptop. Which set is worth the most without going over the limit?',
      'Greedy picks fail here. Taking the best value per kilogram first can leave a gap that nothing else fills, while a slightly worse item would have used the space fully. Trying all subsets is correct but there are 2^n of them: for 110 items that is about 1.3 x 10^33 subsets.',
      'Dynamic programming works because weights are whole numbers. For each capacity c from 0 to W, keep the best value that fits in c using the items seen so far. Adding one more item only needs the previous answers: best(c) = max(best(c), best(c - w) + v).',
    ],
    hood: {
      text: [
        'A one-row table dp[0..W] is enough, but the loop direction matters. Go from c = W down to w. Going up would read dp[c - w] after it had already been updated with this same item, which is the unbounded knapsack where items can repeat.',
        'To report which items were chosen, also record a bit keep[i][c] when item i improved dp[c]. Then walk back from c = W through the items in reverse: if keep[i][c], item i was used, so subtract its weight. A bytearray per item keeps this compact: n * (W + 1) bytes.',
        'Time is O(n * W), which is called pseudo-polynomial: it depends on the numeric size of W, not the number of digits. The decision version of knapsack is NP-complete, so no known algorithm is fast for every input; with big weights, solvers switch to branch and bound.',
      ],
    },
    task: {
      statement: [
        'Write best_pack(items, capacity). items is a list of (weight, value) pairs with positive int weights; each item can be packed at most once.',
        'Return (best_value, chosen): the highest total value whose weight is at most capacity, and a sorted list of the item indices that reach it. If several sets tie, any of them is accepted.',
      ],
      example: 'best_pack([(1, 1), (3, 4), (4, 5), (5, 7)], 7)     ->  (9, [1, 2])\nbest_pack([(10, 60), (20, 100), (30, 120)], 50)    ->  (220, [1, 2])\nbest_pack([(2, 3)], 10)                             ->  (3, [0])   # once only',
      rules: [
        'Each item at most once (0/1 knapsack).',
        'O(n * W) time: up to 110 items and capacity 3,000.',
        'Standard library only.',
      ],
    },
    hints: [
      'Build the answer for every capacity 0..W, one item at a time.',
      'For item (w, v): new best(c) = max(best(c), best(c - w) + v). With a single list, loop c from W down to w so each item is used once.',
      'Record keep[i][c] = 1 when item i improved dp[c]. Afterwards, walk items from last to first with c = capacity: if keep[i][c], add i and subtract w_i from c.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Looping capacities upwards in the one-row version, which lets the same item be packed many times.',
        'Sorting by value per kilogram and packing greedily: optimal for fractional knapsack, wrong for 0/1.',
        'Rebuilding the chosen set by checking dp[c] != dp[c - w] on the final row only; you need per-item information (keep or a 2D table).',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Merkle-Hellman knapsack cryptosystem',
          year: '1978',
          text: 'Ralph Merkle and Martin Hellman built one of the first public-key cryptosystems on the subset-sum problem, a special case of knapsack. Adi Shamir published a polynomial-time attack in 1984, so it is no longer used.',
          url: 'https://en.wikipedia.org/wiki/Merkle%E2%80%93Hellman_knapsack_cryptosystem',
        },
      ],
      tools: ['Google OR-Tools KnapsackSolver', 'Python bytearray for compact keep tables', 'Integer programming solvers'],
      refs: [
        { label: 'Wikipedia: Knapsack problem', url: 'https://en.wikipedia.org/wiki/Knapsack_problem' },
        { label: 'Google OR-Tools: The knapsack problem', url: 'https://developers.google.com/optimization/pack/knapsack' },
        { label: 'Wikipedia: Merkle-Hellman knapsack cryptosystem', url: 'https://en.wikipedia.org/wiki/Merkle%E2%80%93Hellman_knapsack_cryptosystem' },
      ],
    },
    editorial: [
      'dp = [0] * (W + 1), keep = []. For each (w, v): row = bytearray(W + 1); for c from W down to w, if dp[c - w] + v > dp[c], set dp[c] and row[c] = 1; append row. Then c = W and for i from n - 1 down to 0, if keep[i][c], add i and c -= w_i. Return (dp[W], sorted(chosen)).',
      'Time O(n * W), space O(W) for dp plus O(n * W) bytes for keep. The walk back is correct because keep[i][c] = 1 means the best value for capacity c after item i used item i, and the rest came from capacity c - w_i after item i - 1. Brute force over subsets is O(2^n * n).',
    ],
    terms: ['dynamic-programming', 'greedy', 'space-complexity'],
  },
  {
    slug: 'dsa-n-queens',
    title: 'Place N queens safely',
    domain: 'dsa',
    side: 'algo',
    kind: 'code',
    track: 'Backtracking',
    level: 'Hard',
    points: 300,
    minutes: 45,
    live: true,
    summary: 'Count every way to place N queens on an N x N board with no two attacking, and find the first one, by backtracking with constant-time checks.',
    lesson: [
      'The chess club at your college puts up a puzzle on the notice board: place eight queens on the board so that no two share a row, a column or a diagonal. People try by hand for a week. You want a program that finds every answer.',
      'There is one queen per row, so a board is a list where board[r] is the queen\'s column in row r. Trying every arrangement of columns is n! boards, 3.6 million for n = 10. Most of them fail in the first two or three rows, so finishing them is wasted work.',
      'Backtracking places queens row by row and gives up on a partial board the moment a new queen is attacked. It then takes that queen back off and tries the next column. Whole subtrees of hopeless boards are never visited.',
    ],
    hood: {
      text: [
        'Checking a square against every placed queen costs O(n). Three sets make it O(1): the used columns, the used "r - c" diagonals (top-left to bottom-right, constant along the diagonal) and the used "r + c" anti-diagonals. A square is safe when c, r - c and r + c are all free.',
        'The recursion is place(r): if r == n, one solution is complete; otherwise, for each safe c, add c, r - c and r + c to the sets, recurse to r + 1, then remove them again. The "remove" step is the back in backtracking: it restores the state exactly as it was before trying c.',
        'There is no known closed-form count; the numbers grow fast (92 for n = 8, 724 for n = 10, 14,200 for n = 12). Fast solvers replace the sets with bitmasks and exploit symmetry, but the search tree is the same.',
      ],
    },
    task: {
      statement: [
        'Write count_queens(n) that returns the number of ways to place n queens on an n x n board with no two in the same row, column or diagonal.',
        'Write first_queens(n) that returns the first solution in dictionary order, as a list where board[r] is the column of the queen in row r, or [] if there is none.',
      ],
      example: 'count_queens(4)   ->  2\ncount_queens(8)   ->  92\nfirst_queens(4)   ->  [1, 3, 0, 2]\nfirst_queens(8)   ->  [0, 4, 7, 5, 2, 6, 1, 3]\nfirst_queens(3)   ->  []',
      rules: [
        'Try columns from left to right so the first solution found is the first in dictionary order.',
        'Prune as you go: n up to 10 for counting and 14 for the first solution. Trying all n! permutations is too slow.',
        'Standard library only.',
      ],
    },
    hints: [
      'Place one queen per row. A partial board that already has an attack can never become a solution, so stop there.',
      'Two queens share a diagonal when r1 - c1 == r2 - c2, and an anti-diagonal when r1 + c1 == r2 + c2. Keep three sets: columns, r - c and r + c.',
      'place(r): if r == n return 1; for c in range(n): if safe, add to the three sets, total += place(r + 1), then remove from the three sets. For first_queens, return as soon as r == n and keep a board list you append to and pop from.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Forgetting to undo a placement after the recursive call, so later branches see attacks that are not there.',
        'Checking only one diagonal direction (r - c) and not the other (r + c).',
        'Generating all n! permutations first and filtering afterwards: correct but no pruning, and too slow by n = 10.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Bezzel\'s eight queens puzzle',
          year: '1848',
          text: 'Chess composer Max Bezzel published the eight queens puzzle in 1848, and Franz Nauck published the first solutions in 1850. There are 92 solutions, or 12 if rotations and reflections count as one.',
          url: 'https://en.wikipedia.org/wiki/Eight_queens_puzzle',
        },
        {
          name: 'Dijkstra and structured programming',
          year: '1972',
          text: 'Edsger Dijkstra used the eight queens problem to show what he called structured programming, with a detailed description of a depth-first backtracking algorithm.',
          url: 'https://en.wikipedia.org/wiki/Eight_queens_puzzle',
        },
      ],
      tools: ['Python sets and recursion', 'Bitmask backtracking', 'Constraint solvers such as Google OR-Tools CP-SAT'],
      refs: [
        { label: 'Wikipedia: Eight queens puzzle', url: 'https://en.wikipedia.org/wiki/Eight_queens_puzzle' },
        { label: 'Wikipedia: Max Bezzel', url: 'https://en.wikipedia.org/wiki/Max_Bezzel' },
      ],
    },
    editorial: [
      'Keep cols, d1 (r - c) and d2 (r + c) as sets. count_queens: place(r) returns 1 when r == n, otherwise the sum over safe columns of place(r + 1), adding to the sets before the call and removing after. first_queens: the same search with a board list, returning True up the call stack at the first complete board; return the board or [].',
      'The worst case is exponential, as for any exact search, but pruning cuts the tree hugely: n = 10 visits about 35,000 partial boards against 3.6 million permutations. Each check is O(1) with the sets, and memory is O(n) for the sets, the board and the recursion depth.',
    ],
    terms: ['recursion', 'dfs', 'hash-set', 'time-complexity'],
  },
] satisfies Challenge[]
