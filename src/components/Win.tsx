// The "Solved" banner shown under every kind of challenge once it is solved.
import type { Challenge, Domain } from '../content/challenges'
import { earned, useProgress } from '../lib/store'
import { copy } from './ui'

const TAGS: Record<Domain, string> = { cyber: '#CyberSecurity', data: '#DataScience #MachineLearning', dsa: '#DSA #Algorithms', cloud: '#CloudComputing #DevOps' }

export function Win({ c, onSolved }: { c: Challenge; onSolved: () => void }) {
  const p = useProgress()
  const solved = p.solved[c.slug]
  if (!solved) return null
  const how = c.kind === 'lab' ? 'Exploited it in a sandboxed lab' : c.kind === 'investigate' ? 'Worked through the evidence myself' : 'Solved it in Python against hidden tests'
  const share = `Today's practice on SkillDeck: "${c.title}". ${c.summary} ${how}, then studied ${c.attack ? `the other side (${c.attack.label})` : 'where it goes wrong in practice'}. ${TAGS[c.domain]} #LearningInPublic`
  return (
    <div className="win">
      <h3>Solved. +{earned(c.points, solved.hints)} points</h3>
      <p>{solved.hints ? `You used ${solved.hints} hint${solved.hints > 1 ? 's' : ''}. ` : 'No hints used. '}The editorial is now unlocked.</p>
      <div className="acts">
        <button className="btn light small" onClick={onSolved}>Read the editorial</button>
        <button className="btn small" style={{ color: '#fff', borderColor: 'rgba(255,255,255,.5)', background: 'transparent' }} onClick={() => copy(share, 'LinkedIn post copied')}>Copy a LinkedIn post</button>
      </div>
    </div>
  )
}
