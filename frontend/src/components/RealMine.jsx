import { useState } from 'react'
import { api } from '../api'
import { HOLD_MINUTES, RETRY_HOURS } from '../config'
import { dateTime, won } from '../format'
import { useAction, useLoad } from '../hooks'
import BankFields, { bankBody, checkBank, EMPTY_BANK } from './BankFields'
import { Account } from './ManagePanel'
import { Hold } from './MyPanel'
import { MyReceipt } from './Receipt'
import { ConfirmButton, Field, LoadError, Stepper } from './ui'

// 진짜 백엔드를 쓸 때 총대가 아닌 사람에게 보이는 영역입니다. 참여하기, 입금 알리기, 나가기, 환불 받기를 여기에서 합니다.
// 참여 상태(me.status): holding(5분 자리 맡기. depositorName이 있으면 총대가 입금을 찾지 못해 되돌린 것이고, 이때는 1시간), paid(입금 확인 대기), requested(총대 허락 대기), confirmed(확정), rejected(거절), left(나감)
export default function RealMine({ pot, blocked, reload }) {
  const { me, stage } = pot
  const buy = pot.kind === 'BUY'
  const over = ['REFUNDING', 'CANCELED'].includes(stage)
  const inside = me && !me.left
  const mayRefund = buy && (me?.status === 'left' || (over && ['paid', 'confirmed'].includes(me?.status)))
  const canJoin = !inside && !blocked && stage === 'RECRUITING' && !pot.isFull
  const join = canJoin && (buy ? <JoinBuy pot={pot} reload={reload} /> : <JoinOther pot={pot} reload={reload} />)
  return (
    <>
      {mayRefund && <MyRefunds pot={pot} onDone={reload}>{join}</MyRefunds>}
      {me?.status === 'rejected' && !over && <section className="box"><h2>내 참여</h2><p><b>총대가 신청을 받지 않았어요.</b>{canJoin && ' 원하면 다시 신청할 수 있어요.'}</p></section>}
      {buy && me?.status === 'confirmed' && ['SHIPPING', 'DONE'].includes(stage) && <MyReceipt pot={pot} reload={reload} />}
      {inside && !over && <Mine pot={pot} reload={reload} />}
      {!mayRefund && join}
    </>
  )
}

function JoinOther({ pot, reload }) {
  const { busy, run } = useAction(reload)
  const { max, confirmed } = pot.seats
  return (
    <section className="box soft">
      <h2>같이 할래요?</h2>
      <p>{max !== null && `${max - confirmed}자리 남았어요. `}신청하면 총대가 확인하고 받아 줘요.</p>
      <button type="button" className="go wide" disabled={busy} onClick={() => run(() => api.join(pot.id, {}), '총대에게 신청을 보냈어요.')}>참여 신청하기</button>
    </section>
  )
}

function JoinBuy({ pot, reload }) {
  const { busy, run } = useAction(reload)
  const [quantity, setQuantity] = useState(0)
  const [bank, setBank] = useState(EMPTY_BANK)
  const [errors, setErrors] = useState({})
  const remaining = pot.seats.max - pot.seats.confirmed - pot.seats.waiting
  const limit = Math.min(pot.perUserLimit ?? remaining, remaining)
  const submit = (e) => {
    e.preventDefault()
    const found = checkBank(bank)
    setErrors(found)
    if (Object.keys(found).length) return
    run(() => api.join(pot.id, { quantity, refundAccount: bankBody(bank) }), `자리를 맡았어요. ${HOLD_MINUTES}분 안에 입금해 주세요.`)
  }
  return (
    <section className="box soft">
      <h2>몇 개 살까요?</h2>
      <div className="row">
        <span>개당 {won(pot.unitPrice)}{pot.shippingFee > 0 && ' (배송비 포함)'}<br /><small>한 사람이 {limit}개까지, {remaining}개 남음</small></span>
        <Stepper label="수량" value={Math.min(quantity, limit)} max={limit} onChange={setQuantity} />
      </div>
      <div className="row"><span>합계</span><b className="big">{won(pot.unitPrice * quantity)}</b></div>
      <form onSubmit={submit}>
        <BankFields title="환불받을 계좌" note="총대에게만 보이고, 팟이 취소되거나 내가 빠지면 이 계좌로 돌려받아요." value={bank} errors={errors} onChange={(next) => { setBank(next); setErrors({}) }} />
        <p className="sub">참여하기를 누르면 {HOLD_MINUTES}분 동안 자리를 맡아 드려요. 그 안에 입금하고 '입금 완료했어요'를 눌러 주세요.</p>
        <button className="go wide" disabled={busy || !quantity || quantity > limit}>{!quantity ? '수량을 골라 주세요' : quantity > limit ? '남은 수량보다 많아요' : '참여하기'}</button>
      </form>
    </section>
  )
}

const STAGE_TEXT = { ORDERING: '총대가 상품을 주문하고 있어요.', DONE: '팟이 끝났어요.' }

// 참여한 뒤의 모습입니다.
function Mine({ pot, reload }) {
  const { busy, run } = useAction(reload)
  const { me, stage } = pot
  const buy = pot.kind === 'BUY'
  const amount = buy && pot.unitPrice ? pot.unitPrice * me.quantity : 0
  const open = stage === 'RECRUITING'
  const sent = ['paid', 'confirmed'].includes(me.status)
  return (
    <section className="box">
      <h2>내 참여</h2>
      {amount > 0 && <div className="row"><span>{won(pot.unitPrice)} × {me.quantity}개</span><b className="big">{won(amount)}</b></div>}
      {me.status === 'holding' && <Pay pot={pot} busy={busy} run={run} onEnd={reload} />}
      {me.status === 'paid' && <p><b>총대가 입금을 확인하고 있어요.</b> 확인되면 참여가 확정돼요.</p>}
      {me.status === 'requested' && <p><b>총대의 답을 기다리고 있어요.</b> 총대가 받아 주면 참여가 확정돼요.</p>}
      {me.status === 'confirmed' && <p><b>{buy ? '입금이 확인됐어요.' : '참여가 확정됐어요.'}</b> {STAGE_TEXT[stage] ?? `만날 장소는 ${pot.place ?? '아직 정하지 않았어요'}${pot.place ? '이에요.' : '.'}`}</p>}
      {!sent && <button type="button" disabled={busy} onClick={() => run(() => api.leave(pot.id), me.status === 'requested' ? '신청을 취소했어요.' : '참여를 취소했어요.')}>{me.status === 'requested' ? '신청 취소' : '참여 취소'}</button>}
      {sent && open && (
        <>
          {buy && <small>{dateTime(pot.deadlineAt)}에 모집이 끝나기 전까지 환불받고 빠질 수 있어요.</small>}
          <ConfirmButton disabled={busy} confirm="한 번 더 누르면 팟에서 빠져요" onConfirm={() => run(() => api.leave(pot.id), buy ? '팟에서 빠졌어요. 보낸 돈은 총대가 환불해 드려요.' : '팟에서 빠졌어요.')}>{buy ? '빠지고 환불받기' : '팟에서 빠지기'}</ConfirmButton>
        </>
      )}
      {sent && !open && !['SHIPPING', 'DONE'].includes(stage) && <small>모집이 끝나서 나갈 수 없어요.</small>}
    </section>
  )
}

function Pay({ pot, busy, run, onEnd }) {
  const again = pot.me.depositorName // 입금 완료를 눌렀지만 총대가 입금을 찾지 못했을 때, 그때 적은 이름
  const [name, setName] = useState(again ?? '')
  const submit = (e) => {
    e.preventDefault()
    run(() => api.paid(pot.id, name.trim()), '총대에게 알렸어요.')
  }
  return (
    <form onSubmit={submit}>
      {again && <p role="status"><b>총대가 입금을 찾지 못했어요.</b> 보낸 금액과 계좌, 입금자 이름을 확인하고 {RETRY_HOURS}시간 안에 다시 알려 주세요. 이미 보냈다면 다시 보내지 말고 이름만 확인해 주세요.</p>}
      <div className="say stack">
        <Hold until={pot.me.heldUntil} onEnd={onEnd} />
        <p className="sub">이 계좌로 보낸 뒤 시간 안에 아래 버튼까지 눌러야 자리가 지켜져요.</p>
        {pot.account && <Account account={pot.account} />}
      </div>
      <Field label="입금자 이름" required maxLength="30" autoComplete="off" hint="돈을 보낸 통장의 이름이에요. 총대가 이 이름으로 입금을 찾아요." value={name} onChange={(e) => setName(e.target.value)} />
      <button className="go wide" disabled={busy || !name.trim()}>입금 완료했어요</button>
    </form>
  )
}

// 팟이 취소되거나 내가 빠졌을 때 돌려받을 돈. 환불이 모두 끝나야 다시 참여할 수 있어서, 그때 children(참여하기)을 보여 줍니다.
function MyRefunds({ pot, onDone, children }) {
  const { data: rows, error, reload } = useLoad(() => api.refunds(pot.id), [pot])
  const { busy, run } = useAction(async () => { await reload(); await onDone() })
  const finished = rows?.every((r) => r.status === 'received')
  return (
    <>
      <section className="box">
        <h2>{pot.me.status === 'left' ? '팟에서 빠졌어요' : '돌려받을 돈'}</h2>
        {error && <LoadError error={error} retry={reload} />}
        {rows?.length === 0 && <p>환불받을 금액이 없어요.</p>}
        {rows?.map((r) => (
          <div className="say stack tight" key={r.id}>
            <div className="row"><b>환불받을 금액</b><b className="big">{won(r.amount)}</b></div>
            {r.status === 'pending' && <p>총대가 아직 보내지 않았어요.{r.account && ` ${r.account.bankName} ${r.account.number} 계좌로 보내 드려요.`}</p>}
            {r.status === 'sent' && (
              <>
                <p><b>총대가 환불했다고 해요.</b> {r.senderName && `통장에 '${r.senderName}' 이름으로 들어온 돈이 있는지 확인해 주세요.`}</p>
                <ConfirmButton className="go wide" disabled={busy} confirm="한 번 더 누르면 환불이 끝나요" onConfirm={() => run(() => api.refundReceived(pot.id, r.id), '환불을 확인했어요.')}>환불 받았어요</ConfirmButton>
              </>
            )}
            {r.status === 'received' && <p><b>환불을 받았어요.</b></p>}
          </div>
        ))}
      </section>
      {finished && children}
    </>
  )
}
