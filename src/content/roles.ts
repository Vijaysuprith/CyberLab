// Industry Projects (planned premium): job roles and sample projects for each one.
// A project is a small product brief worked through like a job: tickets with hidden tests, and a short
// "where the algorithm runs" note that links back to the practice challenges. Nothing here is live yet;
// the Plans page shows it so members can say which role they want first. See docs/PREMIUM_PLANS.md.
import type { Domain } from './challenges'

export type RoleId =
  | 'software-developer' | 'backend-developer' | 'data-analyst' | 'ml-engineer' | 'soc-analyst'
  | 'forensics-investigator' | 'penetration-tester' | 'cloud-engineer' | 'devops-engineer'

export interface SampleProject { title: string; brief: string; uses: string[] }
export interface JobRole { id: RoleId; name: string; domain: Domain; blurb: string; projects: SampleProject[] }

export const JOB_ROLES: JobRole[] = [
  {
    id: 'software-developer', name: 'Software developer', domain: 'dsa',
    blurb: 'Ship features in an app people use every day.',
    projects: [
      { title: 'Search-as-you-type for a campus app', brief: 'Suggest course and club names after each key press, best matches first, fast enough for a phone.', uses: ['Trie for prefix lookup', 'Heap to keep the top 5 matches', 'Debouncing so the app is not flooded'] },
      { title: 'Undo and redo in a notes editor', brief: 'Every edit can be undone and redone, even after a hundred changes, without copying the whole note each time.', uses: ['Two stacks', 'Storing changes instead of full copies'] },
    ],
  },
  {
    id: 'backend-developer', name: 'Backend developer', domain: 'dsa',
    blurb: 'Build the services behind the screen: APIs, queues and data.',
    projects: [
      { title: 'Match riders with the nearest driver', brief: 'Given a road map and live driver positions, assign each ride request to the driver who can reach it soonest.', uses: ['Graph of roads with travel times', "Dijkstra's shortest path", 'Priority queue of waiting requests'] },
      { title: 'A rate limiter for a public API', brief: 'Allow each user a fixed number of requests a minute and reject the rest politely, without slowing everyone down.', uses: ['Sliding window with a queue', 'Hash map per user', 'Token bucket as an alternative'] },
    ],
  },
  {
    id: 'data-analyst', name: 'Data analyst', domain: 'data',
    blurb: 'Turn messy exports into answers a manager can act on.',
    projects: [
      { title: 'Monthly sales report from messy exports', brief: 'Three shops send spreadsheets in different formats. Clean, join and summarise them into one trustworthy report.', uses: ['pandas joins with validation', 'Outlier checks', 'Group-by summaries'] },
      { title: 'Did the new sign-up page work?', brief: 'Read an A/B test log and decide whether the change really helped, or whether the difference is noise.', uses: ['Two-proportion z-test', 'Confidence intervals', 'Writing the result for non-experts'] },
    ],
  },
  {
    id: 'ml-engineer', name: 'Machine learning engineer', domain: 'data',
    blurb: 'Train models, then make them work outside a notebook.',
    projects: [
      { title: 'A spam filter that ships', brief: 'Train a classifier, choose a threshold from the cost of mistakes, and catch the day it starts getting worse.', uses: ['Text features', 'Precision and recall trade-offs', 'Monitoring for drift'] },
      { title: '"You might also like" shelf for a book store', brief: 'Recommend books from what similar readers borrowed, and handle brand-new books nobody has read yet.', uses: ['Cosine similarity', 'Nearest neighbours', 'Cold-start fallbacks'] },
    ],
  },
  {
    id: 'soc-analyst', name: 'SOC analyst', domain: 'cyber',
    blurb: 'Watch the logs, catch the attack, write the ticket.',
    projects: [
      { title: 'A mini SIEM for a small company', brief: 'Collect login, firewall and DNS logs, write detections, and rank alerts so the most urgent ones are seen first.', uses: ['Log parsing', 'Sliding-window detections', 'Priority queue for triage'] },
      { title: 'Phishing triage desk', brief: 'Score reported emails on sender checks, look-alike domains and links, then decide: block, warn or ignore.', uses: ['Edit distance for look-alike domains', 'Rule scoring', 'Clear incident notes'] },
    ],
  },
  {
    id: 'forensics-investigator', name: 'Forensics investigator', domain: 'cyber',
    blurb: 'Rebuild what happened from the evidence left behind.',
    projects: [
      { title: 'Case file: the breached web server', brief: 'A sandboxed server image and its logs. Work out how the attacker got in, what they touched, and when, then write the report.', uses: ['Timeline merging (sorting by time)', 'Hash sets of known-good files', 'Pattern search in logs'] },
      { title: 'Case file: the leaked customer list', brief: 'An insider may have copied data out. Follow file access, USB and network evidence to show who, how and when.', uses: ['Joining evidence from several sources', 'Graph of who touched what', 'Chain of custody notes'] },
    ],
  },
  {
    id: 'penetration-tester', name: 'Penetration tester', domain: 'cyber',
    blurb: 'Break things you are allowed to break, then explain the fix.',
    projects: [
      { title: 'Scoped test of a practice shop app', brief: 'A sandboxed online shop runs inside the page. Find its weaknesses within the agreed scope and write a report a developer can act on.', uses: ['Input handling and injection', 'Session and token checks', 'Risk ratings and fixes'] },
      { title: 'Review a login and token flow', brief: 'Read the code and traffic of a practice login service and show where tokens can be forged or replayed.', uses: ['JWT structure and signatures', 'Replay windows', 'Secure defaults'] },
    ],
  },
  {
    id: 'cloud-engineer', name: 'Cloud engineer', domain: 'cloud',
    blurb: 'Run apps on rented servers safely and without surprise bills.',
    projects: [
      { title: 'Least-privilege access for a storage service', brief: 'Rewrite an access policy that lets everyone do everything, so each team can do only its job, and prove it with tests.', uses: ['Policy evaluation rules', 'Deny-by-default', 'Testing allowed and refused requests'] },
      { title: 'A cost guard for a student startup', brief: 'Estimate next month\'s bill from usage, and warn before a forgotten server runs up the cost.', uses: ['Pricing tables', 'Forecasting from daily usage', 'Alert thresholds'] },
    ],
  },
  {
    id: 'devops-engineer', name: 'DevOps engineer', domain: 'cloud',
    blurb: 'Make building, testing and releasing boring and safe.',
    projects: [
      { title: 'A build pipeline that runs steps in the right order', brief: 'Given build steps and what each depends on, run them in a valid order, in parallel where possible, and stop on a cycle.', uses: ['Topological sort', 'Cycle detection', 'Parallel stages'] },
      { title: 'Roll out a new version without downtime', brief: 'Replace servers one batch at a time, watch health checks, and roll back automatically when errors rise.', uses: ['Queues of servers', 'Moving error-rate windows', 'Rollback rules'] },
    ],
  },
]

export const ROLE_NAME = Object.fromEntries(JOB_ROLES.map((r) => [r.id, r.name])) as Record<RoleId, string>
