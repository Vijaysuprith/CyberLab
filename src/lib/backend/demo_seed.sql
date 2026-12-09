-- Sample community for demo mode only (runs in the browser's own database).
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-000000000001', 'vijay@demo.local', '{"display_name":"Vijay"}'),
  ('00000000-0000-4000-8000-000000000002', 'meera@demo.local', '{"display_name":"Meera"}'),
  ('00000000-0000-4000-8000-000000000003', 'rahul@demo.local', '{"display_name":"Rahul"}'),
  ('00000000-0000-4000-8000-000000000004', 'asha@demo.local', '{"display_name":"Asha"}'),
  ('00000000-0000-4000-8000-000000000005', 'kiran@demo.local', '{"display_name":"Kiran"}'),
  ('00000000-0000-4000-8000-000000000006', 'priya@demo.local', '{"display_name":"Priya"}'),
  ('00000000-0000-4000-8000-000000000007', 'sana@demo.local', '{"display_name":"Sana"}');

update public.profiles set role = 'owner', college = 'M.Tech, Bengaluru' where id = '00000000-0000-4000-8000-000000000001';
update public.profiles set role = 'super_admin', college = 'Platform team' where id = '00000000-0000-4000-8000-000000000007';
update public.profiles set role = 'admin', college = 'Community team' where id = '00000000-0000-4000-8000-000000000002';
update public.profiles set role = 'developer', college = 'Content team' where id = '00000000-0000-4000-8000-000000000003';
update public.profiles set college = 'B.Tech CSE, 3rd year' where id = '00000000-0000-4000-8000-000000000004';
update public.profiles set college = 'MCA, 1st year' where id = '00000000-0000-4000-8000-000000000005';
update public.profiles set college = 'B.E. ISE, 4th year' where id = '00000000-0000-4000-8000-000000000006';

insert into public.submissions (user_id, slug, passed, total, failed, created_at) values
  ('00000000-0000-4000-8000-000000000004', 'salted-passwords', 2, 8, '{"Same password gives different hashes","Uses at least 100,000 iterations"}', now() - interval '3 days'),
  ('00000000-0000-4000-8000-000000000004', 'salted-passwords', 8, 8, '{}', now() - interval '3 days'),
  ('00000000-0000-4000-8000-000000000005', 'salted-passwords', 5, 8, '{"Compares in constant time"}', now() - interval '2 days'),
  ('00000000-0000-4000-8000-000000000005', 'brute-force-detector', 4, 9, '{"Slow failures outside the window are not flagged","Several attackers, returned sorted"}', now() - interval '1 day'),
  ('00000000-0000-4000-8000-000000000006', 'brute-force-detector', 9, 9, '{}', now() - interval '20 hours'),
  ('00000000-0000-4000-8000-000000000006', 'sqli-login-bypass', 1, 1, '{}', now() - interval '5 hours'),
  ('00000000-0000-4000-8000-000000000004', 'fix-sql-injection', 5, 7, '{"Handles a real apostrophe in a name"}', now() - interval '2 hours');
insert into public.progress (user_id, slug, solved_at) values
  ('00000000-0000-4000-8000-000000000004', 'salted-passwords', now() - interval '3 days'),
  ('00000000-0000-4000-8000-000000000006', 'brute-force-detector', now() - interval '20 hours'),
  ('00000000-0000-4000-8000-000000000006', 'sqli-login-bypass', now() - interval '5 hours');

insert into public.reviews (user_id, slug, rating, difficulty, body, created_at) values
  ('00000000-0000-4000-8000-000000000004', 'salted-passwords', 5, 'about right', 'The diagram finally made salting click for me. The constant-time hint was a nice touch.', now() - interval '3 days'),
  ('00000000-0000-4000-8000-000000000005', 'salted-passwords', 4, 'too hard', 'Good, but I did not know hmac.compare_digest existed. Maybe mention it in the lesson.', now() - interval '2 days'),
  ('00000000-0000-4000-8000-000000000006', 'brute-force-detector', 5, 'about right', 'Sliding window with a deque is such a useful pattern. Loved the hidden test for slow attacks.', now() - interval '19 hours');

insert into public.proposals (author_id, title, body, side, track, example, status, decision_note, created_at) values
  ('00000000-0000-4000-8000-000000000004', 'Find the phishing email in an inbox export',
   'Give us 20 emails (headers + body) and ask which one is phishing and why: SPF/DKIM results, look-alike domains, urgent tone. Then write a small scorer in Python.',
   'defence', 'Detection & logs', E'Return-Path: billing@paypa1-support.com\nAuthentication-Results: spf=fail', 'open', null, now() - interval '2 days'),
  ('00000000-0000-4000-8000-000000000006', 'Crack a weak Wi-Fi handshake capture (offline)',
   'A provided WPA2 handshake file from a lab router with a weak password. Students run a small wordlist attack in Python on the capture and learn why long passphrases matter.',
   'attack', 'Networking basics', '', 'under_review', null, now() - interval '1 day'),
  ('00000000-0000-4000-8000-000000000005', 'Timeline of a ransomware infection from Windows event logs',
   'Give students exported event logs (4624, 4688, 7045) and have them rebuild the order: first login, tool dropped, service installed, encryption started.',
   'forensics', 'Forensics', E'4624 logon type 10 from 203.0.113.50 at 02:14', 'open', null, now() - interval '6 hours'),
  ('00000000-0000-4000-8000-000000000005', 'Hack my college website',
   'Can we get a challenge where we try attacks on real college sites to see if they are vulnerable?',
   'attack', 'Web security', '', 'declined',
   'We only practise on systems we own or are authorised to test. Try the lab challenges instead; they recreate the same bugs safely.', now() - interval '3 days');
insert into public.proposal_votes (proposal_id, user_id)
  select p.id, u.id from public.proposals p, (values ('00000000-0000-4000-8000-000000000005'::uuid), ('00000000-0000-4000-8000-000000000006'::uuid), ('00000000-0000-4000-8000-000000000003'::uuid)) u(id)
  where p.title like 'Find the phishing%';
insert into public.proposal_votes (proposal_id, user_id)
  select p.id, '00000000-0000-4000-8000-000000000004' from public.proposals p where p.title like 'Timeline%';
insert into public.comments (author_id, target_kind, target_id, body, created_at)
  select '00000000-0000-4000-8000-000000000006', 'proposal', p.id::text, 'Yes! Could it also cover reading Received: headers bottom to top?', now() - interval '1 day'
  from public.proposals p where p.title like 'Find the phishing%';
insert into public.comments (author_id, target_kind, target_id, body, created_at)
  select '00000000-0000-4000-8000-000000000003', 'proposal', p.id::text, 'Good one. I can build this as an Investigate challenge with a header viewer. Will pick it up after the port-scan detector.', now() - interval '20 hours'
  from public.proposals p where p.title like 'Find the phishing%';

insert into public.developer_applications (user_id, note, created_at) values
  ('00000000-0000-4000-8000-000000000006', 'I have solved every live challenge and I write Python detection scripts in my internship. I would like to build forensics labs.', now() - interval '4 hours');

insert into public.drafts (slug, title, author_id, status, content, updated_at) values
  ('port-scan-detector', 'Flag a port scan in firewall logs', '00000000-0000-4000-8000-000000000003', 'in_review',
   '{"domain": "cyber", "side": "defence", "track": "Networking basics", "level": "Medium", "minutes": 25, "kind": "code", "summary": "Read firewall deny logs and flag sources that touch 20 or more ports within 10 seconds.", "lesson": ["Before an attacker breaks into a server, they look for open doors. A port scan knocks on many ports of one machine in quick succession to see which services answer.", "On a college network the firewall logs every connection it refuses. Normal clients keep hitting the same few ports (443 for the web, 53 for DNS). A scanner touches dozens of different ports in a few seconds, which stands out once you count per source."], "hood": {"text": ["Each firewall line here has a time in seconds, the action (ALLOW or DENY), the source IP, the destination IP, the destination port and the protocol.", "A sliding window keeps, for each source, only the connections from the last 10 seconds. When a new line arrives, drop the old entries from the front of that source''s queue, then count the distinct ports left. Each line goes in and out of a queue once, so the whole log is read in linear time."]}, "task": {"statement": ["Write find_scanners(lines, ports=20, window=10). Each line looks like \"<seconds> <DENY|ALLOW> <src> <dst> <port> <proto>\".", "Return the sorted list of source IPs that hit at least `ports` different destination ports in DENY lines within any `window`-second span (a connection exactly `window` seconds older than the newest one no longer counts)."], "example": "100 DENY 203.0.113.9 10.0.0.5 1 TCP\n100 DENY 203.0.113.9 10.0.0.5 2 TCP\n... ports 3 to 25 ...\nfind_scanners(lines) -> [''203.0.113.9'']", "rules": ["Only DENY lines count", "Ignore lines that do not parse", "Repeated hits on the same port count once", "Return the IPs sorted"]}, "hints": ["Group the lines by source IP; you only ever compare a source with itself.", "Keep a queue of (time, port) per source and drop entries that fell out of the window before counting.", "After dropping old entries, count len({port for _, port in queue}) and flag the source when it reaches `ports`."], "flip": {"title": "How attackers get around this", "points": ["Scan slowly, a few ports a minute, so no window ever fills up", "Spread the scan over many source addresses", "Scan only the handful of ports they care about"]}, "industry": {"incidents": [], "tools": ["Nmap", "Zeek", "Suricata", "Snort"], "refs": [{"label": "Nmap: port scanning techniques", "url": "https://nmap.org/book/man-port-scanning-techniques.html"}, {"label": "MITRE ATT&CK T1046: Network Service Discovery", "url": "https://attack.mitre.org/techniques/T1046/"}]}, "editorial": ["Read the log once. For each DENY line, push (time, port) onto that source''s deque, pop entries from the left while they are `window` or more seconds older than the new one, then count the distinct ports left in the deque.", "Every line is pushed and popped at most once, so the run is O(n) for n lines plus the set count per line (at most the ports in one window). Memory is the number of entries inside the current windows."], "starter": "def find_scanners(lines, ports=20, window=10):\n    \"\"\"Return the sorted source IPs that hit `ports` or more different\n    destination ports within `window` seconds.\"\"\"\n    # TODO: this counts every port ever touched, with no time window\n    seen = {}\n    for line in lines:\n        parts = line.split()\n        src, dport = parts[2], parts[4]\n        seen.setdefault(src, set()).add(dport)\n    return sorted(ip for ip, p in seen.items() if len(p) >= ports)\n", "tests": "def _log(src, start, ports, step=0):\n    return [f\"{start + i * step} DENY {src} 10.0.0.5 {p} TCP\" for i, p in enumerate(ports)]\n\ndef _fast_scan():\n    lines = _log(\"203.0.113.9\", 100, range(1, 26))\n    assert find_scanners(lines) == [\"203.0.113.9\"], \"25 ports in the same second is a scan\"\n__t(\"Flags a fast scan\", _fast_scan)\n\ndef _normal():\n    lines = _log(\"192.168.1.20\", 0, [443] * 30, step=1)\n    assert find_scanners(lines) == [], \"Many hits on one port is busy traffic, not a scan\"\n__t(\"Ignores repeated hits on one port\", _normal)\n\ndef _slow():\n    lines = _log(\"198.51.100.7\", 0, range(1, 31), step=2)\n    assert find_scanners(lines) == [], \"30 ports spread over 60 seconds never reach 20 within 10 seconds\"\n__t(\"A slow scan outside the window is not flagged\", _slow)\n\ndef _allow_lines():\n    lines = [f\"5 ALLOW 203.0.113.50 10.0.0.5 {p} TCP\" for p in range(1, 40)]\n    assert find_scanners(lines) == [], \"Only DENY lines count\"\n__t(\"Only denied connections count\", _allow_lines, True)\n\ndef _two():\n    lines = _log(\"203.0.113.9\", 0, range(1, 21)) + _log(\"198.51.100.1\", 3, range(100, 125))\n    assert find_scanners(lines) == [\"198.51.100.1\", \"203.0.113.9\"], \"Return every scanner, sorted\"\n__t(\"Several scanners, sorted\", _two, True)\n\ndef _edge():\n    lines = _log(\"203.0.113.77\", 0, range(1, 20), step=0) + [\"10 DENY 203.0.113.77 10.0.0.5 999 TCP\"]\n    assert find_scanners(lines) == [], \"The 20th port arrives 10 seconds later, outside a 10-second window\"\n__t(\"The window edge is exclusive\", _edge, True)\n", "solution": "from collections import defaultdict, deque\n\n\ndef find_scanners(lines, ports=20, window=10):\n    \"\"\"Return the sorted source IPs that hit `ports` or more different\n    destination ports within `window` seconds.\"\"\"\n    recent = defaultdict(deque)  # src -> deque of (time, port), oldest first\n    flagged = set()\n    for line in lines:\n        parts = line.split()\n        if len(parts) < 5 or parts[1] != \"DENY\":\n            continue\n        try:\n            t = int(parts[0])\n            port = int(parts[4])\n        except ValueError:\n            continue\n        src = parts[2]\n        q = recent[src]\n        q.append((t, port))\n        while t - q[0][0] >= window:\n            q.popleft()\n        if len({p for _, p in q}) >= ports:\n            flagged.add(src)\n    return sorted(flagged)\n"}', now() - interval '3 hours');

-- chat
insert into public.channels (kind, key, title) values ('challenge', 'challenge:salted-passwords', 'Store passwords with salted PBKDF2');
insert into public.messages (channel_id, author_id, body, created_at)
  select c.id, m.a::uuid, m.b, now() - (m.t || ' minutes')::interval from public.channels c,
  (values ('00000000-0000-4000-8000-000000000005', 'Why does my verify_password fail the "hash made by another server" test?', '95'),
          ('00000000-0000-4000-8000-000000000004', 'Read the iterations from the stored string instead of using your ITERATIONS constant.', '90'),
          ('00000000-0000-4000-8000-000000000004', E'Here is how I split it:\n```python\nalgo, iterations, salt_hex, hash_hex = stored.split("$")\n```', '89'),
          ('00000000-0000-4000-8000-000000000005', 'Ahh that was it, thanks!', '80')) m(a, b, t)
  where c.key = 'challenge:salted-passwords';
insert into public.messages (channel_id, author_id, body, created_at)
  select c.id, m.a::uuid, m.b, now() - (m.t || ' minutes')::interval from public.channels c,
  (values ('00000000-0000-4000-8000-000000000006', 'Anyone preparing for the forensics track? Looking for a study partner this week.', '300'),
          ('00000000-0000-4000-8000-000000000003', 'Tip: the DNS exfil challenge is much easier if you group by destination first.', '240'),
          ('00000000-0000-4000-8000-000000000005', 'This site is useless, the admins are idiots', '30')) m(a, b, t)
  where c.key = 'track:general';
insert into public.reports (reporter, target_kind, target_id, reason)
  select '00000000-0000-4000-8000-000000000006', 'message', m.id::text, 'Insulting the admins'
  from public.messages m where m.body like 'This site is useless%';

insert into public.audit_log (actor, action, target, detail, created_at) values
  ('00000000-0000-4000-8000-000000000001', 'role.change', '00000000-0000-4000-8000-000000000002', '{"from":"student","to":"admin"}', now() - interval '5 days'),
  ('00000000-0000-4000-8000-000000000002', 'role.change', '00000000-0000-4000-8000-000000000003', '{"from":"student","to":"developer"}', now() - interval '4 days');

insert into public.solutions (user_id, slug, code, explanation, created_at) values
  ('00000000-0000-4000-8000-000000000006', 'brute-force-detector', E'from collections import defaultdict, deque\nfrom datetime import datetime\n\ndef detect_bruteforce(lines, threshold=5, window=60):\n    seen = defaultdict(deque)\n    flagged = set()\n    for line in lines:\n        if "Failed password" not in line or " from " not in line:\n            continue\n        try:\n            ts = datetime.strptime(line.split()[0], "%Y-%m-%dT%H:%M:%S")\n            ip = line.split(" from ")[1].split()[0]\n        except (ValueError, IndexError):\n            continue\n        q = seen[ip]\n        q.append(ts)\n        while (ts - q[0]).total_seconds() > window:\n            q.popleft()\n        if len(q) >= threshold:\n            flagged.add(ip)\n    return sorted(flagged)',
   'One deque of timestamps per IP. Drop anything older than the window, then check the length. Each line is handled once, so it stays fast on huge logs.', now() - interval '18 hours'),
  ('00000000-0000-4000-8000-000000000004', 'salted-passwords', E'salt = os.urandom(16)\ndk = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, ITERATIONS)\nreturn f"pbkdf2_sha256${ITERATIONS}${salt.hex()}${dk.hex()}"',
   'The key insight: store the salt and iteration count inside the string, so verify can rebuild the exact same hash.', now() - interval '3 days');

insert into public.proposals (author_id, title, body, side, track, domain, created_at) values
  ('00000000-0000-4000-8000-000000000004', 'Predict BMTC bus delays',
   'Give us a month of bus arrival logs (route, stop, scheduled and actual time, weather) and ask for a model that predicts the delay at the next stop. Score on mean absolute error.',
   'ml', 'Machine learning', 'data', now() - interval '5 hours');
insert into public.messages (channel_id, author_id, body, created_at)
  select c.id, '00000000-0000-4000-8000-000000000005', 'Is TF-IDF or plain word counts better for the spam challenge?', now() - interval '50 minutes'
  from public.channels c where c.key = 'track:machine-learning';

-- richer profiles (0004)
update public.profiles set tagline = 'Building SkillDeck; learning DFIR one lab a day', interests = array['digital forensics', 'blue team', 'machine learning'], github = 'Vijaysuprith' where id = '00000000-0000-4000-8000-000000000001';
update public.profiles set tagline = 'Keeps the chat friendly', interests = array['community', 'web security'] where id = '00000000-0000-4000-8000-000000000002';
update public.profiles set tagline = 'Turns your ideas into challenges', interests = array['python', 'ctf', 'dsa'] where id = '00000000-0000-4000-8000-000000000003';
update public.profiles set tagline = 'Aspiring SOC analyst', interests = array['soc', 'log analysis', 'linux'] where id = '00000000-0000-4000-8000-000000000004';
update public.profiles set tagline = 'Data nerd, cricket stats on weekends', interests = array['pandas', 'statistics', 'cricket'] where id = '00000000-0000-4000-8000-000000000005';
update public.profiles set tagline = 'Practising for SDE interviews', interests = array['dsa', 'graphs', 'system design'] where id = '00000000-0000-4000-8000-000000000006';

-- owner dashboard (0007): sign-ups spread over the last weeks, interest in plans and new features
update public.profiles set created_at = now() - interval '60 days' where id in ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000007');
update public.profiles set created_at = now() - interval '40 days' where id in ('00000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000003');
update public.profiles set created_at = now() - interval '20 days' where id = '00000000-0000-4000-8000-000000000004';
update public.profiles set created_at = now() - interval '9 days' where id = '00000000-0000-4000-8000-000000000005';
update public.profiles set created_at = now() - interval '2 days' where id = '00000000-0000-4000-8000-000000000006';
insert into public.plan_interest (user_id, plan, note) values
  ('00000000-0000-4000-8000-000000000006', 'pro', 'Timed mock rounds before placement season'),
  ('00000000-0000-4000-8000-000000000004', 'campus', '');
insert into public.feature_interest (user_id, feature, role_pick, note) values
  ('00000000-0000-4000-8000-000000000004', 'industry_projects', 'soc-analyst', 'I can solve log puzzles but have never seen a real SIEM pipeline'),
  ('00000000-0000-4000-8000-000000000006', 'industry_projects', 'backend-developer', 'Want to see where graphs and heaps actually run in a product'),
  ('00000000-0000-4000-8000-000000000005', 'industry_projects', 'data-analyst', ''),
  ('00000000-0000-4000-8000-000000000005', 'team_up', null, 'Looking for people to build a cricket stats app'),
  ('00000000-0000-4000-8000-000000000006', 'team_up', null, '');
insert into public.audit_log (actor, action, target, detail, created_at) values
  ('00000000-0000-4000-8000-000000000001', 'role.change', '00000000-0000-4000-8000-000000000007', '{"from":"student","to":"super_admin"}', now() - interval '6 days'),
  ('00000000-0000-4000-8000-000000000007', 'setting.change', 'announcement', '{"value":"Welcome to SkillDeck!"}', now() - interval '1 day');
update public.profiles set tagline = 'Keeps the platform running', interests = array['cloud security', 'linux'] where id = '00000000-0000-4000-8000-000000000007';
