import type { ReactElement } from 'react'
import { CHALLENGES, DOMAINS, type Domain } from '../content/challenges'
import { fieldStore, useField } from '../lib/field'
import { go } from '../lib/route'

const MARK: Record<Domain, ReactElement> = {
  cyber: <path d="M20 6l11 4v8c0 7-5 12-11 14C14 30 9 25 9 18v-8z" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" />,
  data: <g fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M8 30V10M8 30h24" /><path d="M12 24l6-6 5 4 8-10" /></g>,
  cloud: <path d="M13 28h15a6 6 0 0 0 0-12 9 9 0 0 0-17 3 4.5 4.5 0 0 0 2 9z" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" />,
}
export const FieldMark = ({ d, size = 40 }: { d: Domain; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">{MARK[d]}</svg>
)

export function FieldPicker({ compact = false }: { compact?: boolean }) {
  const current = useField()
  return (
    <section className={compact ? 'fields compact' : 'fields'}>
      <div className="wrap">
        {!compact && (
          <div className="fields-h">
            <h1>Practise the skills, not just the theory</h1>
            <p>Pick a field. Every challenge teaches the idea, then you write real code, judged by hidden tests, right in your browser.</p>
          </div>
        )}
        <div className="field-grid">
          {DOMAINS.map((d) => {
            const live = CHALLENGES.filter((c) => c.domain === d.id && c.live).length
            const soon = CHALLENGES.filter((c) => c.domain === d.id && !c.live).length
            return (
              <button key={d.id} className={`field-card f-${d.id} ${compact && current === d.id ? 'on' : ''}`} disabled={!d.live}
                onClick={() => { fieldStore.set(d.id); go('home') }}>
                <span className="fm"><FieldMark d={d.id} /></span>
                <b>{d.name}</b>
                <span className="fb">{d.blurb}</span>
                <span className="fc">{d.live ? `${live} challenges live, ${soon} coming` : `Coming soon: ${soon} challenges planned`}</span>
              </button>
            )
          })}
        </div>
      </div>
    </section>
  )
}

export function FieldSwitch() {
  const f = useField()
  return (
    <label className="field-switch">
      <span className="sr">Field</span>
      <span className={`fdot f-${f}`} aria-hidden="true" />
      <select value={f} onChange={(e) => { fieldStore.set(e.target.value as Domain); if (/^(home|problems|tracks|ideas|leaderboard)?$/.test(location.hash.slice(1))) return; go('home') }}>
        {DOMAINS.map((d) => <option key={d.id} value={d.id} disabled={!d.live}>{d.short}{d.live ? '' : ' (soon)'}</option>)}
      </select>
    </label>
  )
}

/** Hero picture for the Data Science & ML field: a scatter with its fitted line and one flagged outlier. */
export function DataScene() {
  const reduce = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
  const pts = [[60, 300], [90, 286], [120, 270], [150, 262], [180, 240], [210, 236], [240, 214], [270, 204], [300, 186], [330, 178], [360, 160], [390, 150], [420, 132], [450, 124], [480, 104], [510, 98], [540, 80]]
  const W = '#ffffff', W2 = 'rgba(255,255,255,.62)', HOT = '#ffd166'
  return (
    <svg className="scene" viewBox="0 0 640 400" role="img" aria-label="Points with a fitted trend line, and one outlier flagged">
      <path d="M40 340H610M40 340V40" stroke={W2} strokeWidth="1.5" fill="none" />
      {pts.map(([x, y], i) => <circle key={i} cx={x} cy={y + ((i * 37) % 23) - 11} r="6" fill={W} fillOpacity=".85" />)}
      <line x1="50" y1="306" x2="560" y2="74" stroke={HOT} strokeWidth="3" strokeLinecap="round" strokeDasharray={reduce ? undefined : '560'} strokeDashoffset={reduce ? undefined : '0'}>
        {!reduce && <animate attributeName="stroke-dashoffset" from="560" to="0" dur="1.8s" fill="freeze" />}
      </line>
      <circle cx="300" cy="70" r="9" fill="none" stroke={HOT} strokeWidth="3" />
      <circle cx="300" cy="70" r="5" fill={HOT} />
      <text x="318" y="62" fontSize="15" fontWeight="600" fill={HOT}>outlier: check before you trust the fit</text>
      <rect x="380" y="250" width="230" height="70" rx="10" fill="rgba(5,12,60,.45)" />
      <text x="396" y="276" fontSize="13" fontFamily="var(--mono)" fill={W2}>model.fit(X_train, y_train)</text>
      <text x="396" y="302" fontSize="13" fontFamily="var(--mono)" fill={W}>accuracy on unseen: 0.94</text>
    </svg>
  )
}
