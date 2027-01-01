import { api } from '../api'
import { FREE_SHIPPING, SHIPPING_FEE } from '../config'
import { safeUrl, won } from '../format'
import { useAction, useLoad } from '../hooks'
import { Bar, ConfirmButton, CopyButton, LoadError, Person } from './ui'

const daisoUrl = (pdNo) => `https://www.daisomall.co.kr/pd/pdr/SCR_PDR_0001?pdNo=${encodeURIComponent(pdNo)}`

// 총대에게만 보이는 영역입니다. 단계마다 필요한 것만 보여 줍니다.
export default function HostPanel({ pot, reload }) {
  const action = useAction(reload)
  const { busy, run } = action
  const buy = pot.kind === 'BUY'
  const next = (label, message) => <button type="button" className="go wide" disabled={busy} onClick={() => run(() => api.next(pot.id), message)}>{label}</button>

  if (pot.stage === 'CANCELED') return buy ? <Refunds pot={pot} /> : null
  return (
    <section className="box">
      {pot.stage === 'ORDERING' && <Order pot={pot} action={action} />}
      {buy && pot.stage !== 'DONE' && <Payments pot={pot} action={action} />}
      {!buy && <h2>총대 메뉴</h2>}
      {pot.stage === 'RECRUITING' && (buy
        ? <CloseBuy pot={pot} action={action} />
        : <button type="button" className="go wide" disabled={busy} onClick={() => run(() => api.close(pot.id), '팟을 시작했어요.')}>모집 마감하고 시작하기</button>)}
      {pot.stage === 'SHIPPING' && next('도착해서 모두 나눠 줬어요', '팟을 마쳤어요.')}
      {pot.stage === 'ONGOING' && next('팟 마치기', '팟을 마쳤어요.')}
      {pot.stage === 'DONE' && <p><b>팟이 끝났어요.</b> 수고했어요.</p>}
      {['RECRUITING', 'ORDERING'].includes(pot.stage) && (
        <ConfirmButton disabled={busy} confirm="한 번 더 누르면 취소돼요" onConfirm={() => run(() => api.cancel(pot.id), '팟을 취소했어요.')}>팟 취소하기</ConfirmButton>
      )}
    </section>
  )
}

function Payments({ pot, action: { busy, run } }) {
  const others = pot.members.filter((m) => m.user.id !== pot.host.id)
  return (
    <>
      <h2>입금 확인</h2>
      {!others.length && <p className="sub">아직 참여한 사람이 없어요.</p>}
      <div>
        {others.map((m) => {
          const shipping = m.shippingStatus !== null // 배송비를 나눈 뒤에는 배송비 입금을 확인합니다.
          const status = shipping ? m.shippingStatus : m.paymentStatus
          return (
            <div className="li" key={m.id}>
              <span><Person name={m.user.nickname} /><small>{shipping ? `배송비 ${won(m.shippingShare)}` : `${won(m.amount)} · ${m.quantity}개`}</small></span>
              {status === 'REPORTED'
                ? <button type="button" className="go" disabled={busy} onClick={() => run(() => api.confirmPayment(pot.id, m.id, shipping ? 'SHIPPING' : 'ITEMS'), `${m.user.nickname} 님의 입금을 확인했어요.`)}>입금 확인</button>
                : <span className={`tag ${status === 'CONFIRMED' ? 'ok' : ''}`}>{status === 'CONFIRMED' ? '확인됨' : '입금 전'}</span>}
            </div>
          )
        })}
      </div>
    </>
  )
}

function CloseBuy({ pot, action: { busy, run } }) {
  const confirmed = pot.members.filter((m) => m.paymentStatus === 'CONFIRMED')
  const waiting = pot.members.some((m) => m.paymentStatus === 'REPORTED')
  const unpaid = pot.members.filter((m) => m.paymentStatus === 'UNPAID').length
  const amount = confirmed.reduce((sum, m) => sum + m.amount, 0)
  return (
    <>
      {pot.buyType === 'DAISO' && confirmed.length > 0 && amount < FREE_SHIPPING && (
        <p className="sub">
          확인된 금액이 {won(amount)}이라 무료배송까지 {won(FREE_SHIPPING - amount)} 남았어요. 지금 마감하면{' '}
          {pot.splitShipping ? `배송비로 ${confirmed.length}명이 ${won(Math.ceil(SHIPPING_FEE / confirmed.length))}씩 내요.` : `배송비 ${won(SHIPPING_FEE)}은 총대가 내요.`}
        </p>
      )}
      {waiting && <p className="sub">입금 확인을 기다리는 사람이 있어요. 먼저 확인해 주세요.</p>}
      {unpaid > 0 && <p className="sub">마감하면 아직 입금하지 않은 {unpaid}명은 팟에서 빠져요.</p>}
      <button type="button" className="go wide" disabled={busy || waiting || !confirmed.length} onClick={() => run(() => api.close(pot.id), '모집을 마감했어요.')}>모집 마감하고 주문하기</button>
    </>
  )
}

function Order({ pot, action }) {
  const { data: rows, error, reload } = useLoad(() => api.order(pot.id), [pot.id])
  const mark = useAction(reload)
  if (!rows) return error ? <LoadError error={error} retry={reload} /> : <p>주문 목록을 불러오는 중이에요.</p>

  const daiso = pot.buyType === 'DAISO'
  const left = daiso ? rows.filter((r) => !r.carted) : []
  const total = rows.reduce((sum, r) => sum + r.amount, 0)
  const setCarted = (row, carted) => mark.run(() => api.setCarted(pot.id, row.pdNo, carted))
  return (
    <>
      <h2>{daiso ? `주문할 상품 ${rows.length - left.length}/${rows.length}` : '주문할 상품'}</h2>
      {daiso && <Bar value={rows.length - left.length} max={rows.length} />}
      {left.length > 0 ? (
        <div className="say stack">
          <div><h3>{left[0].name}</h3><b className="big">{left[0].quantity}개</b> <span className="sub">{won(left[0].amount)}</span></div>
          <div className="two">
            {left[0].pdNo.startsWith('c')
              ? <CopyButton text={left[0].name}>이름 복사</CopyButton> // 캡처로 담은 상품은 번호가 없어 이름으로 찾습니다.
              : <a className="btn" href={daisoUrl(left[0].pdNo)} target="_blank" rel="noopener noreferrer">다이소몰에서 열기</a>}
            <button type="button" className="go" disabled={mark.busy} onClick={() => setCarted(left[0], true)}>담았어요</button>
          </div>
        </div>
      ) : (
        <>
          {!daiso && <p><a className="btn" href={safeUrl(pot.link) ?? undefined} target="_blank" rel="noopener noreferrer">상품 열기</a></p>}
          <div className="say">{daiso && '모두 담았어요. '}결제 화면의 상품 금액이 <b>{won(total)}</b>인지 확인해 주세요.</div>
          <button type="button" className="go wide" disabled={action.busy || mark.busy} onClick={() => action.run(() => api.next(pot.id), '주문 완료로 바꿨어요.')}>주문 완료했어요</button>
        </>
      )}
      <div>
        {rows.map((r) => (
          <div className="li" key={r.pdNo ?? 'single'}>
            <span>{r.name} <small>{r.quantity}개</small></span>
            {daiso && (r.carted ? <button type="button" disabled={mark.busy} onClick={() => setCarted(r, false)}>되돌리기</button> : <small>아직</small>)}
          </div>
        ))}
      </div>
    </>
  )
}

function Refunds({ pot }) {
  const { data: rows, error, reload } = useLoad(() => api.refunds(pot.id), [pot.id])
  const { busy, run } = useAction(reload)
  return (
    <section className="box">
      <h2>환불할 사람</h2>
      {error && <LoadError error={error} retry={reload} />}
      {rows?.length === 0 && <p>환불할 금액이 없어요.</p>}
      {rows?.length > 0 && <p className="sub">실제로 받은 돈인지 통장에서 확인한 뒤 보내 주세요.</p>}
      <div>
        {rows?.map((r) => (
          <div className="li" key={r.memberId}>
            <span><Person name={r.user.nickname} /><b>{won(r.amount)}</b><br /><small>{r.refundAccount}</small></span>
            <span className="stack tight">
              <CopyButton text={r.refundAccount}>계좌 복사</CopyButton>
              {r.refundedAt
                ? <span className="tag ok">환불 완료</span>
                : <button type="button" className="go" disabled={busy} onClick={() => run(() => api.markRefunded(pot.id, r.memberId), '환불 완료로 표시했어요.')}>환불 완료</button>}
            </span>
          </div>
        ))}
      </div>
    </section>
  )
}
