import type { Challenge } from '../challenges'

// Batch 6, Cloud Computing (part B): IAM evaluation, VPC networking, resilience patterns, cost and IaC
// (code in ../<slug>/*.py). Prices in cloud-rightsizing and cloud-storage-lifecycle are invented for practice.
export default [
  {
    slug: 'cloud-iam-policy-simulator',
    title: 'Simulate IAM: identity policies, boundaries and explicit deny',
    domain: 'cloud',
    side: 'cloud',
    kind: 'code',
    track: 'Identity & access',
    level: 'Hard',
    points: 300,
    minutes: 45,
    live: true,
    summary: 'Decide allow, explicit deny or implicit deny for a cloud API call, with wildcard actions and resources, a permissions boundary that caps what policies grant, and explicit deny that beats everything.',
    lesson: [
      'In your internship at a Pune start-up, the tech lead wants interns to create their own roles for their Lambda functions without asking her every time. But she cannot let an intern create a role with admin rights and then use it. The answer in AWS is a permissions boundary: every role an intern creates must carry a boundary policy, and nothing that role does can ever go beyond it.',
      'To trust that setup you need to know exactly how the cloud decides each request. By default everything is denied. An Allow in an identity policy (attached to the user or role) can grant access. A boundary never grants anything; it only sets the maximum, so a request needs an Allow in both. And an explicit Deny anywhere wins over every Allow. Actions and resources can use the wildcards * and ?.',
      'You will write that decision as a small simulator: given an action, a resource ARN, the identity policies and an optional boundary, return "allow", "explicit_deny" or "implicit_deny". It is the same question the IAM policy simulator answers before you ship a policy, and the same reasoning you need when a teammate says "but my policy allows it!".',
    ],
    hood: {
      text: [
        'AWS documents the boundary rule directly: identity-based policies grant permissions, permissions boundaries limit them, and the effective permissions are the intersection of both; an explicit deny in either overrides the allow. The wider evaluation logic starts from an implicit deny, lets an explicit allow override it, and lets an explicit deny override any allow. (Resource-based policies, SCPs and session policies add more layers that this challenge leaves out.)',
        'Matching is pattern matching. In the Action element the service prefix and action name are case-insensitive, so iam:ListAccessKeys equals IAM:listaccesskeys, and * matches any run of characters while ? matches exactly one. In the Resource element the same wildcards work, * can even cross the / in an S3 key, and names such as an IAM user name are case-sensitive. A safe way to match is to turn each pattern into a regular expression with every other character escaped, so the dots and brackets in an ARN stay literal.',
        'Evaluation collects the effects of every statement that matches the request, in the identity policies and separately in the boundary. Deny in either set gives explicit_deny. Otherwise you need Allow in the identity set and, if a boundary exists, Allow in the boundary set too. Note the difference between no boundary (None: no cap) and an empty boundary (a cap that allows nothing).',
      ],
    },
    task: {
      statement: [
        'Write evaluate(action, resource, identity_policies, boundary=None). identity_policies is a list of policy documents; boundary is one document or None. A document is {"Statement": [...]} where Statement may also be a single dict; a statement has "Effect" ("Allow" or "Deny"), "Action" and "Resource", each a string or a list of strings.',
        'Return "explicit_deny" if any matching statement in the identity policies or the boundary is a Deny; otherwise "allow" if an identity statement allows the request and (when there is a boundary) a boundary statement allows it too; otherwise "implicit_deny".',
      ],
      example:
        'pol = [{"Statement": [{"Effect": "Allow", "Action": "s3:*", "Resource": "*"}]}]\nboundary = {"Statement": [{"Effect": "Allow", "Action": ["s3:GetObject", "s3:ListBucket"], "Resource": "*"}]}\n\nevaluate("s3:GetObject", "arn:aws:s3:::fest-posters/2026/banner.png", pol, boundary)  ->  "allow"\nevaluate("s3:PutObject", "arn:aws:s3:::fest-posters/2026/banner.png", pol, boundary)  ->  "implicit_deny"\nevaluate("s3:PutObject", "arn:aws:s3:::fest-posters/2026/banner.png", pol)            ->  "allow"',
      rules: [
        '* matches any run of characters (including none and including /), ? matches exactly one character; every other character is literal.',
        'Actions match in any case; resources match case-sensitively.',
        'boundary=None means no boundary. A boundary with no statements allows nothing.',
        'Standard library only.',
      ],
    },
    hints: [
      'Write a helper that returns the set of effects of all statements matching the request in a list of documents. Normalise Statement, Action and Resource to lists first.',
      'Convert a pattern to a regex: "".join(".*" if c == "*" else "." if c == "?" else re.escape(c) for c in pattern) + r"\\Z", with re.IGNORECASE for actions only.',
      'With ident = effects(identity_policies) and bound = effects([boundary]) (or {"Allow"} when boundary is None): Deny in either -> explicit_deny; Allow in both -> allow; else implicit_deny.',
    ],
    flip: {
      title: 'How attackers get around this',
      points: [
        'Privilege escalation through role creation: if a user may create roles and pass them to a service without a boundary condition, they can make an admin role and act through it. Boundaries only help when the policy that lets people create roles also forces the boundary onto every new role.',
        'Editing the boundary itself: a user allowed to call iam:PutRolePermissionsBoundary or iam:DeleteRolePermissionsBoundary on their own role can lift the cap. Deny those actions explicitly.',
        'Wildcards that match more than intended: "Action": "iam:*" or "Resource": "arn:aws:s3:::fest*" also covers actions and buckets created later, such as fest-accounts. Attackers read policies for broad patterns like these.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'AWS introduces IAM permissions boundaries',
          year: '2018',
          text: 'On 12 July 2018 AWS announced permissions boundaries so administrators can delegate permission management to employees: people can create users and roles for their own applications, but those roles can never exceed the boundary the administrator sets.',
          url: 'https://aws.amazon.com/about-aws/whats-new/2018/07/delegate-permission-management-to-employees-by-using-IAM-permissions-boundaries',
        },
      ],
      tools: ['IAM policy simulator (console and the simulate-custom-policy / simulate-principal-policy APIs)', 'IAM Access Analyzer', 'AWS CloudTrail (to see which calls were denied)', 'Prowler'],
      refs: [
        { label: 'AWS IAM User Guide: Permissions boundaries for IAM entities', url: 'https://docs.aws.amazon.com/en_us/IAM/latest/UserGuide/access_policies_boundaries.html' },
        { label: 'AWS IAM User Guide: Policy evaluation logic', url: 'https://docs.aws.amazon.com/IAM/latest/UserGuide/AccessPolicyLanguage_EvaluationLogic.html' },
        { label: 'AWS IAM User Guide: IAM JSON policy elements, Action (case and wildcards)', url: 'https://docs.aws.amazon.com/IAM/latest/UserGuide/reference_policies_elements_action.html' },
        { label: 'AWS IAM User Guide: IAM JSON policy elements, Resource (wildcards in ARNs)', url: 'https://docs.aws.amazon.com/IAM/latest/UserGuide/reference_policies_elements_resource.html' },
      ],
    },
    editorial: [
      'Separate matching from deciding. A function that returns the set of effects of every matching statement in a list of documents does all the parsing work: normalise the shapes, match the action case-insensitively and the resource case-sensitively with a wildcard-to-regex conversion. Then the decision is three lines in a fixed order: any Deny wins, both Allows give allow, everything else is the default deny. Treating "no boundary" as a boundary that allows everything keeps that order simple.',
      'For S statements in total, each request costs O(S * L) for patterns of length L. Compiling a regex per pattern is the slow part, so cache compiled patterns (functools.lru_cache) when the same policies are evaluated many times; real simulators also index statements by service prefix so most are never looked at.',
    ],
    terms: ['least-privilege', 'zero-trust', 'regex', 'json'],
  },
  {
    slug: 'cloud-cidr-planner',
    title: 'Plan VPC subnets that never overlap',
    domain: 'cloud',
    side: 'cloud',
    kind: 'code',
    track: 'Networking & resilience',
    level: 'Medium',
    points: 200,
    minutes: 30,
    live: true,
    summary: 'Carve subnets out of a VPC range for a list of teams: size each one for its hosts plus the 5 addresses the cloud reserves, keep it between /28 and /16, and place them biggest first so none overlap.',
    lesson: [
      'The placement-cell portal is moving to the cloud and you are given one VPC, 10.20.0.0/22, about a thousand addresses. The web team wants 50 servers, the database team 20, the app team 200, and next semester someone will add more. If two subnets overlap, routing breaks; if you hand out space carelessly, the last team finds nothing left even though plenty of addresses sit unused in the gaps.',
      'A subnet is a CIDR block: an address and a prefix length. A /24 has 256 addresses, a /26 has 64. But in an AWS VPC you cannot use all of them: the first four and the last address of every subnet are reserved for the network, the VPC router, DNS and future use. So a /27 holds 27 usable hosts, not 32, and the smallest subnet AWS allows is a /28.',
      'Your job is the planner: turn each "N hosts" request into the smallest block that fits, then place the blocks so they never overlap with each other or with subnets already in use. Placing the largest blocks first, each at the lowest aligned address that is free, keeps the gaps small. Python\'s ipaddress module does the bit arithmetic for you.',
    ],
    hood: {
      text: [
        'A block of size 2^k must start at a multiple of 2^k: 10.20.1.64/27 is valid, 10.20.1.70/27 is not. ipaddress.ip_network("10.20.0.0/22").subnets(new_prefix=26) lists every aligned /26 inside the VPC in order, so "the lowest free aligned block" is the first one that does not overlap anything already taken, checked with network.overlaps(other).',
        'Sizing is a small search: the smallest prefix p between 28 and 16 with 2^(32 - p) - 5 >= hosts. 27 hosts fit a /27 (32 - 5 = 27); 28 hosts need a /26. AWS states that subnets range from /28 to /16 and that the CIDR blocks of subnets in a VPC cannot overlap.',
        'Why biggest first? Blocks of different sizes are aligned to their own size. If a /28 is placed at the start of the range, the next /24 cannot start until the next multiple of 256, and the 240 addresses in between can only be used by small blocks. Allocating in decreasing size, like a buddy allocator, means each new block starts right where the last one ended whenever nothing else is in the way.',
      ],
    },
    task: {
      statement: [
        'Write plan_subnets(vpc_cidr, requests, existing=()). requests is a list of (name, hosts_needed); existing is a list of CIDR strings already used in the VPC.',
        'Give each request the smallest subnet (from /28 up to /16) whose usable addresses, total minus 5, are at least hosts_needed. Allocate the biggest blocks first (ties in input order), each at the lowest aligned address inside the VPC that does not overlap an existing or already allocated subnet. Return {name: "a.b.c.d/p"} in the order of requests. Raise ValueError if a request has fewer than 1 host, needs more than a /16, is bigger than the VPC, or does not fit.',
      ],
      example:
        'plan_subnets("10.20.0.0/22", [("web", 50), ("db", 20), ("app", 200)])\n  ->  {"web": "10.20.1.0/26", "db": "10.20.1.64/27", "app": "10.20.0.0/24"}\n\n# app: 200 + 5 = 205 -> /24 (251 usable), web: 55 -> /26 (59), db: 25 -> /27 (27)\n# placed biggest first: app, web, db',
      rules: [
        'Usable hosts in a subnet = 2 ** (32 - prefix) - 5.',
        'Prefix lengths only from 16 to 28. IPv4 only.',
        'Use the ipaddress module; standard library only.',
      ],
    },
    hints: [
      'Write prefix_for(hosts): loop prefix from 28 down to 16 and return the first with 2 ** (32 - prefix) - 5 >= hosts.',
      'Sort (prefix, index, name) tuples: a smaller prefix number is a bigger block, and the index keeps ties in input order.',
      'For each request, loop over vpc.subnets(new_prefix=prefix) and take the first candidate where not any(cand.overlaps(t) for t in taken); the for-else is a neat place to raise ValueError.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Forgetting the reserved addresses: sizing 27 hosts with "hosts + 2" gives a /27 that holds only 27 in AWS by luck, and 28 hosts then fail at deploy time.',
        'Placing subnets in request order. A small subnet first pushes the big one to the next aligned boundary and wastes the gap, so a VPC that should fit everything runs out.',
        'Planning the VPC too tight. Containers and serverless functions can take an IP each, and AWS has written about Kubernetes clusters running out of IPv4 addresses in their VPCs; leave room to grow, and never reuse ranges you may later need to peer with.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Kubernetes clusters running out of VPC addresses',
          year: '2022',
          text: 'An AWS Containers blog post from August 2022 explains that the Amazon VPC CNI plugin gives each pod an address from the VPC by default, so large EKS clusters can exhaust the IPv4 space of their VPCs, and that small, non-overlapping ranges are hard to find. It shows private NAT gateways as one workaround and IPv6 as the long-term answer.',
          url: 'https://aws.amazon.com/blogs/containers/addressing-ipv4-address-exhaustion-in-amazon-eks-clusters-using-private-nat-gateways',
        },
      ],
      tools: ['Python ipaddress module', 'Amazon VPC IP Address Manager (IPAM)', 'Terraform cidrsubnet() function', 'ipcalc'],
      refs: [
        { label: 'Amazon VPC User Guide: Subnet CIDR blocks (sizes, 5 reserved addresses, no overlap)', url: 'https://docs.aws.amazon.com/vpc/latest/userguide/subnet-sizing.html' },
        { label: 'AWS Containers blog: Addressing IPv4 address exhaustion in Amazon EKS clusters (2022)', url: 'https://aws.amazon.com/blogs/containers/addressing-ipv4-address-exhaustion-in-amazon-eks-clusters-using-private-nat-gateways' },
        { label: 'Python docs: ipaddress module', url: 'https://docs.python.org/3/library/ipaddress.html' },
      ],
    },
    editorial: [
      'Two small steps. Sizing turns hosts into a prefix with a loop over at most 13 lengths. Placement sorts the requests by block size, then for each one walks the aligned candidates of that size from the bottom of the VPC and takes the first that overlaps nothing taken so far, including the existing subnets. Returning the dict in request order is just a final rebuild.',
      'With n requests and c candidate blocks per size, the simple version is O(n * c * n) overlap checks, fine for the few dozen subnets a VPC has. A larger planner would keep the free space as a sorted list of free blocks (or a buddy allocator with one free list per size) to find a slot in O(log c).',
    ],
    terms: ['port', 'firewall', 'big-o'],
  },
  {
    slug: 'cloud-route-table-lookup',
    title: 'Route a packet: longest prefix match in a route table',
    domain: 'cloud',
    side: 'cloud',
    kind: 'code',
    track: 'Networking & resilience',
    level: 'Medium',
    points: 200,
    minutes: 25,
    live: true,
    summary: 'Pick the route a subnet uses for a destination address: the most specific matching prefix wins, a static route beats a propagated one for the same destination, IPv4 and IPv6 never mix, and no match means no route.',
    lesson: [
      'Your college has a VPN link from the campus network to the cloud VPC, so the exam portal can reach the library database without going over the internet. After a teammate adds one more route, half the traffic to the library suddenly goes to the internet gateway instead. Nobody can explain why until someone reads the route table the way the router reads it.',
      'A route table is a list of destination CIDR blocks and targets: local for the VPC itself, an internet gateway, a peering connection, a VPN gateway. A packet usually matches several rows at once, because 0.0.0.0/0 matches everything. The router does not take the first row in the list; it takes the most specific one, the route with the longest prefix. That rule is called longest prefix match.',
      'You will write that lookup. Given a destination address and the table, return the target the packet goes to. Add the tie-break AWS uses when two routes have the same destination, keep IPv4 and IPv6 apart, and return None when nothing matches, which is what a private subnet with no default route sees for internet traffic.',
    ],
    hood: {
      text: [
        'The AWS VPC documentation says it directly: traffic uses the most specific route that matches it, known as the longest prefix match, so 10.10.2.15/32 has priority over 10.10.2.0/24. Its example table has 10.0.0.0/16 local, 172.31.0.0/16 to a peering connection and 0.0.0.0/0 to an internet gateway; traffic for 172.31.x.x goes over the peering connection because that route is more specific than the default.',
        'An address matches a route when its first prefixlen bits equal the network\'s. ipaddress.ip_address("172.31.5.9") in ipaddress.ip_network("172.31.0.0/16") does that bit check, and returns False when the versions differ. Among matching routes, compare (prefixlen, is_static) and keep the maximum. The same docs say that for overlapping routes with the same destination, static routes take priority over propagated ones.',
        'Hardware routers do not scan a list. They store routes in a trie (a binary tree on the address bits) or in special memory (TCAM) that compares all entries at once, so a lookup costs O(32) or O(128) steps however big the table. A linear scan is O(routes) per packet, which is perfect for learning and for the few dozen routes in a VPC.',
      ],
    },
    task: {
      statement: [
        'Write lookup(dest_ip, routes). routes is a list of dicts with "destination" (a CIDR string), "target", and optionally "propagated": True for routes learned from a VPN.',
        'Return the target of the matching route with the longest prefix. If several match with the same length, a static route beats a propagated one, and after that the earlier route in the list wins. Return None if no route matches.',
      ],
      example:
        'routes = [\n  {"destination": "0.0.0.0/0", "target": "igw-0fest"},\n  {"destination": "10.0.0.0/16", "target": "local"},\n  {"destination": "172.31.0.0/16", "target": "pcx-0campus"},\n  {"destination": "172.31.8.0/24", "target": "vgw-0office"},\n]\n\nlookup("10.0.3.25", routes)     ->  "local"\nlookup("172.31.5.9", routes)    ->  "pcx-0campus"\nlookup("172.31.8.200", routes)  ->  "vgw-0office"\nlookup("198.51.100.7", routes)  ->  "igw-0fest"',
      rules: [
        'IPv4 addresses only match IPv4 routes and IPv6 only IPv6 (::/0 is the IPv6 default).',
        'Ignore spaces around the address and the destinations.',
        'Standard library only (ipaddress).',
      ],
    },
    hints: [
      'Parse the address once with ipaddress.ip_address(dest_ip.strip()) and each destination with ip_network(..., strict=False).',
      'Skip a route when net.version != ip.version or ip not in net.',
      'Keep the best key (net.prefixlen, not route.get("propagated", False)) and replace it only when a new key is strictly greater, so the first route wins a full tie.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Taking the first match in list order. Route tables are not firewall rule lists; order does not matter, specificity does.',
        'Comparing destinations as strings. "10.0.0.0/8" and "10.0.0.0/16" share a prefix as text, but only the bits decide which addresses each one covers.',
        'Forgetting what happens when routes disappear. In the 4 October 2021 Facebook outage, DNS servers that lost contact with the data centres withdrew their BGP route announcements, so the rest of the internet had no route to them even though they were running.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Facebook (Meta) global outage',
          year: '2021',
          text: 'On 4 October 2021 a maintenance command meant to assess backbone capacity took down Facebook\'s backbone connections. Its DNS servers treated that as unhealthy and withdrew their BGP advertisements, so with no matching route the rest of the internet could not reach them, and engineers had to go on site to recover.',
          url: 'https://engineering.fb.com/2021/10/05/networking-traffic/outage-details/',
        },
      ],
      tools: ['AWS VPC route tables and Reachability Analyzer', 'ip route get (Linux)', 'traceroute / mtr', 'Python ipaddress module'],
      refs: [
        { label: 'Amazon VPC User Guide: How route priority works (longest prefix match)', url: 'https://docs.aws.amazon.com/en_en/vpc/latest/userguide/route-tables-priority.html' },
        { label: 'Amazon VPC User Guide: Subnet route tables', url: 'https://docs.aws.amazon.com/vpc/latest/userguide/subnet-route-tables.html' },
        { label: 'Meta Engineering: More details about the October 4 outage (2021)', url: 'https://engineering.fb.com/2021/10/05/networking-traffic/outage-details/' },
      ],
    },
    editorial: [
      'One pass over the table. Skip routes of the other IP version and routes that do not contain the address. For each remaining route build a sort key, (prefix length, is static), and keep the route with the largest key, replacing only on a strictly larger key so that list order settles any remaining tie. Return its target, or None if nothing matched.',
      'Each lookup is O(r) for r routes, with O(1) extra memory. For many lookups against one table, parse the networks once; for very large tables (internet routers hold hundreds of thousands of prefixes) use a binary trie keyed on the address bits, which makes each lookup O(address length).',
    ],
    terms: ['tree', 'big-o', 'dns'],
  },
  {
    slug: 'cloud-token-bucket',
    title: 'Rate-limit an API with a token bucket',
    domain: 'cloud',
    side: 'cloud',
    kind: 'code',
    track: 'Networking & resilience',
    level: 'Medium',
    points: 200,
    minutes: 25,
    live: true,
    summary: 'Build the token bucket behind API throttling: refill at a steady rate, cap at the burst size, refuse without taking tokens, survive a clock going backwards, and keep one bucket per client.',
    lesson: [
      'You are interning at a fintech start-up whose API checks UPI payment status for partner apps. One partner\'s buggy app polls the API in a tight loop, a few thousand calls a second, and every other partner\'s requests slow down with it. The fix is not a bigger server; it is a fair limit per client, so one bad client gets "429 Too Many Requests" while everyone else carries on.',
      'The classic limiter is the token bucket. Each client has a bucket that holds at most capacity tokens and refills at rate tokens per second. Every request takes a token; no token, no service. A client that has been quiet can send a burst up to the capacity at once, and after that it gets the steady rate. Amazon API Gateway documents exactly this: it throttles with a token bucket, rate is how fast tokens are added and burst is the bucket size.',
      'You will write the bucket and a small throttle that keeps one bucket per client. You do not need a timer thread: when a request arrives, you add the tokens that would have dripped in since the last request, then decide.',
    ],
    hood: {
      text: [
        'The bucket stores only two numbers: tokens and the time of the last update. On each call, tokens = min(capacity, tokens + (now - last) * rate). That lazy refill is O(1) and exact, and the min() is what makes the burst a real limit: after an hour of silence the bucket holds capacity tokens, not an hour\'s worth.',
        'A refused request must take nothing, or a client that retries quickly drains its own refill forever. Real clocks can also step backwards (an NTP correction), so elapsed time below zero must count as zero. Floating point needs care too: 0.1 s at 10 tokens/s may come out as 0.9999999999999998 tokens, so compare with a tiny epsilon.',
        'The same idea appears on the client side. The AWS Builders\' Library describes how the AWS SDK, since 2016, uses a token bucket to limit its own retries: retries are allowed while tokens remain and then slow to a fixed rate, so a struggling service is not flooded by retry traffic.',
      ],
    },
    task: {
      statement: [
        'Write class TokenBucket(rate, capacity, now=0.0) with allow(now, cost=1). A new bucket is full. allow refills for the time since the last call (never above capacity; a clock going backwards adds nothing), then takes cost tokens and returns True if there are enough, otherwise takes nothing and returns False.',
        'Write throttle(events, rate, burst). events is a list of (time, client_id) in time order. Each client gets its own bucket, created full at its first request. Return a list with 200 for each allowed request and 429 for each throttled one.',
      ],
      example:
        'b = TokenBucket(rate=2, capacity=5, now=0)\n[b.allow(0) for _ in range(6)]   ->  [True, True, True, True, True, False]\nb.allow(0.5), b.allow(0.5)       ->  True, False      # 0.5 s * 2/s = 1 token\n\nthrottle([(0.0, "upi-app"), (0.0, "upi-app"), (0.0, "upi-app"), (0.0, "fest-site")], rate=2, burst=2)\n  ->  [200, 200, 429, 200]',
      rules: [
        'Compare with a small tolerance (1e-9) so floating-point noise does not refuse a request that should pass.',
        'Times are seconds as floats. Standard library only.',
      ],
    },
    hints: [
      'Keep self.tokens and self.last. In allow, if now > self.last, add (now - self.last) * self.rate, cap with min(capacity, ...), and set self.last = now.',
      'Only subtract when there are enough tokens: if self.tokens + 1e-9 >= cost: self.tokens -= cost; return True.',
      'throttle needs a dict from client_id to TokenBucket; create the bucket with now set to the client\'s first request time.',
    ],
    flip: {
      title: 'How attackers get around this',
      points: [
        'Spreading requests over many identities: per-key limits do nothing against many free accounts or many API keys, so pair them with limits per IP range, per account and in total.',
        'Rotating source addresses: a limit keyed on IP alone is easy to dodge with proxies or IPv6, where one attacker can hold a huge range; key on the authenticated client where you can.',
        'Bursting exactly at the edge: a large capacity lets a client fire the whole burst in one instant every time it refills. Keep the burst no larger than the backend can really absorb.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Token buckets in the AWS SDK retry path',
          year: '2016',
          text: 'The AWS Builders\' Library article on timeouts, retries and backoff describes how AWS added a token bucket to the AWS SDK in 2016: calls may retry while tokens remain and then retry only at a fixed rate, which stops retries from multiplying load during an outage.',
          url: 'https://builder.aws.com/content/3EumjoZascWd1oZiEgL8ORlv3qE/timeouts-retries-and-backoff-with-jitter',
        },
      ],
      tools: ['Amazon API Gateway throttling (rate and burst)', 'NGINX limit_req', 'Envoy local and global rate limiting', 'Redis-based rate limiters'],
      refs: [
        { label: 'Amazon API Gateway: Throttle requests to your REST APIs (token bucket, rate and burst, 429)', url: 'https://docs.aws.amazon.com/en_en/apigateway/latest/developerguide/api-gateway-request-throttling.html' },
        { label: 'AWS Builders\' Library: Timeouts, retries and backoff with jitter', url: 'https://builder.aws.com/content/3EumjoZascWd1oZiEgL8ORlv3qE/timeouts-retries-and-backoff-with-jitter' },
      ],
    },
    editorial: [
      'Make the bucket lazy: no background refill, just two fields updated on every call. Refill with the elapsed time (ignoring negative elapsed time), cap at the capacity, then spend tokens only if there are enough. The throttle is a dictionary of buckets keyed by client, each created full at the client\'s first request, which is exactly how per-key usage plans behave.',
      'Each request is O(1) time, and memory is O(c) for c clients. Production limiters keep the same two numbers per key in a shared store such as Redis so every server sees the same bucket, and expire idle keys so the table does not grow without bound.',
    ],
    terms: ['api', 'hash-map', 'brute-force'],
  },
  {
    slug: 'cloud-retry-backoff',
    title: 'Retry with exponential backoff and jitter',
    domain: 'cloud',
    side: 'cloud',
    kind: 'code',
    track: 'Networking & resilience',
    level: 'Medium',
    points: 200,
    minutes: 25,
    live: true,
    summary: 'Write a retry helper the way cloud SDKs do: only retry errors worth retrying, wait a random time between 0 and a capped exponential (full jitter), stop after a fixed number of attempts, and never overflow.',
    lesson: [
      'On results day the university server goes down for a minute. Every student\'s browser and every college app retries at once, again after one second, again after two, all in step. When the server comes back it is hit by everyone at the same instant and falls over again. Your internship team\'s app does the same thing to a payment gateway every time it blips.',
      'Retrying is right for temporary failures: a timeout, a 503, a throttling error. Retrying a bad request (a validation error) is pointless; it will fail the same way. And how you wait matters. Exponential backoff doubles the wait each time, which reduces load, but if every client doubles from the same moment they stay synchronised. Adding randomness, called jitter, spreads them out. The AWS Architecture Blog compared approaches and recommended jittered backoff as the standard for remote clients.',
      'You will write that helper: compute the waits with full jitter, a random time between 0 and min(cap, base * 2^attempt), and wrap any operation with retries that stop after max_attempts. The randomness and the sleep are passed in, so tests are deterministic and never actually wait.',
    ],
    hood: {
      text: [
        'Full jitter, as described in the AWS Architecture Blog post "Exponential Backoff And Jitter" (2015), is sleep = random_between(0, min(cap, base * 2 ** attempt)). The cap stops waits growing forever; the random draw means two clients almost never retry at the same moment. The post found that full jitter and decorrelated jitter clearly beat plain exponential backoff in total work done by the server.',
        'Retries multiply through layers. The AWS Builders\' Library gives the example of a five-deep call stack retrying three times at each layer, which can multiply load on the database by 243 (3^5). That is why the retry decision belongs at one layer, and why only some errors are retryable.',
        'One numeric trap: base * 2 ** attempt mixes a float and an exact integer. After about 1,000 attempts 2 ** attempt is too big to convert to a float and Python raises OverflowError. The cap is reached long before that, so catch the overflow (or stop doubling once you hit the cap) and use the cap.',
      ],
    },
    task: {
      statement: [
        'Write backoff_delays(base, cap, max_attempts, rng) returning the max_attempts - 1 sleeps before each retry: retry i (from 0) sleeps rng.uniform(0, min(cap, base * 2 ** i)). Call rng.uniform exactly once per retry.',
        'Write call_with_retry(op, base, cap, max_attempts, rng, sleep, retryable=(TransientError,)). Call op() and return its result. On a retryable exception, call sleep(seconds) with the full-jitter delay and try again, up to max_attempts calls in total, then re-raise the last error. Raise any other exception at once. Raise ValueError if max_attempts < 1. TransientError is defined in the starter.',
      ],
      example:
        '# a fake rng whose uniform(a, b) returns the middle (a + b) / 2\nbackoff_delays(0.1, 0.5, 5, rng)  ->  [0.05, 0.1, 0.2, 0.25]\n# bounds: 0.1, 0.2, 0.4, then 0.8 capped at 0.5\n\nop fails twice with TransientError, then returns "ok"\ncall_with_retry(op, 0.2, 5.0, 4, rng, sleep)  ->  "ok", after sleep(0.1) and sleep(0.2)',
      rules: [
        'No sleep after the final failed attempt.',
        'Must not crash for huge max_attempts such as 1,500.',
        'Use only the rng and sleep you are given (no time.sleep, no global random). Standard library only.',
      ],
    },
    hints: [
      'A helper upper(i) = min(cap, base * 2 ** i), wrapped in try/except OverflowError that returns cap, serves both functions.',
      'In call_with_retry, loop attempt over range(max_attempts) and return op() inside try; catch only the retryable tuple.',
      'In the except block: if this was the last attempt, re-raise with a bare raise; otherwise sleep(rng.uniform(0, upper(attempt))).',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Retrying everything. A 400 Bad Request or a ValueError fails the same way every time; retrying it only adds load and hides the real bug.',
        'Backoff without jitter. Every client waits 1, 2, 4, 8 seconds from the same failure and they all arrive together again. Google\'s CRE team described apps doing this to their own backends as a "self-inflicted DDoS".',
        'Retrying at every layer. Three retries in each of five services multiply into hundreds of calls to the bottom one; retry at one layer and fail fast elsewhere.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Google CRE: how to avoid a self-inflicted DDoS',
          year: '2016',
          text: 'Google\'s Customer Reliability Engineering team described a mobile app that synced every 15 minutes and retried every 60 seconds after an error: after an outage, retries and regular syncs arrived together and clients stayed synchronised, multiplying load many times. Their advice was exponential backoff with a cap, plus jitter on both retries and regular syncs.',
          url: 'https://cloud.google.com/blog/products/gcp/how-to-avoid-a-self-inflicted-ddos-attack-cre-life-lessons?hl=en',
        },
      ],
      tools: ['AWS SDK retry modes (standard and adaptive)', 'Python tenacity and backoff libraries', 'Polly (.NET) and resilience4j Retry (Java)', 'gRPC retry policies'],
      refs: [
        { label: 'AWS Architecture Blog: Exponential Backoff And Jitter (Marc Brooker, 2015)', url: 'https://aws.amazon.com/blogs/architecture/exponential-backoff-and-jitter/' },
        { label: 'AWS Builders\' Library: Timeouts, retries and backoff with jitter', url: 'https://builder.aws.com/content/3EumjoZascWd1oZiEgL8ORlv3qE/timeouts-retries-and-backoff-with-jitter' },
        { label: 'Google Cloud blog: How to avoid a self-inflicted DDoS attack, CRE life lessons (2016)', url: 'https://cloud.google.com/blog/products/gcp/how-to-avoid-a-self-inflicted-ddos-attack-cre-life-lessons?hl=en' },
      ],
    },
    editorial: [
      'Factor out the upper bound, min(cap, base * 2 ** i) with an overflow guard, and both functions become short. backoff_delays maps it over the retry numbers through rng.uniform(0, upper). call_with_retry is a loop over attempts that returns on success, re-raises a non-retryable error immediately (by not catching it), and on a retryable one either sleeps and continues or, on the last attempt, re-raises.',
      'The helper does O(max_attempts) work and O(1) memory beyond the delay list. Injecting rng and sleep is what makes it testable: tests pass a fake rng and record the sleeps instead of waiting. Production code adds an overall deadline and a retry budget (such as a token bucket) so retries never exceed a fraction of normal traffic.',
    ],
    terms: ['api', 'big-o'],
  },
  {
    slug: 'cloud-circuit-breaker',
    title: 'Stop a failure cascade with a circuit breaker',
    domain: 'cloud',
    side: 'cloud',
    kind: 'code',
    track: 'Networking & resilience',
    level: 'Hard',
    points: 300,
    minutes: 40,
    live: true,
    summary: 'Build the closed, open and half-open state machine that stops a service from hammering a dependency that is down: count consecutive failures, fail fast while open, allow one trial after a timeout, and ignore the caller\'s own mistakes.',
    lesson: [
      'The college fest ticket site calls a payment service for every purchase. One evening the payment service hangs. Each request now waits 30 seconds for a timeout, the web servers run out of threads waiting, and soon the whole site is down, including pages that have nothing to do with payments. One slow dependency took everything with it: a cascading failure.',
      'A circuit breaker sits in front of the call. While things work it is closed and calls go through. After a run of failures it opens, and calls fail at once without touching the payment service, so your servers stay free and the struggling service gets room to recover. After a timeout the breaker goes half-open and lets one trial call through: success closes it again, failure opens it for another timeout.',
      'Martin Fowler\'s article describes this pattern, popularised by Michael Nygard\'s book Release It!. You will write it as a class with an injected clock so tests can move time instantly, plus one practical detail: errors that are the caller\'s fault, like an invalid amount, must not trip the breaker.',
    ],
    hood: {
      text: [
        'The state is small: a state name, a count of consecutive failures and the time the circuit opened. "Half-open" does not need its own timer; it is simply "open, and reset_timeout has passed", so a state property can compute it from the clock. Fowler\'s description: after the timeout the breaker is ready for a real trial call; if it succeeds the breaker resets, otherwise the timeout restarts.',
        'Counting consecutive failures (reset to zero on any success) keeps a busy, mostly healthy service from tripping because of rare scattered errors. Libraries such as resilience4j use a sliding window and a failure-rate threshold instead, which is the same idea with smoothing.',
        'Exceptions need sorting. A timeout or connection error says the dependency is unhealthy. A ValueError from bad input says nothing about it and must pass through without changing the count. In Python, except self.excluded: raise before except Exception: does that, and except () with an empty tuple simply catches nothing.',
      ],
    },
    task: {
      statement: [
        'Write class CircuitBreaker(failure_threshold, reset_timeout, clock, excluded=()) with a state property ("closed", "open" or "half_open") and call(fn, *args, **kwargs). clock() returns the time in seconds. CircuitOpenError is defined in the starter.',
        'Closed: call fn; success resets the failure count; a failure adds one and opens the circuit at the threshold; re-raise the error. Open: raise CircuitOpenError without calling fn. Half-open (open and reset_timeout has passed): call fn once; success closes the circuit with the count at 0; failure opens it again from now. Exceptions in excluded are re-raised and change nothing.',
      ],
      example:
        'cb = CircuitBreaker(3, 30, clock)          # clock() starts at 1000\n3 calls raise ConnectionError             ->  cb.state == "open"\ncb.call(pay)                              ->  CircuitOpenError, pay() not called\nclock moves to 1030                       ->  cb.state == "half_open"\ncb.call(pay) succeeds                     ->  result returned, cb.state == "closed"',
      rules: [
        'The threshold counts consecutive failures while closed.',
        'Pass args and kwargs through to fn and return its result.',
        'Standard library only.',
      ],
    },
    hints: [
      'Store self._state, self.failures and self.opened_at. Make state a @property that returns "half_open" when _state is "open" and clock() - opened_at >= reset_timeout.',
      'In call, read state once at the top. If it is "open", raise CircuitOpenError. Otherwise try fn and handle three outcomes: excluded exception, other exception, success.',
      'On a failure in half_open, reopen immediately with opened_at = clock(); in closed, add to the count and open at the threshold. On success set _state = "closed" and failures = 0.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Counting the caller\'s errors as failures. A burst of invalid requests opens the breaker and blocks every valid customer too.',
        'Letting all waiting calls through in half-open. If hundreds of requests try the recovering service at once, they knock it over again; allow one trial (or a small number).',
        'Using a breaker without a timeout on the call. If each call can hang forever, the breaker never sees a failure; set a timeout first, then wrap it.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Netflix open-sources Hystrix',
          year: '2012',
          text: 'In November 2012 Netflix released Hystrix, its Java library for isolating calls to remote services with timeouts, bulkheads and circuit breakers. Hystrix is now in maintenance mode, and its README says Netflix uses projects such as resilience4j for new work.',
          url: 'https://github.com/Netflix/Hystrix',
        },
      ],
      tools: ['resilience4j CircuitBreaker (Java)', 'Polly (.NET)', 'Envoy and Istio outlier detection', 'pybreaker (Python)'],
      refs: [
        { label: 'Martin Fowler: CircuitBreaker (2014)', url: 'https://www.martinfowler.com/bliki/CircuitBreaker.html' },
        { label: 'Microsoft Azure Architecture Center: Circuit Breaker pattern', url: 'https://learn.microsoft.com/azure/architecture/patterns/circuit-breaker' },
        { label: 'Netflix Hystrix README (maintenance mode, resilience4j)', url: 'https://github.com/Netflix/Hystrix' },
        { label: 'TechCrunch: Netflix releases Hystrix (2012)', url: 'https://techcrunch.com/2012/11/26/netflix-releases-hystrix-a-service-for-making-apps-in-the-cloud-more-resilient' },
      ],
    },
    editorial: [
      'Model it as a state machine with derived state. Keep only the stored state, the failure count and the opening time, and compute half_open from the clock in a property. call reads the state once, fails fast when open, and otherwise runs fn inside try: excluded exceptions pass through untouched, other exceptions either reopen (half-open trial) or count towards the threshold (closed), and a success always closes and resets.',
      'Every call is O(1) time and the breaker is O(1) memory. Injecting the clock makes it testable without sleeping, and the same design works with a sliding-window failure rate if you swap the counter for a fixed-size deque of recent outcomes.',
    ],
    terms: ['api', 'big-o'],
  },
  {
    slug: 'cloud-consistent-hashing',
    title: 'Spread keys over servers with consistent hashing',
    domain: 'cloud',
    side: 'cloud',
    kind: 'code',
    track: 'Cost & scale',
    level: 'Hard',
    points: 300,
    minutes: 40,
    live: true,
    summary: 'Build a hash ring with virtual nodes: each key goes to the next server point clockwise, so adding a server moves only about 1/n of the keys and removing one moves only its own keys.',
    lesson: [
      'Your start-up caches user sessions on four cache servers, choosing the server with hash(key) % 4. Placement season arrives, traffic doubles, and you add a fifth server. Now hash(key) % 5 sends almost every key to a different server, nearly the whole cache misses at once, and the database behind it melts under the load you added the server to handle.',
      'Consistent hashing fixes this. Put the servers on a circle of hash values, and send each key to the first server point you meet going clockwise from the key\'s hash. Adding a server only takes over the keys between it and the previous point: about 1/n of them. Removing a server hands only its own keys to its neighbours. Everyone else stays where they were.',
      'With one point per server the arcs are uneven and one server can get twice the load of another. So each server gets many virtual nodes, points at hash("cache-a#0"), hash("cache-a#1") and so on, which evens out the share. You will build the ring, with add, remove and get.',
    ],
    hood: {
      text: [
        'Karger, Lehman, Leighton, Panigrahy, Levine and Lewin introduced consistent hashing in a 1997 paper at the ACM Symposium on Theory of Computing, for distributed web caching. For K keys and N nodes, adding or removing a node moves about K/N keys, compared with almost all of them for modulo hashing.',
        'The ring is a sorted list of (position, node) pairs. To find a key\'s server, hash the key and binary-search with bisect for the first point at or after it; if the key is beyond the last point, wrap round to the first. That is O(log(N * v)) for v virtual nodes per server. Here positions are the first 8 bytes of MD5 as an integer: MD5 is not for security here, just a stable, well-spread hash that gives the same answer in every process (unlike Python\'s randomised hash()).',
        'Amazon\'s 2007 Dynamo paper distributes load with consistent hashing and gives each node several points on the ring (virtual nodes) instead of one; Apache Cassandra partitions data the same way. A node\'s number of virtual nodes acts as its weight.',
      ],
    },
    task: {
      statement: [
        'Write class HashRing(nodes=(), vnodes=100) with add(node), remove(node) and get(key). ring_hash(text) is given in the starter. Node n has vnodes points at ring_hash(f"{n}#{i}") for i in range(vnodes).',
        'get(key) returns the node owning the first point with position >= ring_hash(key), wrapping round to the smallest point; None for an empty ring. Adding a node already present, or removing one that is not, does nothing.',
      ],
      example:
        'ring = HashRing(["cache-a", "cache-b", "cache-c", "cache-d"])\nbefore = {k: ring.get(k) for k in keys}      # 6,000 session keys\nring.add("cache-e")\nmoved = [k for k in keys if ring.get(k) != before[k]]\n# about 1/5 of the keys move, and every one of them moves to cache-e',
      rules: [
        'Use ring_hash exactly as given so results are reproducible.',
        'Standard library only (bisect and hashlib are handy).',
      ],
    },
    hints: [
      'Keep self.points as a sorted list of (position, node) tuples and add each virtual node with bisect.insort.',
      'For get: i = bisect.bisect_left(self.points, (ring_hash(key), "")), then return self.points[i % len(self.points)][1]; the modulo does the wrap-round.',
      'remove can rebuild the list without that node\'s points; keep a set of node names so duplicate adds and unknown removes are no-ops.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Using hash(key) % n. It balances well until n changes, then nearly every key moves at once, which is exactly when you can least afford a cold cache.',
        'Using Python\'s built-in hash() for strings. It is randomised per process, so two app servers disagree about where a key lives.',
        'One point per server. The arcs between random points vary a lot, so one server can get several times the keys of another; virtual nodes even it out.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Amazon Dynamo',
          year: '2007',
          text: 'Amazon\'s Dynamo paper (SOSP 2007) describes a highly available key-value store that partitions data across nodes with consistent hashing and uses virtual nodes so load spreads evenly and nodes can join or leave while only neighbouring ranges move.',
          url: 'https://allthingsdistributed.com/2007/10/amazons_dynamo.html',
        },
      ],
      tools: ['Apache Cassandra token ring', 'Amazon DynamoDB (built on lessons from Dynamo)', 'Envoy ring_hash and Maglev load balancing', 'memcached client libraries such as ketama'],
      refs: [
        { label: 'Karger et al.: Consistent Hashing and Random Trees (STOC 1997, PDF)', url: 'https://cs.brown.edu/courses/csci2950-u/f09/papers/chash97stoc.pdf' },
        { label: 'Werner Vogels: Amazon\'s Dynamo (2007)', url: 'https://allthingsdistributed.com/2007/10/amazons_dynamo.html' },
        { label: 'Wikipedia: Consistent hashing', url: 'https://en.wikipedia.org/wiki/Consistent_hashing' },
      ],
    },
    editorial: [
      'A sorted list and binary search are all you need. Adding a node inserts its v points into the sorted list; removing filters them out; get bisects for the first point at or after the key\'s hash and wraps with a modulo. Because a key\'s owner depends only on the nearest point clockwise, adding a node can only steal keys for itself, and removing one only releases its own keys.',
      'get is O(log(N * v)); add is O(v * N * v) with insort into a Python list (or O(N * v log(N * v)) if you append and sort once), and remove is O(N * v). Memory is O(N * v). With v around 100 to 200 the load per node is usually within a few tens of percent of the average, and higher v trades memory for evenness.',
    ],
    terms: ['hashing', 'binary-search', 'hash-map', 'big-o'],
  },
  {
    slug: 'cloud-rightsizing',
    title: 'Right-size servers from CPU percentiles',
    domain: 'cloud',
    side: 'cloud',
    kind: 'code',
    track: 'Cost & scale',
    level: 'Medium',
    points: 200,
    minutes: 30,
    live: true,
    summary: 'Recommend a server size from two weeks of CPU readings: take the 95th percentile, add headroom, pick the cheapest size that fits from an invented price list, and sort the fleet by monthly saving.',
    lesson: [
      'At the end of your internship the founder shows you the cloud bill: lakhs of rupees a month, and most servers average under 10% CPU. "Just make them all smaller," she says. You check one server and find it sits at 8% all day but hits 85% for twenty minutes at 6 p.m. when the daily quiz goes live. Shrink it on the average and the quiz crashes every evening.',
      'Right-sizing tools avoid that by sizing for a high percentile, not the mean. The 95th percentile is the CPU level the server stays under 95% of the time, so it includes regular peaks but ignores a rare blip. Then they add headroom, a safety margin for growth. AWS Compute Optimizer, for example, lets you choose a CPU percentile (P90, P95 or P99.5) and a headroom of 0%, 20% or 30%, over a 14-day lookback by default.',
      'You will write that recommendation for a small fleet: vCPUs needed = current vCPUs x p95 CPU x (1 + headroom), the cheapest size from a price list that has at least that many vCPUs, and the monthly saving. The sizes and prices are invented for practice; real ones vary by provider and region.',
    ],
    hood: {
      text: [
        'The nearest-rank percentile is the simplest exact definition: sort the n values and take the one at rank ceil(p/100 x n). For 20 values, p95 is rank 19, the second largest. Other definitions interpolate between ranks; any is fine as long as everyone on the team uses the same one. Sorting costs O(n log n); a two-week series at 10-minute resolution is only 2,016 points.',
        'Utilisation is relative to the current size, so convert it to absolute demand first: 30% of 16 vCPUs is 4.8 vCPUs, plus 20% headroom is 5.76, and any size with 8 vCPUs covers it. Comparing sizes across families matters: two 8-vCPU sizes can differ in price, so take the cheapest that fits, not the next one down in the same family.',
        'CPU is only one dimension. Real tools also check memory, network and disk, and memory needs an agent inside the server because the hypervisor cannot see it. A recommendation can also be an upgrade: a server pinned near 100% is under-provisioned and slowing users down, and its "saving" is negative.',
      ],
    },
    task: {
      statement: [
        'Write percentile(values, p) using the nearest-rank method, and recommend(fleet, sizes, p=95, headroom=0.2, hours=730). fleet is a list of {"name", "size", "cpu": [CPU % samples]} (a sample may be None); sizes is a list of {"name", "vcpu", "price"} with price per hour.',
        'need = current vCPUs x percentile / 100 x (1 + headroom). Recommend the cheapest size with vcpu >= need (ties: fewer vCPUs, then name); if none is big enough, the biggest size (ties: cheaper, then name); with no samples, keep the current size. Return (name, current_size, recommended_size, monthly_saving) tuples, saving = round((current price - new price) x hours, 2), sorted by saving descending, then name.',
      ],
      example:
        '# invented sizes, rupees per hour: gp.medium 4 vCPU 6.00, gp.xlarge 16 vCPU 24.00, cpu.large 8 vCPU 10.50, ...\nrecommend([{"name": "quiz-db", "size": "gp.medium", "cpu": [90.0] * 100},\n           {"name": "fest-api", "size": "gp.xlarge", "cpu": [30.0] * 100}], SIZES)\n  ->  [("fest-api", "gp.xlarge", "cpu.large", 9855.0),\n       ("quiz-db", "gp.medium", "cpu.large", -3285.0)]',
      rules: [
        'Percentile rank = ceil(p / 100 x n), at least 1, on the sorted valid samples.',
        'Skip None samples. A negative saving means the server should grow.',
        'All prices in the tests are invented. Standard library only.',
      ],
    },
    hints: [
      'percentile: s = sorted(values); rank = max(1, math.ceil(p / 100 * len(s))); return s[rank - 1]. Rounding p / 100 * len(s) to 9 places first avoids 0.95 * 20 becoming 19.000000000000004.',
      'Build a dict from size name to size, filter the samples, and compute need. Candidates are [s for s in sizes if s["vcpu"] >= need].',
      'min(candidates, key=lambda s: (s["price"], s["vcpu"], s["name"])) picks with the tie rules; sort the output with key=lambda r: (-r[3], r[0]).',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Sizing on the mean. A server at 10% most of the day and 85% at peak averages under 20%, and shrinking it to fit the average makes every peak an outage.',
        'Treating missing readings as 0%. An agent that stopped reporting makes a busy server look idle.',
        'Looking at a window that misses the peak. A 14-day window can miss month-end billing runs or a yearly fest; longer lookbacks or known-event calendars catch them.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'AWS Compute Optimizer launches',
          year: '2019',
          text: 'AWS introduced Compute Optimizer on 3 December 2019 to recommend instance types from utilisation history. Its rightsizing preferences now let you choose the CPU percentile (P90, P95 or P99.5, default P99.5), CPU headroom (30%, 20% or 0%, default 20%) and a lookback of 14, 32 or 93 days.',
          url: 'https://aws.amazon.com/about-aws/whats-new/2019/12/introducing-aws-compute-optimizer',
        },
      ],
      tools: ['AWS Compute Optimizer', 'Google Cloud Recommender (VM rightsizing)', 'Azure Advisor', 'Kubernetes Vertical Pod Autoscaler'],
      refs: [
        { label: 'AWS Compute Optimizer: Rightsizing recommendation preferences (percentile, headroom, lookback)', url: 'https://docs.aws.amazon.com/compute-optimizer/latest/ug/rightsizing-preferences.html' },
        { label: 'AWS What\'s New: Introducing AWS Compute Optimizer (December 2019)', url: 'https://aws.amazon.com/about-aws/whats-new/2019/12/introducing-aws-compute-optimizer' },
        { label: 'AWS whitepaper: Right Sizing, provisioning instances to match workloads', url: 'https://docs.aws.amazon.com/whitepapers/latest/cost-optimization-right-sizing/welcome.html' },
      ],
    },
    editorial: [
      'Per server: drop the missing samples (or keep the current size if none are left), take the nearest-rank percentile, convert it to absolute vCPUs with headroom, and choose the cheapest size that covers it with a min() over a tuple key that encodes the tie rules. Fall back to the biggest size when nothing fits. The saving is a price difference times the hours in a month, and one sort orders the report.',
      'For S servers with n samples each and k sizes, the cost is O(S * (n log n + k)) time and O(n) extra memory per server. Sorting is the only non-linear step; a selection algorithm or a running histogram would find the percentile in O(n) if the series were huge.',
    ],
    terms: ['mean-median', 'outlier', 'sorting'],
  },
  {
    slug: 'cloud-storage-lifecycle',
    title: 'Cheapest storage plan with lifecycle tiers',
    domain: 'cloud',
    side: 'cloud',
    kind: 'code',
    track: 'Cost & scale',
    level: 'Hard',
    points: 300,
    minutes: 50,
    live: true,
    summary: 'Find the cheapest way to keep an object through hot, cool, cold and archive tiers with dynamic programming, counting storage price, minimum storage durations, retrieval fees and transition fees (invented prices).',
    lesson: [
      'The photography club stores every fest photo in the cloud. For two weeks after the fest everyone downloads them; after that, almost nobody, except the yearly "throwback" post and an audit when the college asks for records. Keeping them all in the fastest tier forever is the most expensive choice, but moving them straight to the archive tier is not free either.',
      'Cloud object stores offer storage classes: cheaper to store as they get colder, but with a fee for every GB you read back and a minimum billing duration. On Amazon S3, Standard-IA and One Zone-IA bill at least 30 days, Glacier Instant Retrieval and Glacier Flexible Retrieval at least 90 days, and Glacier Deep Archive at least 180 days, and all of them charge per GB retrieved. Move an object out early and you still pay for the minimum.',
      'Lifecycle rules move objects to colder tiers over time. You will find the best such plan for one object: which tier to start in and when to move down, given the months it must be kept and the months it will be read. Greedy choices fail here, so you will use dynamic programming. All prices in this challenge are invented for practice.',
    ],
    hood: {
      text: [
        'A stay in tier t from month a to month b costs size x price x max(b - a, min_months) + size x retrieval x (reads in [a, b)). The max() is the minimum-duration charge: leaving the cold tier after 1 month still bills 3. Moving into a tier costs a flat transition fee per object, which is why tiny objects are often not worth moving at all.',
        'Define best(a, t) as the cheapest cost of the months from a to the end, given the object enters tier t at month a. Try every end month b of this stay: either b is the end of the plan, or the object moves at b to a colder tier u and pays transition(u) + best(b, u). Memoise best, and the answer is the minimum over starting tiers. Moves only go colder, like S3 lifecycle transitions, so the recursion always ends.',
        'There are M x T states (months x tiers) and each tries up to M end months and T next tiers, so the work is O(M^2 x T^2) plus counting reads. For 60 months and 4 tiers that is about 57,600 steps. Returning the plan, not just the cost, means storing the choice with each state; the tests check that the plan you return really costs what you claim.',
      ],
    },
    task: {
      statement: [
        'Write cheapest_plan(size_gb, months, reads, tiers). reads lists the month numbers (0 to months - 1) in which the whole object is read once, repeats allowed. tiers runs from hottest to coldest; each is {"name", "price" (per GB-month), "min_months", "retrieval" (per GB read), "transition" (flat fee per move into this tier)}.',
        'The object starts in any tier with no fee, may move only to colder tiers at the start of a month, and is deleted after the last month. Return (round(total, 2), plan) where plan is a list of (start_month, tier_name), the first starting at 0. Raise ValueError if months < 1 or a read falls outside the plan.',
      ],
      example:
        '# invented: hot 2.00/GB-month; cool 1.10, min 1, read 0.80/GB, move 0.50;\n#           cold 0.40, min 3, read 2.50, move 1.00; archive 0.10, min 6, read 6.00, move 2.00\ncheapest_plan(100, 12, [0, 0, 0, 1, 1], TIERS)  ->  (502.0, [(0, "hot"), (2, "archive")])\ncheapest_plan(100, 2, [1], TIERS)               ->  (300.0, [(0, "cool")])\n# cold would bill its 3-month minimum: 120 + 250 = 370',
      rules: [
        'A stay is billed for max(length, min_months) months.',
        'Any optimal plan is accepted, but its real cost must equal the cost you return.',
        'All prices are invented. Standard library only.',
      ],
    },
    hints: [
      'Write stay_cost(tier, size, a, b, reads) first and check it by hand against the second example.',
      'Memoise best(a, t) with functools.lru_cache: loop b from a + 1 to months; if b == months the stay ends the plan, else add min over colder u of tier u\'s transition fee plus best(b, u).',
      'Return (cost, plan) tuples from best so the plan comes along with the cost; prepend (a, tier name) to the plan of the next stay. Compare costs with a tiny tolerance when choosing.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Picking the tier with the lowest storage price. Archive is cheapest per GB-month, but one read can cost more than years of storage, and its long minimum duration is billed even if you delete early.',
        'Moving small objects. A flat per-object transition fee can exceed what a tiny file costs to store for years; real lifecycle rules usually filter on object size.',
        'Forgetting the minimum duration when deleting. A temporary file written to a 180-day tier and deleted after a week is billed for 180 days.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'S3 Glacier Deep Archive becomes available',
          year: '2019',
          text: 'AWS made S3 Glacier Deep Archive generally available on 27 March 2019 as its lowest-cost storage class for data kept for years and rarely read. It has a 180-day minimum storage duration and charges for retrieval, which is the trade-off this challenge models.',
          url: 'https://aws.amazon.com/about-aws/whats-new/2019/03/S3-glacier-deep-archive',
        },
      ],
      tools: ['Amazon S3 Lifecycle rules and S3 Intelligent-Tiering', 'Google Cloud Storage Object Lifecycle Management', 'Azure Blob Storage lifecycle management', 'S3 Storage Lens'],
      refs: [
        { label: 'Amazon S3 User Guide: Understanding and managing storage classes (minimum durations, retrieval fees)', url: 'https://docs.aws.amazon.com/us_en/AmazonS3/latest/userguide/storage-class-intro.html' },
        { label: 'Amazon S3 User Guide: S3 Glacier storage classes', url: 'https://docs.aws.amazon.com/AmazonS3/latest/userguide/glacier-storage-classes.html' },
        { label: 'AWS What\'s New: S3 Glacier Deep Archive (March 2019)', url: 'https://aws.amazon.com/about-aws/whats-new/2019/03/S3-glacier-deep-archive' },
      ],
    },
    editorial: [
      'This is a shortest path through (month, tier) states. Memoised recursion over best(start, tier) tries every length for the current stay and every colder tier to move into next, adding the stay cost (with the minimum-duration max and the reads in that window) and the transition fee. Carrying the plan along with the cost gives the answer and its proof together.',
      'Time is O(M^2 x T^2 x R) as written, where counting reads per stay is O(R); a prefix-sum array of reads per month makes that O(1) and the total O(M^2 x T^2). Memory is O(M x T) states. Real storage planners work on whole prefixes of objects with access statistics instead of a known read schedule, but the cost model is the same.',
    ],
    terms: ['dynamic-programming', 'memoization', 'recursion', 'greedy'],
  },
  {
    slug: 'cloud-resource-graph',
    title: 'Order infrastructure changes by their dependencies',
    domain: 'cloud',
    side: 'cloud',
    kind: 'code',
    track: 'Infrastructure as code',
    level: 'Hard',
    points: 300,
    minutes: 40,
    live: true,
    summary: 'Turn resource dependencies into a plan like an infrastructure-as-code tool: a deterministic create order, the reverse for destroy, parallel waves, and clear errors for unknown resources and cycles.',
    lesson: [
      'For the hackathon your team writes its infrastructure as code: a VPC, a subnet, a security group, a server, a load balancer and a bucket for posters. You never say in which order to build them. Yet the tool creates the VPC before the subnet and the server before the load balancer, builds unrelated things at the same time, and deletes everything in the opposite order at the end. How does it know?',
      'Each resource refers to others: the subnet names the VPC, the server names the subnet and the security group. Those references are edges in a directed graph, and a valid order is a topological order, every resource after everything it depends on. Terraform builds such a dependency graph and walks it in parallel: a node is processed as soon as all of its dependencies are done.',
      'You will write the planner: the create order (alphabetical among the ready ones, so the plan is the same every run), the destroy order (the reverse: you cannot delete a VPC while a subnet is still inside it), the parallel waves, and errors for a reference to a resource that does not exist or a cycle, which makes every order impossible.',
    ],
    hood: {
      text: [
        'Kahn\'s algorithm finds a topological order without recursion. Count each node\'s unmet dependencies; put every node with zero in a ready set; repeatedly take one out, append it to the order, and decrement the count of every node that depends on it, adding those that reach zero. With a min-heap as the ready set, the order is the alphabetically smallest valid one, which makes plans reproducible.',
        'If the loop ends before every node is placed, the leftovers form or depend on a cycle: each leftover still waits on another leftover. Following any leftover node\'s leftover dependencies must eventually revisit a node, and the part of the path from that node onward is a cycle you can show to the user. The Terraform internals documentation lists validating that the graph has no cycles as a step in building it.',
        'Waves come from the longest path below each node: level(n) = 1 + max(level of its dependencies), or 0 with none. Processing nodes in topological order guarantees the dependencies already have levels. Everything in a wave can be created at once; Terraform by default walks up to 10 nodes concurrently.',
      ],
    },
    task: {
      statement: [
        'Write plan(resources), where resources maps each name to a list of names it depends on. Return {"create": [...], "destroy": [...], "waves": [[...], ...]}.',
        'create puts every resource after all its dependencies, taking the alphabetically smallest ready resource each time; destroy is create reversed; wave k holds, sorted, the resources whose longest dependency chain has k links. Raise ValueError for a dependency on an undeclared resource, and ValueError with a message starting "cycle: " naming the loop (for example "cycle: a -> b -> a") when there is a cycle.',
      ],
      example:
        'plan({"aws_vpc.main": [], "aws_subnet.app": ["aws_vpc.main"],\n      "aws_security_group.web": ["aws_vpc.main"],\n      "aws_instance.web": ["aws_subnet.app", "aws_security_group.web"],\n      "aws_s3_bucket.posters": [], "aws_lb.fest": ["aws_subnet.app", "aws_instance.web"]})\n  ->  create: posters bucket, vpc, security group, subnet, instance, lb\n      waves:  [[bucket, vpc], [security group, subnet], [instance], [lb]]\n      destroy: the create order reversed',
      rules: [
        'A repeated dependency counts once. A resource that depends on itself is a cycle.',
        'Must handle a chain of thousands of resources (avoid deep recursion).',
        'Standard library only (heapq helps).',
      ],
    },
    hints: [
      'Build waiting[name] = number of distinct dependencies and users[dep] = list of names that depend on dep. Check every dependency exists first.',
      'Kahn with a heap: start with all zero-waiting names in heapq; pop, append to create, decrement each user, push the ones that reach 0. If create is shorter than the input, there is a cycle.',
      'To name the cycle, start at the smallest leftover node and keep stepping to a leftover dependency, recording positions; the first repeated node marks where the loop starts. Waves: level[n] = 1 + max(level[d] for d in deps[n]), default -1.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Destroying in the create order. Deleting the VPC first fails because subnets and servers still live in it; dependents always go first.',
        'Recursive DFS on a long chain. Python\'s default recursion limit is about 1,000, so a 3,000-resource chain crashes a recursive topological sort.',
        'Ignoring hidden dependencies. If a server needs a role policy to exist but never references it, the graph has no edge and the tool may build them in the wrong order; Terraform has depends_on for exactly this case.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Terraform announced with automatic dependency ordering',
          year: '2014',
          text: 'HashiCorp announced Terraform on 28 July 2014. The announcement describes configurations as declarative, with Terraform inferring dependencies between resources and using them to create as much as possible in parallel, the same graph ideas as this challenge.',
          url: 'https://www.hashicorp.com/blog/terraform-announcement',
        },
      ],
      tools: ['Terraform and OpenTofu (terraform graph, depends_on)', 'AWS CloudFormation (DependsOn)', 'Pulumi', 'Kubernetes controllers and Helm hooks'],
      refs: [
        { label: 'Terraform internals: Resource graph (parallel walk, no cycles)', url: 'https://developer.hashicorp.com/terraform/internals/graph' },
        { label: 'HashiCorp tutorial: Create resource dependencies (implicit and depends_on)', url: 'https://developer.hashicorp.com/terraform/tutorials/configuration-language/dependencies' },
        { label: 'HashiCorp blog: Terraform announcement (2014)', url: 'https://www.hashicorp.com/blog/terraform-announcement' },
      ],
    },
    editorial: [
      'Kahn\'s algorithm with a min-heap gives a deterministic topological order in one pass and detects cycles for free: anything left unprocessed is in or behind a cycle, and a walk along leftover dependencies finds one to report. The destroy order is the reverse, and waves are longest-path levels computed in the same topological order.',
      'With V resources and E dependency edges, the work is O((V + E) log V) because of the heap (O(V + E) without the alphabetical tie-break), and memory is O(V + E). Everything is iterative, so chains of any length are safe.',
    ],
    terms: ['graph', 'heap', 'dfs', 'big-o'],
  },
  {
    slug: 'cloud-dockerfile-lint',
    title: 'Lint a Dockerfile for production',
    domain: 'cloud',
    side: 'cloud',
    kind: 'code',
    track: 'Infrastructure as code',
    level: 'Medium',
    points: 200,
    minutes: 35,
    live: true,
    summary: 'Parse a Dockerfile, joining backslash continuations, and flag unpinned base images, ADD where COPY will do, apt-get update on its own, apt lists left in the image, secrets in ENV or ARG, and a final stage that runs as root.',
    lesson: [
      'Your hackathon team ships its app in a container. The Dockerfile came from a blog post: FROM python:latest, ADD . /app, an ENV line with the database password so "it just works", and no USER line. It builds, so it goes to production. A month later a fresh build pulls a different latest image and breaks, and someone notices the password sitting in the image for anyone who pulls it.',
      'A linter catches these before review. Docker\'s own best-practice guide says to use USER to switch to a non-root user when a service does not need privileges, to combine apt-get update with apt-get install in the same RUN, and that removing /var/lib/apt/lists reduces image size. Its build checks warn about ARG and ENV keys that look like secrets, because their values persist in the final image. Tools such as hadolint encode rules like these.',
      'You will write a small linter. The hard part is not the rules but reading the file the way Docker does: instructions are case-insensitive, a line ending in a backslash continues on the next line, comment lines inside a continuation are dropped, and in a multi-stage build only the last stage ends up as the image you run.',
    ],
    hood: {
      text: [
        'Image tags are mutable: the Docker docs point out that a publisher can move a tag to a new image, and that pinning to a digest (@sha256:...) is the way to be fully reproducible. latest, or no tag at all, changes most often. Watch the parsing: in registry.example:5000/team/api the colon belongs to the registry port, so the tag is only what follows a colon after the last slash. FROM scratch and FROM <earlier stage name> are not registry images at all.',
        'Each instruction makes a layer, and layers are kept. An ENV line creates a layer, and Docker notes that even if you unset the variable later it still persists in that layer. In 2021, attackers took a credential out of an intermediate layer of Codecov\'s public Docker image and used it to modify Codecov\'s Bash Uploader script. The fix is build secrets (RUN --mount=type=secret), which never land in a layer.',
        'Reading the file: walk the lines, skip blank and # comment lines (even in the middle of a continuation), strip a trailing backslash and keep collecting until a line does not end in one, then split the joined text into the instruction and its arguments, remembering the first line number for the report. shlex.split handles quoted ENV values like NAME="Fest App".',
      ],
    },
    task: {
      statement: [
        'Write lint(text) returning a sorted list of (line_number, rule) pairs, one per rule per instruction, reported at the instruction\'s first line.',
        'Rules: unpinned-image (FROM with no tag or :latest; a @digest, scratch or an earlier stage name is fine); add-instead-of-copy (ADD with a source that is not an http(s) URL or a .tar/.tar.gz/.tgz/.tar.bz2/.tar.xz archive); apt-update-alone (RUN with apt-get update but no apt-get install); apt-lists-left (RUN with apt-get install that never mentions /var/lib/apt/lists); secret-in-env (ENV or ARG key containing PASSWORD, PASSWD, SECRET, TOKEN, API_KEY, APIKEY, ACCESS_KEY or PRIVATE_KEY, any case); runs-as-root (the final stage has no USER, reported at its FROM, or its last USER is root or 0, reported at that USER).',
      ],
      example:
        'FROM python:latest                    # 1\nWORKDIR /app                          # 2\nADD . /app                            # 3\nRUN apt-get update                    # 4\nRUN apt-get install -y libpq-dev      # 5\nENV DB_PASSWORD=fest2026              # 6\nCMD ["python", "app.py"]              # 7\n\nlint(text)  ->  [(1, "runs-as-root"), (1, "unpinned-image"), (3, "add-instead-of-copy"),\n                 (4, "apt-update-alone"), (5, "apt-lists-left"), (6, "secret-in-env")]',
      rules: [
        'Instruction names are case-insensitive. ENV supports both KEY=value pairs and the legacy ENV KEY value form.',
        'Ignore flags such as --platform=... in FROM and --chown=... in ADD. ADD may use the JSON array form.',
        'USER app:group counts as the user before the colon. Standard library only.',
      ],
    },
    hints: [
      'Write a generator instructions(text) that yields (first_line, INSTRUCTION, args) after joining continuations and skipping comments; test it alone first.',
      'For FROM, drop tokens starting with --, record "AS name" stages in a set, and treat an image as pinned if it contains @ or its last path part (after the last /) has a tag other than latest.',
      'Track the line of the latest FROM and the latest USER (reset at each FROM); decide runs-as-root once, after the loop.',
    ],
    flip: {
      title: 'How attackers get around this',
      points: [
        'Secrets under innocent names: a linter matching PASSWORD and TOKEN misses DB_CREDS or a key passed in a RUN command line; scan the built image layers too, not just the Dockerfile.',
        'Secrets copied as files: COPY .env /app copies a secret file into a layer without any ENV line; use a .dockerignore and build secrets.',
        'Deleting in a later layer: RUN rm secret.txt after a COPY hides the file in the final view, but the earlier layer still contains it for anyone who pulls the image.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Codecov Bash Uploader compromise',
          year: '2021',
          text: 'Codecov\'s post-mortem says an attacker obtained a cloud storage credential from an intermediate layer of Codecov\'s public self-hosted Docker image and used it to modify the Bash Uploader script that customers ran in their CI pipelines. Codecov was alerted on 1 April 2021 and disclosed on 15 April 2021.',
          url: 'https://about.codecov.io/apr-2021-post-mortem/',
        },
        {
          name: 'Secrets found in public container images',
          year: '2023',
          text: 'Researchers at RWTH Aachen (ASIA CCS 2023) analysed 337,171 images from Docker Hub and found that 8.5% contained secrets, including 52,107 private keys and 3,158 API secrets.',
          url: 'https://www.comsys.rwth-aachen.de/publication/2023/2023_dahlmanns_secrets-revealed-in-container/',
        },
      ],
      tools: ['hadolint', 'Docker build checks (docker build --check)', 'Trivy and Grype image scanners', 'Checkov'],
      refs: [
        { label: 'Docker docs: Building best practices (USER, apt-get, ADD vs COPY, pinning)', url: 'https://docs.docker.com/build/building/best-practices/' },
        { label: 'Docker docs: Build check SecretsUsedInArgOrEnv', url: 'https://docs.docker.com/reference/build-checks/secrets-used-in-arg-or-env/' },
        { label: 'hadolint rules (DL3002, DL3007, DL3009, DL3020)', url: 'https://github.com/hadolint/hadolint' },
        { label: 'Codecov: April 2021 post-mortem', url: 'https://about.codecov.io/apr-2021-post-mortem/' },
      ],
    },
    editorial: [
      'Separate parsing from rules. A generator that joins continuations, drops comments and yields (line, instruction, args) makes every rule a few lines on clean input. Per-instruction rules add findings as they go; the root-user rule is stateful, so remember the line of the current stage\'s FROM and its last USER, reset both at each FROM, and decide after the loop.',
      'The linter is a single pass, O(n) in the size of the file, with a set of findings sorted at the end. Real linters parse into a full syntax tree (with escape directives, heredocs and shell parsing of RUN) and then run each rule over the tree, which is the same design with more detail.',
    ],
    terms: ['linux-shell', 'least-privilege', 'regex'],
  },
  {
    slug: 'cloud-canary-analysis',
    title: 'Decide if a canary release is safe to roll out',
    domain: 'cloud',
    side: 'cloud',
    kind: 'code',
    track: 'Infrastructure as code',
    level: 'Medium',
    points: 200,
    minutes: 30,
    live: true,
    summary: 'Compare a canary\'s error rate with the baseline using a two-proportion z-test and decide to promote, roll back or wait, with a minimum sample size and a margin for "looks worse but not proven".',
    lesson: [
      'Your team at a food-delivery start-up ships a new checkout version to 5% of users first: a canary. After ten minutes the canary shows 0.8% errors and the old version 0.5%. Is the new code broken, or is that just noise from a few thousand requests? Roll back too eagerly and you never ship; promote too eagerly and a bug reaches every hungry customer during the lunch rush.',
      'Google\'s SRE workbook describes canarying as a partial, time-limited deployment plus an evaluation that decides whether to continue, and recommends comparing the canary with a control population rather than the whole service: a 20% error rate on a 5% canary shows up as only about 1% overall. Google and Waze\'s Kayenta work goes further and compares the canary with a fresh baseline deployment of the same size, started at the same time.',
      'You will write the decision. With too little traffic, wait. Otherwise measure how surprising the difference is with a two-proportion z-test: if the canary is significantly worse, roll back; if it merely looks worse by more than a margin, wait for more data; otherwise promote.',
    ],
    hood: {
      text: [
        'Each request either fails or not, so each group\'s error count is binomial. Under the null hypothesis that both versions have the same error rate, the pooled estimate is p = (e1 + e2) / (n1 + n2), the standard error of the difference is sqrt(p(1 - p)(1/n1 + 1/n2)), and z = (p_canary - p_baseline) / se is approximately standard normal for large samples.',
        'We only care whether the canary is worse, so the test is one-sided: z above 1.645 means less than a 5% chance of a difference that large by luck alone; 2.326 corresponds to 1%. With 50 errors in 10,000 baseline requests and 30 in 2,000 canary requests, p = 80/12,000, se is about 0.00199, and z is about 5.0: clearly worse.',
        'Two caveats keep the rule honest. The normal approximation is poor for tiny samples, hence a minimum request count. And "not significant" is not "proven safe": a canary 60% worse on a small sample may simply need more traffic, hence the wait band. Checking again and again as data arrives also inflates false alarms; production analysers correct for that or use fixed evaluation windows.',
      ],
    },
    task: {
      statement: [
        'Write decide(base_errors, base_total, canary_errors, canary_total, z_crit=1.645, min_requests=500, margin=0.5) returning (decision, z).',
        'Raise ValueError for a negative count or errors above the total. If either total is below min_requests return ("wait", None). Otherwise compute the pooled two-proportion z (0.0 when the standard error is 0). If z > z_crit return "rollback"; else if the canary rate is above baseline rate x (1 + margin) return "wait"; else "promote". Return z rounded to 3 decimals.',
      ],
      example:
        'decide(50, 10000, 30, 2000)  ->  ("rollback", 5.017)   # 0.5% vs 1.5%\ndecide(50, 10000, 11, 2000)  ->  ("promote", 0.287)    # 0.55%, within noise and margin\ndecide(50, 10000, 8, 1000)   ->  ("wait", 1.249)       # 0.8%: worse-looking, not proven\ndecide(50, 10000, 3, 400)    ->  ("wait", None)        # too few canary requests',
      rules: [
        'One-sided test: only a worse canary triggers a rollback.',
        'Use the arguments when given. Standard library only (math).',
      ],
    },
    hints: [
      'Validate first, then check min_requests; only then divide.',
      'pooled = (e1 + e2) / (n1 + n2); se = math.sqrt(pooled * (1 - pooled) * (1 / n1 + 1 / n2)); z = 0.0 if se == 0 else (p2 - p1) / se.',
      'The order of checks matters: rollback on z > z_crit before the margin check, and promote only when neither applies.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Comparing raw rates. 1 error in 600 requests against 0 in 5,000 looks infinitely worse, but it is a single request; without a test you roll back on noise.',
        'Comparing the canary with the whole fleet. The fleet includes the canary, has warm caches and different traffic; compare with a baseline of the same size, started at the same time.',
        'Skipping the canary for "small" changes. Configuration and content updates can break everything at once; they deserve a staged rollout as much as code.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'CrowdStrike channel file update',
          year: '2024',
          text: 'On 19 July 2024 a CrowdStrike Falcon content update crashed Windows hosts that received it between 04:09 and 05:27 UTC. In its preliminary post-incident review CrowdStrike committed to a staggered deployment strategy for such content, starting with a canary deployment and expanding gradually with monitoring.',
          url: 'https://www.crowdstrike.com/en-us/blog/falcon-content-update-preliminary-post-incident-report/',
        },
        {
          name: 'Kayenta automated canary analysis at Waze',
          year: '2019',
          text: 'A Google Cloud blog post on lessons from Google and Waze describes Kayenta, the automated canary analysis tool for Spinnaker built by Netflix and Google, recommends comparing the canary with a same-size baseline started at the same time, and reports Waze\'s estimate that canaries can prevent a quarter of incidents on its services.',
          url: 'https://cloud.google.com/blog/products/devops-sre/canary-analysis-lessons-learned-and-best-practices-from-google-and-waze',
        },
      ],
      tools: ['Spinnaker with Kayenta', 'Argo Rollouts and Flagger (Kubernetes)', 'AWS CodeDeploy canary deployments', 'Prometheus for the error-rate metrics'],
      refs: [
        { label: 'Google SRE Workbook, chapter 16: Canarying Releases', url: 'https://sre.google/workbook/canarying-releases/' },
        { label: 'Google Cloud blog: Canary analysis, lessons learned and best practices from Google and Waze (2019)', url: 'https://cloud.google.com/blog/products/devops-sre/canary-analysis-lessons-learned-and-best-practices-from-google-and-waze' },
        { label: 'CrowdStrike: Preliminary Post Incident Review (2024)', url: 'https://www.crowdstrike.com/en-us/blog/falcon-content-update-preliminary-post-incident-report/' },
      ],
    },
    editorial: [
      'Guard, measure, decide. Reject impossible counts, wait on small samples, compute the pooled z (guarding a zero standard error), and then apply the three outcomes in order: significant and worse rolls back, worse beyond the margin waits, anything else promotes. Returning z alongside the decision makes the dashboard explain itself.',
      'Everything is O(1). The interesting engineering is around it: choosing metrics that reflect users (errors and latency rather than CPU), a fixed evaluation window, a baseline started with the canary, and an automatic rollback hook so the decision actually acts.',
    ],
    terms: ['standard-deviation', 'mean-median', 'risk'],
  },
] satisfies Challenge[]
