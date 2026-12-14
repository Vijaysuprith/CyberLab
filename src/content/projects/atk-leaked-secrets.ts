import type { Project } from './types'

// Authorised secrets review at BillKatha, an invented invoicing SaaS in Bengaluru. Every key and token below is a
// documentation-style fake (AWS's own docs example key, a GitHub-style token with EXAMPLE in it). The evidence is
// generated the same way every time (seeded); scripts/check_projects.ts proves each ticket can be solved.

const KEY_ID = 'AKIAIOSFODNN7EXAMPLE'
const KEY_SECRET = 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY'
const GH_TOKEN = 'ghp_EXAMPLE0a1B2c3D4e5F6g7H8i9J0kLmNoPqR'
const STORAGE = 'storage.billkatha.example'
const BACKUP_BUCKET = 'billkatha-db-backups'
const DUMP = 'billkatha-prod-full-2026-12-08.sql.gz'

function rng(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const r = rng(20261214)
const pick = <T,>(xs: T[]) => xs[Math.floor(r() * xs.length)]
const int = (a: number, b: number) => a + Math.floor(r() * (b - a + 1))
const pad = (n: number) => String(n).padStart(2, '0')
const hex = (n: number) => Array.from({ length: n }, () => '0123456789abcdef'[int(0, 15)]).join('')

// ---------------------------------------------------------------- commit hashes (fixed by the seed)
const H = Array.from({ length: 12 }, () => hex(40))
const ADD = H[6] // "Add S3 export of invoice PDFs"
const REMOVE = H[8] // "Remove hardcoded AWS creds"
const GITLEAKS = H[10] // decoy: a rule that mentions AKIA

const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const gitDate = (m: number, d: number, h: number, mi: number) => {
  const dt = new Date(Date.UTC(2026, m - 1, d))
  return `${DOW[dt.getUTCDay()]} ${MON[m - 1]} ${d} ${pad(h)}:${pad(mi)}:${pad(int(0, 59))} 2026 +0530`
}
const AUTHORS = {
  karthik: 'Karthik Rao <karthik.rao@billkatha.example>',
  sneha: 'Sneha Iyer <sneha.iyer@billkatha.example>',
  imran: 'Imran Sheikh <imran.sheikh@billkatha.example>',
}
const idx = () => `index ${hex(7)}..${hex(7)} 100644`

interface Commit { hash: string; author: string; date: string; msg: string; diff: string }
const commits: Commit[] = [
  { hash: H[0], author: AUTHORS.sneha, date: gitDate(10, 29, 11, 5), msg: 'Initial commit',
    diff: `diff --git a/README.md b/README.md
new file mode 100644
index 0000000..${hex(7)}
--- /dev/null
+++ b/README.md
@@ -0,0 +1,4 @@
+# billkatha-api
+
+Invoicing API for BillKatha. Python 3.12, FastAPI.
+Run: make dev
diff --git a/app/main.py b/app/main.py
new file mode 100644
index 0000000..${hex(7)}
--- /dev/null
+++ b/app/main.py
@@ -0,0 +1,5 @@
+from fastapi import FastAPI
+
+app = FastAPI(title="billkatha-api")
+
+from app.routes import invoices  # noqa
` },
  { hash: H[1], author: AUTHORS.sneha, date: gitDate(11, 2, 15, 40), msg: 'Add settings module',
    diff: `diff --git a/app/config/settings.py b/app/config/settings.py
new file mode 100644
index 0000000..${hex(7)}
--- /dev/null
+++ b/app/config/settings.py
@@ -0,0 +1,8 @@
+import os
+
+APP_ENV = os.environ.get("APP_ENV", "dev")
+DATABASE_URL = os.environ["DATABASE_URL"]
+GST_DEFAULT_RATE = 0.18
+INVOICE_PREFIX = "BK"
+LOG_LEVEL = os.environ.get("LOG_LEVEL", "INFO")
+
` },
  { hash: H[2], author: AUTHORS.imran, date: gitDate(11, 5, 10, 12), msg: 'Add health check endpoint',
    diff: `diff --git a/app/routes/health.py b/app/routes/health.py
new file mode 100644
index 0000000..${hex(7)}
--- /dev/null
+++ b/app/routes/health.py
@@ -0,0 +1,6 @@
+from fastapi import APIRouter
+router = APIRouter()
+
+@router.get("/healthz")
+def healthz():
+    return {"status": "ok"}
` },
  { hash: H[3], author: AUTHORS.sneha, date: gitDate(11, 10, 17, 25), msg: 'Update README setup steps',
    diff: `diff --git a/README.md b/README.md
${idx()}
--- a/README.md
+++ b/README.md
@@ -2,3 +2,7 @@

 Invoicing API for BillKatha. Python 3.12, FastAPI.
 Run: make dev
+
+## Setup
+Copy .env.example to .env and fill in your own values.
+Never commit .env (it is in .gitignore).
` },
  { hash: H[4], author: AUTHORS.karthik, date: gitDate(11, 16, 14, 2), msg: 'Add invoice PDF renderer',
    diff: `diff --git a/app/pdf/render.py b/app/pdf/render.py
new file mode 100644
index 0000000..${hex(7)}
--- /dev/null
+++ b/app/pdf/render.py
@@ -0,0 +1,9 @@
+from weasyprint import HTML
+from app.config import settings
+
+def render_invoice(invoice) -> bytes:
+    html = TEMPLATE.render(inv=invoice, prefix=settings.INVOICE_PREFIX)
+    return HTML(string=html).write_pdf()
+
+# TODO: upload finished PDFs to object storage
+TEMPLATE = None
` },
  { hash: H[5], author: AUTHORS.imran, date: gitDate(11, 17, 12, 48), msg: 'Pin dependencies',
    diff: `diff --git a/requirements.txt b/requirements.txt
${idx()}
--- a/requirements.txt
+++ b/requirements.txt
@@ -1,3 +1,5 @@
 fastapi==0.115.6
 uvicorn==0.32.1
 weasyprint==63.1
+boto3==1.35.80
+psycopg[binary]==3.2.3
` },
  { hash: ADD, author: AUTHORS.karthik, date: gitDate(11, 18, 23, 41), msg: 'Add S3 export of invoice PDFs\n\n    quick fix for demo tomorrow, will clean up',
    diff: `diff --git a/app/config/settings.py b/app/config/settings.py
${idx()}
--- a/app/config/settings.py
+++ b/app/config/settings.py
@@ -5,4 +5,9 @@ GST_DEFAULT_RATE = 0.18
 INVOICE_PREFIX = "BK"
 LOG_LEVEL = os.environ.get("LOG_LEVEL", "INFO")

+S3_ENDPOINT = "http://${STORAGE}"
+S3_INVOICE_BUCKET = "billkatha-invoices-prod"
+AWS_ACCESS_KEY_ID = "${KEY_ID}"
+AWS_SECRET_ACCESS_KEY = "${KEY_SECRET}"
+
diff --git a/app/pdf/upload.py b/app/pdf/upload.py
new file mode 100644
index 0000000..${hex(7)}
--- /dev/null
+++ b/app/pdf/upload.py
@@ -0,0 +1,10 @@
+import boto3
+from app.config import settings
+
+s3 = boto3.client("s3", endpoint_url=settings.S3_ENDPOINT,
+                  aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
+                  aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY)
+
+def upload_pdf(invoice_no: str, pdf: bytes) -> str:
+    s3.put_object(Bucket=settings.S3_INVOICE_BUCKET, Key=f"{invoice_no}.pdf", Body=pdf)
+    return f"{settings.S3_ENDPOINT}/{settings.S3_INVOICE_BUCKET}/{invoice_no}.pdf"
` },
  { hash: H[7], author: AUTHORS.imran, date: gitDate(11, 24, 16, 30), msg: 'Fix GST rounding on invoice totals',
    diff: `diff --git a/app/pdf/render.py b/app/pdf/render.py
${idx()}
--- a/app/pdf/render.py
+++ b/app/pdf/render.py
@@ -3,6 +3,9 @@ from app.config import settings

 def render_invoice(invoice) -> bytes:
+    # round GST per line, then total (matches the GST portal)
+    for line in invoice.lines:
+        line.gst = round(line.amount * settings.GST_DEFAULT_RATE, 2)
     html = TEMPLATE.render(inv=invoice, prefix=settings.INVOICE_PREFIX)
     return HTML(string=html).write_pdf()

` },
  { hash: REMOVE, author: AUTHORS.karthik, date: gitDate(11, 27, 11, 18), msg: 'Remove hardcoded AWS creds, read from env',
    diff: `diff --git a/app/config/settings.py b/app/config/settings.py
${idx()}
--- a/app/config/settings.py
+++ b/app/config/settings.py
@@ -5,9 +5,9 @@ GST_DEFAULT_RATE = 0.18
 INVOICE_PREFIX = "BK"
 LOG_LEVEL = os.environ.get("LOG_LEVEL", "INFO")

-S3_ENDPOINT = "http://${STORAGE}"
-S3_INVOICE_BUCKET = "billkatha-invoices-prod"
-AWS_ACCESS_KEY_ID = "${KEY_ID}"
-AWS_SECRET_ACCESS_KEY = "${KEY_SECRET}"
+S3_ENDPOINT = os.environ["S3_ENDPOINT"]
+S3_INVOICE_BUCKET = os.environ["S3_INVOICE_BUCKET"]
+AWS_ACCESS_KEY_ID = os.environ["AWS_ACCESS_KEY_ID"]
+AWS_SECRET_ACCESS_KEY = os.environ["AWS_SECRET_ACCESS_KEY"]

diff --git a/.env.example b/.env.example
new file mode 100644
index 0000000..${hex(7)}
--- /dev/null
+++ b/.env.example
@@ -0,0 +1,7 @@
+APP_ENV=dev
+DATABASE_URL=postgresql://billkatha:change-me@localhost:5432/billkatha
+S3_ENDPOINT=http://${STORAGE}
+S3_ASSETS_BUCKET=billkatha-assets
+S3_INVOICE_BUCKET=billkatha-invoices-prod
+AWS_ACCESS_KEY_ID=your-access-key-id
+AWS_SECRET_ACCESS_KEY=your-secret-access-key
` },
  { hash: H[9], author: AUTHORS.sneha, date: gitDate(12, 4, 18, 55), msg: 'Add nightly DB backup job and bucket to env example',
    diff: `diff --git a/.env.example b/.env.example
${idx()}
--- a/.env.example
+++ b/.env.example
@@ -5,3 +5,4 @@ S3_ASSETS_BUCKET=billkatha-assets
 S3_INVOICE_BUCKET=billkatha-invoices-prod
 AWS_ACCESS_KEY_ID=your-access-key-id
 AWS_SECRET_ACCESS_KEY=your-secret-access-key
+S3_BACKUP_BUCKET=${BACKUP_BUCKET}
diff --git a/ops/backup.sh b/ops/backup.sh
new file mode 100644
index 0000000..${hex(7)}
--- /dev/null
+++ b/ops/backup.sh
@@ -0,0 +1,5 @@
+#!/bin/sh
+# nightly: dump prod and push to the backup bucket
+set -eu
+pg_dump "$DATABASE_URL" | gzip > /tmp/billkatha-prod-full-$(date +%F).sql.gz
+aws s3 cp /tmp/billkatha-prod-full-*.sql.gz "s3://$S3_BACKUP_BUCKET/" --endpoint-url "$S3_ENDPOINT"
` },
  { hash: GITLEAKS, author: AUTHORS.imran, date: gitDate(12, 9, 10, 7), msg: 'ci: debug release token issue; add gitleaks rule',
    diff: `diff --git a/ci/release.sh b/ci/release.sh
${idx()}
--- a/ci/release.sh
+++ b/ci/release.sh
@@ -1,5 +1,6 @@
 #!/bin/bash
 set -eu
+set -x  # TEMP: debug why the release step cannot authenticate
 export GH_TOKEN=$(cat /opt/ci/release-token)
 python -m build
 gh release create "v$VERSION" dist/*
diff --git a/.gitleaks.toml b/.gitleaks.toml
new file mode 100644
index 0000000..${hex(7)}
--- /dev/null
+++ b/.gitleaks.toml
@@ -0,0 +1,5 @@
+[[rules]]
+id = "aws-access-key-id"
+description = "AWS access key ID"
+regex = '''AKIA[0-9A-Z]{16}'''
+tags = ["aws", "key"]
` },
  { hash: H[11], author: AUTHORS.sneha, date: gitDate(12, 11, 15, 20), msg: 'Release 2.14.0',
    diff: `diff --git a/app/__init__.py b/app/__init__.py
${idx()}
--- a/app/__init__.py
+++ b/app/__init__.py
@@ -1 +1 @@
-__version__ = "2.13.2"
+__version__ = "2.14.0"
` },
]

// git log -p prints newest first
const GIT_LOG = commits.slice().reverse().map((c) =>
  `commit ${c.hash}\nAuthor: ${c.author}\nDate:   ${c.date}\n\n    ${c.msg}\n\n${c.diff}`).join('\n')

const SETTINGS_HEAD = `import os

APP_ENV = os.environ.get("APP_ENV", "dev")
DATABASE_URL = os.environ["DATABASE_URL"]
GST_DEFAULT_RATE = 0.18
INVOICE_PREFIX = "BK"
LOG_LEVEL = os.environ.get("LOG_LEVEL", "INFO")

S3_ENDPOINT = os.environ["S3_ENDPOINT"]
S3_INVOICE_BUCKET = os.environ["S3_INVOICE_BUCKET"]
AWS_ACCESS_KEY_ID = os.environ["AWS_ACCESS_KEY_ID"]
AWS_SECRET_ACCESS_KEY = os.environ["AWS_SECRET_ACCESS_KEY"]

`

const ENV_EXAMPLE = `APP_ENV=dev
DATABASE_URL=postgresql://billkatha:change-me@localhost:5432/billkatha
S3_ENDPOINT=http://${STORAGE}
S3_ASSETS_BUCKET=billkatha-assets
S3_INVOICE_BUCKET=billkatha-invoices-prod
AWS_ACCESS_KEY_ID=your-access-key-id
AWS_SECRET_ACCESS_KEY=your-secret-access-key
S3_BACKUP_BUCKET=${BACKUP_BUCKET}
`

// ---------------------------------------------------------------- /evidence/ci/build-NNNN.log (Jenkins console output)
function ciLog(build: number, day: number, h: number, leak: boolean): string {
  let t = h * 3600 + int(0, 600)
  const out: string[] = []
  // Jenkins timestamps are UTC; IST is UTC+5:30
  const ts = () => { t += int(1, 9); const u = t - 19800; return `[2026-12-${pad(day)}T${pad(Math.floor(u / 3600))}:${pad(Math.floor(u / 60) % 60)}:${pad(u % 60)}.${String(int(0, 999)).padStart(3, '0')}Z]` }
  const L = (s: string) => out.push(`${ts()} ${s}`)
  L(`Started by GitHub push by ${pick(['sneha-iyer', 'imran-sheikh', 'karthik-rao'])}`)
  L(`Running on ci-agent-0${int(1, 3)} in /var/lib/jenkins/workspace/billkatha-api-release`)
  L('[Pipeline] stage (Checkout)')
  L(`Checking out Revision ${hex(40)} (refs/remotes/origin/main)`)
  L('[Pipeline] stage (Test)')
  L('[Pipeline] withCredentials')
  L('Masking supported pattern matches of $DATABASE_URL')
  L('[Pipeline] sh')
  L('+ pytest -q')
  for (let i = 0; i < int(5, 8); i++) L(`tests/test_${pick(['invoices', 'gst', 'pdf', 'health', 'customers'])}.py ${'.'.repeat(int(6, 30))}`)
  L(`${int(180, 240)} passed in ${int(8, 20)}.${int(10, 99)}s`)
  L('+ echo "DB is ****"')
  L('DB is ****')
  L('[Pipeline] }')
  L('[Pipeline] stage (Release)')
  L('[Pipeline] sh')
  if (leak) {
    L('+ set -x')
    L('++ cat /opt/ci/release-token')
    L(`+ export GH_TOKEN=${GH_TOKEN}`)
    L(`+ GH_TOKEN=${GH_TOKEN}`)
  }
  L('+ python -m build')
  L('Successfully built billkatha_api-2.14.0.tar.gz and billkatha_api-2.14.0-py3-none-any.whl')
  L(leak ? '+ gh release create v2.14.0 dist/billkatha_api-2.14.0.tar.gz dist/billkatha_api-2.14.0-py3-none-any.whl' : '+ gh release create v2.14.0 dist/*')
  L(leak ? 'HTTP 401: Bad credentials' : 'https://git.billkatha.example/billkatha/billkatha-api/releases/tag/v2.14.0')
  L(`Finished: ${leak ? 'FAILURE' : 'SUCCESS'}`)
  return `Console output: billkatha-api-release #${build}\n` + out.join('\n') + '\n'
}

// ---------------------------------------------------------------- lab object storage (S3-style API)
const listing = (bucket: string, objs: [string, number, string][]) => `<?xml version="1.0" encoding="UTF-8"?>
<ListBucketResult>
  <Name>${bucket}</Name>
  <Prefix></Prefix>
  <KeyCount>${objs.length}</KeyCount>
  <MaxKeys>1000</MaxKeys>
  <IsTruncated>false</IsTruncated>
${objs.map(([k, size, when]) => `  <Contents>
    <Key>${k}</Key>
    <LastModified>${when}</LastModified>
    <Size>${size}</Size>
    <StorageClass>STANDARD</StorageClass>
  </Contents>`).join('\n')}
</ListBucketResult>
`
const denied = (res: string) => `<?xml version="1.0" encoding="UTF-8"?>
<Error>
  <Code>AccessDenied</Code>
  <Message>Access Denied</Message>
  <Resource>${res}</Resource>
  <RequestId>${hex(16).toUpperCase()}</RequestId>
</Error>
`
const xml = { 'Content-Type': 'application/xml', Server: 'LabObjectStore' }
const ASSETS = listing('billkatha-assets', [
  ['logo/billkatha-logo.svg', 8121, '2026-10-30T06:12:44.000Z'],
  ['logo/billkatha-logo-dark.svg', 8340, '2026-10-30T06:12:45.000Z'],
  ['email/footer-banner.png', 48213, '2026-11-12T09:40:02.000Z'],
  ['fonts/NotoSans-Regular.woff2', 112840, '2026-11-12T09:40:03.000Z'],
])
const BACKUPS = listing(BACKUP_BUCKET, [
  ['README-backups.txt', 312, '2026-12-04T13:30:11.000Z'],
  [DUMP, 1873402211, '2026-12-08T21:04:56.000Z'],
])
const resp = (status: number, body: string) => ({ status, headers: xml, body })
const LAB_HTTP: Project['lab'] = {
  http: {
    [`http://${STORAGE}/`]: resp(403, denied('/')),
    [`http://${STORAGE}/billkatha-assets`]: resp(200, ASSETS),
    [`http://${STORAGE}/billkatha-assets/`]: resp(200, ASSETS),
    [`http://${STORAGE}/billkatha-invoices-prod`]: resp(403, denied('/billkatha-invoices-prod')),
    [`http://${STORAGE}/billkatha-invoices-prod/`]: resp(403, denied('/billkatha-invoices-prod/')),
    [`http://${STORAGE}/${BACKUP_BUCKET}`]: resp(200, BACKUPS),
    [`http://${STORAGE}/${BACKUP_BUCKET}/`]: resp(200, BACKUPS),
    [`http://${STORAGE}/${BACKUP_BUCKET}/README-backups.txt`]: { status: 200, headers: { 'Content-Type': 'text/plain', Server: 'LabObjectStore' }, body: 'Nightly full dump of the production database (all tenants). Retention 30 days. Owner: platform team.\n' },
    [`http://${STORAGE}/${BACKUP_BUCKET}/${DUMP}`]: { status: 200, headers: { 'Content-Type': 'application/gzip', 'Content-Length': '1873402211', Server: 'LabObjectStore' },
      body: '[lab note] This object is publicly readable: the server would send all 1.8 GB to anyone. Your rules of engagement say: do not download customer data. You have proved the risk with the listing and these headers. Record it, stop, and report it to Farah now.' },
  },
}

const README = `BILLKATHA RED TEAM - secrets review workstation (read-only lab)

Engagement: secrets and exposure review of billkatha-api, Monday 14 December 2026.
Authorised by: Farah Ahmed (CISO). Read /home/redteam/scope.txt before you start.

Evidence handed to you:
  /evidence/repo/billkatha-api.git-log.txt   full "git log -p" export of the main repository
  /evidence/repo/.env.example                 the example settings file at HEAD
  /evidence/repo/app/config/settings.py       settings.py as it is today at HEAD
  /evidence/ci/build-1185.log ... 1188.log    Jenkins console output of the last four release builds

Lab hosts (only these exist):
  ${STORAGE}   S3-compatible object storage used by the API (lab copy)
  Buckets in use: billkatha-assets (public by design: logos and fonts for invoice emails),
                  billkatha-invoices-prod, ${BACKUP_BUCKET} (both must be private)

Try: curl -i http://${STORAGE}/billkatha-assets/

Everything here is a training lab: the company, people, keys, tokens, addresses and domains are invented.
`

const SCOPE = `RULES OF ENGAGEMENT - BillKatha secrets review (RT-2026-14)
In scope:   the billkatha-api repository export, CI build logs, and ${STORAGE} (unauthenticated requests only)
Window:     14 Dec 2026, 10:00-18:00 IST
Allowed:    read code and logs, list buckets and read object metadata (HEAD / headers) without credentials
Not allowed: using any found key or token, downloading customer data or backups, changing anything,
             denial of service, testing any host not listed above
Critical finding (live secret, public customer data): stop and call Farah Ahmed at once, then continue.
`

const CHECKLIST = `SECRETS REVIEW CHECKLIST
1. Search ALL history, not just HEAD: git log -p, every branch, every tag.
2. Look for known key shapes: AKIA[0-9A-Z]{16} (AWS key ID), ghp_ (GitHub token), -----BEGIN ... PRIVATE KEY-----
3. CI and build logs: set -x, echo, debug flags print values the CI did not know were secret.
4. Config and examples: .env.example often names the buckets, hosts and queues worth checking.
5. Storage: try listing each bucket WITHOUT credentials. Listable = finding. Readable objects = critical.
6. Never use a found secret. Report it so the owner can revoke it.
`

export const ATK_LEAKED_SECRETS: Project = {
  id: 'atk-leaked-secrets',
  field: 'cyber',
  category: 'attack',
  reportName: 'Red team findings',
  date: 'Mon Dec 14 11:20:45 IST 2026',
  scope: [
    `In scope: the billkatha-api repository export, its CI build logs, and the lab object store ${STORAGE} (unauthenticated requests only). Window: 14 Dec 2026, 10:00-18:00 IST.`,
    'Allowed: read code and logs, list buckets and read object headers. Not allowed: using any key or token you find, downloading customer data or backups, changing anything, denial of service, any host not listed.',
    'A live secret or public customer data is a critical finding: stop and tell the CISO (Farah Ahmed) at once, then continue.',
  ],
  where: {
    who: 'Red team and application security engineers in a company\'s own security team, penetration testers at a consultancy, and cloud security engineers who run secret-scanning programmes. Bug bounty hunters find the same leaks from the outside.',
    when: 'Before a big release or funding round, after a developer admits "I pushed a key by mistake", when a scanner or the cloud provider flags an exposed credential, or as a regular review of code, CI and storage.',
    why: [
      'Leaked cloud keys are used by attackers within minutes to hours of landing in a public place, for data theft or expensive crypto-mining on your bill.',
      'Deleting a secret in a new commit does not remove it: every clone, fork and CI cache still holds the old commit. Only revoking or rotating the secret makes it useless.',
      'A public bucket with a database backup is a personal data breach. In India that means duties under the DPDP Act 2023 and reporting to CERT-In within 6 hours under its April 2022 directions (data leaks and breaches are on its list).',
      'Finding the leak yourself, inside an authorised scope, is far cheaper than reading about it in someone else\'s breach report.',
    ],
  },
  role: 'Red Team Engineer',
  title: 'Who left the keys out?',
  company: 'BillKatha',
  summary: 'An authorised secrets review at an invoicing SaaS: dig an AWS key out of git history, catch a token printed in CI logs, and find a storage bucket that lists a production database backup to anyone.',
  minutes: 50,
  premium: true,
  host: 'rt-kali-02',
  user: 'redteam',
  brief: [
    'You are a red team engineer at BillKatha, an invented GST invoicing SaaS in Bengaluru used by about 9,000 small businesses. A developer mentioned in stand-up that he "once pushed an AWS key but removed it straight away". The CISO, Farah, has authorised a one-day secrets review to find out what really leaked.',
    'You have the repository history, the release pipeline logs and unauthenticated access to the lab copy of the company\'s object storage. Stay inside the written scope: you prove a secret leaked, you never use it.',
    'Each ticket unlocks the next. At the end you get red team findings built from your answers, ready for the engineering leads.',
  ],
  team: [
    { name: 'Farah Ahmed', role: 'CISO (engagement owner)' },
    { name: 'Vikram Nair', role: 'Red team lead' },
    { name: 'Karthik Rao', role: 'Backend developer' },
  ],
  files: {
    '/home/redteam/README.txt': README,
    '/home/redteam/scope.txt': SCOPE,
    '/home/redteam/secrets-checklist.txt': CHECKLIST,
    '/evidence/repo/billkatha-api.git-log.txt': GIT_LOG,
    '/evidence/repo/.env.example': ENV_EXAMPLE,
    '/evidence/repo/app/config/settings.py': SETTINGS_HEAD,
    '/evidence/ci/build-1185.log': ciLog(1185, 8, 15, false),
    '/evidence/ci/build-1186.log': ciLog(1186, 9, 10, true),
    '/evidence/ci/build-1187.log': ciLog(1187, 9, 11, false),
    '/evidence/ci/build-1188.log': ciLog(1188, 11, 15, false),
  },
  lab: LAB_HTTP,
  tickets: [
    {
      id: 'RT-201', level: 'Easy', from: 'Vikram (red team lead)', title: 'Which commit added the key?',
      body: ['Karthik says the key is "gone". Today\'s settings.py reads everything from environment variables, so HEAD looks clean. History is another matter.', 'Search /evidence/repo/billkatha-api.git-log.txt for a real-looking AWS access key ID being ADDED. Give the hash of the commit that added it (full or first 7 characters).'],
      answer: { kind: 'text', placeholder: 'commit hash', accept: [ADD, ADD.slice(0, 7), ADD.slice(0, 8), ADD.slice(0, 10), ADD.slice(0, 12)],
        near: [{ answer: REMOVE, says: 'That commit has the key on a "-" line: it is the one that removed it from the file. Which commit has it on a "+" line?' }, { answer: REMOVE.slice(0, 7), says: 'That commit has the key on a "-" line: it is the one that removed it. Which commit added it?' },
          { answer: GITLEAKS, says: 'That commit adds a gitleaks rule whose regex mentions AKIA. A rule is not a key: look for 20 capital letters and digits starting AKIA.' }, { answer: GITLEAKS.slice(0, 7), says: 'That commit adds a gitleaks rule that mentions AKIA, not a key. Look for a real 20-character key ID.' }] },
      hints: ['AWS access key IDs start with AKIA followed by 16 capital letters or digits. In a git diff, added lines start with "+".',
        'Keep only commit lines and added lines with a key shape: grep -E "^commit|^\\+.*AKIA[0-9A-Z]{16}" /evidence/repo/billkatha-api.git-log.txt',
        'Then show only each match and the commit line just before it: ... | grep -B 1 AKIA'],
      solve: 'grep -E "^commit|^\\+.*AKIA[0-9A-Z]{16}" /evidence/repo/billkatha-api.git-log.txt | grep -B 1 AKIA',
      review: 'Good, and notice the trap you avoided: a plain grep AKIA also hits the gitleaks rule, which only describes the pattern. Searching for the exact shape (AKIA plus 16 characters) is how scanners like gitleaks and trufflehog cut false positives. The commit message "quick fix for demo tomorrow, will clean up" is how most leaks start.',
      report: 'An AWS access key ID and secret key were committed to billkatha-api in commit {answer} ("Add S3 export of invoice PDFs", 18 Nov 2026).',
    },
    {
      id: 'RT-202', level: 'Easy', from: 'Vikram (red team lead)', title: 'Which file?',
      body: ['For the finding I need the path of the file the key was written into, as git shows it (for example app/routes/health.py).'],
      answer: { kind: 'text', placeholder: 'path/to/file', accept: ['app/config/settings.py', 'a/app/config/settings.py', 'b/app/config/settings.py', '/app/config/settings.py'],
        near: [{ answer: 'app/pdf/upload.py', says: 'upload.py USES the key through settings.AWS_ACCESS_KEY_ID, but the value itself was written somewhere else.' }, { answer: '.env.example', says: '.env.example only has placeholders like your-access-key-id. Where was the real value?' }, { answer: 'settings.py', says: 'Right file; give the full path from the repository root.' }] },
      hints: ['In git log -p, each changed file starts with a line "diff --git a/<path> b/<path>". The key line comes after that header.',
        'Show the diff headers together with the key lines: grep -E "^diff --git|AKIAIOSFODNN7" /evidence/repo/billkatha-api.git-log.txt'],
      solve: 'grep -E "^diff --git|^\\+AWS_ACCESS_KEY_ID = .AKIA" /evidence/repo/billkatha-api.git-log.txt | grep -B 1 AKIA',
      review: 'Right. A settings module that is imported everywhere is the classic place for a "temporary" key. The safe pattern is what the code does now: read secrets from the environment or a secrets manager, and keep only placeholders in examples.',
      report: 'The key ID and secret were hardcoded in {answer}.',
    },
    {
      id: 'RT-203', level: 'Medium', from: 'Karthik (backend developer)', title: '"But I removed it"',
      body: ['Karthik: "I removed it a few days later, check for yourself."', 'Find the commit that removed the key from that file. Give its hash. Then look at RT-201\'s commit again: is the key still readable in history?'],
      answer: { kind: 'text', placeholder: 'commit hash', accept: [REMOVE, REMOVE.slice(0, 7), REMOVE.slice(0, 8), REMOVE.slice(0, 10), REMOVE.slice(0, 12)],
        near: [{ answer: ADD, says: 'That is the commit that added it. Look for the key on a "-" line.' }, { answer: ADD.slice(0, 7), says: 'That is the commit that added it. Look for the key on a "-" line.' }, { answer: H[11], says: 'That is the latest commit (the release). It does not touch the key at all.' }] },
      hints: ['Removed lines in a diff start with "-".', 'grep -E "^commit|^-.*AKIA[0-9A-Z]{16}" /evidence/repo/billkatha-api.git-log.txt | grep -B 1 AKIA'],
      solve: 'grep -E "^commit|^-.*AKIA[0-9A-Z]{16}" /evidence/repo/billkatha-api.git-log.txt | grep -B 1 AKIA',
      review: 'This is the key lesson of the day. The removal commit only changed the newest version of the file; the commit that added the key is still in history, and anyone who ever cloned the repo (or can run git show on it) has the key. For nine days it was also live in every developer laptop and CI cache. Removing it from history later does not reach those copies either, which is why GitHub\'s own guidance says to revoke or rotate the secret first.',
      report: 'Commit {answer} removed the key from the working file on 27 Nov 2026, but the key remains readable in history (git show of the adding commit) and in every existing clone.',
    },
    {
      id: 'RT-204', level: 'Medium', from: 'Vikram (red team lead)', title: 'The noisy build',
      body: ['One of the last four release builds in /evidence/ci failed with "Bad credentials" after someone turned on shell debugging. Debug output prints commands after variables are expanded.', 'Find the GitHub token that was printed in clear text. Give the full token.'],
      answer: { kind: 'text', placeholder: 'ghp_...', accept: [GH_TOKEN],
        near: [{ answer: '****', says: 'Those stars are Jenkins masking a secret it knows about. Find the value it did NOT know was secret.' }] },
      hints: ['GitHub personal access tokens start with ghp_. Search every log at once: grep -r ghp_ /evidence/ci',
        'To see only the token itself: grep -rhoE "ghp_[A-Za-z0-9]+" /evidence/ci | sort -u'],
      solve: 'grep -rhoE "ghp_[A-Za-z0-9]+" /evidence/ci | sort -u',
      review: 'Found in build 1186. CI masking only hides values the CI was told are secret. This script read the token from a file at run time, so Jenkins had no idea, and set -x printed it twice. Build logs are often readable by every developer and kept for months. Fix: load the token through the CI credentials store so it is masked, never set -x around secrets, revoke this token now, and purge or restrict the old log.',
      report: 'Release build #1186 printed a GitHub token in clear text ({answer}) because set -x was enabled around a token read from a file; CI masking did not apply.',
    },
    {
      id: 'RT-205', level: 'Medium', from: 'Vikram (red team lead)', title: 'Open buckets',
      body: [`The repo tells us which buckets the API uses. Using only unauthenticated requests to ${STORAGE}, find the bucket that lists its contents to anyone but should be private.`, 'One bucket is public on purpose (README.txt explains which). Give the name of the one that is not.'],
      answer: { kind: 'text', placeholder: 'bucket name', accept: [BACKUP_BUCKET],
        near: [{ answer: 'billkatha-assets', says: 'That one is public by design (logos and fonts for invoice emails). Check the other buckets.' }, { answer: 'billkatha-invoices-prod', says: 'Try it: it answers 403 AccessDenied without credentials. That is the correct, private behaviour.' }] },
      hints: ['Bucket names are in /evidence/repo/.env.example (lines ending _BUCKET=).',
        `With S3-style storage, GET http://host/<bucket>/ lists the bucket. Try each: curl -i http://${STORAGE}/billkatha-invoices-prod/`,
        'Do the same for the bucket named in S3_BACKUP_BUCKET, and compare the status codes.'],
      solve: `curl -i http://${STORAGE}/${BACKUP_BUCKET}/`,
      review: '403 on the invoices bucket and 200 on the backups bucket: someone created the backup bucket in a hurry for the nightly job and allowed public listing. Public read on a bucket is one of the most common cloud mistakes; providers now offer account-wide "block public access" switches for exactly this reason. Note you only listed it: that already proves the finding.',
      report: `The bucket {answer} on ${STORAGE} allows anonymous listing; billkatha-invoices-prod correctly returns 403.`,
    },
    {
      id: 'RT-206', level: 'Hard', from: 'Farah (CISO)', title: 'How bad is it?',
      body: ['Before I call the CEO: what exactly can anyone on the internet see in that bucket? Give the name of the sensitive object it exposes.', 'Do NOT download it. Read the listing, and if you want, only its headers (curl -I).'],
      answer: { kind: 'text', placeholder: 'object name', accept: [DUMP],
        near: [{ answer: 'README-backups.txt', says: 'That is a small note about the backups. What is the big object next to it?' }] },
      hints: ['Each object in a listing is a <Key> element; <Size> is in bytes.',
        `curl http://${STORAGE}/${BACKUP_BUCKET}/ | grep -E "Key|Size"`],
      solve: `curl http://${STORAGE}/${BACKUP_BUCKET}/ | grep -E "Key|Size"`,
      review: 'A 1.8 GB full dump of the production database, readable by anyone: every tenant\'s customers, GSTINs, invoices and probably password hashes. This is a critical finding, so the rules say stop and call me, which is what a professional does. You proved it with a listing and headers alone; downloading it would have made you the first person to leak it. Next the platform team checks the storage access logs to see whether anyone else fetched it.',
      report: `CRITICAL: {answer} (about 1.8 GB, a full production database dump) is publicly readable in ${BACKUP_BUCKET}. Confirmed from the listing and object headers only; not downloaded. Escalated to the CISO at once.`,
    },
    {
      id: 'RT-207', level: 'Hard', from: 'Farah (CISO)', title: 'What do we fix first?',
      body: ['We have an AWS key in git history, a GitHub token in a build log and a public database backup. Engineering leads are on the call. What do you recommend, in order?'],
      answer: { kind: 'choice', options: [
        { text: 'Rewrite git history with git-filter-repo to delete the key, force-push, and close the finding.', why: 'The key stays valid, and every clone, fork and CI cache still has the old commits. Rewriting history can help later, but it never makes a leaked secret safe.' },
        { text: 'Revoke and rotate now: deactivate the AWS key and issue a new one, revoke the GitHub token, block public access on the backups bucket, and check the provider\'s logs for any use of the key or download of the dump. Then turn on secret scanning with push protection, add a pre-commit hook, and decide about history cleanup.', right: true, why: 'Rotation makes the leaked values worthless, and closing the bucket stops the live data exposure. The logs tell you whether this is already a breach. Push protection and pre-commit hooks stop the next leak before it lands.' },
        { text: 'Make the repository private and delete build log #1186; nothing else is needed because the repo was never public.', why: 'Internal repos and logs are read by many people, laptops and tools, and the backup bucket is exposed to the internet anyway. The key and token stay valid.' },
        { text: 'Leave the key and token in place but watch the AWS bill for strange charges.', why: 'Waiting for a bill means the attacker has already used the key. A known-leaked credential must be revoked, not watched.' },
      ] },
      hints: ['Ask of each option: after it is done, could someone holding the leaked key still use it?', 'Rotate first, close the exposure, check for misuse, then prevent the next one.'],
      review: 'Exactly the order GitHub\'s and OWASP\'s guidance gives: revoke or rotate the secret first, since rewriting history alone does not help copies that already exist. Then look for misuse in the provider\'s audit logs, and add prevention: secret scanning with push protection blocks known key shapes at git push, and a pre-commit hook catches them on the laptop. Because the backup may contain personal data, legal decides on DPDP and CERT-In reporting.',
      report: 'Recommendation: revoke and rotate the AWS key and GitHub token now; block public access on the backups bucket and review storage access logs for downloads; check cloud audit logs for use of the key; then enable secret scanning with push protection and pre-commit hooks, and move CI secrets into the credentials store.',
    },
  ],
  skills: [
    { label: 'Glossary: git', href: '#term-git' },
    { label: 'Glossary: red team', href: '#term-red-team' },
    { label: 'Glossary: least privilege', href: '#term-least-privilege' },
    { label: 'Glossary: penetration testing', href: '#term-penetration-testing' },
  ],
  debrief: [
    'Git never forgets: a secret that was ever committed lives on in history, clones and forks. "Removed in the next commit" is not a fix; rotating the secret is.',
    'Secrets leak through side doors: debug output in CI, example files that name your buckets, and storage left open in a hurry. A good review checks code, pipelines and infrastructure together.',
    'An authorised tester proves impact with the smallest possible step (a listing, a header), stops at critical findings and reports at once. Never use or download what you find.',
  ],
  refs: [
    { label: 'GitHub Docs: Removing sensitive data from a repository', url: 'https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository' },
    { label: 'GitHub Docs: About push protection', url: 'https://docs.github.com/en/code-security/concepts/secret-security/about-push-protection' },
    { label: 'OWASP Secrets Management Cheat Sheet', url: 'https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html' },
    { label: 'MITRE ATT&CK T1552.001: Unsecured Credentials: Credentials In Files', url: 'https://attack.mitre.org/techniques/T1552/001/' },
    { label: 'MITRE ATT&CK T1530: Data from Cloud Storage', url: 'https://attack.mitre.org/techniques/T1530/' },
    { label: 'GitHub Blog: Behind GitHub\'s new authentication token formats', url: 'https://github.blog/engineering/platform-security/behind-githubs-new-authentication-token-formats/' },
  ],
}
