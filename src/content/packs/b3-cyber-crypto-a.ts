import type { Challenge } from '../challenges'

// Batch 3, Crypto & auth (part A): TOTP, HMAC webhooks, toy RSA, Diffie-Hellman, ECB detection, PKCS#7 (code in ../<slug>/*.py).
export default [
  {
    slug: 'cyber-totp',
    title: 'Generate one-time codes like an authenticator app (TOTP)',
    domain: 'cyber',
    side: 'defence',
    kind: 'code',
    track: 'Crypto & auth',
    level: 'Medium',
    points: 200,
    minutes: 35,
    attack: { label: 'T1111 Multi-Factor Authentication Interception', url: 'https://attack.mitre.org/techniques/T1111/' },
    owasp: 'A07:2021 Identification and Authentication Failures',
    live: true,
    summary: 'Write the six-digit codes that Google Authenticator and friends show, straight from the RFCs, and a server-side check that allows for a little clock drift.',
    lesson: [
      'The coding club at Sahyadri Institute of Technology runs a small server where members deploy their hackathon projects. After someone\'s reused password leaked, the club secretary wants a second step at login: the six-digit code from an authenticator app on your phone.',
      'The clever part is that the phone and the server never talk to each other. When you scan the QR code, both sides save the same secret key. After that, each side mixes the secret with the current time, cut into 30-second steps, and gets the same six digits. A stolen password alone is no longer enough, because the attacker also needs a code that changes every 30 seconds.',
      'This is TOTP, the Time-based One-Time Password. It is built on HOTP, which uses a counter instead of the time. Both are short, exact recipes written down in RFCs, so you can check your code against the official test values.',
    ],
    hood: {
      text: [
        'HOTP (RFC 4226) takes the secret key K and an 8-byte big-endian counter C and computes HMAC-SHA1(K, C), a 20-byte value. Dynamic truncation then picks 4 bytes from it: the low 4 bits of the last byte give an offset from 0 to 15, you read the 4 bytes starting there, and you clear the top bit so the number is never negative. That 31-bit number modulo 10^6 (or 10^8) is the code, written with leading zeros.',
        'TOTP (RFC 6238) is HOTP with C = floor((now - T0) / X). The defaults are T0 = 0 (the Unix epoch) and X = 30 seconds. RFC 6238 Appendix B gives test values for the ASCII secret "12345678901234567890", such as 94287082 at time 59 and 07081804 at time 1111111109.',
        'Phones and servers disagree about the time by a few seconds, so servers usually accept the code for the step before and after as well. RFC 6238 suggests allowing at most one step of drift for network delay, and checking codes with a constant-time comparison.',
      ],
    },
    task: {
      statement: [
        'Write hotp(key, counter, digits=6) and totp(key, now, step=30, digits=6). key is bytes and now is Unix time in seconds. Both return the code as a string with leading zeros.',
        'Write verify_totp(key, code, now, window=1, step=30, digits=6). It returns True if code matches the current step or any step up to window steps before or after. A code of the wrong length or with non-digits returns False.',
      ],
      example:
        'seed = b"12345678901234567890"\nhotp(seed, 0)                       ->  "755224"\ntotp(seed, 59, digits=8)            ->  "94287082"\ntotp(seed, 1111111109, digits=8)    ->  "07081804"\ntotp(seed, 1111111109)              ->  "081804"',
      rules: [
        'Use HMAC-SHA1 and the dynamic truncation from RFC 4226, section 5.3.',
        'Pack the counter as 8 bytes, big-endian (struct.pack(">Q", counter)).',
        'Compare codes with hmac.compare_digest, not ==.',
        'Never raise on a bad code: return False. Standard library only.',
      ],
    },
    hints: [
      'The starter gets the maths right. Look at what happens when the number is smaller than 100000.',
      'str(n).zfill(digits) keeps leading zeros. For verify_totp, work out the current counter with int(now) // step and loop from counter - window to counter + window.',
      'In verify_totp: first return False unless code is a str of exactly digits characters and code.isdigit(). Then for each counter c in range(current - window, current + window + 1), if hmac.compare_digest(hotp(key, c, digits), code), the code is good.',
    ],
    flip: {
      title: 'How attackers get around this',
      points: [
        'Real-time phishing: a fake login page asks for the password and the current code, then replays both to the real site within the same 30 seconds. Tools like Evilginx automate this, which is why phishing-resistant keys (FIDO2, passkeys) are stronger than codes.',
        'Stealing the secret instead of the code: a leaked QR code, a database dump of TOTP seeds or a synced backup gives the attacker every future code.',
        'Guessing: a six-digit code has a million values, so a server with no rate limit and a wide window can be brute-forced. Limit attempts and refuse a code that has already been used.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Retool and synced authenticator codes',
          year: '2023',
          text: 'On 27 August 2023 an attacker phished a Retool employee by SMS, then phoned them using a deepfaked voice to get an extra MFA code. Retool said the employee\'s one-time codes were synced to their Google account by Google Authenticator\'s cloud sync, so taking over that account handed the attacker the codes too. 27 cloud customers were affected.',
          url: 'https://www.bleepingcomputer.com/news/security/retool-blames-breach-on-google-authenticator-mfa-cloud-sync-feature/',
        },
      ],
      tools: ['Google Authenticator, Microsoft Authenticator, Aegis (TOTP apps)', 'pyotp and oathtool (TOTP libraries and CLI)', 'Okta, Keycloak and other identity providers', 'FIDO2 security keys and passkeys (phishing-resistant MFA)'],
      refs: [
        { label: 'RFC 6238: TOTP, Time-Based One-Time Password Algorithm', url: 'https://datatracker.ietf.org/doc/html/rfc6238' },
        { label: 'RFC 4226: HOTP, HMAC-Based One-Time Password Algorithm', url: 'https://datatracker.ietf.org/doc/html/rfc4226' },
        { label: 'Retool: When MFA isn\'t actually MFA', url: 'https://retool.com/blog/mfa-isnt-mfa' },
        { label: 'OWASP Multifactor Authentication Cheat Sheet', url: 'https://cheatsheetseries.owasp.org/cheatsheets/Multifactor_Authentication_Cheat_Sheet.html' },
      ],
    },
    editorial: [
      'hotp is four lines: HMAC-SHA1 over the packed counter, take offset = mac[-1] & 0x0F, read 4 bytes from there as a big-endian int, mask with 0x7FFFFFFF, then format code % 10**digits with zfill. totp just feeds int(now) // step into hotp. verify_totp validates the input, then tries each step in the window with hmac.compare_digest.',
      'Each code costs one HMAC, so hotp is O(1) and verify_totp is O(window). Checking every step in the window (instead of returning at the first match) keeps the time the same whichever step matched. A production server would also remember the last step used per user, so the same code cannot be used twice.',
    ],
    terms: ['mfa', 'hashing', 'brute-force'],
  },
  {
    slug: 'cyber-hmac-webhook',
    title: 'Verify webhook signatures with HMAC',
    domain: 'cyber',
    side: 'defence',
    kind: 'code',
    track: 'Crypto & auth',
    level: 'Medium',
    points: 200,
    minutes: 30,
    owasp: 'A08:2021 Software and Data Integrity Failures',
    live: true,
    summary: 'The canteen app marks orders as paid when a payment webhook arrives. Check the HMAC signature properly, in constant time, and refuse old requests that are being replayed.',
    lesson: [
      'ChaiByte, a small start-up in Kochi, runs the ordering app for three college canteens. When a student pays, the payment company sends a webhook: an HTTP POST to ChaiByte\'s server saying "order MESS-4471 is paid". The server then tells the kitchen to start cooking.',
      'The webhook URL is not secret. Anyone who finds it can send their own POST saying every order is paid. So the payment company signs each request. Both sides share a secret key, and the sender puts HMAC(secret, body) in a header. The server recomputes it over the exact bytes it received and only trusts the request if the two match.',
      'Two details catch people out. Comparing with == can leak, through timing, how many characters of a guess were right. And a valid request captured once can be sent again later, so good schemes sign a timestamp too and refuse anything too old. You will handle both.',
    ],
    hood: {
      text: [
        'HMAC (RFC 2104) turns a hash such as SHA-256 into a keyed checksum: HMAC(K, m) = H((K xor opad) || H((K xor ipad) || m)). Without the key you cannot produce a valid tag for a changed message, and the nested design avoids the length-extension problem of a plain sha256(secret + body).',
        'GitHub sends the header X-Hub-Signature-256 with the value "sha256=" followed by the lowercase hex HMAC-SHA256 of the raw body. Its docs give a test case: secret "It\'s a Secret to Everybody", body "Hello, World!", signature 757107ea0eb2509fc211221cce984b8a37570b6d7586c22c46f4379c8b043e17. Stripe instead sends a Stripe-Signature header like t=1796000000,v1=<hex>, where the signed text is the timestamp, a dot and the raw body, and its libraries refuse timestamps more than 300 seconds old by default.',
        'A plain == stops at the first different character, so a request with a better guess takes slightly longer to reject. hmac.compare_digest always looks at every byte, so the time does not depend on where the first difference is.',
      ],
    },
    task: {
      statement: [
        'Write verify_github(secret, body, header): True only if header is exactly "sha256=" plus the HMAC-SHA256 hex digest of body. A missing (None) or malformed header returns False.',
        'Write verify_timestamped(secret, body, header, now, tolerance=300). header looks like "t=<unix>,v1=<hex>" and may hold several v1 parts. The signed text is f"{t}.".encode() + body. Return True if any v1 matches and abs(now - t) <= tolerance.',
      ],
      example:
        'verify_github(b"It\'s a Secret to Everybody", b"Hello, World!",\n    "sha256=757107ea0eb2509fc211221cce984b8a37570b6d7586c22c46f4379c8b043e17")  ->  True\nverify_github(same secret, b"Hello, World?", same header)                    ->  False\nverify_timestamped(key, body, "t=1796000000,v1=<good hex>", now=1796000301)  ->  False  (301 s old)',
      rules: [
        'secret and body are bytes. Sign the raw body exactly as received: do not parse or re-encode it.',
        'Compare with hmac.compare_digest.',
        'Never raise on a bad header: return False.',
        'Standard library only.',
      ],
    },
    hints: [
      'The starter checks whether the digest appears anywhere in the header. Is that the same as the header being correct?',
      'Build the full expected header with sign_body and compare it to the header you got with hmac.compare_digest. For the timestamped one, split on commas, then each part on the first "=".',
      'verify_timestamped: collect t and a list of v1 values; return False if t is missing, not all digits, or no v1 exists; return False if abs(now - int(t)) > tolerance; then compute hmac.new(secret, t.encode() + b"." + body, hashlib.sha256).hexdigest() and accept if any v1 matches with compare_digest.',
    ],
    flip: {
      title: 'How attackers get around this',
      points: [
        'Finding the secret: webhook secrets end up in public Git repositories, CI logs and front-end code. Keep them in a secrets manager and rotate them.',
        'Changing what is signed: if the server verifies one copy of the body and then parses a different one (re-encoded JSON, a second field with the same name), the attacker controls the unsigned part.',
        'Replaying a real request: without a timestamp and a short tolerance, a captured "payment succeeded" message can be sent again. Defenders also store event ids and ignore duplicates.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Keyczar HMAC timing leak',
          year: '2009',
          text: 'Nate Lawson found that Google\'s Keyczar crypto library checked HMAC signatures with a comparison that stopped at the first wrong byte (== in Python, Arrays.equals in Java). The time taken leaked how many leading bytes of a forged signature were right, which can let an attacker build a valid signature byte by byte.',
          url: 'https://codahale.com/a-lesson-in-timing-attacks/',
        },
      ],
      tools: ['Python hmac.compare_digest', 'Node.js crypto.timingSafeEqual', 'Stripe and GitHub SDK helpers (constructEvent and similar)', 'Webhook relays such as Hookdeck or smee.io for testing'],
      refs: [
        { label: 'GitHub Docs: Validating webhook deliveries', url: 'https://docs.github.com/en/webhooks/using-webhooks/validating-webhook-deliveries' },
        { label: 'Hookdeck: How to verify Stripe webhooks', url: 'https://hookdeck.com/webhooks/stripe/verify' },
        { label: 'RFC 2104: HMAC, Keyed-Hashing for Message Authentication', url: 'https://datatracker.ietf.org/doc/html/rfc2104' },
        { label: 'Python docs: hmac.compare_digest', url: 'https://docs.python.org/3/library/hmac.html#hmac.compare_digest' },
      ],
    },
    editorial: [
      'For GitHub, refuse anything that is not a string starting with "sha256=", then compare the whole expected header "sha256=" + hexdigest with the received one using compare_digest. For the timestamped scheme, parse the parts leniently but validate strictly: a numeric t, at least one v1, and a timestamp inside the tolerance. Only then compute the HMAC over t + "." + body and accept if any v1 matches.',
      'Both checks are O(n) in the body length because HMAC reads every byte once; parsing the header is O(h). The order matters for safety more than speed: the timestamp is inside the signed text, so an attacker cannot move an old request into the window without breaking the signature.',
    ],
    terms: ['hashing', 'api', 'vulnerability'],
  },
  {
    slug: 'cyber-rsa-toy',
    title: 'Build toy RSA: keys, encrypt, decrypt',
    domain: 'cyber',
    side: 'defence',
    kind: 'code',
    track: 'Crypto & auth',
    level: 'Medium',
    points: 200,
    minutes: 30,
    owasp: 'A02:2021 Cryptographic Failures',
    live: true,
    summary: 'Build RSA from two small primes: make the key pair, encrypt a number and decrypt it again. Learn the maths behind every HTTPS padlock, with tiny numbers.',
    lesson: [
      'At Konkan Engineering College the maths club and the security club are running a joint workshop: "RSA on a whiteboard". The idea is to see how a public key can lock something that only the matching private key can open, using numbers small enough to check by hand.',
      'You pick two primes p and q and multiply them to get n. You publish n and a number e: that is the public key, and anyone can use it to encrypt. From p and q you also work out a secret number d. Turning ciphertext back into the message needs d, and finding d from n alone means factoring n, which is easy for 3233 but hopeless for a 2048-bit number.',
      'Please read this part twice. What you build here is textbook RSA with tiny numbers, for learning only. Real systems never write RSA by hand: they use a vetted library, keys of 2048 bits or more, and padding such as OAEP, because textbook RSA leaks information and can be tampered with.',
    ],
    hood: {
      text: [
        'Key generation: n = p * q and phi = (p - 1)(q - 1). Choose e with gcd(e, phi) = 1 (65537 is the usual choice) and compute d = e^-1 mod phi, the number with e * d = 1 mod phi. In Python 3.8+ that is pow(e, -1, phi). Encryption is c = m^e mod n and decryption is m = c^d mod n, which works because of Euler\'s theorem.',
        'The classic worked example uses p = 61, q = 53, so n = 3233 and phi = 3120. With e = 17 you get d = 2753, and encrypting m = 65 gives c = 2790. Python\'s three-argument pow(m, e, n) uses square-and-multiply, so it stays fast even for 2048-bit numbers, while m ** e would never finish.',
        'PKCS #1 (RFC 8017) is the standard for real RSA. It adds random OAEP padding before encryption so the same message never gives the same ciphertext, and it uses the Chinese Remainder Theorem to speed up decryption. Many real attacks on RSA hit the key generation, not the maths.',
      ],
    },
    task: {
      statement: [
        'Write make_keys(p, q, e=65537) returning ((n, e), (n, d)), with phi = (p - 1)(q - 1) and d the inverse of e mod phi. Raise ValueError if p or q is not prime, if p == q, or if e is not between 1 and phi or shares a factor with phi.',
        'Write encrypt(m, public) and decrypt(c, private). Both raise ValueError if the number is not between 0 and n - 1.',
      ],
      example:
        'pub, priv = make_keys(61, 53, 17)\npub                ->  (3233, 17)\npriv               ->  (3233, 2753)\nencrypt(65, pub)   ->  2790\ndecrypt(2790, priv) ->  65',
      rules: [
        'Use pow with three arguments; never m ** e.',
        'is_prime is provided and correct for toy-sized numbers.',
        'Standard library only; no crypto packages.',
      ],
    },
    hints: [
      'Check the starter\'s phi against the formula in the docstring with p = 61, q = 53.',
      'phi = (p - 1) * (q - 1), and pow(e, -1, phi) gives d. Do the checks first: two different primes, then 1 < e < phi and math.gcd(e, phi) == 1.',
      'encrypt: if not 0 <= m < n: raise ValueError; return pow(m, e, n). decrypt is the same shape with c and d.',
    ],
    flip: {
      title: 'How attackers get around this',
      points: [
        'Weak key generation: primes that are too small, too close together, shared between keys or built with a predictable pattern let attackers factor n (ROCA, 2017, is one example).',
        'Textbook RSA is deterministic and malleable: the same message always gives the same ciphertext, and multiplying ciphertexts multiplies messages. OAEP padding stops both.',
        'Padding oracles: if a server reveals whether decrypted padding was valid, Bleichenbacher\'s 1998 attack on PKCS #1 v1.5 can decrypt messages over many queries.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'ROCA (CVE-2017-15361)',
          year: '2017',
          text: 'Researchers at Masaryk University found that an RSA library in Infineon chips built primes with a special structure, so a public key alone was enough to factor it. They reported about 760,000 confirmed vulnerable keys in smart cards, security tokens and TPMs, and estimated a 1024-bit key could be factored in about 97 CPU-days. It was made public on 16 October 2017.',
          url: 'https://crocs.fi.muni.cz/public/papers/rsa_ccs17',
        },
      ],
      tools: ['Python cryptography package (RSA with OAEP)', 'OpenSSL (openssl genpkey -algorithm RSA)', 'RsaCtfTool (for practising attacks on weak CTF keys)', 'ROCA detection tool from the CRoCS team'],
      refs: [
        { label: 'RFC 8017: PKCS #1 v2.2, RSA Cryptography Specifications', url: 'https://datatracker.ietf.org/doc/html/rfc8017' },
        { label: 'CRoCS: ROCA, vulnerable RSA generation (CVE-2017-15361)', url: 'https://crocs.fi.muni.cz/public/papers/rsa_ccs17' },
        { label: 'OWASP Top 10 2021: A02 Cryptographic Failures', url: 'https://owasp.org/Top10/2021/A02_2021-Cryptographic_Failures/' },
      ],
    },
    editorial: [
      'Validate first, then compute: two different primes, then phi = (p - 1)(q - 1), then 1 < e < phi with gcd(e, phi) = 1, then d = pow(e, -1, phi). encrypt and decrypt are one range check and one modular exponentiation each.',
      'is_prime by trial division is O(sqrt(p)), fine for toy primes but useless for real ones (libraries use Miller-Rabin). Modular inverse is O(log phi) with the extended Euclidean algorithm, and pow(m, e, n) is O(log e) multiplications of numbers the size of n.',
    ],
    terms: ['asymmetric-encryption', 'encryption', 'tls'],
  },
  {
    slug: 'cyber-diffie-hellman',
    title: 'Agree on a key with Diffie-Hellman',
    domain: 'cyber',
    side: 'defence',
    kind: 'code',
    track: 'Crypto & auth',
    level: 'Easy',
    points: 100,
    minutes: 20,
    attack: { label: 'T1557 Adversary-in-the-Middle', url: 'https://attack.mitre.org/techniques/T1557/' },
    owasp: 'A02:2021 Cryptographic Failures',
    live: true,
    summary: 'Two laptops agree on a shared secret while everyone on the hostel Wi-Fi watches. Compute the public keys and the shared secret, reject sneaky public keys, and turn the result into a 256-bit key.',
    lesson: [
      'Meera and Kabir are building a chat app for their hostel at Narmada Hall. Messages go over the shared Wi-Fi, where anyone can capture packets. They want to encrypt, but they have never met to swap a password. How can two people agree on a secret while everyone listens?',
      'Diffie-Hellman answers this. Both agree in public on a big prime p and a number g. Meera picks a secret a and sends g^a mod p. Kabir picks a secret b and sends g^b mod p. Each side raises the other\'s number to their own secret and both get g^(ab) mod p. An eavesdropper sees g^a and g^b but cannot easily find a or b, so cannot get the secret.',
      'Here you use small numbers so you can follow the maths. Real systems use vetted libraries and large standard groups (2048-bit or more) or elliptic curves such as X25519. Plain Diffie-Hellman also does not prove who is on the other end, so in TLS the exchange is signed.',
    ],
    hood: {
      text: [
        'Security rests on the discrete logarithm problem: given g, p and g^a mod p, finding a is believed to be hard when p is large and well chosen. The standard example uses p = 23 and g = 5: secrets 6 and 15 give public keys 8 and 19, and both sides compute the shared secret 2.',
        'A public key of 0, 1 or p - 1 is a trap. 1 raised to any power is 1, and p - 1 raised to any power is 1 or p - 1, so a man in the middle who swaps in such a value forces a secret they can guess. Checking 1 < B < p - 1 is the minimum. RFC 2785 describes fuller checks against these small-subgroup attacks.',
        'The shared number is not used as a key directly. It is written as a fixed-length byte string and fed into a key derivation function. In TLS 1.3 that is HKDF; here a single SHA-256 is enough to show the idea. Standard groups are listed in RFC 3526 and RFC 7919.',
      ],
    },
    task: {
      statement: [
        'Write public_key(g, p, private) returning g^private mod p, and shared_secret(their_public, private, p) returning their_public^private mod p.',
        'shared_secret raises ValueError unless their_public is an int with 1 < their_public < p - 1. Write derive_key(shared, p): the SHA-256 hex digest of shared as big-endian bytes, (p.bit_length() + 7) // 8 bytes long.',
      ],
      example:
        'public_key(5, 23, 6)      ->  8\npublic_key(5, 23, 15)     ->  19\nshared_secret(19, 6, 23)  ->  2\nshared_secret(8, 15, 23)  ->  2\nshared_secret(1, 6, 23)   ->  ValueError',
      rules: [
        'Use pow(x, y, p), never x ** y.',
        'The bytes for derive_key are always the same length for the same p (pad with zero bytes in front).',
        'Standard library only.',
      ],
    },
    hints: [
      'The maths in the starter is fine. What does it do with a public key of 1?',
      'Add a range check before the pow in shared_secret. For derive_key, int.to_bytes(length, "big") gives fixed-length bytes.',
      'shared_secret: if not isinstance(their_public, int) or not 1 < their_public < p - 1: raise ValueError. derive_key: hashlib.sha256(shared.to_bytes((p.bit_length() + 7) // 8, "big")).hexdigest().',
    ],
    flip: {
      title: 'How attackers get around this',
      points: [
        'Man in the middle: unauthenticated Diffie-Hellman lets an attacker run one exchange with each side and read everything. TLS signs the exchange with the server\'s certificate to stop this.',
        'Weak or shared groups: a small prime, or one prime used by millions of servers, makes precomputation worthwhile. Logjam (2015) downgraded TLS to 512-bit export groups.',
        'Bad public keys: values like 0, 1 or p - 1, or elements of a small subgroup, force a guessable secret if the receiver does not check them.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Logjam',
          year: '2015',
          text: 'Researchers showed that a man in the middle could downgrade TLS connections to 512-bit "export-grade" Diffie-Hellman and then break it. Their first scans found 8.4% of the top one million HTTPS domains vulnerable. They also estimated that a nation-state could break the most common 1024-bit primes. The results were made public on 20 May 2015.',
          url: 'https://weakdh.org/',
        },
      ],
      tools: ['OpenSSL (openssl dhparam, X25519)', 'Python cryptography package (X25519, ffdhe groups)', 'testssl.sh and SSL Labs (check a server\'s DH groups)', 'Wireshark (watch a TLS key exchange)'],
      refs: [
        { label: 'weakdh.org: Weak Diffie-Hellman and the Logjam attack', url: 'https://weakdh.org/' },
        { label: 'RFC 7919: Negotiated Finite Field Diffie-Hellman Ephemeral Parameters for TLS', url: 'https://datatracker.ietf.org/doc/html/rfc7919' },
        { label: 'RFC 2785: Methods for Avoiding the Small-Subgroup Attacks on Diffie-Hellman', url: 'https://datatracker.ietf.org/doc/html/rfc2785' },
        { label: 'Cloudflare: Logjam, the latest TLS vulnerability explained', url: 'https://blog.cloudflare.com/logjam-the-latest-tls-vulnerability-explained/' },
      ],
    },
    editorial: [
      'public_key and shared_secret are one pow each; the only real work is the range check on the other side\'s public key before using it. derive_key fixes the length of the byte string so both sides hash exactly the same bytes, even when the secret happens to be small.',
      'pow(g, a, p) takes O(log a) multiplications, so even 2048-bit numbers are quick. The check and the hash are O(size of p). Security comes from the size and quality of p, not from the code, which is why real systems use the standard groups or X25519.',
    ],
    terms: ['diffie-hellman', 'tls', 'asymmetric-encryption'],
  },
  {
    slug: 'cyber-ecb-detect',
    title: 'Detect ECB mode from repeated blocks',
    domain: 'cyber',
    side: 'attack',
    kind: 'code',
    track: 'Crypto & auth',
    level: 'Medium',
    points: 200,
    minutes: 25,
    owasp: 'A02:2021 Cryptographic Failures',
    live: true,
    summary: 'A pile of encrypted records leaked from the placement portal. One of them was encrypted in ECB mode. Find it by counting repeated 16-byte blocks.',
    lesson: [
      'During a capture-the-flag night at Deccan Valley University, the organisers hand out a file of hex strings said to be encrypted records from a fake placement portal. All but one were encrypted properly. One was encrypted with AES in ECB mode, and your job is to find it without knowing any key.',
      'Block ciphers such as AES work on 16 bytes at a time. In ECB (Electronic Codebook) mode each block is encrypted on its own with the same key, so two identical plaintext blocks always give two identical ciphertext blocks. Patterns in the data survive encryption. The famous "ECB penguin" picture shows this: encrypt a bitmap of Tux in ECB and you can still see the penguin.',
      'Good modes such as CBC, CTR or GCM mix in an IV or counter, so repeated plaintext looks random. That gives a simple test: split each ciphertext into 16-byte blocks and count copies. Random-looking data almost never repeats a 16-byte block, so the ciphertext with repeats is your ECB suspect.',
    ],
    hood: {
      text: [
        'NIST SP 800-38A defines ECB as C_i = E_K(P_i) for each block i. There is no chaining and no IV, so the same P always gives the same C under one key. CBC instead encrypts P_i xor C_(i-1), starting from a random IV, and CTR encrypts a counter and xors the result into the data.',
        'For random 16-byte blocks, the chance that two of k blocks collide is about k^2 / 2^129, which is effectively zero for any file you will see. So even a single repeated block is strong evidence of ECB, or of the same key and IV being reused.',
        'In hex each byte is 2 characters, so a 16-byte block is 32 hex characters. Counting copies is len(blocks) - len(set(blocks)).',
      ],
    },
    task: {
      statement: [
        'Write count_repeats(hex_ct, block=16): split the hex ciphertext into block-byte pieces and return how many are copies of an earlier piece. Raise ValueError if it is not valid hex or not a whole number of blocks. Upper and lower case hex are the same.',
        'Write find_ecb(ciphertexts, block=16): return the index of the ciphertext with the most copies, the lowest index on a tie, or -1 if none has any copies.',
      ],
      example:
        'A, B, C = "a1" * 16, "b2" * 16, "c3" * 16    # three different 16-byte blocks in hex\ncount_repeats(A + B + A + C + A)             ->  2\nfind_ecb([A + B + C, A + B + A + C + A, A + A + B])  ->  1',
      rules: [
        'A block is block * 2 hex characters.',
        'Copies count anywhere in the ciphertext, not only side by side.',
        'No real AES is needed; standard library only.',
      ],
    },
    hints: [
      'In ECB the repeated blocks can be far apart. Does the starter notice blocks A B A?',
      'Lowercase the text, slice it into pieces of block * 2 characters, and compare the number of pieces with the number of distinct pieces.',
      'count_repeats returns len(bs) - len(set(bs)). find_ecb keeps best = -1 and best_score = 0 and replaces them only when a score is strictly bigger, which gives -1 for no repeats and the lowest index on ties.',
    ],
    flip: {
      title: 'How defenders stop this',
      points: [
        'Never use ECB for data. Use an authenticated mode such as AES-GCM or ChaCha20-Poly1305 from a vetted library, which picks safe defaults.',
        'Use a fresh random IV or nonce for every message. Reusing one under the same key brings back the same leaks (and worse for GCM and CTR).',
        'Do not encrypt passwords at all: store a slow salted hash such as bcrypt, scrypt or Argon2, so there is no key to steal and no pattern to read.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Adobe password leak',
          year: '2013',
          text: 'Adobe confirmed that a backup login system breached in 2013 protected passwords with Triple DES encryption instead of hashing, for more than 130 million accounts. Researcher Jeremi Gosney noted it used ECB mode with one key for every password, so identical passwords gave identical ciphertext, and the plain-text password hints made many easy to guess.',
          url: 'https://www.csoonline.com/article/540070/network-security-adobe-confirms-stolen-passwords-were-encrypted-not-hashed.html',
        },
      ],
      tools: ['CyberChef (split and compare blocks)', 'Cryptopals challenge sets (practice detecting ECB)', 'Python cryptography package (AES-GCM done right)', 'binwalk and ent (spot patterns and low entropy in files)'],
      refs: [
        { label: 'NIST SP 800-38A: Recommendation for Block Cipher Modes of Operation', url: 'https://csrc.nist.gov/pubs/sp/800/38/a/final' },
        { label: 'OWASP Top 10 2021: A02 Cryptographic Failures', url: 'https://owasp.org/Top10/2021/A02_2021-Cryptographic_Failures/' },
        { label: 'Have I Been Pwned: Adobe breach', url: 'https://haveibeenpwned.com/breach/Adobe' },
        { label: 'Schneier on Security: Cryptographic Blunders Revealed by Adobe\'s Password Leak', url: 'https://www.schneier.com/?p=5091' },
      ],
    },
    editorial: [
      'Validate and normalise the hex, slice it into fixed-width pieces, and use a set: the number of copies is total pieces minus distinct pieces. find_ecb is a single pass that keeps the best score, updating only on a strictly higher score so ties keep the earlier index and all-zero scores leave -1.',
      'For one ciphertext of n bytes this is O(n) time and space (hashing each 32-character piece once). Over m ciphertexts it is O(total bytes). The same idea scales to detecting ECB-encrypted images or database columns.',
    ],
    terms: ['encryption', 'vulnerability', 'owasp-top-10'],
  },
  {
    slug: 'cyber-pkcs7-padding',
    title: 'Add and check PKCS#7 padding',
    domain: 'cyber',
    side: 'defence',
    kind: 'code',
    track: 'Crypto & auth',
    level: 'Easy',
    points: 100,
    minutes: 20,
    owasp: 'A02:2021 Cryptographic Failures',
    live: true,
    summary: 'Block ciphers need whole blocks, so messages get padded. Write PKCS#7 pad and a strict unpad that rejects every malformed ending.',
    lesson: [
      'Arjun is writing the encrypted notes feature for StudyNest, a note-sharing app started by three final-year students in Indore. The cipher he uses works on 16-byte blocks, but a note like "mess bill 1200" is 14 bytes. Something has to fill the gap, and the receiver has to know exactly how much to remove.',
      'PKCS#7 padding is the usual answer. If n bytes are missing, add n bytes that each have the value n. Two missing bytes become 02 02, four become 04 04 04 04. If the message already fills whole blocks, add a full extra block of value 16, so the last byte always tells you how much padding there is.',
      'Removing padding sounds trivial, but sloppy unpadding is a famous source of bugs. If a server tells an attacker, even indirectly, whether the padding was valid, that single yes or no can be enough to decrypt the whole message. So unpad must check every padding byte, and real systems use authenticated encryption so tampered data is rejected before padding is even looked at.',
    ],
    hood: {
      text: [
        'The rule comes from the Cryptographic Message Syntax (RFC 5652, section 6.3, the successor of PKCS #7): for block size k and message length lth, append k - (lth mod k) bytes, each with the value k - (lth mod k). Because the count is stored in one byte, k must be at most 255. AES always uses k = 16.',
        'A valid ending has a last byte n with 1 <= n <= k and the last n bytes all equal to n. Anything else (a 0, a value bigger than k, or mismatched bytes) means the data was corrupted or tampered with.',
        'In 2002 Serge Vaudenay showed that in CBC mode, an oracle that answers "padding valid or not" lets an attacker decrypt a block byte by byte, with about 128 guesses per byte on average. That is the padding oracle attack.',
      ],
    },
    task: {
      statement: [
        'Write pad(data, block=16) that adds PKCS#7 padding, including a full block when data is already a multiple of block. Raise ValueError if block is not between 1 and 255.',
        'Write unpad(data, block=16) that removes it. Raise ValueError if data is empty or not a multiple of block, if the last byte n is 0 or bigger than block, or if the last n bytes are not all n.',
      ],
      example:
        'pad(b"YELLOW SUBMARINE", 20)        ->  b"YELLOW SUBMARINE\\x04\\x04\\x04\\x04"\npad(b"A" * 16, 16)                 ->  b"A" * 16 + b"\\x10" * 16\nunpad(b"ICE ICE BABY\\x04\\x04\\x04\\x04")  ->  b"ICE ICE BABY"\nunpad(b"ICE ICE BABY\\x01\\x02\\x03\\x04")  ->  ValueError',
      rules: [
        'data is bytes; return bytes.',
        'unpad must never return a wrong answer for bad input: raise ValueError.',
        'Standard library only.',
      ],
    },
    hints: [
      'Try pad(b"A" * 16) in the starter, then unpad the result. What should come back?',
      'In pad, always add n = block - len(data) % block bytes; when len(data) is a multiple of block, that n is block itself. In unpad, check the length first, then the last byte, then the whole tail.',
      'unpad: n = data[-1]; if not 1 <= n <= block: raise ValueError; if data[-n:] != bytes([n]) * n: raise ValueError; return data[:-n].',
    ],
    flip: {
      title: 'How attackers get around this',
      points: [
        'Padding oracles: different error messages, status codes or even response times for "bad padding" and "bad data" let an attacker decrypt CBC ciphertext without the key.',
        'Lenient unpadding: code that trusts the last byte without checking the rest can be fed crafted endings that strip real data or cause crashes.',
        'Downgrades to old protocols: POODLE (2014) used the loose padding rules of SSL 3.0 in CBC mode as an oracle. The fix was to turn SSL 3.0 off.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'ASP.NET padding oracle (CVE-2010-3332)',
          year: '2010',
          text: 'A padding oracle in ASP.NET let attackers decrypt and tamper with data the server had encrypted and read files from the application, including web.config. Microsoft published Security Advisory 2416728 on 17 September 2010 and an out-of-band fix, MS10-070, on 28 September.',
          url: 'https://isc.sans.edu/diary/9625',
        },
      ],
      tools: ['PadBuster (padding oracle testing)', 'Python cryptography package (padding.PKCS7, AES-GCM)', 'Burp Suite (spot different errors for bad padding)', 'Cryptopals challenge sets (PKCS#7 and CBC padding oracle)'],
      refs: [
        { label: 'Vaudenay (Eurocrypt 2002): Security Flaws Induced by CBC Padding', url: 'https://iacr.org/archive/eurocrypt2002/23320530/cbc02_e02d.pdf' },
        { label: 'Microsoft Security Advisory 2416728: Vulnerability in ASP.NET', url: 'https://learn.microsoft.com/en-us/security-updates/SecurityAdvisories/2010/2416728' },
        { label: 'RFC 5652: Cryptographic Message Syntax (section 6.3, padding)', url: 'https://datatracker.ietf.org/doc/html/rfc5652#section-6.3' },
      ],
    },
    editorial: [
      'pad computes n = block - len(data) % block, which is between 1 and block, and appends bytes([n]) * n. unpad checks the length, reads n from the last byte, checks 1 <= n <= block, compares the whole tail with bytes([n]) * n, and only then slices it off.',
      'Both are O(len(data)) because of the copy, and the checks themselves are O(block). In real code a strict unpad is necessary but not enough: verify a MAC first (encrypt-then-MAC) or use AES-GCM, so the server never reveals anything about padding on tampered data.',
    ],
    terms: ['encryption', 'exploit', 'cve'],
  },
] satisfies Challenge[]
