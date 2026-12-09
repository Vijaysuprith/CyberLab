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
   '{"summary":"Read firewall deny logs and flag sources that touch 20 or more ports within 10 seconds.","side":"defence","track":"Networking basics"}', now() - interval '3 hours');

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
