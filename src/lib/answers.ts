// Answers typed into terminal challenges and Industry Projects are compared after the same clean-up:
// trimmed, lower case, without surrounding quotes, a trailing full stop or a trailing slash.
// Community investigate/lab challenges store only SHA-256 hashes of the cleaned answers (migration 0010).
import { sha256 } from './shell'

export const normAnswer = (s: string) => s.trim().toLowerCase().replace(/^["'`]+|["'`.]+$/g, '').replace(/\/+$/, '')
export const answerHash = (s: string) => sha256(new TextEncoder().encode(normAnswer(s)))
