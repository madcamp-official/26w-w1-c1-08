import { api } from '../api'
import { won } from '../format'
import { useAction } from '../hooks'
import { CopyButton } from './ui'

// 참여한 사람에게 보이는 영역입니다. 보낼 금액과 입금 상태를 보여 줍니다.
export default function MyPanel({ pot, reload }) {
  const { busy, run } = useAction(reload)
  const me = pot.me
  const buy = pot.kind === 'BUY'
  const canceled = pot.stage === 'CANCELED'
  const canLeave = pot.stage === 'RECRUITING' && (buy ? pot.isHost || me.paymentStatus === 'UNPAID' : !pot.isHost)

  return (
    <section className="box">
      <h2>내 참여</h2>
      {buy ? (
        <>
          <div>
            {me.items.map((i) => (
              <div className="li" key={i.pdNo ?? 'single'}>
                <span>{i.name}<br /><small>{won(i.unitPrice)} × {i.quantity}</small></span>
                <b>{won(i.unitPrice * i.quantity)}</b>
              </div>
            ))}
          </div>
          <div className="row"><span>상품 금액</span><b className="big">{won(me.amount)}</b></div>
          {canceled ? !pot.isHost && <RefundState me={me} /> : (
            <>
              {me.paymentStatus === 'UNPAID' && (
                <Pay pot={pot} busy={busy} label="입금 완료했어요" onPaid={() => run(() => api.reportPayment(pot.id, 'ITEMS'), '총대에게 알렸어요.')}>
                  <p className="sub">이 계좌로 보낸 다음 눌러 주세요.</p>
                </Pay>
              )}
              {me.paymentStatus === 'REPORTED' && <p><b>총대가 입금을 확인하고 있어요.</b> 확인되면 팟 대화가 열려요.</p>}
              {me.paymentStatus === 'CONFIRMED' && <p><b>{pot.isHost ? '총대 몫은 확인이 필요 없어요.' : '입금이 확인됐어요.'}</b></p>}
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
        !canceled && <p>참여 중이에요. 자세한 약속은 팟 대화에서 정해요.</p>
      )}
      {canLeave && <button type="button" disabled={busy} onClick={() => run(() => api.leave(pot.id), '참여를 취소했어요.')}>{pot.isHost ? '내 몫 빼기' : '참여 취소'}</button>}
      {buy && !pot.isHost && pot.stage === 'RECRUITING' && !canLeave && <small>입금한 뒤에 취소하려면 총대에게 문의해 주세요.</small>}
    </section>
  )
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

function RefundState({ me }) {
  if (me.refundedAt) return <p><b>총대가 환불을 마쳤어요.</b> 통장을 확인해 주세요.</p>
  if (me.paymentStatus === 'UNPAID') return <p>입금하지 않아 환불받을 금액이 없어요.</p>
  return <p><b>총대가 {me.refundAccount}(으)로 환불할 거예요.</b></p>
}
