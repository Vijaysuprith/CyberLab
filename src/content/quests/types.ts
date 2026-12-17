// Skill Quests: premium topic journeys (free in beta for anyone signed in).
// Every quest walks one topic in four stages:
//   1. Learn   short lesson cards with a diagram
//   2. Story   a comic-style chat between two people at an invented company, on a real-world style problem
//   3. Arena   a game: hearts, a timer, combo XP and stars, mixing question kinds
//   4. Boss    a bigger problem statement worked in a sandboxed in-page lab
// Companies, people, domains (.example, RFC 2606) and IP addresses (RFC 5737) are invented.
// Labs never touch real systems: the SQL target is src/lib/minisql.ts over rows in this file.

import type { Row } from '../../lib/minisql'

export interface Person { id: string; name: string; role: string; tone: 'attack' | 'defence' | 'forensics' | 'analysis' }

export type Panel =
  | { scene: string }
  | { who: string; say: string; code?: string; mood?: 'worried' | 'happy' | 'thinking' | 'alert' }

export interface LearnCard { title: string; body: string[]; diagram?: 'sqli-flow' | 'phish-anatomy'; code?: string; tip?: string }

interface RoundBase { q: string; why: string; context?: string }
export type Round =
  | (RoundBase & { kind: 'choice'; options: { text: string; right?: boolean }[] })
  | (RoundBase & { kind: 'spot'; lines: string[]; bad: number[] })
  | (RoundBase & { kind: 'order'; items: string[] })
  | (RoundBase & { kind: 'type'; accept: string[]; placeholder: string })
  /** type a username into a query template; the lab runs it (minisql) and checks who you are logged in as */
  | (RoundBase & { kind: 'sql'; template: string; rows: Row[]; goal: string; placeholder: string; example: string })

export interface SqlBoss {
  kind: 'sqli-portal'
  /** WHERE clause with {u} and {p} for the typed username and password */
  template: string
  rows: Row[]
  /** the username you must end up logged in as */
  goal: string
  /** a payload that works; npm run check proves it */
  example: { u: string; p: string }
  fixes: { label: string; code: string; right?: boolean; why: string }[]
}

export type Flag = 'reply-to' | 'auth-fail' | 'link-mismatch' | 'lookalike' | 'urgency' | 'attachment' | 'odd-request'
export interface Email {
  id: string
  from: string
  addr: string
  replyTo?: string
  subject: string
  time: string
  body: (string | { text: string; href: string })[][]
  headers: string[]
  attachment?: string
  verdict: 'phish' | 'safe'
  flags: Flag[]
  debrief: string
}
export interface PhishBoss { kind: 'phish-inbox'; inbox: Email[] }

/** The game skin a quest wears: a genre reference that sets its look, world name and boss name. */
export type GameTheme = 'dungeon' | 'noir' | 'platformer' | 'puzzle' | 'stealth' | 'survival'
export interface GameSkin { theme: GameTheme; genre: string; world: string; boss: string; hook: string }

export interface Quest {
  id: string
  game: GameSkin
  title: string
  tagline: string
  side: 'attack' | 'defence'
  level: 'Easy' | 'Medium' | 'Hard'
  minutes: number
  app: { name: string; what: string }
  cast: [Person, Person]
  learn: LearnCard[]
  story: Panel[]
  arena: Round[]
  boss: { title: string; brief: string[]; win: string; lab: SqlBoss | PhishBoss }
  /** live challenges to keep practising */
  next: string[]
  refs: { label: string; url: string }[]
}
