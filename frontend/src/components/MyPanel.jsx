import { useEffect, useState } from 'react'
import { api } from '../api'
import { REAL_POT, SHIPPING_FEE } from '../config'
import { dateTime, won } from '../format'
import { useAction } from '../hooks'
import ItemPhoto from './ItemPhoto'
import { ConfirmButton, CopyButton } from './ui'

const LEFT_TEXT = { SOLD_OUT: '담은 상품이 모두 품절이라 이 팟에서 빠졌어요.', SELF: '이 팟에서 빠졌어요.' }

// 참여한 사람에게 보이는 영역입니다. 보낼 금액과 입금 상태를 보여 줍니다.
export default function MyPanel({ pot, reload }) {
  const { busy, run } = useAction(reload)
  const me = pot.me
  const buy = pot.kind === 'BUY'
  const canceled = ['REFUNDING', 'CANCELED'].includes(pot.stage)
  const mayLeave = me.mayLeave && !me.left && !pot.isHost && me.paymentStatus !== 'UNPAID' // 입금했지만 환불받고 빠질 수 있는 때
  const canLeave = pot.stage === 'RECRUITING' && (buy ? pot.isHost || me.paymentStatus === 'UNPAID' : !pot.isHost)

  return (
    <section className="box">
      <h2>내 참여</h2>
      {buy ? (
        <>
          <div>
            {me.items.map((i) => (
              <div className="li" key={i.pdNo ?? 'single'}>
                <span className="item"><ItemPhoto src={i.imageUrl} /><span>{i.name}<br /><small>{won(i.unitPrice)} × {i.quantity}</small></span></span>
                <b>{won(i.unitPrice * i.quantity)}</b>
              </div>
            ))}
          </div>
          {me.cuts.length > 0 && <Cuts me={me} showRefund={!canceled && !me.left} />}
          <div className="row"><span>{pot.buyType === 'SINGLE' && pot.shippingFee > 0 ? '보낼 금액(배송비 포함)' : '상품 금액'}</span><b className="big">{won(me.amount)}</b></div>
          {me.left && <p><b>{LEFT_TEXT[me.leftReason] ?? '배송비를 나누지 않아 이 팟에서 빠졌어요.'}</b></p>}
          {canceled || me.left ? !pot.isHost && <RefundState me={me} /> : (
            <>
              {me.paymentStatus === 'UNPAID' && (
                <Pay pot={pot} busy={busy} label="입금 완료했어요" onPaid={() => run(() => api.reportPayment(pot.id, 'ITEMS'), '총대에게 알렸어요.')}>
                  <Hold until={me.holdUntil} onEnd={reload} />
                  <p className="sub">이 계좌로 보낸 뒤 시간 안에 아래 버튼까지 눌러야 자리가 지켜져요.</p>
                </Pay>
              )}
              {me.paymentStatus === 'REPORTED' && <p><b>총대가 입금을 확인하고 있어요.</b> 확인되면 팟원 대화가 열려요.</p>}
              {me.paymentStatus === 'CONFIRMED' && <p><b>{pot.isHost ? '총대 몫은 확인이 필요 없어요.' : '입금이 확인됐어요.'}</b></p>}
              {me.splitConsent === 'PENDING' && <AskSplit pot={pot} busy={busy} run={run} />}
              {me.splitConsent === 'AGREED' && pot.splitUntil && !pot.isHost && <p><b>배송비 나누기에 동의했어요.</b> 모두 대답하면 보낼 금액을 알려 드려요.</p>}
              {me.shippingStatus === 'UNPAID' && (
                <Pay pot={pot} busy={busy} label="배송비 보냈어요" onPaid={() => run(() => api.reportPayment(pot.id, 'SHIPPING'), '총대에게 알렸어요.')}>
                  <b>배송비 {won(me.shippingShare)}을 더 보내 주세요.</b>
                </Pay>
              )}
              {me.shippingStatus === 'REPORTED' && <p>총대가 배송비 {won(me.shippingShare)}을 확인하고 있어요.</p>}
              {me.shippingStatus === 'CONFIRMED' && <p>배송비 {won(me.shippingShare)}도 {pot.isHost ? '내 몫에 들어 있어요.' : '확인됐어요.'}</p>}
            </>
          )}
        </>
      ) : (
        !canceled && <p>참여 중이에요. 자세한 약속은 팟원 대화에서 정해요.</p>
      )}
      {canLeave && <button type="button" disabled={busy} onClick={() => run(() => api.leave(pot.id), '참여를 취소했어요.')}>{pot.isHost ? '내 몫 빼기' : '참여 취소'}</button>}
      {mayLeave && (
        <>
          <small>처음 약속보다 오래 모집하고 있어요. 원하지 않으면 {dateTime(pot.deadlineAt)} 전에 환불받고 빠질 수 있어요.</small>
          <ConfirmButton disabled={busy} confirm="한 번 더 누르면 팟에서 빠져요" onConfirm={() => run(() => api.leave(pot.id), '팟에서 빠졌어요. 보낸 돈은 총대가 환불해 드려요.')}>빠지고 환불받기</ConfirmButton>
        </>
      )}
      {buy && !pot.isHost && pot.stage === 'RECRUITING' && !canLeave && !mayLeave && !me.left && <small>입금한 뒤에 취소하려면 총대에게 문의해 주세요.</small>}
    </section>
  )
}

// 3만 원이 안 돼서 총대가 배송비를 나누자고 했을 때 대답하는 곳입니다.
export function AskSplit({ pot, busy, run }) {
  const share = (people) => won(Math.ceil(SHIPPING_FEE / people))
  return (
    <section className="say stack tight" aria-label="배송비 나누기">
      <h3>배송비 {won(SHIPPING_FEE)}을 나눌까요?</h3>
      <p>3만 원이 안 돼서 배송비가 생겼어요. 지금 남은 {pot.memberCount}명이 모두 동의하면 <b>{share(pot.memberCount)}</b>을 더 내요.{REAL_POT && pot.memberCount > 1 && ` 총대가 상품을 담지 않았다면 ${share(pot.memberCount - 1)}이에요.`}</p>
      <small>빠지는 사람이 있으면 금액이 늘 수 있어요. {dateTime(pot.splitUntil)}까지 대답하지 않으면 팟에서 빠져요.</small>
      <button type="button" className="go wide" disabled={busy} onClick={() => run(() => api.splitConsent(pot.id, true), '배송비를 나누기로 했어요.')}>동의하기</button>
      <ConfirmButton disabled={busy} confirm="한 번 더 누르면 팟에서 빠져요" onConfirm={() => run(() => api.splitConsent(pot.id, false), '팟에서 빠졌어요. 상품값은 총대가 환불해 드려요.')}>빠지고 환불받기</ConfirmButton>
    </section>
  )
}

// 자리를 맡아 둔 남은 시간입니다. 끝나면 팟을 다시 불러옵니다.
export function Hold({ until, onEnd }) {
  const [now, setNow] = useState(Date.now)
  const left = Math.max(0, Math.ceil((new Date(until) - now) / 1000))
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])
  const ended = left === 0
  useEffect(() => { if (ended) onEnd() }, [ended, onEnd])
  return <div className="row" role="timer"><b>자리를 맡아 둔 시간</b><b className="big">{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</b></div>
}

function Pay({ pot, busy, label, onPaid, children }) {
  return (
    <>
      <div className="say stack">
        {children}
        <span className="row wrapr"><b>{pot.bankAccount}</b><CopyButton text={pot.bankAccount}>계좌 복사</CopyButton></span>
      </div>
      <button type="button" className="go wide" disabled={busy} onClick={onPaid}>{label}</button>
    </>
  )
}

// 품절로 빠진 상품과 돌려받을 금액
function Cuts({ me, showRefund }) {
  return (
    <section className="say stack tight" aria-label="품절로 빠진 상품">
      <h3>품절로 빠졌어요</h3>
      {me.cuts.map((c, n) => <p key={n}>{c.name}{!c.shipping && ` ${c.quantity}개`} <small>{won(c.unitPrice * c.quantity)}</small></p>)}
      {showRefund && <p><b>{me.refundDue ? `총대가 ${won(me.refundDue)}을 환불할 거예요.` : '총대가 환불을 마쳤어요.'}</b></p>}
    </section>
  )
}

function RefundState({ me }) {
  if (me.refundedAt && !me.refundDue) return <p><b>총대가 환불을 마쳤어요.</b> 통장을 확인해 주세요.</p>
  if (me.paymentStatus === 'UNPAID') return <p>입금하지 않아 환불받을 금액이 없어요.</p>
  return <p><b>총대가 {me.refundAccount}(으)로 환불할 거예요.</b></p>
}
