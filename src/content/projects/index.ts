// Every Industry Project, loaded eagerly. The site itself uses catalog.ts, which loads one project at a time;
// this full list is for scripts/check_projects.ts and anything that needs all the data.
import { SOC_NIGHT_SHIFT } from './soc-night-shift'
import { NET_CLINIC_FIREWALL } from './net-clinic-firewall'
import { NET_OFFICE_ARP_SPOOF } from './net-office-arp-spoof'
import { NET_CAMPUS_ROGUE_WIFI } from './net-campus-rogue-wifi'
import { NET_TICKET_RUSH_DDOS } from './net-ticket-rush-ddos'
import { ATK_EXTERNAL_RECON } from './atk-external-recon'
import { ATK_API_IDOR } from './atk-api-idor'
import { ATK_IOT_CAMERA } from './atk-iot-camera'
import { ATK_LEAKED_SECRETS } from './atk-leaked-secrets'
import { DEF_PHISHING_TRIAGE } from './def-phishing-triage'
import { DEF_RANSOMWARE_FILESERVER } from './def-ransomware-fileserver'
import { DEF_WAF_TUNING } from './def-waf-tuning'
import { DEF_PATCH_PRIORITY } from './def-patch-priority'
import { DFIR_INSIDER_USB } from './dfir-insider-usb'
import { DFIR_MEMORY_TRIAGE } from './dfir-memory-triage'
import { DFIR_DISK_CARVING } from './dfir-disk-carving'
import type { Project } from './types'

export type { Project, ProjectCategory, Ticket } from './types'
export const PROJECTS: Project[] = [
  NET_CLINIC_FIREWALL, NET_OFFICE_ARP_SPOOF, NET_CAMPUS_ROGUE_WIFI, NET_TICKET_RUSH_DDOS,
  ATK_EXTERNAL_RECON, ATK_API_IDOR, ATK_IOT_CAMERA, ATK_LEAKED_SECRETS,
  SOC_NIGHT_SHIFT, DEF_PHISHING_TRIAGE, DEF_RANSOMWARE_FILESERVER, DEF_WAF_TUNING, DEF_PATCH_PRIORITY,
  DFIR_INSIDER_USB, DFIR_MEMORY_TRIAGE, DFIR_DISK_CARVING,
]
export const projectById = (id: string) => PROJECTS.find((p) => p.id === id)
