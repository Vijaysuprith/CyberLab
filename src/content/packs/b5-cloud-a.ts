import type { Challenge } from '../challenges'

// Batch 5, Cloud Computing (part A): access policies, public buckets, Kubernetes manifests and a bill estimate
// (code in ../<slug>/*.py). Everything runs on the Python standard library: no cloud account, no network.
export default [
  {
    slug: 'cloud-iam-least-privilege',
    title: 'Shrink an over-permissive access policy',
    domain: 'cloud',
    side: 'cloud',
    kind: 'patch',
    track: 'Identity & access',
    level: 'Easy',
    points: 100,
    minutes: 20,
    live: true,
    summary: 'The fest website\'s deploy role can do anything in the whole cloud account. Rewrite its policy so it can only publish the site, and can never read the registration exports.',
    lesson: [
      'Two weeks before Aarohan, your college fest, the web team moves the fest site to cloud storage. A GitHub Actions job builds the site and uploads it to a bucket called aarohan-fest-site. To get it working in time, a senior gave the job\'s role a policy with "Action": "*" and "Resource": "*". It works. It also means anyone who steals that deploy key can create users, start servers on the college card and download every file in every bucket.',
      'Least privilege means giving an identity exactly the actions it needs on exactly the resources it needs, and nothing else. The deploy job lists the bucket, reads, uploads and deletes site files. That is four actions on one bucket. The same bucket also has a registrations/ folder with exported sign-ups and students\' phone numbers, which the deploy job has no reason to touch.',
      'You will fix build_deploy_policy(bucket) so it returns that small policy. The tests check it with a simplified IAM-style evaluator: they ask "is this action on this resource allowed?" for requests the job must be able to make, and for requests a thief would love to make.',
    ],
    hood: {
      text: [
        'An AWS IAM policy is JSON: a Version (use "2012-10-17") and a list of Statements, each with an Effect (Allow or Deny), an Action (like "s3:GetObject") and a Resource (an ARN like "arn:aws:s3:::aarohan-fest-site/index.html"). Bucket-level actions such as s3:ListBucket act on the bucket ARN; object actions such as s3:GetObject act on "arn:aws:s3:::bucket/key", which is why you usually need two Allow statements.',
        'Evaluation starts from "no". AWS documents that a principal is denied by default (an implicit deny), that any matching Allow can grant access, and that an explicit Deny in any applicable policy overrides every Allow. That is why a Deny on registrations/* protects the folder even though another statement allows bucket/*.',
        'Wildcards: * matches any run of characters and ? matches exactly one, and in a resource ARN * also matches across /. Action names are case-insensitive. A trailing * in the wrong place is a classic leak: "arn:aws:s3:::fest-site*" also matches a bucket named fest-site-backup.',
      ],
    },
    task: {
      statement: [
        'Fix build_deploy_policy(bucket). Return a policy dict with "Version": "2012-10-17" and a "Statement" list.',
        'The role must be allowed s3:ListBucket on the bucket, and s3:GetObject, s3:PutObject and s3:DeleteObject on objects in it. Everything else must be denied, and every action on bucket/registrations/* must be explicitly denied.',
      ],
      example:
        'p = build_deploy_policy("aarohan-fest-site")\n\nis_allowed(p, "s3:PutObject", "arn:aws:s3:::aarohan-fest-site/index.html")              ->  True\nis_allowed(p, "s3:GetObject", "arn:aws:s3:::aarohan-fest-site/registrations/teams.csv")  ->  False\nis_allowed(p, "iam:CreateUser", "arn:aws:iam::111122223333:user/ghost")               ->  False',
      rules: [
        'Action and Resource may be a string or a list of strings.',
        'No Allow statement may use Action "*" or "s3:*", or Resource "*".',
        'Use the bucket argument; do not hard-code the fest bucket name.',
        'The tests\' is_allowed: an explicit Deny wins, then any Allow, otherwise denied. * and ? are wildcards.',
      ],
    },
    hints: [
      'Write down the two kinds of resource the job touches: the bucket itself, and the objects inside it. They have different ARNs.',
      'One Allow for s3:ListBucket on "arn:aws:s3:::" + bucket, one Allow for the three object actions on that ARN + "/*". Watch out: bucket + "*" would also match look-alike buckets.',
      'Add a third statement: {"Effect": "Deny", "Action": ["s3:*"], "Resource": [bucket_arn + "/registrations/*"]}. A Deny may use wildcards; it can only take access away.',
    ],
    flip: {
      title: 'How attackers get around this',
      points: [
        'They look for a different identity with more power: an old access key, a CI token with admin rights, or a role the deploy role is allowed to assume.',
        'They hunt for permissions that let them raise their own: iam:PutRolePolicy, iam:AttachRolePolicy or iam:PassRole on a powerful role turns a small policy into a big one.',
        'They abuse what is allowed: a role that can s3:PutObject on the website bucket can still deface the site or plant malicious JavaScript, so deploy keys still need protecting and short lifetimes.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Capital One',
          year: '2019',
          text: 'Announced on 29 July 2019 and affecting about 100 million people in the US and 6 million in Canada. Through a misconfigured web application firewall, the attacker obtained temporary credentials for the firewall\'s IAM role, which could list and read files in S3 buckets far beyond what a firewall needs.',
          url: 'https://krebsonsecurity.com/2019/08/what-we-can-learn-from-the-capital-one-hack/',
        },
      ],
      tools: ['AWS IAM Access Analyzer (policy validation and unused access)', 'IAM policy simulator', 'Checkov and tfsec for policies in Terraform', 'Google Cloud IAM Recommender'],
      refs: [
        { label: 'AWS IAM: policy evaluation logic (explicit deny overrides allow)', url: 'https://docs.aws.amazon.com/IAM/latest/UserGuide/reference_policies_evaluation-logic_policy-eval-basics.html' },
        { label: 'AWS IAM: explicit and implicit denies', url: 'https://docs.aws.amazon.com/IAM/latest/UserGuide/reference_policies_evaluation-logic_AccessPolicyLanguage_Interplay.html' },
        { label: 'AWS IAM: Resource element and wildcards', url: 'https://docs.aws.amazon.com/IAM/latest/UserGuide/reference_policies_elements_resource.html' },
        { label: 'Dark Reading: Capital One breach affects 100M US citizens, 6M Canadians', url: 'https://www.darkreading.com/cloud-security/capital-one-breach-affects-100m-us-citizens-6m-canadians' },
      ],
    },
    editorial: [
      'Split the permissions by resource type. s3:ListBucket goes on the bucket ARN, the three object actions go on bucket_arn + "/*", and a Deny on bucket_arn + "/registrations/*" fences off the sensitive folder whatever any other statement says. Name every action explicitly instead of s3:*, which also covers PutBucketPolicy, DeleteBucket and PutObjectAcl.',
      'The policy is a constant-size dict, O(1) to build. Evaluating a request is O(statements x patterns), which is why real policies stay short. In practice you would also check the policy with a validator such as IAM Access Analyzer, and later trim it again using the actions the role actually used.',
    ],
    terms: ['least-privilege', 'json'],
  },
  {
    slug: 'cloud-public-bucket',
    title: 'Find the storage bucket open to the world',
    domain: 'cloud',
    side: 'cloud',
    kind: 'code',
    track: 'Identity & access',
    level: 'Easy',
    points: 100,
    minutes: 20,
    live: true,
    summary: 'A startup exports the settings of all 15 of its storage buckets. Work out from ACLs, bucket policies and Block Public Access flags which bucket anyone on the internet can read.',
    lesson: [
      'You are a summer intern at Chaiwala Labs, a small startup in Pune. A customer emails the founder: "Your payroll export showed up in a search engine." The founder dumps the settings of every storage bucket into one file and asks you to find which bucket is open to the world, before lunch.',
      'Three things decide whether a bucket is public. Its ACL can grant access to everyone (AllUsers) or to any AWS account at all (AuthenticatedUsers). Its bucket policy can Allow a Principal of "*". And four Block Public Access switches, on the bucket or on the whole account, can switch those grants off.',
      'The trap is that two of those switches only block new settings. BlockPublicAcls and BlockPublicPolicy stop someone from saving a public ACL or policy, but they do nothing about one that is already there. The other two, IgnorePublicAcls and RestrictPublicBuckets, are the ones that neutralise existing grants. You will write the check that reads all of this correctly.',
    ],
    hood: {
      text: [
        'An S3 ACL is a list of grants: grantee plus permission. Two predefined groups matter here. AWS documents AllUsers as "anyone in the world", signed or anonymous, and AuthenticatedUsers as any AWS account, which is effectively anyone willing to sign up.',
        'A bucket policy is the same JSON language as IAM. A statement with Effect Allow and Principal "*" (or {"AWS": "*"}) applies to everyone. Real AWS treats some conditions, such as a fixed source IP range, as making a statement non-public; in this exercise any Condition counts as non-public to keep it simple.',
        'Block Public Access has four settings. AWS documents that BlockPublicAcls rejects new public ACLs and BlockPublicPolicy rejects new public bucket policies, while IgnorePublicAcls makes S3 ignore all public ACLs and RestrictPublicBuckets limits a public-policy bucket to AWS services and the owner account. A setting applies if it is on for the bucket or for the account.',
      ],
    },
    task: {
      statement: [
        'Write find_public_buckets(buckets, account_block=None). Each bucket is a dict with "name", "acl" (list of {"grantee", "permission"}), "policy" (a dict with "Statement", or None) and "block_public_access" (the four flags). account_block holds the same four flags for the whole account, or None.',
        'Return the sorted list of names of buckets readable by the world.',
      ],
      example:
        'fest-photos  acl: [{"grantee": "AllUsers", "permission": "READ"}], flags all False\nfest-site    policy: Allow Principal "*" s3:GetObject, flags: RestrictPublicBuckets True\nfest-backup  policy: Allow Principal {"AWS": "*"}, flags: BlockPublicPolicy True\n\nfind_public_buckets(buckets)  ->  ["fest-backup", "fest-photos"]',
      rules: [
        'Public by ACL: a grant to "AllUsers" or "AuthenticatedUsers", unless IgnorePublicAcls is on (bucket or account).',
        'Public by policy: an Allow statement with Principal "*", {"AWS": "*"} or {"AWS": [..., "*", ...]} and no Condition, unless RestrictPublicBuckets is on (bucket or account). Deny statements never make a bucket public.',
        'BlockPublicAcls and BlockPublicPolicy do not change the answer: they only stop new settings.',
        'Any key may be missing; treat it as empty or False.',
      ],
    },
    hints: [
      'Write three small helpers: does the ACL have a public grant, does the policy have a public statement, and is a flag on (bucket OR account).',
      'Principal can be the string "*" or a dict whose "AWS" value is a string or a list. Normalise to a list before checking for "*".',
      'public = (public_acl and not flag("IgnorePublicAcls")) or (public_policy and not flag("RestrictPublicBuckets")). Use (b.get("policy") or {}) so None does not crash.',
    ],
    flip: {
      title: 'How attackers get around this',
      points: [
        'They do not need to guess much: bucket names often follow the company or app name, so attackers try names like company-backup or company-dev and see which ones answer.',
        'A bucket can be private while single objects are public through object ACLs, or shared through presigned URLs that leak in logs and chats. Defenders turn on IgnorePublicAcls at the account level and keep presigned URL lifetimes short.',
        'A policy that grants a specific but unknown outside account is not "public" by this check, yet it can still leak data. Real audits also list every cross-account principal.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Verizon customer records via a vendor bucket',
          year: '2017',
          text: 'UpGuard researchers found an open S3 bucket belonging to NICE Systems, a Verizon vendor, holding records on roughly 14 million Verizon customers (Verizon disputed the count). It was readable by anyone who found its address.',
          url: 'https://www.theregister.com/2017/07/12/14m_verizon_customers_details_out/',
        },
        {
          name: 'Amazon S3 Block Public Access launched',
          year: '2018',
          text: 'On 15 November 2018 AWS added account-wide and per-bucket settings that override any policy or ACL that would allow public access, and recommended turning them on for any bucket that does not need to be public.',
          url: 'https://aws.amazon.com/about-aws/whats-new/2018/11/introducing-amazon-s3-block-public-access/',
        },
      ],
      tools: ['Amazon S3 Block Public Access', 'IAM Access Analyzer for S3', 'AWS Config managed rules', 'Prowler and ScoutSuite cloud audits'],
      refs: [
        { label: 'Amazon S3 API: PublicAccessBlockConfiguration (the four settings)', url: 'https://docs.aws.amazon.com/AmazonS3/latest/API/API_PublicAccessBlockConfiguration.html' },
        { label: 'Amazon S3: Access control list (ACL) overview (AllUsers, AuthenticatedUsers)', url: 'https://docs.aws.amazon.com/AmazonS3/latest/userguide/acl-overview.html' },
        { label: 'Amazon S3: Blocking public access to your storage', url: 'https://docs.aws.amazon.com/AmazonS3/latest/userguide/access-control-block-public-access.html' },
      ],
    },
    editorial: [
      'Decide two things per bucket. Is there a public grant in the ACL, and is it still in force (IgnorePublicAcls off on both bucket and account)? Is there an Allow to "*" with no Condition in the policy, and is it still in force (RestrictPublicBuckets off on both)? Either one makes the bucket public. Normalising Principal to a list and using .get with defaults keeps the code safe on partial dumps.',
      'Each bucket is checked once, so the run is O(total grants + statements) time and O(public buckets) extra space, plus a sort of the result. Real tools such as IAM Access Analyzer do a far more complete job, reasoning about every condition key, but the account-level IgnorePublicAcls plus RestrictPublicBuckets switches are the quick fix that closes most of these leaks.',
    ],
  },
  {
    slug: 'cloud-k8s-deployment',
    title: 'Write a deployment that passes checks',
    domain: 'cloud',
    side: 'cloud',
    kind: 'code',
    track: 'Infrastructure as code',
    level: 'Medium',
    points: 200,
    minutes: 30,
    live: true,
    summary: 'Before the placement portal goes on the college\'s Kubernetes cluster, review its Deployment: replicas, selector, image tags, resources, probes and running as non-root.',
    lesson: [
      'Placement season is close and your team built the portal the training and placement cell will use: company drives, eligibility lists, interview slots. On drive day hundreds of students refresh it at 9 am. The department lends you a small Kubernetes cluster, and the lab in-charge will only apply manifests that pass a review script. You are writing that script.',
      'A Deployment tells Kubernetes "keep N copies of this container running". kubectl reads it as a YAML file, and YAML parses into plain nested dictionaries and lists, so in Python a manifest is exactly the dict you see in the tests. One replica means one crash takes the portal down. An image tagged latest means nobody knows which version is running. A container without probes keeps getting traffic while it is stuck.',
      'You will write check_deployment(manifest), which returns a sorted list of short problem codes, such as "replicas" or "readiness:api", or an empty list when the manifest is ready to apply. Teams run checks like this in CI with tools such as kube-linter and Checkov.',
    ],
    hood: {
      text: [
        'A Deployment\'s spec.selector.matchLabels says which pods it owns, and spec.template.metadata.labels are the labels each new pod gets. Every matchLabels pair must appear in the template labels. spec.replicas is the number of pods; if you leave it out it defaults to 1.',
        'The Kubernetes docs say a failing liveness probe makes the kubelet restart the container, while a failing readiness probe removes the pod from the Service\'s endpoints so it stops receiving traffic. Resource requests are what the scheduler uses to choose a node; limits are enforced while running: going over the CPU limit is throttled, going over the memory limit can get the container OOM-killed.',
        'An image reference is registry/path:tag or path@sha256:digest. With no tag, Kubernetes assumes latest, and its docs advise avoiding latest in production because it is hard to track and roll back. A colon before the last / is a registry port (registry.campus.example:5000/web), not a tag. The Restricted Pod Security Standard requires runAsNonRoot: true, set on the pod or on each container (a container setting overrides the pod), and forbids runAsUser 0.',
      ],
    },
    task: {
      statement: [
        'Write check_deployment(manifest). Return a sorted list of problem codes; an empty list means it passes.',
        'Manifest-level codes: "not-a-deployment" (kind is not "Deployment"), "replicas" (replicas missing or below 2), "selector" (matchLabels empty, or any pair missing from the template labels). Per container, with its name: "image-tag:<name>", "resources:<name>", "liveness:<name>", "readiness:<name>", "run-as-root:<name>".',
      ],
      example:
        'manifest = {"kind": "Deployment",\n            "spec": {"selector": {"matchLabels": {"app": "placement-api"}},\n                     "template": {"metadata": {"labels": {"app": "placement-api"}},\n                                  "spec": {"containers": [{"name": "api", "image": "placement-api:latest"}]}}}}\n\ncheck_deployment(manifest)\n  ->  ["image-tag:api", "liveness:api", "readiness:api", "replicas", "resources:api", "run-as-root:api"]',
      rules: [
        'image-tag: no tag, an empty tag or "latest" is a problem; an image with @sha256: is pinned and fine. Look for the tag only after the last /.',
        'resources: requests and limits must both have cpu and memory.',
        'liveness / readiness: livenessProbe and readinessProbe must be present and non-empty.',
        'run-as-root: the effective runAsNonRoot (container value, else pod value) must be True, and the effective runAsUser must not be 0.',
        'Missing keys must not crash. Report each code once.',
      ],
    },
    hints: [
      'Walk the dict with .get(key) or {} at every level: spec, template, template.spec, containers. Collect codes in a set and return sorted(set).',
      'For the image, take image.rsplit("/", 1)[-1]; if it has no ":" there is no tag. Check for "@sha256:" first.',
      'For root: sc = container.get("securityContext") or {}; non_root = sc.get("runAsNonRoot", pod_sc.get("runAsNonRoot")); user = sc.get("runAsUser", pod_sc.get("runAsUser")); ok if non_root is True and user != 0.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Checking image.endswith(":latest") only. "nginx" with no tag is also latest, and "registry.example:5000/web" has a colon that is a port, not a tag.',
        'Reading only the pod-level securityContext. A container can override it with runAsNonRoot: false, and the container value wins.',
        'Using the same endpoint for liveness and readiness that also checks the database. When the database is slow, every pod fails liveness and Kubernetes restarts them all at once, turning a slowdown into an outage.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Tesla Kubernetes console',
          year: '2018',
          text: 'Researchers at RedLock reported that Tesla had a Kubernetes administrative console that was not password-protected, and that intruders used it to run cryptocurrency mining in Tesla\'s cloud account.',
          url: 'https://techcrunch.com/2018/02/20/poor-cloud-security-let-hackers-mine-cryptocurrency-on-teslas-dime/',
        },
      ],
      tools: ['kubectl and kubectl apply --dry-run=server', 'kube-linter', 'Checkov and Kubescape', 'Pod Security Admission (built into Kubernetes)'],
      refs: [
        { label: 'Kubernetes: Liveness, readiness and startup probes', url: 'https://kubernetes.io/docs/concepts/configuration/liveness-readiness-startup-probes/' },
        { label: 'Kubernetes: Resource management for pods and containers', url: 'https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/' },
        { label: 'Kubernetes: Images (avoid :latest in production; no tag means latest)', url: 'https://kubernetes.io/docs/concepts/containers/images/' },
        { label: 'Kubernetes: Pod Security Standards (Restricted: runAsNonRoot)', url: 'https://kubernetes.io/docs/concepts/security/pod-security-standards/' },
      ],
    },
    editorial: [
      'Read the manifest defensively, top-down: kind, replicas (default 1), selector against template labels, then each container in turn. Put each check in its own small helper (image, resources, non-root) so the rules stay readable, and gather codes into a set so nothing is reported twice. The effective security setting is "container value if present, else pod value", which a two-argument dict.get expresses in one line.',
      'The work is O(L + C) for L selector labels and C containers, with O(P) space for the problems found. In a real pipeline this runs in CI on every pull request and again at admission time in the cluster, so a manifest that skips the review still cannot get past the cluster\'s own Pod Security rules.',
    ],
  },
  {
    slug: 'cloud-bill-estimate',
    title: 'Estimate a monthly cloud bill',
    domain: 'cloud',
    side: 'cloud',
    kind: 'code',
    track: 'Cost & scale',
    level: 'Easy',
    points: 100,
    minutes: 15,
    live: true,
    summary: 'Turn a list of servers, disks and data transfer into a monthly estimate with made-up prices: 730 hours a month, a free tier per item, and money rounded half up to the paisa with Decimal.',
    lesson: [
      'Your startup internship has a simple first task. The founder wants to know what the new app will cost each month before switching it on: two small servers, a 40 GB disk and some data going out to users. The cloud gives a price per hour or per GB, and you have to turn that into one number in rupees that the founder can put in a spreadsheet.',
      'Three conventions make estimates line up with a real bill. A month is counted as 730 hours (365 x 24 / 12). Each item has a free allowance taken off first. And money is never stored in a float: 0.1 + 0.2 is not 0.3 in binary floating point, so you use Python\'s decimal module and round each line half up to two places.',
      'The prices in this challenge belong to an invented provider, "Nimbus Cloud", and are made up for practice. Real providers charge different amounts in different regions, and their prices change, so always check the provider\'s current pricing page or calculator for a real estimate.',
    ],
    hood: {
      text: [
        'AWS\'s own Pricing Calculator states that it assumes 730 hours in a month (365 days x 24 hours / 12 months). A server that runs the whole month is therefore 730 instance-hours; one that runs only during college hours is far fewer, which is why stopping dev machines at night saves real money.',
        'A float stores binary fractions, so 7.15 is really 7.1500000000000003552713678800500929355621337890625 and 0.715 rounds down to 0.71. Decimal("7.15") is exact. Build Decimals from strings (Decimal(str(x))), because Decimal(0.1) copies the float\'s binary error.',
        'Rounding mode matters at the half. Decimal\'s default context uses round-half-even (banker\'s rounding), so Decimal("110.825").quantize(Decimal("0.01")) gives 110.82, and float round() depends on whichever binary value sits just above or below the half. Billing usually rounds half up, which you ask for with quantize(Decimal("0.01"), rounding=ROUND_HALF_UP).',
      ],
    },
    task: {
      statement: [
        'Write estimate_bill(usage, prices=PRICES). usage is a list of {"sku": str, "count": number, "hours": number (optional)}. prices maps each sku to {"unit": "hour" | "gb-month" | "gb" | "million", "price": str, "free": number}.',
        'Return {"lines": {sku: Decimal}, "total": Decimal}: one line per sku used and the total, all Decimals with two decimal places.',
      ],
      example:
        'usage = [{"sku": "vm.small", "count": 2},      # 2 servers x 730 h = 1460 h\n         {"sku": "disk.ssd", "count": 40},\n         {"sku": "egress",   "count": 25.5}]\n\nestimate_bill(usage)\n  -> {"lines": {"vm.small": Decimal("1496.00"),   # (1460 - 100 free) x 1.10\n                "disk.ssd": Decimal("65.00"),     # (40 - 30 free) x 6.50\n                "egress":   Decimal("110.83")},   # (25.5 - 10 free) x 7.15 = 110.825\n      "total": Decimal("1671.83")}',
      rules: [
        'For unit "hour", units = count x hours, with hours defaulting to 730. For other units, units = count.',
        'Add up the units of all items with the same sku, take off that sku\'s free units once (never below zero), then multiply by the price.',
        'Round each line half up to 2 decimals; the total is the sum of the rounded lines.',
        'Convert numbers with Decimal(str(x)). An unknown sku raises ValueError.',
      ],
    },
    hints: [
      'First pass: total the units per sku in a dict of Decimals. Second pass: price each sku. Doing the free tier per item instead of per sku gives it away twice.',
      'billable = max(Decimal(0), units - Decimal(str(free))); line = billable * Decimal(price).',
      'line.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP), and total = sum(lines.values(), Decimal("0.00")).',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Using floats and round(): (10.1 - 10) x 7.15 in floats comes out as 0.71 instead of 0.72, and quantize without ROUND_HALF_UP turns 110.825 into 110.82. A paisa off on many lines, and a finance team will notice.',
        'Applying the free tier to each line item instead of once per month per sku, so two small servers each get the free hours.',
        'Forgetting the things that are not servers. Real bills often surprise people with data transfer out, idle disks and snapshots left behind after the server is deleted.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'AWS Pricing Calculator assumptions',
          year: 'current',
          text: 'AWS documents that its Pricing Calculator assumes 730 hours in a month (365 days x 24 hours / 12 months), the same convention this challenge uses for always-on servers.',
          url: 'https://aws.amazon.com/calculator/calculator-assumptions/',
        },
      ],
      tools: ['AWS Pricing Calculator', 'Google Cloud Pricing Calculator', 'Azure Pricing Calculator', 'Infracost (cost estimates for Terraform pull requests)'],
      refs: [
        { label: 'AWS Pricing Calculator: calculator assumptions (730 hours)', url: 'https://aws.amazon.com/calculator/calculator-assumptions/' },
        { label: 'Python docs: decimal (quantize, ROUND_HALF_UP)', url: 'https://docs.python.org/3/library/decimal.html' },
        { label: 'Python docs: floating point arithmetic, issues and limitations', url: 'https://docs.python.org/3/tutorial/floatingpoint.html' },
      ],
    },
    editorial: [
      'Two passes keep it correct. The first turns every usage item into units (count x hours for hourly items) and sums them per sku with Decimal, so the free allowance is applied exactly once. The second subtracts the free units, clamps at zero, multiplies by the Decimal price and quantizes each line half up; the total is the sum of those rounded lines, so the invoice adds up when someone checks it by hand.',
      'It is O(n) for n usage items plus O(k) for k distinct skus, with O(k) space. Decimal arithmetic is slower than float, but a bill has at most thousands of lines, and exactness is the whole point when the result is money.',
    ],
  },
] satisfies Challenge[]
