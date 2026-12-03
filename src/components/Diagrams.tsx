// Lesson diagrams and the home hero scene. All colours come from CSS variables,
// so they work in light and dark themes.
const ink = 'var(--ink)', ink2 = 'var(--ink-2)', rule = 'var(--rule)', panel = 'var(--panel)'
const A = 'var(--attack)', D = 'var(--defence)', F = 'var(--forensics)'

const Arrow = ({ id, color = ink2 }: { id: string; color?: string }) => (
  <marker id={id} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
    <path d="M0 0L10 5L0 10z" fill={color} />
  </marker>
)

function Box({ x, y, w, h, title, sub, color = rule, fill = 'none' }: { x: number; y: number; w: number; h: number; title: string; sub?: string; color?: string; fill?: string }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx="8" fill={fill} stroke={color} strokeWidth="1.5" />
      <text x={x + w / 2} y={sub ? y + h / 2 - 4 : y + h / 2 + 5} textAnchor="middle" fontSize="14" fontWeight="600" fill={ink}>{title}</text>
      {sub && <text x={x + w / 2} y={y + h / 2 + 14} textAnchor="middle" fontSize="12" fill={ink2}>{sub}</text>}
    </g>
  )
}

export function HashingDiagram() {
  return (
    <svg viewBox="0 0 600 230" role="img" aria-label="Password and random salt go through PBKDF2 100,000 times; the stored string keeps salt and hash">
      <defs><Arrow id="ha" /></defs>
      <Box x={10} y={30} w={150} h={50} title='"hunter2"' sub="password" />
      <Box x={10} y={110} w={150} h={50} title="9f2c…e1" sub="random 16-byte salt" color={D} />
      <path d="M160 55H215M160 135H215" stroke={ink2} strokeWidth="1.5" markerEnd="url(#ha)" fill="none" />
      <rect x="220" y="30" width="160" height="130" rx="10" fill={panel} stroke={D} strokeWidth="2" />
      <text x="300" y="72" textAnchor="middle" fontSize="15" fontWeight="700" fill={ink}>PBKDF2</text>
      <text x="300" y="92" textAnchor="middle" fontSize="12.5" fill={ink2}>HMAC-SHA256</text>
      <text x="300" y="124" textAnchor="middle" fontSize="20" fontWeight="800" fill={D}>× 100,000</text>
      <path d="M380 95H425" stroke={ink2} strokeWidth="1.5" markerEnd="url(#ha)" fill="none" />
      <Box x={430} y={70} w={160} h={50} title="5b7a…04" sub="derived key" />
      <rect x="10" y="186" width="580" height="34" rx="6" fill={panel} />
      <text x="22" y="208" fontSize="13" fontFamily="var(--mono)" fill={ink}>
        pbkdf2_sha256$100000$<tspan fill={D} fontWeight="700">9f2c…e1</tspan>$<tspan fontWeight="700">5b7a…04</tspan>
      </text>
      <text x="590" y="178" textAnchor="end" fontSize="12" fill={ink2}>what the database stores</text>
    </svg>
  )
}

export function SshDiagram() {
  const ys = [40, 95, 150]
  return (
    <svg viewBox="0 0 600 230" role="img" aria-label="Bots send many SSH logins; sshd writes auth.log; the detector counts failures per IP in a time window">
      <defs><Arrow id="sa" color={A} /><Arrow id="sb" /></defs>
      {ys.map((y, i) => (
        <g key={y}>
          <rect x="10" y={y - 18} width="120" height="36" rx="8" fill="none" stroke={A} strokeWidth="1.5" />
          <text x="70" y={y + 5} textAnchor="middle" fontSize="12.5" fontFamily="var(--mono)" fill={ink}>{['203.0.113.7', '198.51.100.4', '192.0.2.10'][i]}</text>
          <path d={`M130 ${y}L205 95`} stroke={A} strokeWidth={i === 0 ? 2.5 : 1.2} markerEnd="url(#sa)" fill="none" />
        </g>
      ))}
      <Box x={210} y={65} w={110} h={60} title="sshd" sub="port 22" color={D} />
      <path d="M320 95H360" stroke={ink2} strokeWidth="1.5" markerEnd="url(#sb)" fill="none" />
      <rect x="365" y="20" width="225" height="150" rx="8" fill={panel} />
      <text x="377" y="42" fontSize="12" fontWeight="600" fill={ink2}>auth.log</text>
      {['Failed … from 203.0.113.7', 'Failed … from 203.0.113.7', 'Accepted … from 192.0.2.10', 'Failed … from 203.0.113.7', 'Failed … from 198.51.100.4', 'Failed … from 203.0.113.7'].map((t, i) => (
        <text key={i} x="377" y={64 + i * 17} fontSize="11.5" fontFamily="var(--mono)" fill={t.includes('203') ? A : ink2}>{t}</text>
      ))}
      <path d="M477 170V188" stroke={ink2} strokeWidth="1.5" markerEnd="url(#sb)" fill="none" />
      <rect x="320" y="192" width="270" height="32" rx="6" fill="none" stroke={D} strokeWidth="2" />
      <text x="455" y="213" textAnchor="middle" fontSize="13" fontWeight="600" fill={ink}>detector: ≥ 5 fails in 60 s → alert</text>
    </svg>
  )
}

export function SqliDiagram() {
  return (
    <svg viewBox="0 0 600 220" role="img" aria-label="Input pasted into SQL becomes code; a placeholder keeps it as data">
      <defs><Arrow id="qa" /></defs>
      <text x="10" y="22" fontSize="13" fontWeight="600" fill={A}>String-built query: input becomes code</text>
      <rect x="10" y="32" width="580" height="44" rx="6" fill={panel} />
      <text x="22" y="59" fontSize="13" fontFamily="var(--mono)" fill={ink}>
        … WHERE username = '<tspan fill={A} fontWeight="700">' OR '1'='1</tspan>'
      </text>
      <text x="580" y="96" textAnchor="end" fontSize="12.5" fill={ink2}>condition is true for every row → all users returned</text>
      <text x="10" y="134" fontSize="13" fontWeight="600" fill={D}>Parameterised query: input stays data</text>
      <rect x="10" y="144" width="300" height="44" rx="6" fill={panel} />
      <text x="22" y="171" fontSize="13" fontFamily="var(--mono)" fill={ink}>… WHERE username = <tspan fill={D} fontWeight="700">?</tspan></text>
      <path d="M310 166H352" stroke={ink2} strokeWidth="1.5" markerEnd="url(#qa)" fill="none" />
      <rect x="356" y="144" width="234" height="44" rx="6" fill="none" stroke={D} strokeWidth="1.5" />
      <text x="368" y="171" fontSize="13" fontFamily="var(--mono)" fill={ink}>value: "' OR '1'='1"</text>
      <text x="580" y="208" textAnchor="end" fontSize="12.5" fill={ink2}>sent separately → matches no user</text>
    </svg>
  )
}

export function ExfilDiagram() {
  return (
    <svg viewBox="0 0 600 220" role="img" aria-label="Normal DNS goes to the office resolver in tiny packets; exfiltration goes straight out on port 53 in megabytes">
      <defs><Arrow id="xa" /><Arrow id="xb" color={F} /></defs>
      <rect x="10" y="20" width="300" height="180" rx="10" fill="none" stroke={rule} strokeWidth="1.5" strokeDasharray="5 4" />
      <text x="22" y="40" fontSize="12" fill={ink2}>office network 10.0.0.0/8</text>
      <Box x={30} y={80} w={120} h={56} title="10.0.4.23" sub="finance PC" color={F} />
      <Box x={190} y={50} w={100} h={50} title="10.0.0.2" sub="DNS resolver" />
      <path d="M150 96L188 80" stroke={ink2} strokeWidth="1.2" markerEnd="url(#xa)" fill="none" />
      <text x="34" y="158" fontSize="11.5" fill={ink2}>normal DNS: ~70 B, UDP</text>
      <rect x="320" y="70" width="22" height="90" rx="4" fill={panel} stroke={rule} />
      <text x="331" y="180" textAnchor="middle" fontSize="11.5" fill={ink2}>firewall</text>
      <text x="331" y="194" textAnchor="middle" fontSize="11.5" fill={ink2}>53 allowed</text>
      <path d="M150 122C260 150 400 150 446 132" stroke={F} strokeWidth="3" markerEnd="url(#xb)" fill="none" />
      <text x="380" y="168" fontSize="12.5" fontWeight="600" fill={F}>12 MB per session, TCP/53</text>
      <Box x={450} y={100} w={140} h={56} title="198.51.100.77" sub="outside server" color={F} />
    </svg>
  )
}

export const DIAGRAMS = { hashing: HashingDiagram, ssh: SshDiagram, sqli: SqliDiagram, exfil: ExfilDiagram }

// Home hero: today's challenge drawn live.
export function BruteForceScene() {
  const reduce = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
  const bots = [
    { ip: '203.0.113.7', y: 70, hot: true },
    { ip: '198.51.100.4', y: 160, hot: false },
    { ip: '192.0.2.10', y: 250, hot: false },
  ]
  const W = '#ffffff', W2 = 'rgba(255,255,255,.62)', HOT = '#ff8a5c'
  return (
    <svg className="scene" viewBox="0 0 640 400" role="img" aria-label="Three IPs send SSH logins to a server; the log flags one of them">
      {bots.map((b, i) => {
        const path = `M150 ${b.y} C 260 ${b.y}, 300 160, 382 160`
        return (
          <g key={b.ip}>
            <rect x="8" y={b.y - 22} width="142" height="44" rx="9" fill="rgba(255,255,255,.08)" stroke={b.hot ? HOT : W2} strokeWidth={b.hot ? 2 : 1.2} />
            <text x="79" y={b.y + 5} textAnchor="middle" fontSize="14" fontFamily="var(--mono)" fill={W}>{b.ip}</text>
            <path d={path} stroke={b.hot ? HOT : W2} strokeWidth={b.hot ? 2 : 1.2} fill="none" strokeDasharray={b.hot ? '0' : '4 5'} />
            {!reduce && [0, 1, 2].slice(0, b.hot ? 3 : 1).map((k) => (
              <circle key={k} r={b.hot ? 5 : 4} fill={b.hot ? HOT : W} visibility="hidden">
                <set attributeName="visibility" to="visible" begin={`${k * 0.53 + i * 0.4}s`} />
                <animateMotion dur={b.hot ? '1.6s' : '3.4s'} begin={`${k * 0.53 + i * 0.4}s`} repeatCount="indefinite" path={path} />
              </circle>
            ))}
          </g>
        )
      })}
      <rect x="386" y="110" width="150" height="100" rx="12" fill="rgba(255,255,255,.12)" stroke={W} strokeWidth="2" />
      <rect x="402" y="130" width="118" height="8" rx="4" fill={W2} />
      <rect x="402" y="148" width="118" height="8" rx="4" fill={W2} />
      <circle cx="410" cy="182" r="5" fill="#7dffb0" />
      <text x="424" y="187" fontSize="14" fontWeight="600" fill={W}>sshd :22</text>
      <path d="M461 210V246" stroke={W2} strokeWidth="1.5" fill="none" />
      <rect x="196" y="250" width="436" height="138" rx="10" fill="rgba(5,12,60,.45)" />
      <text x="212" y="274" fontSize="12.5" fill={W2}>/var/log/auth.log</text>
      {[
        ['10:00:00 Failed password for root from 203.0.113.7', HOT],
        ['10:00:03 Failed password for admin from 198.51.100.4', W2],
        ['10:00:05 Failed password for root from 203.0.113.7', HOT],
        ['10:00:09 Accepted password for vijay from 192.0.2.10', W2],
      ].map(([t, c], i) => (
        <text key={i} x="212" y={298 + i * 19} fontSize="12" fontFamily="var(--mono)" fill={c}>{t}</text>
      ))}
      <rect x="208" y="363" width="412" height="1" fill="rgba(255,255,255,.25)" />
      <text x="212" y="381" fontSize="12.5" fontWeight="600" fill={HOT}>your detector → alert 203.0.113.7: 6 failures in 25 s</text>
    </svg>
  )
}
