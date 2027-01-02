import { useState } from 'react'
import { api } from '../api'
import { REAL_POT, RECEIPT_PROBLEMS, RECEIVE_HOURS } from '../config'
import { dateTime } from '../format'
import { useAction } from '../hooks'
import { ConfirmButton, Person } from './ui'

const TALK = REAL_POT ? '' : '팟원 대화에서 ' // 진짜 백엔드에 대화 기능이 생기면 지웁니다.

// 참여자가 물건을 받았는지 답합니다. 총대가 나눠 줬다고 누르기 전에 먼저 받았을 수도 있습니다.
export function MyReceipt({ pot, reload }) {
  const { busy, run } = useAction(reload)
  const [asking, setAsking] = useState(false)
  const { receipt, receiptProblem } = pot.me
  const answer = async (form, message) => { if (await run(() => api.receipt(pot.id, form), message)) setAsking(false) }

  if (receipt === 'RECEIVED' || receipt === 'AUTO') {
    return (
      <section className="box soft" aria-label="수령 확인">
        <h2>{receipt === 'AUTO' ? '받은 것으로 처리됐어요' : '물건을 받았어요'}</h2>
        <p>{pot.stage === 'DONE' ? (receipt === 'AUTO' ? `시간 안에 답하지 않아 자동으로 처리됐어요. 문제가 있으면 ${REAL_POT ? '총대에게 직접 알려' : '팟원 대화에 남겨'} 주세요.` : '모두 받아서 팟이 끝났어요.') : '다른 팟원도 모두 받으면 팟이 끝나요.'}</p>
      </section>
    )
  }
  if (pot.stage !== 'SHIPPING') return null
  const handed = Boolean(pot.receiveUntil)
  return (
    <section className={`box ${handed ? 'soft' : ''}`} aria-label="수령 확인">
      <h2>{receipt === 'PROBLEM' ? '총대에게 문제를 알렸어요' : '물건을 받았나요?'}</h2>
      {receipt === 'PROBLEM'
        ? <p><b>{RECEIPT_PROBLEMS[receiptProblem]}</b> {TALK}총대와 이야기하고, 해결되면 아래를 눌러 주세요. 그때까지 팟은 끝나지 않아요.</p>
        : handed
          ? <p>총대가 물건을 나눠 줬다고 했어요. 담은 상품이 맞는지 보고 답해 주세요. <small>{dateTime(pot.receiveUntil)}까지 답하지 않으면 받은 것으로 처리돼요.</small></p>
          : <p className="sub">총대에게 이미 받았다면 눌러 주세요. 아직이면 기다리면 돼요.</p>}
      <ConfirmButton className={`wide ${handed ? 'go' : ''}`} disabled={busy} confirm="한 번 더 누르면 확인돼요" onConfirm={() => answer({ received: true }, '받았다고 총대에게 알렸어요.')}>{receipt === 'PROBLEM' ? '해결됐어요, 모두 받았어요' : '모두 받았어요'}</ConfirmButton>
      {handed && receipt !== 'PROBLEM' && <button type="button" className="wide" aria-expanded={asking} onClick={() => setAsking(!asking)}>문제가 있어요</button>}
      {handed && receipt !== 'PROBLEM' && asking && (
        <div className="chips" role="group" aria-label="어떤 문제인가요?">
          {Object.entries(RECEIPT_PROBLEMS).map(([key, label]) => <button key={key} type="button" disabled={busy} onClick={() => answer({ received: false, problem: key }, '총대에게 알렸어요.')}>{label}</button>)}
        </div>
      )}
    </section>
  )
}

const STATE = { RECEIVED: '받았어요', AUTO: '자동 처리', PROBLEM: '문제 있음' }

// 총대가 물건을 나눠 줬다고 알리고, 누가 받았는지 봅니다.
export function HostReceipt({ pot, action: { busy, run } }) {
  const others = pot.members.filter((m) => m.user.id !== pot.host.id)
  const got = others.filter((m) => ['RECEIVED', 'AUTO'].includes(m.receipt)).length
  const problem = others.some((m) => m.receipt === 'PROBLEM')
  const handed = Boolean(pot.receiveUntil)
  const done = pot.stage === 'DONE'
  if (done && !others.some((m) => m.receipt)) return null // 수령 확인이 생기기 전에 끝난 팟
  return (
    <section className="stack tight" aria-label="수령 확인">
      {others.length > 0 && <h2>수령 확인 {got}/{others.length}</h2>}
      {!done && handed && (problem
        ? <p className="say"><b>문제가 있다고 한 사람이 있어요.</b> {REAL_POT ? '직접 만나 ' : TALK}이야기하고, 그 사람이 받았다고 답하면 팟이 끝나요.</p>
        : <p className="sub">모두 받았다고 답하면 팟이 끝나요. {dateTime(pot.receiveUntil)}까지 답이 없으면 받은 것으로 처리해요.</p>)}
      {(handed || got > 0) && (
        <div>
          {others.map((m) => (
            <div className="li" key={m.id}>
              <span><Person name={m.user.nickname} />{m.receipt === 'PROBLEM' && <small>{RECEIPT_PROBLEMS[m.receiptProblem]}</small>}</span>
              <span className={`tag ${m.receipt === 'PROBLEM' ? 'bad' : m.receipt ? 'ok' : ''}`}>{STATE[m.receipt] ?? '대답 전'}</span>
            </div>
          ))}
        </div>
      )}
      {!done && !handed && (
        <>
          {others.length > 0 && <p className="sub">누르면 팟원에게 잘 받았는지 물어봐요. {RECEIVE_HOURS}시간 안에 답이 없으면 받은 것으로 처리해요.</p>}
          <button type="button" className="go wide" disabled={busy} onClick={() => run(() => api.handOut(pot.id), others.length ? '팟원에게 수령 확인을 부탁했어요.' : '팟을 마쳤어요.')}>도착해서 모두 나눠 줬어요</button>
        </>
      )}
    </section>
  )
}
