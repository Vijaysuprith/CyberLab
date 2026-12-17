// Skill Quests registry. Add a quest file here and scripts/check_quests.ts validates it in npm run check.
import { QUEST_SQLI } from './sqli'
import { QUEST_PHISHING } from './phishing'
import type { GameSkin, Quest } from './types'

export type { Quest, Round, Panel, Email, Flag, GameSkin, GameTheme } from './types'
export const QUESTS: Quest[] = [QUEST_SQLI, QUEST_PHISHING]
export const questById = (id: string) => QUESTS.find((q) => q.id === id)

/** Planned next quests, shown as locked nodes on the map */
export const QUESTS_SOON: { title: string; game: Omit<GameSkin, 'boss'> }[] = [
  { title: 'Cross-site scripting', game: { theme: 'platformer', genre: 'Platformer', world: 'Script Jumper', hook: 'Hop a script from a comment box into someone else\'s page, then build the walls that stop it.' } },
  { title: 'Password cracking and hashing', game: { theme: 'puzzle', genre: 'Puzzle vault', world: 'The Hash Vault', hook: 'Leaked hashes, a wordlist and a clock. Learn why salt and slow hashes make the vault unbreakable.' } },
  { title: 'Network scanning with Nmap', game: { theme: 'stealth', genre: 'Stealth recon', world: 'Port Scout', hook: 'Map a lab network one open port at a time without setting off the alarms.' } },
  { title: 'Ransomware response', game: { theme: 'survival', genre: 'Survival', world: 'Lockdown Night', hook: 'Files are locking one by one. Contain, restore from backup and keep the company running till morning.' } },
]

export const XP = { learn: 20, story: 30, round: 25, boss: 150, flag: 10 }
