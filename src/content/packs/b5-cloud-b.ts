import type { Challenge } from '../challenges'

// Batch 5, Cloud Computing (part B): firewall audit, autoscaling, IaC plans and composite SLAs (code in ../<slug>/*.py).
export default [
  {
    slug: 'cloud-security-group-audit',
    title: 'Find the firewall rule open to the whole internet',
    domain: 'cloud',
    side: 'cloud',
    kind: 'code',
    track: 'Networking & resilience',
    level: 'Easy',
    points: 100,
    minutes: 15,
    live: true,
    summary: 'Read a list of cloud security-group rules and flag every rule that opens SSH, RDP or a database port to the whole internet, over IPv4 or IPv6, including wide port ranges and "all traffic" rules.',
    lesson: [
      'Two days before Technova, the college tech fest, the web team finally gets the registration site running on a cloud server. It did not work at first, so a second-year student opened the firewall "just for testing": port 22 for SSH from anywhere, then a range 0-65535 when the database would not connect. The site works, everyone is relieved, and nobody closes anything.',
      'In the cloud the firewall around a server is usually a security group: a list of inbound rules, each saying which protocol, which ports and which source addresses may connect. A rule with the source 0.0.0.0/0 (or ::/0 for IPv6) means every address on the internet. That is right for a website on 80 and 443. It is a real risk for SSH (22), Remote Desktop (3389) and database ports such as MySQL (3306) and PostgreSQL (5432), because bots scan the whole internet for exactly these ports and start guessing passwords within minutes.',
      'Your job is the audit a cloud engineer runs before the fest goes live: go through every rule, decide whether its source really is "everyone", work out which admin ports its port range covers, and produce a short list of rules to fix. Doing it by reading text is error-prone, so you will let Python\'s ipaddress module do the network maths.',
    ],
    hood: {
      text: [
        'A CIDR block such as 203.0.113.0/24 is an address plus a prefix length: the first 24 bits are fixed and the rest can be anything, so /24 covers 256 addresses. A /0 fixes no bits at all, which is why 0.0.0.0/0 is every IPv4 address and ::/0 is every IPv6 address. ipaddress.ip_network("0::/0", strict=False).prefixlen gives 0 however the address is written, which beats comparing strings.',
        'A security-group rule opens every port from from_port to to_port inclusive, so a rule for 3300-3400 exposes 3306 and 3389 even though neither number appears in it. In AWS the protocol value -1 means all protocols, and then the port fields do not limit anything. Security groups are stateful: replies to an allowed inbound connection go back out automatically, so the inbound rules are what decide who can start a connection.',
        'SSH, RDP and these databases all use TCP, so a UDP rule on the same numbers does not expose them. Checking each rule is O(r * p) for r rules and p admin ports, which is tiny; real auditors run the same check on every change, not just once.',
      ],
    },
    task: {
      statement: [
        'Write find_open_admin_rules(rules, admin_ports=ADMIN_PORTS). Each rule is a dict with group, protocol ("tcp", "udp", "-1" or "all"), from_port, to_port and cidr. ADMIN_PORTS maps port numbers to names (22 SSH, 3389 RDP, 3306 MySQL, 5432 PostgreSQL, 1433 SQL Server, 6379 Redis, 27017 MongoDB).',
        'Return a list of (group, cidr, exposed_ports) tuples, in the order the rules appear, for every rule whose cidr is the whole internet and that exposes at least one admin port. exposed_ports is the sorted list of admin ports the rule opens. Return the cidr exactly as given.',
      ],
      example:
        'rules = [\n  {"group": "sg-fest-web", "protocol": "tcp", "from_port": 443, "to_port": 443, "cidr": "0.0.0.0/0"},\n  {"group": "sg-fest-web", "protocol": "tcp", "from_port": 22, "to_port": 22, "cidr": "0.0.0.0/0"},\n  {"group": "sg-intern", "protocol": "tcp", "from_port": 3300, "to_port": 3400, "cidr": "::/0"},\n  {"group": "sg-office", "protocol": "tcp", "from_port": 22, "to_port": 22, "cidr": "203.0.113.0/24"},\n]\n\nfind_open_admin_rules(rules)\n  ->  [("sg-fest-web", "0.0.0.0/0", [22]), ("sg-intern", "::/0", [3306, 3389])]',
      rules: [
        'The whole internet means a network with prefix length 0, IPv4 or IPv6, in any spelling (0.0.0.0/0, ::/0, 0::/0), ignoring spaces around it. Use the ipaddress module.',
        'protocol is compared in any case. "tcp" opens from_port to to_port inclusive; "-1" or "all" opens every port; "udp" exposes none of these admin services.',
        'Use the admin_ports argument when it is given.',
        'Standard library only.',
      ],
    },
    hints: [
      'Skip a rule early if its protocol is not tcp, -1 or all, or if its cidr is not a /0.',
      'ipaddress.ip_network(cidr.strip(), strict=False).prefixlen == 0 works for both 0.0.0.0/0 and ::/0, and wrap it in try/except ValueError for junk input.',
      'For tcp: exposed = sorted(p for p in admin_ports if from_port <= p <= to_port); for -1 or all: exposed = sorted(admin_ports). Append the tuple only if exposed is not empty.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Checking only the IPv4 rule. A server with an IPv6 address and a ::/0 rule is just as open, and string checks for "0.0.0.0/0" miss it completely.',
        'Looking only at from_port. A range like 0-65535 or 3000-4000 opens admin ports without naming them, and so does an "all traffic" rule.',
        'Treating "not 0.0.0.0/0" as safe. A /1 is half the internet; real audits also flag very wide ranges and prefer no open admin ports at all, using a bastion host or a session manager instead.',
      ],
    },
    industry: {
      incidents: [],
      tools: ['AWS Security Hub (controls EC2.13 and EC2.14)', 'AWS Systems Manager Session Manager and Fleet Manager', 'Prowler', 'Checkov and other IaC scanners'],
      refs: [
        { label: 'AWS Security Maturity Model: Cleanup risky open admin ports in Security Groups', url: 'https://maturitymodel.security.aws.dev/en/1.-quickwins/risky-open-ports-sg/' },
        { label: 'AWS EC2 User Guide: Security group rules for different use cases', url: 'https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/security-group-rules-reference.html' },
        { label: 'CIS AWS Foundations: no security groups allow ingress from ::/0 to remote server administration ports (Tenable audit item)', url: 'https://www.tenable.com/audits/items/CIS_Amazon_Web_Services_Foundations_v7.0.0_L1.audit:808a56f5f06954752dc665cb30a942ad' },
        { label: 'Python docs: ipaddress module', url: 'https://docs.python.org/3/library/ipaddress.html' },
      ],
    },
    editorial: [
      'Walk the rules once. Normalise the protocol to lower case and drop UDP. Parse the cidr with ipaddress.ip_network(..., strict=False) and keep only prefix length 0, which handles IPv4 and IPv6 and every spelling. Then intersect the rule\'s port range with the admin ports: every admin port for -1 or all, otherwise those between from_port and to_port. Report the rule if the intersection is not empty.',
      'Time is O(r * p) for r rules and p admin ports, and memory is O(r) for the output. With a handful of admin ports that is effectively linear. If the admin list were huge you could sort it once and use bisect to find the ports inside each range in O(log p).',
    ],
    terms: ['firewall', 'port', 'brute-force', 'least-privilege'],
  },
  {
    slug: 'cloud-autoscale-decision',
    title: 'Decide how many servers the autoscaler should run',
    domain: 'cloud',
    side: 'cloud',
    kind: 'code',
    track: 'Cost & scale',
    level: 'Medium',
    points: 200,
    minutes: 30,
    live: true,
    summary: 'Write the decision at the heart of target-tracking autoscaling: desired = ceil(current * metric / target), with a tolerance band, a scale-in cooldown, missing data points and min/max limits.',
    lesson: [
      'At 10 a.m. sharp the IRCTC tatkal window opens and lakhs of people press Book at the same moment. Your summer internship is at a much smaller start-up selling college fest passes, but the shape is the same: quiet all day, then a huge spike when passes drop at 6 p.m. Run 20 servers all day and the bill is painful. Run 2 and the site falls over at 6:01.',
      'An autoscaler watches one number, such as average CPU across the servers, and keeps it near a target you choose, say 50%. If CPU is at 100%, the servers are doing twice the work they should, so you need about twice as many. If it is at 25%, half of them are idle. That is target tracking, and the same formula drives the Kubernetes Horizontal Pod Autoscaler.',
      'The formula alone is not enough. A 4% wobble should not add a server, so there is a tolerance band. Removing servers too quickly after the last change causes flapping, so scale-in waits for a cooldown, while scale-out never waits. Missing readings must not be treated as zero load. And the answer must stay within the group\'s minimum and maximum size. You will write that decision.',
    ],
    hood: {
      text: [
        'Kubernetes documents the rule as desiredReplicas = ceil[currentReplicas * (currentMetricValue / desiredMetricValue)]. With a current value of 200m against a target of 100m the replicas double; at 50m they halve. The control plane skips scaling when the ratio is within a tolerance of 1.0, 0.1 by default, and for scale-down it uses a stabilization window of 300 seconds by default, so it acts on the highest recommendation from the last five minutes.',
        'Rounding up is deliberate. The AWS docs give the example of needing 1.5 more instances: it adds 2, because too few servers is worse than a little extra capacity. Floating point can turn an exact answer such as 8 into 8.000000000000002, and math.ceil then wrongly gives 9, so round to a few decimal places first.',
        'Missing data needs a policy. In EC2 Auto Scaling a metric with missing data points puts the alarm into INSUFFICIENT_DATA and the group does not scale until new data arrives. Kubernetes is more careful still: Pods with missing metrics are assumed to use 100% of the target on a scale-down and 0% on a scale-up, which dampens the change. Here you ignore missing points, and with no valid point at all you keep the current size.',
      ],
    },
    task: {
      statement: [
        'Write desired_capacity(current, samples, target, min_size, max_size, now, last_scale_time=None, cooldown=300, tolerance=0.1).',
        'metric is the mean of the valid samples (skip None and NaN). If there are none, keep current. If abs(metric / target - 1) <= tolerance, keep current. Otherwise desired = ceil(current * metric / target). A scale-in (desired < current) is allowed only if last_scale_time is None or now - last_scale_time >= cooldown; otherwise keep current. Return the result clamped to [min_size, max_size].',
      ],
      example:
        'desired_capacity(3, [88.0, 92.0, 90.0], 45.0, 1, 20, now=1000)                     ->  6\ndesired_capacity(4, [54.0], 50.0, 1, 20, now=1000)                                 ->  4   (ratio 1.08, inside tolerance)\ndesired_capacity(8, [20.0], 50.0, 1, 20, now=1100, last_scale_time=1000)           ->  8   (scale-in waits for the cooldown)\ndesired_capacity(8, [100.0], 50.0, 1, 20, now=1010, last_scale_time=1000)          ->  16  (scale-out never waits)',
      rules: [
        'Round up with math.ceil, after rounding current * metric / target to 6 decimal places to remove floating-point noise.',
        'The tolerance check is inclusive, and so is the cooldown (exactly cooldown seconds later is allowed).',
        'Always clamp the final answer to [min_size, max_size], even when keeping current.',
        'Standard library only.',
      ],
    },
    hints: [
      'Filter first: valid = [s for s in samples if s is not None and not math.isnan(s)]. No valid samples means no decision.',
      'Check the tolerance on the ratio before computing a new size, then compute desired = math.ceil(round(current * metric / target, 6)).',
      'The cooldown only applies when desired < current. Write a small clamp(n) = max(min_size, min(max_size, n)) and use it on every return path.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Rounding to the nearest integer or truncating. 3.6 servers becomes 3 or 4 at random, and under load the group stays one server short.',
        'Applying the cooldown to scale-out too. During a ticket rush, waiting five minutes to add capacity means five minutes of errors.',
        'Treating a missing reading as 0% CPU. A monitoring hiccup then looks like no load, and the autoscaler removes servers in the middle of a spike.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Amazon S3 disruption in us-east-1',
          year: '2017',
          text: 'On 28 February 2017 an authorised engineer ran a playbook command to remove a few servers, but one input was entered incorrectly and a much larger set was removed, forcing two core S3 subsystems to restart. Afterwards AWS changed the tool to remove capacity more slowly and added safeguards so it cannot take a subsystem below its minimum required capacity, the same idea as min_size and a slow scale-in.',
          url: 'https://aws.amazon.com/message/41926/',
        },
      ],
      tools: ['Kubernetes Horizontal Pod Autoscaler', 'Amazon EC2 Auto Scaling target tracking', 'KEDA (event-driven autoscaling for Kubernetes)', 'Prometheus and CloudWatch metrics'],
      refs: [
        { label: 'Kubernetes docs: Horizontal Pod Autoscaling (algorithm, tolerance, stabilization window)', url: 'https://kubernetes.io/docs/concepts/workloads/autoscaling/horizontal-pod-autoscale/' },
        { label: 'AWS docs: Target tracking scaling policies for Amazon EC2 Auto Scaling', url: 'https://docs.aws.amazon.com/autoscaling/ec2/userguide/as-scaling-target-tracking.html' },
        { label: 'AWS: Summary of the Amazon S3 Service Disruption in the Northern Virginia (US-EAST-1) Region', url: 'https://aws.amazon.com/message/41926/' },
      ],
    },
    editorial: [
      'Treat it as a pipeline of guards. Clean the samples and bail out with clamp(current) if none are left. Compute the ratio and bail out again if it is within the tolerance. Compute the raw size with a rounded ceil. If that is a scale-in and the last action was less than cooldown seconds ago, hold at current. Clamp on the way out. Each guard matches a real behaviour of production autoscalers, and keeping them in that order makes the function easy to test.',
      'The work is O(n) for n samples to filter and average, with O(n) memory for the filtered list (or O(1) with a running sum and count). Everything after the mean is constant time. Real autoscalers run this every few seconds per group, so it must be cheap and, more importantly, predictable.',
    ],
    terms: ['mean-median'],
  },
  {
    slug: 'cloud-iac-drift',
    title: 'Plan the changes: desired config vs what is running',
    domain: 'cloud',
    side: 'cloud',
    kind: 'code',
    track: 'Infrastructure as code',
    level: 'Medium',
    points: 200,
    minutes: 30,
    live: true,
    summary: 'Compare the resources your config wants with the resources actually running, like terraform plan: list what to create, update in place, replace or delete, ignoring computed attributes.',
    lesson: [
      'In your internship at a Bengaluru start-up, the senior engineer refuses to let anyone click around in the cloud console. Every server, bucket and firewall rule lives in a config file in Git. When you want a bigger server for the placement-drive demo, you change one line, open a pull request, and the pipeline prints a plan before anything is touched.',
      'That plan is a diff between two pictures: what the config says should exist, and what is actually running. New entries get created, entries removed from the config get destroyed, and changed attributes get updated. Some changes cannot be made to a running resource at all. You cannot swap the disk image (AMI) of a running server or move it to another region, so the tool destroys it and creates a replacement, which matters a lot if that server holds data.',
      'The running copy also has values nobody wrote in the config, such as the id and ARN the provider assigns. Those must be ignored, or every plan would want to change everything. On the other hand, a setting someone added by hand in the console is drift, and the plan should show it. You will write that comparison.',
    ],
    hood: {
      text: [
        'Terraform marks each resource in a plan with a symbol: + create, - destroy, ~ update in-place, and -/+ destroy and then create replacement. The attribute that causes a replacement is marked "# forces replacement", and values the provider will fill in show as (known after apply). The last line counts the work, for example "Plan: 0 to add, 1 to change, 0 to destroy."',
        'Underneath it is a dictionary diff. Take the union of addresses from both sides: only desired means create, only actual means delete, both means compare. For a pair, take the union of attribute keys, drop the computed ones, and keep the keys whose values differ. If any of them is immutable the action is replace, otherwise update. Python compares nested dicts and lists by value, so tags that hold the same items in a different key order are equal.',
        'A replace is really two operations, so it counts once in "to add" and once in "to destroy". Sorting the plan by address makes it stable, which is what lets reviewers diff one plan against the next.',
      ],
    },
    task: {
      statement: [
        'Write plan_changes(desired, actual, immutable=IMMUTABLE, computed=COMPUTED). desired and actual map a resource address (such as "aws_instance.web") to a dict of attributes.',
        'Return a list of (action, address, changed) sorted by address, where action is "create" (only in desired, changed = []), "delete" (only in actual, changed = []), "update" or "replace" (changed = sorted names of differing attributes). Leave out resources with no changes. Also write plan_summary(plan) returning "Plan: A to add, C to change, D to destroy."',
      ],
      example:
        'desired = {"aws_instance.web": {"ami": "ami-0fest2028", "instance_type": "t3.small", "region": "ap-south-1"},\n           "aws_s3_bucket.posters": {"region": "ap-south-1"}}\nactual  = {"aws_instance.web": {"ami": "ami-0fest2027", "instance_type": "t3.micro", "region": "ap-south-1", "id": "i-0000001"},\n           "aws_instance.old_quiz": {"ami": "ami-0fest2027", "region": "ap-south-1", "id": "i-0000002"}}\n\nplan_changes(desired, actual)\n  ->  [("delete", "aws_instance.old_quiz", []),\n       ("replace", "aws_instance.web", ["ami", "instance_type"]),\n       ("create", "aws_s3_bucket.posters", [])]\nplan_summary(...)  ->  "Plan: 2 to add, 0 to change, 2 to destroy."',
      rules: [
        'Ignore attributes in computed. An attribute missing on one side counts as None.',
        'If any changed attribute is in immutable, the action is replace; the changed list still names every changed attribute.',
        'Use the immutable and computed arguments when given. Defaults: IMMUTABLE = {"region", "ami", "availability_zone"}, COMPUTED = {"id", "arn", "public_ip"}.',
        'A replace counts in both "to add" and "to destroy". Standard library only.',
      ],
    },
    hints: [
      'Loop over sorted(set(desired) | set(actual)) so creates, deletes and changes come out in address order in one pass.',
      'For a resource on both sides: changed = sorted(k for k in set(want) | set(have) if k not in computed and want.get(k) != have.get(k)).',
      'action = "replace" if any(k in immutable for k in changed) else "update". In the summary, count create and replace as add, delete and replace as destroy.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Comparing only the keys in the config. Then a setting someone added by hand in the console never shows up, and the drift stays forever.',
        'Forgetting computed attributes. Every resource then looks changed because its id is not in the config, and reviewers learn to ignore the plan.',
        'Treating a replace like an update. -/+ on a database or a server with local data means the old one is destroyed; reviewers must notice it before apply, not after.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Amazon S3 disruption in us-east-1',
          year: '2017',
          text: 'On 28 February 2017 an engineer following an established playbook ran a command in which one input was entered incorrectly, removing far more servers than intended and taking S3 in us-east-1 down for hours. It is a widely cited example of why infrastructure changes should be previewed and limited before they run, which is the job of a plan step.',
          url: 'https://aws.amazon.com/message/41926/',
        },
      ],
      tools: ['Terraform and OpenTofu (plan / apply)', 'Pulumi (preview)', 'AWS CloudFormation change sets', 'Atlantis and other pull-request plan bots'],
      refs: [
        { label: 'HashiCorp tutorial: Create a Terraform plan', url: 'https://developer.hashicorp.com/terraform/tutorials/cli/plan' },
        { label: 'HashiCorp tutorial: Manage infrastructure (update in-place and replacement examples)', url: 'https://developer.hashicorp.com/terraform/tutorials/aws-get-started/aws-change' },
        { label: 'HashiCorp tutorial: Change infrastructure on Google Cloud ("-/+" and "forces replacement")', url: 'https://developer.hashicorp.com/terraform/tutorials/gcp-get-started/google-cloud-platform-change' },
        { label: 'AWS: Summary of the Amazon S3 Service Disruption (February 2017)', url: 'https://aws.amazon.com/message/41926/' },
      ],
    },
    editorial: [
      'One sorted pass over the union of addresses does it. Missing on one side gives create or delete. Present on both gives an attribute diff over the union of keys minus the computed ones, using .get so a missing key is None. Any immutable key in the diff turns the update into a replace. The summary is three counts, with replace counted on both sides because it destroys one resource and creates another.',
      'With R resources and A attributes each, the diff is O(R * A) time plus O(R log R) to sort the addresses, and O(R) memory for the plan. Real tools do the same comparison against a state file, then ask the provider which attributes force replacement instead of using a fixed set.',
    ],
    terms: ['json', 'git', 'hash-map'],
  },
  {
    slug: 'cloud-sla-math',
    title: 'Work out the uptime of a whole system (composite SLA)',
    domain: 'cloud',
    side: 'cloud',
    kind: 'code',
    track: 'Networking & resilience',
    level: 'Medium',
    points: 200,
    minutes: 25,
    live: true,
    summary: 'Combine component availabilities into the availability of a whole system: multiply in series, use 1 - product of failure chances in parallel, recurse through nested groups, and turn the answer into minutes of downtime per month.',
    lesson: [
      'The college fest app has a load balancer, two web servers and a database. Each cloud service promises something like 99.9% or 99.95% uptime. The faculty coordinator asks a simple question: "So can we promise 99.9% for results day?" Adding the numbers or taking the smallest one both give the wrong answer.',
      'When parts are in series, every part must be up for the system to be up, so their availabilities multiply and the total is always lower than the weakest part. Two parts at 99.95% each give about 99.9%. When parts are redundant copies in parallel, the system is down only if every copy is down at once, so you multiply the chances of failure instead: two copies at 99.7% give 1 - 0.003 x 0.003 = 99.9991%.',
      'Real systems mix both, like a load balancer in series with a pair of web servers and a pair of database replicas, so the calculation is naturally recursive. And a percentage is hard to feel, so you will also convert it into minutes of allowed downtime in a 30-day month: 99.9% leaves 43.2 minutes, 99.99% only 4.32.',
    ],
    hood: {
      text: [
        'Availability is the probability that a component is up at a random moment. If failures are independent, the probability that all n series parts are up is the product a1 * a2 * ... * an. For parallel copies, the probability that all are down is (1 - a1) * (1 - a2) * ..., so the group is up with probability 1 minus that. Google Cloud\'s worked example uses exactly these: .9995 * .9995 = 0.999 for serial services, and 1 - (.003 * .003) = 0.999991 for two redundant replicas at 99.7%.',
        'A nested description such as ("series", [0.9999, ("parallel", [0.995, 0.995])]) is a tree: numbers are leaves, tuples are inner nodes. A recursive function evaluates the children first and then combines them, visiting each node once. Microsoft\'s Well-Architected guidance gives the series case as 99.95% x 99.99999% = about 99.95% and builds a whole application\'s target from such composite figures.',
        'The independence assumption is the big caveat. Two copies in the same data centre can fail together (power, network, a bad deploy), so real redundancy spreads copies across zones or regions. A 30-day month has 30 x 24 x 60 = 43,200 minutes, so allowed downtime is (1 - a) x 43,200.',
      ],
    },
    task: {
      statement: [
        'Write availability(node). node is a number from 0 to 1 (one component), or ("series", [children]), or ("parallel", [children]), where children are nodes too. Return the availability of the whole system as a float.',
        'Write downtime_minutes(a, days=30) returning the allowed downtime in minutes over that many days. Raise ValueError for a number outside 0..1, an unknown kind or an empty child list, at any depth.',
      ],
      example:
        'availability(("series", [0.9995, 0.9995]))                      ->  0.99900025\navailability(("parallel", [0.997, 0.997]))                      ->  0.999991\navailability(("series", [0.9999, ("parallel", [0.995, 0.995])]))  ->  0.9998750025\ndowntime_minutes(0.999)                                        ->  43.2',
      rules: [
        'Series: multiply the children. Parallel: 1 - product of (1 - child).',
        'Assume components fail independently.',
        'Tests compare floats with math.isclose, so tiny rounding differences are fine.',
        'Standard library only.',
      ],
    },
    hints: [
      'Base case first: if node is a number, check it is between 0 and 1 and return it.',
      'Otherwise unpack kind, children = node, validate both, and call availability on every child.',
      'Series: start total = 1.0 and multiply. Parallel: start down = 1.0, multiply by (1 - a), return 1 - down. Downtime is (1 - a) * days * 24 * 60.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Multiplying parallel copies as if they were in series, which makes adding a spare server look like it lowers uptime.',
        'Taking the weakest component as the system\'s SLA. In series the whole is always lower than the weakest part.',
        'Trusting the parallel formula for copies that share a failure: same zone, same power, same config push. The 2017 S3 outage even took down the AWS status dashboard\'s admin console, because it depended on S3 itself.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Amazon S3 disruption in us-east-1',
          year: '2017',
          text: 'On 28 February 2017 a mistyped input to a capacity-removal command took down S3 in us-east-1 from about 9:37 AM PST until the subsystems fully recovered at 1:54 PM PST. The AWS Service Health Dashboard could not be updated for part of that time because its admin console depended on S3, and AWS changed it to run across multiple regions: a hidden series dependency in action.',
          url: 'https://aws.amazon.com/message/41926/',
        },
      ],
      tools: ['Azure Well-Architected Framework reliability guidance', 'Google Cloud Architecture Framework', 'AWS Well-Architected Reliability Pillar', 'Prometheus and Grafana SLO dashboards'],
      refs: [
        { label: 'Google Cloud blog: Composite availability, calculating the overall availability of cloud infrastructure (2022)', url: 'https://cloud.google.com/blog/products/devops-sre/composite-cloud-availability' },
        { label: 'Microsoft Learn: Recommendations for defining reliability targets (composite SLOs)', url: 'https://learn.microsoft.com/en-us/azure/well-architected/reliability/metrics' },
        { label: 'AWS: Summary of the Amazon S3 Service Disruption in the Northern Virginia (US-EAST-1) Region', url: 'https://aws.amazon.com/message/41926/' },
      ],
    },
    editorial: [
      'Recursion matches the shape of the input. A number is a leaf: validate it and return it. A tuple is a group: validate the kind and the list, evaluate every child, then fold the results, multiplying availabilities for series and multiplying failure chances for parallel. Validation inside the recursion means a bad value deep in the tree is caught too. Downtime is a one-line unit conversion.',
      'Each node is visited once, so the time is O(n) for n nodes, and the recursion uses O(d) stack for depth d. Python\'s default recursion limit is about 1,000, which is plenty for real architectures; a very deep tree could be evaluated with an explicit stack instead.',
    ],
    terms: ['recursion', 'risk', 'tree'],
  },
] satisfies Challenge[]
