import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from '../api'
import { useAuth } from '../auth'
import { useAction } from '../hooks'

const TABS = { public: '전체 대화', members: '팟원 대화' }

// 전체 대화는 로그인한 누구나, 팟원 대화는 확정된 사람끼리만 봅니다.
export default function TalkPanel({ pot }) {
  const { user } = useAuth()
  const [picked, setPicked] = useState('public')
  const inside = pot.isHost || (pot.me?.paymentStatus === 'CONFIRMED' && !pot.me.left)
  const tab = inside ? picked : 'public'
  return (
    <section className="box" aria-label="대화">
      {inside ? (
        <div className="ways" role="group" aria-label="대화 종류">
          {Object.entries(TABS).map(([key, name]) => <button key={key} type="button" aria-pressed={tab === key} onClick={() => setPicked(key)}>{name}</button>)}
        </div>
      ) : <h2>{TABS.public}</h2>}
      <p className="sub">{tab === 'members'
        ? '확정된 팟원끼리만 볼 수 있어요.'
        : '총대에게 궁금한 점을 남겨 보세요. 누구나 볼 수 있으니 계좌나 전화번호는 적지 마세요.'}</p>
      {user ? <Talk key={tab} potId={pot.id} visibility={tab} /> : <p className="sub">로그인하면 참여하지 않아도 대화를 보고 물어볼 수 있어요.</p>}
      {pot.me && !inside && !pot.me.left && <small>입금이 확인되면 팟원 대화도 열려요.</small>}
    </section>
  )
}

const Say = ({ comment: c }) => <div className="say"><b>{c.user.nickname}</b> {c.isHost && <span className="tag">총대</span>} {c.body}</div>

function SendForm({ label, button = '보내기', onSend, autoFocus }) {
  const [body, setBody] = useState('')
  const { busy, run } = useAction()
  const submit = async (e) => {
    e.preventDefault()
    if (body.trim() && (await run(() => onSend(body.trim())))) setBody('')
  }
  return (
    <form className="inline" onSubmit={submit}>
      <input required maxLength="200" aria-label={label} placeholder={label} autoFocus={autoFocus} value={body} onChange={(e) => setBody(e.target.value)} />
      <button disabled={busy}>{button}</button>
    </form>
  )
}

// 마지막으로 받은 글 뒤의 새 글만 5초마다 요청합니다. 답글은 전체 대화에서만 씁니다.
function Talk({ potId, visibility }) {
  const [comments, setComments] = useState(null)
  const [error, setError] = useState('')
  const [replyTo, setReplyTo] = useState(null)
  const last = useRef(0)
  const load = useCallback(async () => {
    try {
      const fresh = await api.comments(potId, visibility, last.current)
      setError('')
      if (fresh.length) last.current = Math.max(last.current, fresh.at(-1).id)
      setComments((old) => [...(old ?? []), ...fresh.filter((c) => !old?.some((o) => o.id === c.id))])
    } catch (e) {
      setError(e.message)
    }
  }, [potId, visibility])
  useEffect(() => {
    load()
    const timer = setInterval(() => { if (!document.hidden) load() }, 5000)
    return () => clearInterval(timer)
  }, [load])

  const send = async (body, parentId) => {
    await api.comment(potId, { visibility, body, parentId })
    setReplyTo(null)
    await load()
  }
  const open = visibility === 'public'
  return (
    <>
      {error && <p className="error">{error}</p>}
      {comments?.length === 0 && <p className="sub">{open ? '아직 글이 없어요.' : '첫 인사를 남겨 보세요.'}</p>}
      {comments?.filter((c) => !c.parentId).map((c) => (
        <div className="stack tight" key={c.id}>
          <Say comment={c} />
          {comments.filter((r) => r.parentId === c.id).map((r) => <div className="reply" key={r.id}><Say comment={r} /></div>)}
          {open && (replyTo === c.id
            ? <div className="reply"><SendForm label="답글 쓰기" button="답글" autoFocus onSend={(body) => send(body, c.id)} /></div>
            : <button type="button" className="text" aria-label={`${c.user.nickname} 님의 글에 답글 달기`} onClick={() => setReplyTo(c.id)}>답글 달기</button>)}
        </div>
      ))}
      <SendForm label={open ? '궁금한 점 쓰기' : '메시지 쓰기'} onSend={(body) => send(body)} />
    </>
  )
}
