// Careers: roles per field, what employers expect, and interview questions
// with short model answers. No salaries, no statistics, no company-specific claims.
// Links point at a SkillDeck challenge (#c-<slug>), visual (#algo-<id>) or glossary term (#term-<id>).

export type CareerField = 'cyber' | 'data' | 'dsa'
export type QLevel = 'Easy' | 'Medium' | 'Hard'

export interface Question {
  q: string
  a: string
  level: QLevel
  challenge?: string
  visual?: string
  term?: string
}

export interface Role {
  id: string
  title: string
  day: string
  skills: string[]
  tools: string[]
  paths: string[]
  questions: Question[]
}

export interface FieldCareers {
  field: CareerField
  name: string
  intro: string
  roles: Role[]
}

export const CAREERS: FieldCareers[] = [
  {
    field: 'cyber',
    name: 'Cybersecurity',
    intro: 'Security work splits into defending (monitoring, detection, response), attacking with permission (testing) and building securely (application and cloud security). NIST\'s NICE Workforce Framework describes these as separate work roles, and job titles vary between employers, so read the job description rather than the title.',
    roles: [
      {
        id: 'soc-analyst',
        title: 'SOC Analyst',
        day: 'Watches alerts from the SIEM, EDR and email security tools, decides which are real and which are noise, and investigates the real ones by pulling logs and context. Escalates confirmed incidents, writes up what happened and suggests detection rules that would catch it sooner next time. Often works in shifts.',
        skills: ['Networking basics: TCP/IP, ports, DNS, HTTP', 'Reading Windows and Linux logs', 'Writing search queries in a SIEM', 'Knowing common attack techniques (MITRE ATT&CK)', 'Clear, short incident notes', 'Basic scripting in Python or PowerShell'],
        tools: ['Splunk, Microsoft Sentinel, Elastic or Wazuh', 'EDR consoles (e.g. Microsoft Defender for Endpoint, CrowdStrike)', 'Wireshark', 'VirusTotal and threat intelligence feeds', 'Ticketing systems'],
        paths: ['SOC or IT support internships', 'Home lab: send logs from a VM to a free SIEM and write detections', 'Blue-team CTFs and defensive labs (e.g. TryHackMe SOC paths, Blue Team Labs Online, CyberDefenders)', 'Optional beginner certifications such as CompTIA Security+ or ISC2 Certified in Cybersecurity (CC)'],
        questions: [
          { q: 'What is the CIA triad? Give an example of an attack on each part.', a: 'Confidentiality, integrity and availability. A data leak breaks confidentiality, tampering with records breaks integrity, and a DDoS breaks availability.', level: 'Easy', term: 'cia-triad' },
          { q: 'Walk me through the TCP three-way handshake.', a: 'The client sends SYN with its starting sequence number, the server answers SYN-ACK with its own, and the client sends ACK. After that, data flows. A SYN flood abuses this by sending SYNs and never finishing.', level: 'Easy', term: 'tcp-handshake' },
          { q: 'You see 500 failed SSH logins from one IP in two minutes. What do you do?', a: 'Confirm it in the auth logs, then check the most important thing: did any login from that IP succeed? If not, block or rate-limit the IP and check whether the same source hit other hosts. If one succeeded, treat it as a compromise and escalate.', level: 'Medium', challenge: 'brute-force-detector' },
          { q: 'What is the difference between an IDS and an IPS?', a: 'An IDS watches traffic and raises alerts; an IPS sits in the traffic path and can block it. An IPS that is badly tuned can block legitimate traffic, so it needs careful rules.', level: 'Easy', term: 'ids-ips' },
          { q: 'What is a false positive, and why does it matter in a SOC?', a: 'An alert that fires on harmless activity. Too many of them cause alert fatigue, and analysts start missing real attacks, so tuning rules is part of the job.', level: 'Easy', term: 'siem' },
          { q: 'How would you spot data being exfiltrated over DNS?', a: 'Look for long, random-looking subdomains, an unusually high number of unique subdomains under one domain, many TXT queries, or DNS traffic to resolvers other than the company ones. Group queries by registered domain and measure length and entropy.', level: 'Medium', challenge: 'dns-exfil-hunt' },
          { q: 'What is MITRE ATT&CK and how would you use it in a SOC?', a: 'A knowledge base of real attacker tactics and techniques with IDs. A SOC maps its detections to it to see which techniques it can and cannot see, and labels incidents with technique IDs so everyone speaks the same language.', level: 'Medium', term: 'mitre-attack' },
          { q: 'An employee reports a suspicious email. What do you check?', a: 'Sender address and the domain\'s SPF/DKIM/DMARC results, the real destination of any links, and attachment hashes in a sandbox or reputation service. Then search mail logs for the same message elsewhere and check whether anyone clicked or entered credentials.', level: 'Medium', term: 'phishing' },
          { q: 'What is an IOC? Give three examples.', a: 'An indicator of compromise is evidence that a system may have been breached, for example a malicious file hash, a known command-and-control IP or domain, or a suspicious scheduled task. They are easy for attackers to change, so behaviour-based detection is needed as well.', level: 'Easy', term: 'ioc' },
        ],
      },
      {
        id: 'pentester',
        title: 'Penetration Tester',
        day: 'Tests web apps, networks or cloud setups that a client has authorised, within an agreed scope and time window. Finds vulnerabilities, proves their impact safely, and spends a large share of the time writing a clear report with evidence and fixes. Re-tests after the client patches.',
        skills: ['Web fundamentals: HTTP, cookies, sessions, how browsers handle scripts', 'The OWASP Top 10 and how to test each category', 'Linux and networking', 'Scripting in Python or Bash to automate checks', 'Report writing for both engineers and managers', 'Understanding rules of engagement and legal scope'],
        tools: ['Burp Suite', 'Nmap', 'sqlmap', 'ffuf or gobuster', 'Metasploit', 'Kali Linux'],
        paths: ['CTFs (picoCTF for beginners, then harder ones) and write-ups on a blog', 'Practice platforms such as PortSwigger Web Security Academy, Hack The Box and TryHackMe', 'Responsible disclosure and bug bounty programmes, always within each programme\'s rules', 'Optional certifications such as eJPT at entry level; OSCP is a well-known harder one'],
        questions: [
          { q: 'Explain SQL injection and how to fix it.', a: 'User input pasted into a SQL string can change the query\'s meaning, for example bypassing a login. The fix is parameterised queries so input is always data, plus least-privilege database accounts. Input filtering alone is not a reliable fix.', level: 'Easy', challenge: 'fix-sql-injection' },
          { q: 'How would you bypass a login form that is vulnerable to SQL injection?', a: "Inject something that makes the WHERE clause always true or comments out the password check, such as admin' -- . Only do this on systems you are authorised to test.", level: 'Medium', challenge: 'sqli-login-bypass' },
          { q: 'What is the difference between stored, reflected and DOM-based XSS?', a: 'Stored XSS is saved by the server and shown to other users; reflected XSS comes back in the response to a crafted link; DOM XSS happens in client-side JavaScript without the server echoing it. All are fixed by context-aware output encoding, with CSP as extra protection.', level: 'Medium', term: 'xss' },
          { q: 'How does CSRF work and how is it prevented?', a: 'The victim\'s browser automatically sends cookies, so a malicious page can trigger an action on a site where they are logged in. Prevent it with anti-CSRF tokens, SameSite cookies and Origin checks.', level: 'Medium', term: 'csrf' },
          { q: 'What is the difference between a vulnerability assessment and a penetration test?', a: 'A vulnerability assessment finds and lists weaknesses, often with scanners. A penetration test goes further and tries to exploit them to show real impact, within an agreed scope.', level: 'Easy', term: 'penetration-testing' },
          { q: 'You find an IDOR: changing ?id=101 to ?id=102 shows another user\'s invoice. How do you report it?', a: 'Give the exact request, show one example of another user\'s data (redacted), explain the impact, and recommend a server-side check that the logged-in user owns the requested object. This is Broken Access Control, the top category in the OWASP Top 10.', level: 'Medium', term: 'owasp-top-10' },
          { q: 'What does an Nmap SYN scan do?', a: 'It sends a SYN to each port; a SYN-ACK means open, a RST means closed and no answer usually means filtered. It never completes the handshake, which is why it is sometimes called a half-open scan.', level: 'Easy', term: 'port' },
          { q: 'Why are salted, slow hashes harder to crack than plain MD5?', a: 'A unique salt per user stops precomputed tables and forces the attacker to crack each hash separately. A slow function like bcrypt or PBKDF2 makes every guess cost far more than a fast MD5.', level: 'Medium', challenge: 'salted-passwords' },
          { q: 'What would you put in the executive summary of a pentest report?', a: 'The scope, the overall risk in plain words, the few most serious findings and their business impact, and the top recommended fixes. Technical detail goes in the findings section.', level: 'Easy' },
        ],
      },
      {
        id: 'dfir',
        title: 'Digital Forensics & Incident Response (DFIR) Analyst',
        day: 'When a breach happens, collects evidence from laptops, servers and cloud logs, builds a timeline of what the attacker did, and helps contain and clean up. Between incidents, prepares playbooks and tools, and may analyse malware samples. Documents everything carefully because findings may be used in legal or regulatory reporting.',
        skills: ['Windows internals: event logs, registry, file system artefacts', 'Linux logs and file systems', 'Memory and disk analysis', 'Timeline building and careful note-taking', 'Chain of custody and evidence handling', 'The incident response process (NIST SP 800-61)'],
        tools: ['Autopsy / The Sleuth Kit', 'Volatility', 'FTK Imager', 'KAPE', 'Wireshark', 'YARA'],
        paths: ['Forensics CTF challenges and DFIR labs (e.g. CyberDefenders)', 'Analysing public sample images and writing up the timeline', 'SOC experience is a common first step into IR', 'Optional certifications exist from GIAC and others, but practical write-ups show the skill directly'],
        questions: [
          { q: 'What are the phases of incident response?', a: 'The widely taught NIST SP 800-61 Rev. 2 lifecycle is preparation; detection and analysis; containment, eradication and recovery; and post-incident activity (lessons learned). Rev. 3 (2025) maps this onto the CSF 2.0 functions, and in practice the phases overlap and loop back.', level: 'Easy', term: 'incident-response' },
          { q: 'What is chain of custody and why does it matter?', a: 'A record of who handled evidence, when and why. Without it you cannot show the evidence was not altered, so it may not be trusted or accepted.', level: 'Easy', term: 'chain-of-custody' },
          { q: 'A laptop is suspected to be infected. Do you switch it off?', a: 'Usually not first: switching off loses RAM, which may hold the malware, network connections and keys. Isolate it from the network, capture memory, then image the disk, following the team\'s playbook.', level: 'Medium', term: 'memory-forensics' },
          { q: 'Why do you hash a disk image?', a: 'The hash proves the image is an exact copy and that it has not changed since. Anyone can recompute it later and compare.', level: 'Easy', term: 'hashing' },
          { q: 'How can a deleted file be recovered?', a: 'Deleting usually removes only the file system\'s pointer, so the data stays until it is overwritten. You can recover it from file system metadata or by carving raw bytes for file signatures. On SSDs, TRIM may already have cleared the blocks.', level: 'Medium', term: 'file-carving' },
          { q: 'Which Windows event IDs would you check for logon activity?', a: '4624 is a successful logon and 4625 a failed one; 4672 shows special privileges assigned at logon. The logon type field tells you whether it was interactive, network or remote desktop.', level: 'Medium', term: 'log' },
          { q: 'What is the difference between containment and eradication?', a: 'Containment stops the damage spreading, for example by isolating hosts or disabling accounts. Eradication removes the attacker\'s foothold: malware, backdoors and stolen credentials.', level: 'Easy', term: 'incident-response' },
          { q: 'You find a suspicious process in a memory image. What do you look at next?', a: 'Its parent process, command line, loaded DLLs, network connections and the path of its executable. Then check the file hash against threat intelligence and look for how it persists across reboots.', level: 'Hard', term: 'memory-forensics' },
        ],
      },
      {
        id: 'appsec',
        title: 'Application Security Engineer',
        day: 'Works with developers to make software secure before it ships: reviews designs and code, runs and tunes scanners in the CI pipeline, and helps fix what they find. Builds secure defaults and guidance so developers can do the right thing easily.',
        skills: ['Strong coding in at least one language used by the company', 'Web vulnerabilities and their fixes (OWASP Top 10, OWASP ASVS)', 'Threat modelling a feature', 'Authentication, sessions and cryptography basics', 'Reviewing code and explaining fixes kindly'],
        tools: ['Semgrep or CodeQL (static analysis)', 'Burp Suite or OWASP ZAP', 'Dependency scanners (e.g. Dependabot, OWASP Dependency-Check)', 'Git and CI systems such as GitHub Actions'],
        paths: ['Start as a developer and specialise', 'Fix security bugs in open source projects', 'Write secure-coding walkthroughs on GitHub', 'PortSwigger Web Security Academy labs'],
        questions: [
          { q: 'Hashing vs encryption: what is the difference?', a: 'Hashing is one-way and has no key; it is for integrity checks and storing passwords. Encryption is reversible with a key; it is for keeping data secret that you need to read again.', level: 'Easy', term: 'hashing' },
          { q: 'How should passwords be stored?', a: 'With a slow, salted password hashing function such as Argon2id, bcrypt, scrypt or PBKDF2, with a unique salt per user. Never in plain text and never with a fast hash like MD5 or plain SHA-256.', level: 'Easy', challenge: 'salted-passwords' },
          { q: 'Review this: query = "SELECT * FROM users WHERE id=" + req.id', a: 'It is injectable because the input becomes part of the SQL. Use a parameterised query, for example cursor.execute("SELECT * FROM users WHERE id = ?", (req_id,)), and run it under a least-privilege database user.', level: 'Easy', challenge: 'fix-sql-injection' },
          { q: 'What is threat modelling?', a: 'Systematically asking, for a design: what are we building, what can go wrong, what will we do about it, and did we do a good job. Frameworks like STRIDE help list threats such as spoofing and tampering.', level: 'Medium' },
          { q: 'How does TLS protect a login form?', a: 'The certificate proves you are talking to the real server, a key exchange creates fresh session keys, and then everything including the password is encrypted and protected from tampering in transit. It does not protect against a bug on the server itself.', level: 'Medium', term: 'tls' },
          { q: 'What is a software supply chain attack, and how do you reduce the risk?', a: 'An attacker compromises something you depend on, such as a library or a build tool, so your software ships their code. Reduce risk by pinning and reviewing dependencies, scanning for known CVEs, and verifying where packages come from.', level: 'Medium', term: 'cve' },
          { q: 'Explain the principle of least privilege with an example from a web app.', a: 'Every component gets only the access it needs. The app\'s database user can read and write its own tables but cannot drop them or read other databases, so an injection bug does less damage.', level: 'Easy', term: 'least-privilege' },
          { q: 'What is a JWT and what can go wrong with it?', a: 'A signed token that carries claims such as the user ID. Common mistakes are accepting the "none" algorithm, not checking the signature or expiry, and storing secrets in the readable payload.', level: 'Hard' },
        ],
      },
    ],
  },
  {
    field: 'data',
    name: 'Data Science & ML',
    intro: 'Data roles range from answering business questions with SQL and charts (analyst) to building predictive models (data scientist) to running those models reliably in production (ML engineer). Titles overlap a lot between companies.',
    roles: [
      {
        id: 'data-analyst',
        title: 'Data Analyst',
        day: 'Pulls data with SQL, cleans it, and answers questions like "why did sales drop in the south region last month?". Builds dashboards and reports and explains the findings to people who are not technical.',
        skills: ['SQL: joins, GROUP BY, window functions', 'Spreadsheets', 'Python with pandas, or R', 'Descriptive statistics', 'Charts that are honest and easy to read', 'Explaining numbers in plain language'],
        tools: ['SQL databases (PostgreSQL, MySQL, BigQuery)', 'Excel or Google Sheets', 'Power BI, Tableau or Looker Studio', 'Jupyter notebooks with pandas'],
        paths: ['Internships in analytics or operations teams', 'Portfolio projects using public data (e.g. data.gov.in, Kaggle datasets) with a short written report', 'Kaggle Learn micro-courses', 'Optional: vendor certificates such as the Google Data Analytics Certificate or Microsoft Power BI Data Analyst'],
        questions: [
          { q: 'What is the difference between mean and median, and when would you use each?', a: 'The mean is the sum divided by the count; the median is the middle value. Use the median when the data is skewed or has outliers, such as incomes, because a few large values pull the mean.', level: 'Easy', term: 'mean-median' },
          { q: 'How do you handle missing values?', a: 'First find out why they are missing. Then drop rows, fill with a sensible value (median, a category like "unknown", or a forward fill for time series), or keep a flag column. Write down what you did, because it changes the results.', level: 'Easy', challenge: 'data-clean-marks' },
          { q: 'How would you find outliers in a column of transaction amounts?', a: 'Plot it first. A simple robust rule is the IQR rule: flag values beyond Q1 − 1.5×IQR or Q3 + 1.5×IQR. Then investigate them instead of deleting them automatically.', level: 'Easy', challenge: 'data-outliers-iqr' },
          { q: 'What is the difference between WHERE and HAVING in SQL?', a: 'WHERE filters rows before grouping; HAVING filters groups after GROUP BY, so it can use aggregates like SUM or COUNT.', level: 'Easy' },
          { q: 'Explain INNER JOIN vs LEFT JOIN.', a: 'INNER JOIN keeps only rows with a match in both tables. LEFT JOIN keeps every row from the left table and fills NULLs where the right table has no match.', level: 'Easy' },
          { q: 'Summarise total and average sales per region in pandas.', a: 'df.groupby("region")["sales"].agg(["sum", "mean"]). Check for missing or misspelt region names first, or they become separate groups.', level: 'Easy', challenge: 'data-region-summary' },
          { q: 'What is standard deviation in plain words?', a: 'How far values typically are from the mean. A small value means the data is tightly clustered; a large value means it is spread out.', level: 'Easy', term: 'standard-deviation' },
          { q: 'Sales rose after a new ad campaign. Did the campaign cause it?', a: 'Not necessarily; correlation is not causation. Check seasonality, other changes at the same time and a comparison group, and ideally run an A/B test.', level: 'Medium' },
        ],
      },
      {
        id: 'data-scientist',
        title: 'Data Scientist',
        day: 'Frames a business problem as a data problem, explores the data, builds and evaluates models, and explains what the model can and cannot be trusted for. Spends much of the time on data cleaning and feature work rather than on algorithms.',
        skills: ['Python, pandas and scikit-learn', 'Statistics and probability', 'Supervised and unsupervised learning', 'Choosing evaluation metrics and validating properly', 'SQL', 'Communicating uncertainty'],
        tools: ['Jupyter', 'pandas, NumPy, scikit-learn', 'matplotlib or seaborn', 'SQL', 'Git'],
        paths: ['Kaggle competitions and well-documented notebooks', 'End-to-end projects on GitHub: question, data, model, honest evaluation', 'Research or analytics internships', 'Contributing to open source data libraries'],
        questions: [
          { q: 'What is overfitting and how do you prevent it?', a: 'The model learns noise in the training data and does badly on new data, shown by a gap between training and test scores. Prevent it with more data, simpler models, regularisation, cross-validation and early stopping.', level: 'Easy', term: 'overfitting' },
          { q: 'Explain precision and recall. When would you prefer each?', a: 'Precision is how many flagged items were truly positive; recall is how many true positives you caught. Prefer precision when false alarms are costly (spam hiding real mail) and recall when misses are costly (disease screening).', level: 'Easy', challenge: 'ml-precision-recall' },
          { q: 'Why is accuracy misleading on imbalanced data?', a: 'If 99% of cases are negative, always predicting negative scores 99% accuracy but catches nothing. Use precision, recall, F1 or PR curves instead.', level: 'Easy', term: 'accuracy' },
          { q: 'What is cross-validation and why use it?', a: 'Split the data into k folds, train on k−1 and test on the remaining one, rotating k times and averaging. It gives a more stable estimate of performance than a single train/test split.', level: 'Easy', term: 'cross-validation' },
          { q: 'What is data leakage? Give an example.', a: 'Information that would not be available at prediction time gets into training, so test scores look unrealistically good. Example: scaling with the mean of the whole dataset before splitting, or a feature recorded after the outcome.', level: 'Medium', term: 'data-leakage' },
          { q: 'How would you build a spam classifier?', a: 'Turn text into features with TF-IDF, split into train and test, train a simple model such as naive Bayes or logistic regression, and evaluate with precision and recall on the test set. Then look at the mistakes to improve features.', level: 'Medium', challenge: 'ml-spam-filter' },
          { q: 'Explain the bias-variance trade-off.', a: 'Bias is error from a model that is too simple (underfitting); variance is error from a model too sensitive to the training data (overfitting). Making a model more complex usually lowers bias and raises variance, so you look for the balance that minimises test error.', level: 'Medium', term: 'underfitting' },
          { q: 'How does k-means work, and what are its limitations?', a: 'It assigns points to the nearest of k centres and moves each centre to the mean of its points, repeating until stable. You must choose k, results depend on initialisation and scaling, and it assumes roughly round clusters of similar size.', level: 'Medium', term: 'k-means' },
          { q: 'What does a regression coefficient tell you?', a: 'In linear regression, how much the prediction changes for a one-unit increase in that feature, holding the others fixed. It shows association, not causation, and is hard to interpret when features are strongly correlated.', level: 'Medium', term: 'regression' },
        ],
      },
      {
        id: 'ml-engineer',
        title: 'Machine Learning Engineer',
        day: 'Turns models into reliable software: builds training and data pipelines, serves models behind APIs, monitors them in production and retrains when the data changes. Sits between data science and software engineering.',
        skills: ['Strong Python and software engineering habits (tests, code review)', 'ML fundamentals: training, evaluation, common model families', 'Data pipelines and SQL', 'APIs, containers and basic cloud', 'Monitoring models for drift'],
        tools: ['scikit-learn, PyTorch or TensorFlow', 'Docker', 'FastAPI or Flask', 'MLflow or similar experiment tracking', 'A cloud platform (AWS, GCP or Azure)'],
        paths: ['Software engineering internship plus ML projects', 'Deploy a model end to end: training script, API, Dockerfile, simple monitoring', 'Open source contributions to ML libraries', 'Kaggle for modelling practice'],
        questions: [
          { q: 'Explain gradient descent.', a: 'Start with some parameters, compute the gradient of the loss, and step a little in the opposite direction; repeat until the loss stops falling. The learning rate controls the step size.', level: 'Easy', challenge: 'ml-gradient-descent' },
          { q: 'What happens if the learning rate is too high or too low?', a: 'Too high and the loss oscillates or diverges; too low and training is very slow or stalls. Learning-rate schedules and adaptive optimisers like Adam help.', level: 'Easy', term: 'learning-rate' },
          { q: 'Why do we scale features?', a: 'Features on very different scales make gradient descent zig-zag and let distance-based models be dominated by the large features. Fit the scaler on the training set only, then apply it to test and production data.', level: 'Easy', term: 'normalisation' },
          { q: 'What is the difference between a loss function and an evaluation metric?', a: 'The loss is what training minimises and must usually be differentiable, like cross-entropy. The metric is what you report and care about, like F1 or recall at a threshold. They are related but not always the same.', level: 'Medium', term: 'loss-function' },
          { q: 'What is data drift, and how would you detect it?', a: 'The input data in production changes compared with training data, so the model gets worse. Compare feature distributions over time with statistical tests or simple summary checks, and track live performance when labels arrive.', level: 'Medium' },
          { q: 'How would you serve a scikit-learn model as an API?', a: 'Save the trained pipeline (preprocessing and model together), load it once at startup in a FastAPI or Flask app, validate the input, and return predictions as JSON. Package it in a container and add logging and tests.', level: 'Medium', term: 'api' },
          { q: 'Why keep preprocessing inside a pipeline?', a: 'So exactly the same steps run in training, cross-validation and production. It prevents leakage and training-serving skew.', level: 'Medium', term: 'data-leakage' },
          { q: 'How would you pick a classification threshold?', a: 'Look at the precision-recall trade-off on validation data and choose the threshold that matches the cost of false positives versus false negatives for the business. 0.5 is only a default.', level: 'Hard', challenge: 'ml-precision-recall' },
        ],
      },
    ],
  },
  {
    field: 'dsa',
    name: 'Software Engineering (SDE)',
    intro: 'For software development roles, many companies screen with data structures and algorithms problems, then test how you design systems and work with others. DSA is the shared language of these interviews, but the job itself is building and maintaining software with a team.',
    roles: [
      {
        id: 'sde',
        title: 'Software Development Engineer (SDE)',
        day: 'Writes, tests and reviews code for features, fixes bugs, and takes part in design discussions. Reads a lot of existing code and documentation, and works with product managers, designers and other engineers.',
        skills: ['One language in depth (e.g. Java, C++, Python, JavaScript/TypeScript)', 'Data structures and algorithms, with complexity analysis', 'Writing tests', 'Git and code review', 'Debugging', 'Basic databases and networking'],
        tools: ['Git and GitHub/GitLab', 'An IDE such as VS Code or IntelliJ', 'Linux shell', 'A test framework', 'CI pipelines'],
        paths: ['Software internships', 'Projects on GitHub that others can run', 'Open source contributions (e.g. Google Summer of Code, first issues on projects you use)', 'Competitive programming and practice problems'],
        questions: [
          { q: 'Two Sum: find two indexes whose values add up to a target.', a: 'Walk the array once with a hash map from value to index; for each x, check whether target − x is already in the map. O(n) time and O(n) space, compared with O(n²) for checking all pairs.', level: 'Easy', challenge: 'dsa-two-sum', visual: 'two-sum-hash' },
          { q: 'Check whether a string of brackets is balanced.', a: 'Push each opening bracket onto a stack; on a closing bracket, the top must be its matching opener, so pop it. The string is valid if nothing mismatches and the stack is empty at the end. O(n).', level: 'Easy', challenge: 'dsa-valid-brackets', visual: 'stack-brackets' },
          { q: 'Implement binary search. What are the common bugs?', a: 'Keep lo and hi, check mid, and discard the half that cannot contain the target until lo passes hi. Typical bugs are off-by-one bounds, infinite loops when lo and hi do not move, and in languages with fixed-size integers, overflow in (lo + hi) / 2.', level: 'Easy', challenge: 'dsa-binary-search', visual: 'binary-search' },
          { q: 'Merge overlapping intervals.', a: 'Sort by start. Walk through, and if the current interval starts before the last merged one ends, extend that end; otherwise start a new interval. O(n log n) because of the sort.', level: 'Medium', challenge: 'dsa-merge-intervals', visual: 'sorting' },
          { q: 'Longest substring without repeating characters.', a: 'Sliding window: expand right, and when a character repeats, move left past its previous position. A dict of last-seen indexes makes it O(n).', level: 'Medium', challenge: 'dsa-longest-unique-substring', visual: 'sliding-window' },
          { q: 'Shortest path in a grid from start to exit.', a: 'BFS from the start using a queue and a visited set; the first time you reach the exit, the number of levels is the shortest distance. O(rows × cols).', level: 'Medium', challenge: 'dsa-grid-shortest-path', visual: 'bfs-dfs' },
          { q: 'When would you use Dijkstra instead of BFS?', a: 'When edges have different non-negative weights. BFS finds shortest paths only when every edge costs the same. Dijkstra uses a min-heap and runs in O((V + E) log V).', level: 'Medium', challenge: 'dsa-network-dijkstra', visual: 'dijkstra' },
          { q: 'Coin change: fewest coins to make an amount.', a: 'Greedy fails for some coin sets, so use dynamic programming: dp[0] = 0 and dp[a] = 1 + min(dp[a − c]) over coins c ≤ a. O(amount × number of coins).', level: 'Medium', challenge: 'dsa-coin-change', visual: 'coin-change' },
          { q: 'Array vs linked list: when would you choose each?', a: 'Arrays give O(1) access by index and are cache-friendly; inserting in the middle is O(n). Linked lists insert and delete in O(1) given a node, but access by position is O(n). Most of the time, arrays win in practice.', level: 'Easy', term: 'linked-list' },
          { q: 'What is the time complexity of inserting into a hash map, and when can it degrade?', a: 'O(1) on average. With many collisions, for example from a poor hash function or crafted keys, a lookup can degrade to O(n) in a simple chained table. Resizing makes individual inserts occasionally O(n) but amortised O(1).', level: 'Medium', term: 'hash-map' },
        ],
      },
      {
        id: 'backend',
        title: 'Backend Engineer',
        day: 'Builds the server side: APIs, databases, background jobs and integrations with other services. Thinks about correctness, performance, security and what happens when things fail.',
        skills: ['A backend language and framework', 'HTTP and REST API design', 'SQL and data modelling', 'Caching, queues and basic concurrency', 'Security basics: authentication, input validation, OWASP Top 10', 'Logging and monitoring'],
        tools: ['PostgreSQL or MySQL', 'Redis', 'Docker', 'A message queue (e.g. RabbitMQ, Kafka)', 'Postman or curl'],
        paths: ['Build and deploy a real API with authentication and a database', 'Backend internships', 'Contribute to open source web frameworks or tools'],
        questions: [
          { q: 'What happens when you type a URL into the browser and press Enter?', a: 'DNS resolves the name to an IP, the browser opens a TCP connection and a TLS handshake, sends an HTTP request, the server processes it and returns a response, and the browser renders HTML and fetches the other resources. Interviewers let you go deeper on any step.', level: 'Medium', term: 'dns' },
          { q: 'What is the difference between GET and POST?', a: 'GET retrieves data, should not change anything on the server and puts parameters in the URL. POST sends data in the body to create or change something. GET is meant to be safe and idempotent; POST is not idempotent.', level: 'Easy', term: 'api' },
          { q: 'How would you prevent SQL injection in your API?', a: 'Use parameterised queries or an ORM that uses them, validate input, and connect with a least-privilege database user. Never build SQL by joining strings with user input.', level: 'Easy', challenge: 'fix-sql-injection' },
          { q: 'What is a database index and what does it cost?', a: 'A separate data structure, usually a B-tree, that lets the database find rows without scanning the whole table. It speeds up reads on the indexed columns but uses extra storage and slows down writes.', level: 'Medium' },
          { q: 'How would you rate-limit login attempts?', a: 'Count attempts per account and per IP in a time window, for example in Redis with expiry, and slow down or block after a threshold. Watch for password spraying across accounts too.', level: 'Medium', challenge: 'brute-force-detector' },
          { q: 'What is caching and what is the hard part?', a: 'Storing results of expensive work closer to where they are needed, like in Redis or a CDN. The hard part is invalidation: making sure users never see stale or wrong data for longer than is acceptable.', level: 'Medium' },
          { q: 'Explain ACID transactions.', a: 'Atomicity (all or nothing), consistency (rules hold before and after), isolation (concurrent transactions do not interfere in surprising ways) and durability (once committed it survives a crash).', level: 'Medium' },
          { q: 'Design a URL shortener at a high level.', a: 'An API to create and resolve short codes, a key-value store mapping code to URL, a way to generate unique codes, and a cache in front for popular links. Discuss scale, expiry, abuse prevention and analytics.', level: 'Hard' },
        ],
      },
      {
        id: 'frontend',
        title: 'Frontend Engineer',
        day: 'Builds what users see and touch in the browser: pages, components and interactions. Cares about accessibility, performance on slow phones and networks, and keeping the code easy to change.',
        skills: ['HTML, CSS and JavaScript/TypeScript', 'A component framework such as React, Vue or Angular', 'Accessibility basics', 'Browser dev tools and performance', 'Calling APIs and handling loading and error states', 'Web security: XSS, CSRF, CORS'],
        tools: ['React or similar', 'Vite or webpack', 'Chrome DevTools and Lighthouse', 'Jest, Vitest or Playwright', 'Git'],
        paths: ['Ship small web apps and deploy them', 'Contribute UI fixes to open source', 'Frontend internships', 'Recreate real interfaces and write up what you learned'],
        questions: [
          { q: 'What is the difference between let, const and var?', a: 'var is function-scoped and hoisted; let and const are block-scoped. const cannot be reassigned, though an object it points to can still be modified.', level: 'Easy' },
          { q: 'What is XSS and how does React help prevent it?', a: 'XSS is injecting script into a page other users load. React escapes values inserted with {} by default, but dangerouslySetInnerHTML and user-controlled URLs like javascript: links can still be unsafe.', level: 'Medium', term: 'xss' },
          { q: 'What is the event loop in JavaScript?', a: 'JavaScript runs one thing at a time on the main thread. Completed async work queues callbacks; when the call stack is empty, the event loop runs queued microtasks (like promise callbacks) and then the next task.', level: 'Medium' },
          { q: 'How would you make a slow list of 10,000 items fast?', a: 'Measure first. Then render only visible rows (virtualisation), avoid unnecessary re-renders with memoisation or stable keys, and paginate or search on the server if possible.', level: 'Medium', term: 'big-o' },
          { q: 'Debounce vs throttle?', a: 'Debounce waits until calls stop for a set time, then runs once, which suits search-as-you-type. Throttle runs at most once per interval, which suits scroll or resize handlers.', level: 'Medium' },
          { q: 'What makes a page accessible?', a: 'Semantic HTML, labels on inputs, keyboard access with visible focus, sufficient colour contrast, and text alternatives for images. Test with a keyboard and a screen reader.', level: 'Easy' },
          { q: 'What is CORS?', a: 'A browser rule that blocks a page from reading responses from another origin unless that server allows it with Access-Control-Allow-Origin headers. It is enforced by browsers, not servers, so it is not an authentication mechanism.', level: 'Medium' },
          { q: 'Implement a function that checks balanced brackets in a code editor.', a: 'Use a stack: push openers, pop and compare on closers, and report the position of the first mismatch. The same idea drives bracket highlighting in editors.', level: 'Easy', challenge: 'dsa-valid-brackets', visual: 'stack-brackets' },
        ],
      },
    ],
  },
]

export const EVERY_EMPLOYER: { title: string; text: string }[] = [
  { title: 'Fundamentals before tools', text: 'Tools change every few years; how networks, databases, operating systems and algorithms work does not. Interviewers probe whether you understand why, not just which button to press.' },
  { title: 'Projects others can see', text: 'A few finished projects on GitHub, each with a README that explains the problem, how to run it and what you learned, say more than a long list of courses.' },
  { title: 'Git', text: 'Commit in small steps with clear messages, use branches and pull requests, and be comfortable resolving a merge conflict.' },
  { title: 'Linux basics', text: 'Navigate the file system, read logs, manage processes and permissions, and chain commands with pipes. Most servers and security tools live on Linux.' },
  { title: 'Reading documentation', text: 'Much of the job is learning an unfamiliar library or system from its official docs. Show that you check the docs first and can explain what you found.' },
  { title: 'Communication', text: 'Think out loud in interviews, ask clarifying questions, and explain trade-offs. On the job, a clear message to a teammate often saves hours.' },
  { title: 'Writing', text: 'Bug reports, incident notes, pentest reports and design docs are all writing. Short, precise and structured beats long and vague.' },
]

export const INTERVIEW_STAGES: { title: string; text: string }[] = [
  { title: 'Online assessment', text: 'A timed test on a coding platform, common in campus hiring: usually a few coding problems judged by hidden test cases, sometimes with multiple-choice questions on aptitude, CS fundamentals or the field. Practise writing correct code under time pressure and testing edge cases yourself.' },
  { title: 'Technical rounds', text: 'One or more interviews where you solve problems live and talk through your thinking. For SDE roles this is mostly DSA; for security and data roles it mixes fundamentals, scenario questions and questions about your projects. Clarify the problem, start simple, then improve and state the complexity.' },
  { title: 'System or scenario round', text: 'For experienced or specialist roles: design a system at a high level (SDE), investigate a described incident (security), or frame and evaluate a modelling problem (data). There is rarely one right answer; they look at how you reason about trade-offs.' },
  { title: 'HR and behavioural round', text: 'Questions about teamwork, a difficult problem you solved, and why this role. Prepare a few true stories from projects or internships and describe the situation, what you did and the result.' },
]

export const CAREER_REFS: { label: string; url: string }[] = [
  { label: 'NICE Workforce Framework for Cybersecurity (NIST)', url: 'https://www.nist.gov/itl/applied-cybersecurity/nice/nice-framework-resource-center' },
  { label: 'MITRE ATT&CK', url: 'https://attack.mitre.org/' },
  { label: 'OWASP Top 10', url: 'https://owasp.org/Top10/' },
  { label: 'NIST SP 800-61 Rev. 3: Incident Response Recommendations (2025)', url: 'https://csrc.nist.gov/pubs/sp/800/61/r3/final' },
  { label: 'scikit-learn: Common pitfalls and recommended practices', url: 'https://scikit-learn.org/stable/common_pitfalls.html' },
  { label: 'Kaggle Learn', url: 'https://www.kaggle.com/learn' },
  { label: 'Google Careers: How we hire', url: 'https://www.google.com/about/careers/applications/how-we-hire/' },
]
