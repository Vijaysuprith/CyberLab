import type { Challenge } from '../challenges'

// Batch 1, Web security: six defence challenges (code in ../<slug>/*.py).
export default [
  {
    slug: 'cyber-xss-escape-fix',
    title: 'Fix a reflected XSS by escaping output',
    domain: 'cyber',
    side: 'defence',
    kind: 'patch',
    track: 'Web security',
    level: 'Easy',
    points: 100,
    minutes: 15,
    owasp: 'A03:2021 Injection',
    live: true,
    summary: 'A notes search page prints your query straight into its HTML. Escape it so a search can never run as code.',
    lesson: [
      'Your department runs a small portal where students search for notes before exams. Type "dbms unit 3" and the page says Results for: dbms unit 3, with your query filled back into the search box. Handy, until someone shares a link whose query is a <script> tag and every classmate who clicks it runs that script while logged in.',
      'This is reflected cross-site scripting (XSS): input from the URL is reflected into the page without being escaped, so the browser reads it as HTML instead of text. A senior already patched it by replacing < and >, but the query is also printed inside value="...", where a plain double quote is enough to break out and add an onfocus handler.',
      'The fix is output encoding: turn &, <, >, " and \' into HTML entities at the moment you write untrusted text into HTML. Python ships this as html.escape, and template engines like Jinja2 do it for you when autoescaping is on.',
    ],
    hood: {
      text: [
        'The browser\'s HTML tokenizer is a state machine. In the text state, < starts a tag. Inside value="...", the tokenizer stays in the attribute-value state until it sees the next ", so input like " autofocus onfocus="alert(1) ends the value early and the rest is parsed as new attributes of the same <input>.',
        'Entities are decoded after the tokenizer has decided where things start and end. &lt; is shown as < and &quot; becomes a " inside the value, but neither can open a tag or close the attribute. & itself must be escaped too, or a user who types the text &lt; would see it turned into <.',
        'Escaping depends on context. These five entities are right for HTML text and quoted attributes. A URL inside href also needs its scheme checked (javascript: is dangerous even when escaped), and data inside <script> needs JavaScript encoding instead.',
      ],
    },
    task: {
      statement: [
        'render_search(query) returns two lines of HTML: <p>Results for: QUERY</p> and <input type="text" name="q" value="QUERY">.',
        'Fix it so QUERY is HTML-escaped in both places. Normal searches must render exactly as before.',
      ],
      example:
        'render_search("dbms unit 3 notes")\n  -> <p>Results for: dbms unit 3 notes</p>\n     <input type="text" name="q" value="dbms unit 3 notes">\n\nrender_search(\'" onfocus="alert(1)\')\n  -> ... value="&quot; onfocus=&quot;alert(1)">',
      rules: [
        'Escape &, <, >, " and \' (html.escape(query, quote=True) does exactly this).',
        'Escape once: do not run the escaper twice on the same text.',
        'Keep the HTML around the query exactly as it is.',
      ],
    },
    hints: [
      'The query appears in two places. Is it in the same context both times?',
      'Inside value="...", a " ends the attribute. Replacing only < and > leaves that open.',
      'import html, then shown = html.escape(query, quote=True), and use shown in both places.',
    ],
    flip: {
      title: 'How attackers get around this',
      points: [
        'They look for the one place that forgot to escape: a page title, an error message, a JSON blob inside <script>, or a template marked "safe".',
        'They aim for contexts where HTML escaping is the wrong tool, such as href="javascript:..." or values placed inside inline JavaScript.',
        'They try DOM-based XSS, where front-end JavaScript copies location.hash or the query into innerHTML and the server-side escape never runs.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Samy worm on MySpace',
          year: '2005',
          text: 'Samy Kamkar used stored XSS in MySpace profiles to make every visitor add him as a friend and copy the script to their own profile. Over a million users ran it within about 20 hours.',
          url: 'https://en.wikipedia.org/wiki/Samy_(computer_worm)',
        },
      ],
      tools: ['Template autoescaping (Jinja2, Django templates, React JSX)', 'Content-Security-Policy', 'Burp Suite / OWASP ZAP scanners', 'Semgrep and CodeQL rules for unescaped output'],
      refs: [
        { label: 'OWASP Cross Site Scripting Prevention Cheat Sheet', url: 'https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html' },
        { label: 'OWASP Top 10 2021: XSS joins A03 Injection', url: 'https://owasp.org/Top10/2021/A00_2021_Introduction/' },
        { label: 'Python docs: html.escape', url: 'https://docs.python.org/3/library/html.html' },
      ],
    },
    editorial: [
      'Escape once, at output, with a library function: shown = html.escape(query, quote=True), then use shown in both the paragraph and the attribute. This turns & into &amp; first and then <, >, " and \' into entities, so nothing in the query can start a tag or end the attribute.',
      'It is one pass over the string, O(n) time and O(n) space for the escaped copy. In real projects you get this for free by keeping template autoescaping on and never marking user input as safe.',
    ],
    terms: ['xss', 'owasp-top-10'],
  },
  {
    slug: 'cyber-csrf-token',
    title: 'Add CSRF tokens to a form handler',
    domain: 'cyber',
    side: 'defence',
    kind: 'patch',
    track: 'Web security',
    level: 'Medium',
    points: 200,
    minutes: 30,
    owasp: 'A01:2021 Broken Access Control',
    live: true,
    summary: 'The hostel mess wallet moves money on any POST that carries the login cookie. Add a per-session CSRF token so only its own form works.',
    lesson: [
      'The hostel mess wallet lets you send money to a friend: log in, fill in a name and amount, press Send. One evening a link goes round the hostel WhatsApp group promising free fest passes. The page behind it has a hidden form that posts to the wallet\'s /transfer, and everyone who was still logged in loses their balance.',
      'Nobody stole a password. The browser attached the wallet\'s session cookie to the forged request on its own, and the server could not tell the difference between its own form and the attacker\'s. This is cross-site request forgery (CSRF).',
      'The classic fix is the synchronizer token: the server puts a long random secret in a hidden field of its own form and refuses any state-changing request that does not send it back. The attacker\'s page can make the browser send a request, but the same-origin policy stops it from reading your page, so it cannot learn the token.',
    ],
    hood: {
      text: [
        'A browser stores cookies per site and decides whether to send them by the destination, not by which page started the request. An auto-submitting <form method="POST" action="https://wallet.hostel.example/transfer"> on evil.example produces a request with the real session cookie in its Cookie header, subject to the cookie\'s SameSite rules.',
        'Chrome has treated cookies without a SameSite attribute as Lax since Chrome 80 (2020), which blocks most cross-site POSTs, but not every browser does this, and the default Lax mode in Chrome still allows a cross-site top-level POST for two minutes after the cookie is set. OWASP treats SameSite as defence in depth, not the main control.',
        'The token check is a string comparison, and a naive == can stop at the first different character. hmac.compare_digest takes the same time whatever the inputs, so response timing does not reveal how much of a guess was right.',
      ],
    },
    task: {
      statement: [
        'render_form(session) must add <input type="hidden" name="csrf_token" value="TOKEN"> to the form. Create TOKEN once per session with the secrets module, store it as session["csrf"], and reuse it on later renders.',
        'handle_transfer(session, method, form) must return (403, "bad csrf token") unless form["csrf_token"] matches session["csrf"]. Do this after the existing login (401) and method (405) checks and before touching the balance.',
      ],
      example:
        'tok = <value from render_form(s)>\nhandle_transfer(s, "POST", {"to": "ravi", "amount": "120", "csrf_token": tok})  ->  (200, "sent 120 to ravi")\nhandle_transfer(s, "POST", {"to": "attacker", "amount": "500"})                     ->  (403, "bad csrf token")',
      rules: [
        'Tokens come from secrets (for example secrets.token_urlsafe(32)), never random or the username.',
        'Compare with hmac.compare_digest.',
        'A session that never got a token must reject every transfer, including one with an empty token.',
        'Keep the existing status codes and messages for the other checks.',
      ],
    },
    hints: [
      'Two places change: render_form creates and prints the token, handle_transfer checks it.',
      'Use session.get("csrf") and form.get("csrf_token"); either can be missing. What should happen if both are empty?',
      'if not expected or not isinstance(sent, str) or not hmac.compare_digest(sent.encode(), expected.encode()): return (403, "bad csrf token")',
    ],
    flip: {
      title: 'How attackers get around this',
      points: [
        'Any XSS on the same site can read the page and the token, so XSS defeats CSRF tokens; the two bugs have to be fixed together.',
        'They look for state-changing GET endpoints and for handlers that only check the token when the field is present.',
        'Tokens leak through URLs (Referer headers, logs, browser history), which is why they belong in POST bodies or headers, not query strings.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'CSRF in ING Direct, YouTube and others',
          year: '2008',
          text: 'Princeton researchers William Zeller and Edward Felten found CSRF flaws on four major sites. At ING Direct an attacker could open accounts and transfer money out of a victim\'s account; at YouTube nearly every user action could be forged. All were fixed after disclosure.',
          url: 'https://blog.citp.princeton.edu/2008/09/29/popular-websites-vulnerable-cross-site-request-forgery-attacks',
        },
      ],
      tools: ['Django CsrfViewMiddleware', 'Flask-WTF CSRFProtect', 'Spring Security CSRF protection', 'Burp Suite CSRF PoC generator'],
      refs: [
        { label: 'OWASP Cross-Site Request Forgery Prevention Cheat Sheet', url: 'https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html' },
        { label: 'web.dev: SameSite cookies explained', url: 'https://web.dev/articles/samesite-cookies-explained' },
        { label: 'CWE-352 is mapped to OWASP A01:2021', url: 'https://cwe.mitre.org/data/definitions/1345.html' },
      ],
    },
    editorial: [
      'Generate the token lazily in render_form with secrets.token_urlsafe(32) and keep it in the server-side session. In handle_transfer, read both values with .get, refuse if the session has no token or the form value is not a string, and compare with hmac.compare_digest. Only after that does the amount logic run, so a forged request changes nothing.',
      'Each request costs O(1) time (a fixed-length compare) and the session stores one extra 43-character string. Per-request tokens are a bit stronger but break the back button; per-session tokens are what most frameworks use by default.',
    ],
    terms: ['csrf', 'owasp-top-10'],
  },
  {
    slug: 'cyber-path-traversal-fix',
    title: 'Block path traversal in a file download',
    domain: 'cyber',
    side: 'defence',
    kind: 'patch',
    track: 'Web security',
    level: 'Medium',
    points: 200,
    minutes: 25,
    attack: { label: 'T1190 Exploit Public-Facing Application', url: 'https://attack.mitre.org/techniques/T1190/' },
    owasp: 'A01:2021 Broken Access Control',
    live: true,
    summary: 'A notes download endpoint joins the file name onto its folder. Make sure no name can reach a file outside it.',
    lesson: [
      'Your department site serves notes with /download?file=os/unit1.pdf. The code joins the name onto /srv/notes and returns the file. Someone tries file=../../etc/passwd and gets the server\'s user list; someone else tries ../notes-private/answer-key.pdf a week before the internals.',
      'After the first report, a quick patch removed "../" from the name. Attackers simply sent ....// instead: removing the inner ../ leaves ../ behind. Filters that try to spot bad strings keep losing to new spellings.',
      'The reliable fix does not look for bad strings at all. Build the full path, normalise it so every . and .. is resolved, and then check that the result is still inside the folder you meant to serve.',
    ],
    hood: {
      text: [
        'posixpath.join("/srv/notes", name) simply glues strings, except that an absolute name like /etc/passwd throws away everything before it. posixpath.normpath then works on the text only: it removes "." parts and cancels each ".." against the folder before it, so /srv/notes/os/../../etc/passwd becomes /etc/passwd.',
        'The final check is a prefix test, and it needs the trailing slash. /srv/notes-private/answer-key.pdf starts with the characters /srv/notes, so startswith("/srv/notes") lets it through; startswith("/srv/notes/") does not.',
        'On a real disk, symbolic links can point outside the folder even when the text looks fine, so production code resolves the path with os.path.realpath before the same check. This challenge uses a dict as the file system, so text normalisation is enough.',
      ],
    },
    task: {
      statement: [
        'download(name, files) gets the URL-decoded file name and a dict {absolute_path: bytes}. BASE is "/srv/notes".',
        'Return (403, b"forbidden") if the normalised path is not inside BASE, (404, b"not found") if it is inside but missing, else (200, files[path]).',
      ],
      example:
        'download("os/unit1.pdf", files)             ->  (200, b"%PDF-os-unit1")\ndownload("../../etc/passwd", files)         ->  (403, b"forbidden")\ndownload("dbms/../os/./unit1.pdf", files)   ->  (200, b"%PDF-os-unit1")',
      rules: [
        'Work on strings with posixpath; do not open real files.',
        'Normalise first, then decide. Do not strip or replace parts of the name.',
        'BASE itself (an empty name or ".") is not a file: return 403.',
      ],
    },
    hints: [
      'Throw away the replace("../", "") line; it is the bug, not the fix.',
      'Join, normpath, then compare the result with BASE. What about a folder called /srv/notes-private?',
      'path = posixpath.normpath(posixpath.join(BASE, name)); if not path.startswith(BASE + "/"): return (403, b"forbidden")',
    ],
    flip: {
      title: 'How attackers get around this',
      points: [
        'Encoding: %2e%2e%2f, double encoding (%252e) or overlong UTF-8 slip past filters that run before the framework decodes the URL.',
        'Windows servers also accept \\ as a separator, so a check that only knows / misses ..\\..\\ paths.',
        'Symlinks and archive extraction (zip entries named ../../x, "Zip Slip") write or read outside the folder even when the request itself looks clean.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Apache HTTP Server CVE-2021-41773',
          year: '2021',
          text: 'A change to path normalisation in Apache httpd 2.4.49 let URL-encoded traversal sequences reach files outside the document root. It was exploited in the wild as a zero-day; the first fix in 2.4.50 was incomplete and 2.4.51 closed it.',
          url: 'https://www.rapid7.com/blog/post/2021/10/06/apache-http-server-cve-2021-41773-exploited-in-the-wild/',
        },
      ],
      tools: ['os.path.realpath / pathlib.Path.resolve', 'Flask send_from_directory and werkzeug safe_join', 'Burp Suite Intruder with traversal wordlists', 'Semgrep path-traversal rules'],
      refs: [
        { label: 'PortSwigger: Path traversal', url: 'https://portswigger.net/web-security/file-path-traversal' },
        { label: 'Tenable: CVE-2021-41773 path traversal zero-day', url: 'https://tenable.com/blog/cve-2021-41773-path-traversal-zero-day-in-apache-http-server-exploited' },
        { label: 'CWE-22 is mapped to OWASP A01:2021', url: 'https://cwe.mitre.org/data/definitions/1345.html' },
      ],
    },
    editorial: [
      'Canonicalise, then check containment: path = normpath(join(BASE, name)), refuse unless path starts with BASE + "/", then look the path up. Because the decision is made on the final path, every spelling of ".." (nested, repeated, absolute) ends up in the same place and gets the same answer.',
      'normpath is a single pass over the path, so each request is O(n) in the length of the name, plus an O(1) average dict lookup. No extra space beyond the normalised string.',
    ],
    terms: ['vulnerability', 'owasp-top-10'],
  },
  {
    slug: 'cyber-open-redirect-fix',
    title: 'Fix an open redirect after login',
    domain: 'cyber',
    side: 'defence',
    kind: 'patch',
    track: 'Web security',
    level: 'Easy',
    points: 100,
    minutes: 20,
    attack: { label: 'T1566.002 Phishing: Spearphishing Link', url: 'https://attack.mitre.org/techniques/T1566/002/' },
    owasp: 'A01:2021 Broken Access Control',
    live: true,
    summary: 'The college portal sends you to ?next= after login. Make sure next can only point back into the portal.',
    lesson: [
      'During results week everyone gets links like portal.campus.edu/login?next=/results/sem5. After you log in, the portal sends you to next. It is convenient, and it means a phishing mail can show a real portal.campus.edu link that ends with next=https://portal-campus-results.example, a fake page asking you to "log in again".',
      'That is an open redirect: the site will forward visitors to any address an attacker puts in a parameter. Your real domain and its valid certificate lend trust to the attacker\'s link, and mail filters that judge links by domain wave it through.',
      'The existing check only asks "does next start with /?". That looks safe, but //evil.example also starts with /, and browsers read it as a link to another site. The fix is to accept only genuine local paths, or https URLs whose parsed host is on an allowlist.',
    ],
    hood: {
      text: [
        'The redirect is an HTTP 302 with a Location header, which the browser resolves against the current URL. /results is a path on the same host. //evil.example is a scheme-relative URL: it keeps https: and replaces the host. A check on the first character cannot tell these apart, a check on the first two can.',
        'Browsers parse URLs with the WHATWG URL Standard, which is more forgiving than most server code. It removes every tab and newline before parsing, and for http and https it accepts \\ in place of /. So /\\evil.example and "/<tab>/evil.example" both become //evil.example in the browser.',
        'For absolute URLs, compare parsed parts, never prefixes. https://portal.campus.edu.evil.example and https://portal.campus.edu@evil.example both start with the real address, but urlsplit gives hostname evil.example (the second one puts portal.campus.edu in the userinfo part).',
      ],
    },
    task: {
      statement: [
        'redirect_after_login(next_url) returns next_url if it is safe, else DEFAULT ("/dashboard").',
        'Safe means: a local path that starts with exactly one / (not //), or an https URL whose hostname is in ALLOWED_HOSTS, with no username/password and port 443 or none. Refuse anything containing \\, a control character or whitespace.',
      ],
      example:
        'redirect_after_login("/results/sem5")                    ->  "/results/sem5"\nredirect_after_login("//evil.example/login")             ->  "/dashboard"\nredirect_after_login("https://portal.campus.edu/fees")   ->  "https://portal.campus.edu/fees"\nredirect_after_login("https://portal.campus.edu@evil.example/")  ->  "/dashboard"',
      rules: [
        'Use urllib.parse.urlsplit for absolute URLs; no startswith on the host.',
        'Invalid input (bad port, None, empty) returns DEFAULT instead of raising.',
        'Return the original string when it is safe; do not rewrite it.',
      ],
    },
    hints: [
      'Which inputs start with / but are not local paths? Try one in your head the way a browser would.',
      'Reject \\ and any character with ord(c) <= 0x20 up front; then the // check is reliable.',
      'parts = urlsplit(u); accept only if parts.scheme == "https" and parts.hostname in ALLOWED_HOSTS and parts.username is None and parts.port in (None, 443), reading parts.port inside try/except ValueError.',
    ],
    flip: {
      title: 'How attackers get around this',
      points: [
        'Parser differences: the server\'s URL library and the browser disagree about \\, tabs, @ and odd ports, and the attacker picks an input where they do.',
        'Chaining: an allowlisted host that has its own open redirect passes your check and forwards the victim anyway.',
        'In OAuth and SSO flows, a loose redirect_uri check lets the authorisation code or token be sent to the attacker.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Microsoft: open redirector phishing campaign',
          year: '2021',
          text: 'Microsoft reported a widespread credential phishing campaign whose emails used open redirect links on legitimate domains, so hovering showed a trusted site. Victims passed through a CAPTCHA to fake sign-in pages; Microsoft counted at least 350 phishing domains.',
          url: 'https://www.microsoft.com/en-us/security/blog/2021/08/26/widespread-credential-phishing-campaign-abuses-open-redirector-links/',
        },
      ],
      tools: ['Python urllib.parse.urlsplit', 'Django url_has_allowed_host_and_scheme', 'ASP.NET Core LocalRedirect / IsLocalUrl', 'Burp Suite / OWASP ZAP open redirect checks'],
      refs: [
        { label: 'OWASP Unvalidated Redirects and Forwards Cheat Sheet', url: 'https://cheatsheetseries.owasp.org/cheatsheets/Unvalidated_Redirects_and_Forwards_Cheat_Sheet.html' },
        { label: 'WHATWG URL Standard', url: 'https://url.spec.whatwg.org' },
        { label: 'CWE-601 is mapped to OWASP A01:2021', url: 'https://cwe.mitre.org/data/definitions/1345.html' },
      ],
    },
    editorial: [
      'Refuse the dangerous characters first (\\, controls, whitespace), then split into two cases. A string starting with / is a local path unless the second character is also /. Anything else is parsed with urlsplit and must be https, on an allowlisted hostname, with no userinfo and a default port. Everything else falls back to /dashboard.',
      'It is O(n) in the length of next_url for the character scan and the parse, with O(1) extra space. Even better in production: store an id for the destination and map it on the server, so users never send a URL at all.',
    ],
    terms: ['phishing', 'owasp-top-10'],
  },
  {
    slug: 'cyber-cookie-flags',
    title: 'Set Secure, HttpOnly and SameSite cookie flags',
    domain: 'cyber',
    side: 'defence',
    kind: 'code',
    track: 'Web security',
    level: 'Easy',
    points: 100,
    minutes: 15,
    attack: { label: 'T1539 Steal Web Session Cookie', url: 'https://attack.mitre.org/techniques/T1539/' },
    owasp: 'A05:2021 Security Misconfiguration',
    live: true,
    summary: 'Rewrite a legacy Set-Cookie header so the session cookie is HTTPS-only, hidden from JavaScript and not sent on cross-site requests.',
    lesson: [
      'Your college\'s old attendance app sets its login cookie with a bare Set-Cookie: sid=9f2c1ab7. On the open campus Wi-Fi, any request that slips out over plain http carries that cookie in clear text, and anyone on the same network can copy it and become you.',
      'Three flags close most of the gap. Secure means the browser only sends the cookie over HTTPS. HttpOnly hides it from document.cookie, so an XSS bug cannot simply read it. SameSite decides whether it rides along on requests started by other sites: Strict never, Lax only on top-level GET navigations, None always (and None is only accepted together with Secure).',
      'You will write the helper the team drops into the response pipeline: it takes whatever header the old code produced, keeps its other attributes, and makes sure the three flags are set once, correctly.',
    ],
    hood: {
      text: [
        'A Set-Cookie header is name=value followed by attributes separated by semicolons: sid=abc; Path=/; Max-Age=3600; Secure. Attribute names are case-insensitive (RFC 6265), and Expires values contain commas, so split on ";" only.',
        'The browser stores the cookie together with its flags and checks them on every request: Secure against the scheme, SameSite against whether the request is same-site, HttpOnly whenever a script asks for document.cookie. The server never sees the flags again; the Cookie request header only carries name=value.',
        'Chrome treats a cookie with no SameSite attribute as Lax since Chrome 80 (2020), but MDN notes that only some browsers default to Lax. Setting the attribute yourself gives the same behaviour everywhere.',
      ],
    },
    task: {
      statement: [
        'harden_cookie(header, cross_site=False) returns a new Set-Cookie value.',
        'Keep name=value and all other attributes in their original order, drop any existing Secure, HttpOnly and SameSite, then append "Secure; HttpOnly; SameSite=MODE". MODE is None if cross_site, else Strict if the header already had SameSite=Strict, else Lax.',
      ],
      example:
        'harden_cookie("sid=abc; Path=/; Max-Age=3600")\n  -> "sid=abc; Path=/; Max-Age=3600; Secure; HttpOnly; SameSite=Lax"\nharden_cookie("sid=abc; secure; SameSite=Strict")\n  -> "sid=abc; Secure; HttpOnly; SameSite=Strict"',
      rules: [
        'Join parts with "; " and strip spaces around each part; skip empty parts.',
        'Match attribute names case-insensitively; keep the text of other attributes as given.',
        'Only split on ";". Values may contain "=" and Expires contains commas.',
      ],
    },
    hints: [
      'Split on ";" and strip each part. The first part is name=value and is copied as is.',
      'For each attribute, the name is the text before the first "=", lowercased. Skip secure, httponly and samesite, but remember whether samesite was strict.',
      'mode = "None" if cross_site else ("Strict" if old == "strict" else "Lax"); return "; ".join([pair] + kept + ["Secure", "HttpOnly", "SameSite=" + mode])',
    ],
    flip: {
      title: 'How attackers get around this',
      points: [
        'HttpOnly stops reading the cookie, not using it: an XSS payload can still send requests from the victim\'s browser with the cookie attached.',
        'Malware and infostealers read cookies straight from the browser\'s profile on disk, where none of these flags apply.',
        'SameSite is scoped to the registrable domain, so a compromised or taken-over sibling subdomain counts as same-site.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Firesheep',
          year: '2010',
          text: 'Eric Butler released a Firefox add-on at ToorCon that listed people on the same open Wi-Fi and let you take over their Facebook, Twitter and other sessions with one click, by copying session cookies sent over plain HTTP. It pushed big sites to move fully to HTTPS.',
          url: 'https://www.eff.org/deeplinks/2010/10/message-firesheep-baaaad-websites-implement',
        },
      ],
      tools: ['Browser DevTools (Application > Cookies)', 'Django SESSION_COOKIE_SECURE / SESSION_COOKIE_HTTPONLY / SESSION_COOKIE_SAMESITE', 'Express cookie options (secure, httpOnly, sameSite)', 'OWASP ZAP cookie checks'],
      refs: [
        { label: 'MDN: Set-Cookie header', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Set-Cookie' },
        { label: 'web.dev: SameSite cookies explained', url: 'https://web.dev/articles/samesite-cookies-explained' },
        { label: 'RFC 6265: HTTP State Management Mechanism', url: 'https://datatracker.ietf.org/doc/html/rfc6265' },
        { label: 'CWE-614 and CWE-1004 are mapped to OWASP A05:2021', url: 'https://cwe.mitre.org/data/definitions/1349.html' },
      ],
    },
    editorial: [
      'Parse once: split on ";", strip, keep the first part, then walk the attributes and keep everything whose lowercased name is not secure, httponly or samesite, noting an existing Strict. Append the three flags in a fixed order. Rebuilding instead of patching the string is what makes the result free of duplicates.',
      'One pass over the header: O(n) time and O(n) space. In a real app, set these flags in the framework\'s session settings rather than post-processing headers, and use the __Host- name prefix when the cookie should be locked to one host.',
    ],
    terms: ['xss', 'csrf', 'tls'],
  },
  {
    slug: 'cyber-security-headers',
    title: 'Grade a site by its security headers',
    domain: 'cyber',
    side: 'defence',
    kind: 'code',
    track: 'Web security',
    level: 'Easy',
    points: 100,
    minutes: 20,
    owasp: 'A05:2021 Security Misconfiguration',
    live: true,
    summary: 'Read a site\'s HTTP response headers and give it a score and letter grade, like a mini HTTP Observatory.',
    lesson: [
      'Before the college fest website goes live, the faculty coordinator asks your club for a quick security check. You cannot audit every line of code in a day, but you can look at the response headers: a handful of lines that tell the browser to insist on HTTPS, refuse inline scripts, refuse to be framed and stop guessing file types.',
      'Free scanners such as Mozilla\'s HTTP Observatory start each site at a score and take points off for each missing or weak header, then turn the score into a letter grade. A grade is crude, but it is easy to explain to a non-technical organiser and easy to track over time.',
      'You will write a small grader with fixed rules. The interesting part is reading headers the way a browser does: names are case-insensitive, and a header that is present with a useless value is no better than a missing one.',
    ],
    hood: {
      text: [
        'Strict-Transport-Security: max-age=N tells the browser to use only HTTPS for this host for N seconds, and browsers ignore it if it arrives over plain HTTP. Content-Security-Policy lists where scripts and other resources may come from; \'unsafe-inline\' re-allows inline scripts and gives up most of its XSS protection.',
        'X-Frame-Options: DENY or SAMEORIGIN stops other sites framing the page (clickjacking); the obsolete ALLOW-FROM makes modern browsers ignore the header entirely. CSP frame-ancestors is the newer, more flexible way to say the same thing. X-Content-Type-Options: nosniff makes the browser trust the declared Content-Type instead of sniffing, and blocks scripts and styles served with the wrong type.',
        'Referrer-Policy limits how much of the current URL is sent to other sites; unsafe-url sends all of it, including query strings. X-Powered-By only advertises the framework and version to attackers, so the advice is to remove it.',
      ],
    },
    task: {
      statement: [
        'grade_headers(headers) takes {name: value} and returns {"score": int, "grade": str, "issues": sorted list}.',
        'Start at 100 and subtract: hsts 20 (no max-age of at least 31536000), csp 25 (no CSP) or csp-unsafe-inline 10 (CSP contains \'unsafe-inline\'), clickjacking 20 (X-Frame-Options not DENY/SAMEORIGIN and no frame-ancestors in CSP), nosniff 5 (X-Content-Type-Options not nosniff), referrer 5 (missing or unsafe-url), x-powered-by 5 (header present).',
        'Grade: A if score >= 90, B >= 70, C >= 50, D >= 30, else F.',
      ],
      example:
        'grade_headers({"Content-Type": "text/html"})\n  -> {"score": 25, "grade": "F",\n      "issues": ["clickjacking", "csp", "hsts", "nosniff", "referrer"]}',
      rules: [
        'Header names are case-insensitive; compare values case-insensitively too.',
        'max-age may be quoted (max-age="31536000").',
        'Standard library only.',
      ],
    },
    hints: [
      'Build h = {name.lower(): value.strip() for each header} first, then every check uses h.get(...).',
      'For HSTS, a regex like max-age\\s*=\\s*"?(\\d+)"? pulls out the number. Missing header and too-short max-age are the same issue.',
      'Collect issue codes in a list, score = 100 - sum(COST[i] for i in issues), and return sorted(issues).',
    ],
    flip: {
      title: 'How attackers get around this',
      points: [
        'Headers only help in browsers. APIs called by scripts, mobile apps and curl ignore CSP and X-Frame-Options completely.',
        'A CSP that allows a broad CDN, a JSONP endpoint or \'unsafe-eval\' can still be bypassed, even though it scores well on a simple grader.',
        'HSTS only starts after the first HTTPS visit; a user\'s very first plain-http request can still be intercepted unless the domain is on the browser preload list.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Mozilla HTTP Observatory',
          year: '2016',
          text: 'Mozilla released the HTTP Observatory in 2016 to grade sites on their security headers, starting from 100 and applying penalties and bonuses. It moved to MDN in July 2024, and has run about 47 million scans of more than 6.9 million websites.',
          url: 'https://developer.mozilla.org/en-US/blog/mdn-http-observatory-launch',
        },
      ],
      tools: ['MDN HTTP Observatory', 'securityheaders.com', 'curl -I', 'helmet (Express), django-csp, Flask-Talisman'],
      refs: [
        { label: 'OWASP HTTP Headers Cheat Sheet', url: 'https://cheatsheetseries.owasp.org/cheatsheets/HTTP_Headers_Cheat_Sheet.html' },
        { label: 'MDN: Strict-Transport-Security', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Strict-Transport-Security' },
        { label: 'MDN: X-Frame-Options', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/X-Frame-Options' },
        { label: 'MDN HTTP Observatory scoring', url: 'https://developer.mozilla.org/en-US/observatory/docs/tests_and_scoring' },
      ],
    },
    editorial: [
      'Normalise the header names to lowercase once, then run each rule as an independent check that appends an issue code. Keep the penalties in one dict so the score is a single sum, and map the score to a grade with a chain of thresholds. Treating "present but weak" exactly like "missing" keeps every rule to one line.',
      'With h headers it is O(h) to build the lookup dict and O(1) per rule after that (the CSP and HSTS checks are linear in those header values). Space is O(h) for the lowercase copy.',
    ],
    terms: ['xss', 'tls', 'owasp-top-10'],
  },
] satisfies Challenge[]
