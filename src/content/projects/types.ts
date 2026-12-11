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

export interface Project {
  id: string
  field: Domain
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
