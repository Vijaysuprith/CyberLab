import { SOC_NIGHT_SHIFT } from './soc-night-shift'
import type { Project } from './types'

export type { Project, Ticket } from './types'
export const PROJECTS: Project[] = [SOC_NIGHT_SHIFT]
export const projectById = (id: string) => PROJECTS.find((p) => p.id === id)
