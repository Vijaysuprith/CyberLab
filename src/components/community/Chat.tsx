import { useEffect, useRef, useState } from 'react'
import { useAccess, usePlan } from '../../lib/premium'
import { api, atLeast, useSession, type Role } from '../../lib/backend'
import { go } from '../../lib/route'
import { bySlug } from '../../content/challenges'
import { ago, ErrorLine, MembersOnly, ReportButton, RichText, RoleBadge, useAction, useRpc, UserLink } from './shared'

interface Channel { id: number; kind: 'challenge' | 'track' | 'dm' | 'lounge'; key: string; title: string; last_id: number | null }
interface Msg { id: number; body: string; author: string; author_id: string; role: Role; hidden: boolean; created_at: string }

export function ChatPage({ id }: { id?: number }) {
  return <MembersOnly what="chat with other learners"><Chat id={id} /></MembersOnly>
}

// built-in challenge channels show the title from the app's own content, never the stored one
const titleOf = (c: Channel) => (c.kind === 'challenge' && bySlug(c.key.replace(/^challenge:/, ''))?.title) || c.title

const GROUPS: [Channel['kind'], string][] = [['lounge', 'Subscriber lounges'], ['track', 'Study rooms'], ['challenge', 'Challenge discussions'], ['dm', 'Direct messages']]

function Chat({ id }: { id?: number }) {
  const { data: channels, reload } = useRpc<Channel[]>('list_channels', {}, [id])
  const anyPass = useAccess()
  const plan = usePlan()
  // a lounge is open when paid features are off, to the team (unlocked without a pass), or with that field's pass
  const canLounge = (c: Channel) => !anyPass.paidOn || (!anyPass.locked && !plan?.active) || !!plan?.fields.some((f) => `lounge:${f.domain}` === c.key)
  const current = channels?.find((c) => c.id === id) ?? null
  useEffect(() => {
    if (!id && channels?.length) go(`chat-${channels.find((c) => c.key === 'track:general')?.id ?? channels[0].id}`)
  }, [id, channels])
  return (
    <div className="chat">
      <nav className="chans" aria-label="Channels">
        {anyPass.paidOn && anyPass.locked && <p className="small muted chat-free">Free: challenge discussions and study rooms, up to 20 messages a day. A <a href="#plans">field pass</a> adds direct messages, your field's lounge and unlimited chat.</p>}
        {GROUPS.map(([k, label]) => {
          const list = channels?.filter((c) => c.kind === k) ?? []
          return (
            <div key={k}>
              <h3>{label}</h3>
              {list.map((c) => (
                <a key={c.id} href={`#chat-${c.id}`} aria-current={c.id === id ? 'page' : undefined}>{c.kind === 'dm' ? '@ ' : c.kind === 'lounge' && !canLounge(c) ? '🔒 ' : '# '}{titleOf(c)}</a>
              ))}
              {k === 'challenge' && list.length === 0 && <p className="muted small">Open "Discuss" on any challenge to start one.</p>}
              {k === 'dm' && <NewDm onOpen={(cid) => { reload(); go(`chat-${cid}`) }} />}
            </div>
          )
        })}
      </nav>
      <section className="room">{current ? <Room ch={current} /> : <p className="muted pad">Pick a room.</p>}</section>
    </div>
  )
}

function NewDm({ onOpen }: { onOpen: (id: number) => void }) {
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const { data } = useRpc<{ id: string; display_name: string; college: string | null; role: Role }[]>('find_people', { p_query: q }, [q])
  const a = useAction()
  if (!open) return <button className="link-btn" onClick={() => setOpen(true)}>New message</button>
  return (
    <div className="newdm">
      <input autoFocus placeholder="Search people by name or college" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search people" />
      {data?.map((p) => (
        <button key={p.id} className="person" onClick={() => a.run(async () => onOpen((await (await api()).rpc<{ id: number }>('open_dm', { p_other: p.id })).id))}>
          <b>{p.display_name}</b> <RoleBadge role={p.role} /> <span className="muted small">{p.college}</span>
        </button>
      ))}
      {q.length >= 2 && data?.length === 0 && <p className="muted small">No one matches "{q}".</p>}
      <ErrorLine msg={a.error} />
    </div>
  )
}

function Room({ ch }: { ch: Channel }) {
  const s = useSession()
  const [msgs, setMsgs] = useState<Msg[]>([])
  const [hiddenCode, setHiddenCode] = useState(0)
  const [text, setText] = useState('')
  const a = useAction()
  const end = useRef<HTMLDivElement>(null)
  const load = async () => {
    const r = await (await api()).rpc<{ messages: Msg[]; hidden_code: number }>('list_messages', { p_channel: ch.id, p_after: 0 })
    setMsgs(r.messages); setHiddenCode(r.hidden_code)
  }
  useEffect(() => {
    let off = () => {}
    load().then(async () => { off = (await api()).subscribe(ch.id, load) })
    return () => off()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ch.id])
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }) }, [msgs.length])

  const send = () => {
    const body = text.trim()
    if (!body) return
    a.run(async () => { const b = await api(); await b.insert('messages', { channel_id: ch.id, body }); b.notify(ch.id) }, () => { setText(''); load() })
  }
  const muted = s.me?.muted_until && new Date(s.me.muted_until) > new Date()
  const admin = atLeast(s.me, 'admin')
  const slug = ch.kind === 'challenge' ? ch.key.slice('challenge:'.length) : ''

  return (
    <>
      <header className="room-h">
        <h2>{ch.kind === 'dm' ? '@ ' : '# '}{titleOf(ch)}</h2>
        {slug && <a href={`#c-${slug}`}>Open the challenge</a>}
        {ch.kind === 'challenge' && <p className="muted small">Code is only shown to people who have solved this challenge. Explain ideas in words to help others.</p>}
      </header>
      <div className="msgs" aria-live="polite">
        {hiddenCode > 0 && <div className="spoiler">{hiddenCode} {hiddenCode === 1 ? 'message contains' : 'messages contain'} code. Solve the challenge to see {hiddenCode === 1 ? 'it' : 'them'}.</div>}
        {msgs.length === 0 && <p className="muted pad">No messages yet. Say hello.</p>}
        {msgs.map((m) => (
          <div key={m.id} className={`msg ${m.author_id === s.me?.id ? 'mine' : ''} ${m.hidden ? 'is-hidden' : ''}`}>
            <div className="c-h">
              <b><UserLink id={m.author_id} name={m.author} /></b>
              {m.role !== 'student' && <RoleBadge role={m.role} />}
              <span className="muted small">{ago(m.created_at)}</span>
              {m.hidden && <span className="status st-declined">Hidden</span>}
            </div>
            <div className="body"><RichText text={m.body} /></div>
            {m.author_id !== s.me?.id && (
              <div className="row-actions">
                <ReportButton kind="message" id={String(m.id)} />
                {ch.kind !== 'dm' && <MessageAuthor id={m.author_id} />}
                {admin && <HideMsg id={m.id} hidden={m.hidden} onDone={load} />}
              </div>
            )}
          </div>
        ))}
        <div ref={end} />
      </div>
      {muted ? (
        <p className="form-err pad">You are muted until {new Date(s.me!.muted_until!).toLocaleString('en-IN')}. You can still read.</p>
      ) : (
        <form className="composer" onSubmit={(e) => { e.preventDefault(); send() }}>
          <textarea rows={2} value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} aria-label="Message"
            placeholder={`Message ${ch.kind === 'dm' ? ch.title : '#' + titleOf(ch)}`}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } }} />
          <button className="btn primary" disabled={a.busy || !text.trim()}>Send</button>
        </form>
      )}
      {!muted && <p className="muted small" style={{ margin: '0 20px 10px' }}>Enter sends, Shift+Enter adds a line. Wrap code in triple backticks.</p>}
      <ErrorLine msg={a.error} />
    </>
  )
}

function MessageAuthor({ id }: { id: string }) {
  const a = useAction()
  return (
    <>
      <button className="link-btn" onClick={() => a.run(async () => go(`chat-${(await (await api()).rpc<{ id: number }>('open_dm', { p_other: id })).id}`))}>Message privately</button>
      <button className="link-btn" onClick={() => a.run(async () => (await api()).insert('blocks', { blocked: id }), () => a.setError('Blocked. They can no longer message you.'))}>Block</button>
      {a.error && <span className="muted small">{a.error}</span>}
    </>
  )
}

function HideMsg({ id, hidden, onDone }: { id: number; hidden: boolean; onDone: () => void }) {
  const a = useAction()
  return <button className="link-btn danger" onClick={() => a.run(async () => (await api()).rpc('moderate', { p_kind: 'message', p_id: String(id), p_hide: !hidden }), onDone)}>{hidden ? 'Unhide' : 'Hide'}</button>
}

/** Opens (creating if needed) the discussion channel for a challenge. */
export async function openChallengeChat(slug: string, title: string) {
  const r = await (await api()).rpc<{ id: number }>('challenge_channel', { p_slug: slug, p_title: title })
  go(`chat-${r.id}`)
}
