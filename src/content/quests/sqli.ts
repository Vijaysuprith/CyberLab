import type { Quest } from './types'

const STAFF = [
  { id: 1, username: 'anita', password: 'Tiffin#2291', role: 'support' },
  { id: 2, username: 'rahul', password: 'Biryani!884', role: 'kitchen' },
  { id: 3, username: 'admin', password: 'x9$Qe!7mPz#4', role: 'admin' },
  { id: 4, username: 'farah', password: 'Dosa@5521', role: 'finance' },
]

export const QUEST_SQLI: Quest = {
  id: 'sql-injection',
  game: { theme: 'dungeon', genre: 'Dungeon crawler', world: 'The Query Dungeon', boss: 'The Gatekeeper', hook: 'A login gate guards the treasure room. Find the words that make it open, then forge a lock it cannot be talked past.' },
  title: 'SQL Injection',
  tagline: 'When a login box starts taking orders: break a lab login, then make it unbreakable.',
  side: 'attack',
  level: 'Easy',
  minutes: 25,
  app: { name: 'TiffinBox', what: 'an invented Bengaluru lunch-box delivery app with a staff portal for refunds' },
  cast: [
    { id: 'meera', name: 'Meera', role: 'Backend developer, 4 months in', tone: 'analysis' },
    { id: 'kabir', name: 'Kabir', role: 'Security lead', tone: 'attack' },
  ],
  learn: [
    {
      title: 'Code and data in one string',
      body: [
        'An app talks to its database in SQL, a language of commands. A login page might ask the database: give me the user whose name is X and whose password is Y.',
        'The trouble starts when the app builds that command by gluing the user\'s typing straight into the text. The database cannot tell which part the developer wrote and which part the visitor typed. If the visitor types SQL, the database runs it.',
      ],
      code: `query = "SELECT * FROM staff WHERE username = '" + name + "' AND password = '" + pw + "'"`,
      tip: 'SQL injection is CWE-89. Injection is A05 in the OWASP Top 10 (2025).',
    },
    {
      title: 'What the database actually sees',
      body: [
        'Type the name admin\' -- and the quote closes the string early. In SQL, two dashes start a comment, so everything after them, including the password check, is ignored.',
        'The database receives a perfectly valid command that now only asks: who is admin? No password needed.',
      ],
      diagram: 'sqli-flow',
      code: `SELECT * FROM staff WHERE username = 'admin' -- ' AND password = 'anything'
                                          ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^ now a comment`,
    },
    {
      title: 'The famous one: OR 1=1',
      body: [
        'Another classic is \' OR 1=1 --. It makes the condition true for every row, so the query returns the whole table. A login usually takes the first row it gets, which is often the oldest account, not always the admin.',
        'Real attacks go further: UNION queries to read other tables, blind injection that leaks data one yes/no at a time, and stacked queries that change data.',
      ],
    },
    {
      title: 'The fix: parameterised queries',
      body: [
        'Send the command and the data separately. The SQL text has placeholders, and the driver passes the values as data that can never become code. A quote in a name is then just a character in a name.',
        'Escaping quotes by hand, block-lists of words like OR, and a web application firewall help a little, but each has known bypasses. Parameters fix the cause.',
      ],
      code: `cur.execute("SELECT * FROM staff WHERE username = ? AND password_hash = ?", (name, pw_hash))`,
      tip: 'And never store plain passwords: store a slow salted hash (bcrypt, scrypt or Argon2id).',
    },
    {
      title: 'Why it still matters',
      body: [
        'In May 2023 the CL0P group exploited a previously unknown SQL injection in the MOVEit Transfer file-sharing product (CVE-2023-34362), installed a web shell called LEMURLOOT and stole files from organisations around the world (CISA advisory AA23-158A).',
        'A bug from the 1990s, in a product sold to banks and governments in 2023. Developers who know this pattern are worth a lot.',
      ],
    },
  ],
  story: [
    { scene: 'TiffinBox office, Koramangala. 6:40 pm, Friday. Meera is about to log off.' },
    { who: 'kabir', say: 'Meera, got two minutes? Support says someone gave themselves a ₹4,000 refund through the staff portal last night.', mood: 'alert' },
    { who: 'meera', say: 'That\'s my login page! Only staff have passwords. Did someone share theirs?', mood: 'worried' },
    { who: 'kabir', say: 'Nobody\'s password was used. Look at what was typed into the username box in the access log:', code: `POST /staff/login  username=admin'--  password=a  -> 302 /dashboard` },
    { who: 'meera', say: 'admin quote dash dash? Why would that even work?', mood: 'thinking' },
    { who: 'kabir', say: 'Show me how the login builds its query.' },
    { who: 'meera', say: 'Here. I just put the name and password into the SQL.', code: `sql = f"SELECT * FROM staff WHERE username = '{name}' AND password = '{pw}'"` },
    { who: 'kabir', say: 'There it is. Paste their username into your f-string and read what the database receives.' },
    { who: 'meera', say: '…WHERE username = \'admin\'--\' AND password = \'a\'. Oh no. The dashes comment out the password check.', mood: 'worried', code: `SELECT * FROM staff WHERE username = 'admin'--' AND password = 'a'` },
    { who: 'kabir', say: 'Exactly. Your query asked "who is admin?" and the database answered honestly. That\'s SQL injection: the visitor\'s typing became part of your code.' },
    { who: 'meera', say: 'So I block quotes and the word OR?', mood: 'thinking' },
    { who: 'kabir', say: 'Then the next attacker uses double quotes, comments like /**/, or encodings you didn\'t think of. And Mr O\'Brien can\'t log in any more. Fix the cause: placeholders.', code: `cur.execute("SELECT * FROM staff WHERE username = ?", (name,))\n# then check the password hash in Python` },
    { who: 'meera', say: 'So the quote just becomes part of the name, and nobody is called admin\'--. Login fails.', mood: 'happy' },
    { who: 'kabir', say: 'Right. And we stop storing passwords in plain text: bcrypt hashes. Then a leaked table isn\'t a list of passwords.' },
    { who: 'meera', say: 'I\'ll also grep the logs for quotes and -- in usernames to see if anyone else tried.' },
    { who: 'kabir', say: 'Good instinct. In the Arena you\'ll prove you can spot it. Then the boss: break the lab copy of this portal yourself, and patch it.', mood: 'happy' },
  ],
  arena: [
    {
      kind: 'choice',
      q: 'Meera\'s login builds SQL like this. What makes it injectable?',
      context: `sql = "SELECT * FROM staff WHERE username = '" + name + "'"`,
      options: [
        { text: 'The visitor\'s text is pasted into the SQL command itself', right: true },
        { text: 'It uses SELECT * instead of naming columns' },
        { text: 'The table is called staff' },
        { text: 'It uses double quotes around the Python string' },
      ],
      why: 'Concatenating input into the command lets that input change the command\'s structure. The other choices are style, not security.',
    },
    {
      kind: 'spot',
      q: 'Tap the line that lets an attacker inject SQL.',
      lines: [
        'def find_order(cur, order_id):',
        '    if not order_id:',
        '        return None',
        '    cur.execute(f"SELECT * FROM orders WHERE id = {order_id}")',
        '    row = cur.fetchone()',
        '    return row',
      ],
      bad: [3],
      why: 'The f-string puts order_id straight into SQL. With no quotes around it, the attacker doesn\'t even need a quote: 1 OR 1=1 works.',
    },
    {
      kind: 'sql',
      q: 'Lab login. The query is below. Type a username that logs you in as admin without knowing the password.',
      template: "username = '{u}' AND password = 'wrong'",
      rows: STAFF,
      goal: 'admin',
      placeholder: 'username',
      example: "admin' --",
      why: "admin' -- closes the quote after admin and comments out the password check. ' OR 1=1 -- also gets in, but as the first row (anita), not admin.",
    },
    {
      kind: 'order',
      q: 'Put the attack in order, first to last.',
      items: [
        'Attacker types admin\'-- in the username box',
        'App glues the text into its SQL string',
        'Database parses the quote and comment as SQL',
        'Password check is commented out',
        'Database returns the admin row and the app logs the attacker in',
      ],
      why: 'Input becomes code at the moment of concatenation, and the database faithfully runs whatever it receives.',
    },
    {
      kind: 'choice',
      q: 'Which change actually fixes the injection?',
      options: [
        { text: 'cur.execute("... WHERE username = ?", (name,))', right: true },
        { text: 'name = name.replace("\'", "")' },
        { text: 'Reject usernames containing the word OR' },
        { text: 'Put the login page behind HTTPS' },
      ],
      why: 'Placeholders send the value as data, never as code. Stripping quotes breaks real names and misses numeric injection; word filters are bypassed; HTTPS protects the wire, not the query.',
    },
    {
      kind: 'spot',
      q: 'Tap the access-log line that looks like a SQL injection attempt.',
      lines: [
        '10:02:11 203.0.113.8  GET /menu?city=bengaluru 200',
        '10:02:15 203.0.113.8  POST /staff/login username=farah 401',
        "10:02:19 198.51.100.23 GET /order?id=1%20OR%201=1 200",
        '10:02:30 203.0.113.8  GET /menu?city=mysuru 200',
      ],
      bad: [2],
      why: '%20 is a URL-encoded space, so the id is "1 OR 1=1", a classic test for numeric injection. Decode URLs before you read logs.',
    },
    {
      kind: 'choice',
      q: 'Kabir says a web application firewall (WAF) is "a seatbelt, not brakes". What does he mean?',
      options: [
        { text: 'A WAF can block known payloads, but the code is still vulnerable and new payloads can slip past', right: true },
        { text: 'A WAF fixes SQL injection completely, so code changes are optional' },
        { text: 'A WAF slows the site down, so it should be removed' },
        { text: 'A WAF only works for HTTPS sites' },
      ],
      why: 'WAF rules match patterns; attackers vary case, comments and encodings to get around them. Use a WAF as an extra layer, and fix the query.',
    },
    {
      kind: 'type',
      q: 'In SQL, which two characters start a comment that hides the rest of the line? (Type them.)',
      accept: ['--'],
      placeholder: 'two characters',
      why: '-- starts a comment in SQL (MySQL also wants a space after it). /* ... */ is the block comment form.',
    },
  ],
  boss: {
    title: 'Boss: break the TiffinBox staff portal, then patch it',
    brief: [
      'This is a sandboxed copy of the staff portal running inside your browser, with fake staff accounts. Nothing leaves the page.',
      'Phase 1: log in as admin without the password. Watch the query change as you type. Careful: getting in as just anyone isn\'t enough.',
      'Phase 2: choose the patch that really fixes it. Phase 3: fire your own attack at the patched portal and watch it bounce.',
    ],
    win: 'You broke it, fixed it and proved the fix. That is exactly how a security engineer closes a finding.',
    lab: {
      kind: 'sqli-portal',
      template: "username = '{u}' AND password = '{p}'",
      rows: STAFF,
      goal: 'admin',
      example: { u: "admin' --", p: 'x' },
      fixes: [
        {
          label: 'Placeholders, then check a password hash',
          code: `row = cur.execute(\n  "SELECT id, role, pw_hash FROM staff WHERE username = ?", (name,)\n).fetchone()\nok = row and bcrypt.checkpw(pw.encode(), row["pw_hash"])`,
          right: true,
          why: 'The username travels as data, so quotes and dashes are just characters. Passwords are compared as bcrypt hashes, never stored in plain text.',
        },
        {
          label: 'Strip quotes from the username',
          code: `name = name.replace("'", "")\nsql = f"SELECT * FROM staff WHERE username = '{name}' AND password = '{pw}'"`,
          why: 'The password field is still injectable, real names like O\'Brien break, and numeric fields need no quotes at all.',
        },
        {
          label: 'Block requests containing OR or --',
          code: `if re.search(r"(?i)\\bor\\b|--", name):\n    abort(400)\nsql = f"SELECT * FROM staff WHERE username = '{name}' AND password = '{pw}'"`,
          why: 'A block-list is guessing. /**/ comments, # in MySQL, || and other tricks get past it, and the query is still built from strings.',
        },
        {
          label: 'Hide the error messages',
          code: `try:\n    rows = cur.execute(sql).fetchall()\nexcept Exception:\n    return "Login failed", 401`,
          why: 'Hiding errors makes injection harder to see (it turns into blind injection), but the bypass still works.',
        },
      ],
    },
  },
  next: ['sqli-login-bypass', 'fix-sql-injection', 'cyber-blind-sqli', 'cyber-waf-sqli-rule'],
  refs: [
    { label: 'OWASP Top 10 (2025): A05 Injection', url: 'https://owasp.org/Top10/2025/A05_2025-Injection/' },
    { label: 'OWASP SQL Injection Prevention Cheat Sheet', url: 'https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html' },
    { label: 'CISA AA23-158A: CL0P exploits MOVEit SQL injection (CVE-2023-34362)', url: 'https://www.cisa.gov/news-events/cybersecurity-advisories/aa23-158a' },
    { label: 'NVD: CVE-2023-34362', url: 'https://nvd.nist.gov/vuln/detail/CVE-2023-34362' },
    { label: 'MITRE CWE-89: SQL Injection', url: 'https://cwe.mitre.org/data/definitions/89.html' },
  ],
}
