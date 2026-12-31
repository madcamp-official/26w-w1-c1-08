import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from '../api'
import { useAuth } from '../auth'
import { useAction, useLoad } from '../hooks'

export default function TalkPanel({ pot }) {
  const { user } = useAuth()
  const canChat = pot.isHost || pot.me?.paymentStatus === 'CONFIRMED'
  return (
    <>
      <section className="box">
        <h2>팟 대화</h2>
        {canChat ? <Chat potId={pot.id} /> : <p className="sub">{pot.kind === 'BUY' ? '입금이 확인되면' : '참여하면'} 대화가 열려요.</p>}
      </section>
      <section className="box">
        <h2>{pot.isHost ? '받은 문의' : '총대에게 문의'}</h2>
        {user ? <Questions pot={pot} /> : <p className="sub">로그인하면 참여하지 않아도 물어볼 수 있어요.</p>}
      </section>
    </>
  )
}

const Say = ({ message, name }) => <div className="say"><b>{name ?? message.user.nickname}</b> {message.body}</div>

function SendForm({ label, button = '보내기', onSend }) {
  const [body, setBody] = useState('')
  const { busy, run } = useAction()
  const submit = async (e) => {
    e.preventDefault()
    if (body.trim() && (await run(() => onSend(body.trim())))) setBody('')
  }
  return (
    <form className="inline" onSubmit={submit}>
      <input required maxLength="200" aria-label={label} placeholder={label} value={body} onChange={(e) => setBody(e.target.value)} />
      <button disabled={busy}>{button}</button>
    </form>
  )
}

// 마지막으로 받은 글 뒤의 새 글만 5초마다 요청합니다.
function Chat({ potId }) {
  const [messages, setMessages] = useState([])
  const [error, setError] = useState('')
  const last = useRef(0)
  const load = useCallback(async () => {
    try {
      const fresh = await api.messages(potId, last.current)
      setError('')
      if (!fresh.length) return
      last.current = Math.max(last.current, fresh.at(-1).id)
      setMessages((old) => [...old, ...fresh.filter((m) => !old.some((o) => o.id === m.id))])
    } catch (e) {
      setError(e.message)
    }
  }, [potId])
  useEffect(() => {
    load()
    const timer = setInterval(() => { if (!document.hidden) load() }, 5000)
    return () => clearInterval(timer)
  }, [load])
  return (
    <>
      {error && <p className="error">{error}</p>}
      {messages.length ? messages.map((m) => <Say key={m.id} message={m} />) : <p className="sub">첫 인사를 남겨 보세요.</p>}
      <SendForm label="메시지 쓰기" onSend={async (body) => { await api.sendMessage(potId, body); await load() }} />
    </>
  )
}

function Questions({ pot }) {
  const { data: questions, error, reload } = useLoad(() => api.questions(pot.id), [pot.id], 10000)
  return (
    <>
      {error && <p className="error">{error.message}</p>}
      {questions?.map((q) => (
        <div className="stack tight" key={q.id}>
          <Say message={q} />
          {q.answer && <div className="reply"><Say message={q.answer} name="총대" /></div>}
          {!q.answer && pot.isHost && <SendForm label="답변 쓰기" button="답변" onSend={async (body) => { await api.answer(q.id, body); await reload() }} />}
        </div>
      ))}
      {pot.isHost
        ? questions?.length === 0 && <p className="sub">아직 문의가 없어요.</p>
        : (
          <>
            <p className="sub">참여하지 않아도 물어볼 수 있어요. 총대만 봐요.</p>
            <SendForm label="궁금한 점 쓰기" onSend={async (body) => { await api.ask(pot.id, body); await reload() }} />
          </>
        )}
    </>
  )
}
