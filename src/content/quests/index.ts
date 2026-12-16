// Skill Quests registry. Add a quest file here and scripts/check_quests.ts validates it in npm run check.
import { QUEST_SQLI } from './sqli'
import { QUEST_PHISHING } from './phishing'
import type { Quest } from './types'

export type { Quest, Round, Panel, Email, Flag } from './types'
export const QUESTS: Quest[] = [QUEST_SQLI, QUEST_PHISHING]
export const questById = (id: string) => QUESTS.find((q) => q.id === id)

/** Planned next quests, shown as locked nodes on the map */
export const QUESTS_SOON = ['Cross-site scripting', 'Password cracking and hashing', 'Network scanning with Nmap', 'Ransomware response']

export const XP = { learn: 20, story: 30, round: 25, boss: 150, flag: 10 }
