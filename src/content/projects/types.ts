// Industry Projects: a job worked through like a real shift or sprint (docs/PREMIUM_PLANS.md).
// Security projects run in a sandboxed, read-only terminal over the project's own files (src/lib/shell.ts):
// never real systems, never real malware. Every company, person, IP address and domain is invented;
// IPs come from the documentation ranges (RFC 5737) and domains end in .example (RFC 2606).

import type { Domain } from '../challenges'

export interface TicketAnswer {
  kind: 'text'
  /** accepted answers, compared after trimming and lower-casing */
  accept: string[]
  placeholder: string
  /** answers that are close but wrong, with a nudge */
  near?: { answer: string; says: string }[]
}
export interface TicketChoice {
  kind: 'choice'
  options: { text: string; right?: boolean; why: string }[]
}

export interface Ticket {
  id: string
  title: string
  from: string
  level: 'Easy' | 'Medium' | 'Hard'
  body: string[]
  answer: TicketAnswer | TicketChoice
  hints: string[]
  /** a command that answers the ticket in the terminal; npm run check runs it and looks for the answer */
  solve?: string
  /** what a senior analyst would say once it is solved */
  review: string
  /** line for the generated incident report; {answer} is replaced by the learner's answer */
  report: string
}

/** A simulated response from a lab web server, for curl. `if` must appear in the request (method, headers and body joined). */
export interface HttpResp { if?: string; status: number; headers?: Record<string, string>; body: string }

/**
 * Sandboxed lab network for attack and network projects. Nothing here leaves the page: nmap prints a
 * stored scan, curl looks up a stored response, dig a stored record. Only hosts listed here exist.
 */
export interface Lab {
  /** target as typed (IP, CIDR or name) -> nmap output */
  scan?: Record<string, string>
  /** "METHOD http://host/path?query" (or just the URL for GET) -> response(s); first variant whose `if` matches wins.
   *  `if` is matched against the method, URL, headers, cookie and body. A key ending in * matches any URL that starts with it. */
  http?: Record<string, HttpResp | HttpResp[]>
  /** "name" or "name TYPE" -> records, one per line */
  dns?: Record<string, string>
}

export type ProjectCategory = 'network' | 'attack' | 'defence' | 'forensics'

export interface Project {
  id: string
  field: Domain
  /** which shelf it sits on: network lab, attack (authorised test), defence (blue team) or forensics case */
  category: ProjectCategory
  /** where and why this work is done in real companies: who does it, when, and what it protects */
  where: { who: string; when: string; why: string[] }
  /** what the finished write-up is called: incident report, pentest report, case report, change review */
  reportName: string
  /** what `date` prints in the lab terminal */
  date: string
  /** for attack projects: the written scope and rules of engagement, shown with the brief */
  scope?: string[]
  lab?: Lab
  role: string
  title: string
  company: string
  summary: string
  minutes: number
  premium: true
  host: string
  user: string
  brief: string[]
  team: { name: string; role: string }[]
  files: Record<string, string>
  tickets: Ticket[]
  skills: { label: string; href: string }[]
  debrief: string[]
  refs: { label: string; url: string }[]
}
