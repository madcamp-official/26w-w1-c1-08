import { useState } from 'react'
import { Link, useLocation } from 'react-router'
import { api } from '../api'
import { useAuth } from '../auth'
import { HOLD_MINUTES } from '../config'
import { won } from '../format'
import { useAction } from '../hooks'
import DaisoCart from './DaisoCart'
import { Field, Stepper } from './ui'

// 참여할 수 있는 사람에게 보이는 영역입니다. 참여할 수 없는 이유는 Notice.jsx가 보여 줍니다.
export default function JoinPanel({ pot, reload }) {
  const { user } = useAuth()
  const { pathname } = useLocation()
  const { busy, run } = useAction(reload)

  if (pot.stage !== 'RECRUITING' || pot.isFull || user === undefined) return null
  if (user === null) {
    return <Box title="같이 할래요?"><p><Link className="btn go wide" to={`/login?next=${encodeURIComponent(pathname)}`}>로그인하고 참여하기</Link></p></Box>
  }
  if (pot.kind === 'BUY') return <BuyForm pot={pot} busy={busy} run={run} />
  return (
    <Box title="같이 할래요?">
      <p>{pot.maxMembers - pot.memberCount}자리 남았어요.</p>
      <button type="button" className="go wide" disabled={busy} onClick={() => run(() => api.join(pot.id, {}), '팟에 참여했어요.')}>참여하기</button>
    </Box>
  )
}

const Box = ({ title, children }) => <section className="box soft"><h2>{title}</h2>{children}</section>

function BuyForm({ pot, busy, run }) {
  const single = pot.buyType === 'SINGLE'
  const [quantity, setQuantity] = useState(0) // 단일 품목
  const [cart, setCart] = useState([]) // 다이소: [{ pdNo, name, price, quantity }]
  const [refundAccount, setRefundAccount] = useState('')
  const total = single ? pot.unitPrice * quantity : cart.reduce((sum, i) => sum + i.price * i.quantity, 0)
  const remaining = pot.goalQuantity - pot.totalQuantity

  const submit = (e) => {
    e.preventDefault()
    const items = single ? [{ quantity }] : cart.map(({ pdNo, quantity }) => ({ pdNo, quantity }))
    run(() => api.join(pot.id, { items, ...(!pot.isHost && { refundAccount }) }), pot.isHost ? '내 몫을 담았어요.' : `자리를 맡았어요. ${HOLD_MINUTES}분 안에 입금해 주세요.`)
  }
  return (
    <Box title={single ? '몇 개 살까요?' : '필요한 것을 담아요'}>
      {single ? (
        <div className="row">
          <span>개당 {won(pot.unitPrice)}{pot.shippingFee > 0 && ' (배송비 포함)'}<br /><small>한 사람이 {pot.perUserLimit}개까지, {remaining}개 남음</small></span>
          <Stepper label="수량" value={quantity} max={Math.min(pot.perUserLimit, remaining)} onChange={setQuantity} />
        </div>
      ) : (
        <DaisoCart cart={cart} setCart={setCart} />
      )}
      <div className="row"><span>합계</span><b className="big">{won(total)}</b></div>
      <form onSubmit={submit}>
        {!pot.isHost && (
          <Field label="환불받을 계좌" required maxLength="60" autoComplete="off" placeholder="은행 이름과 계좌번호" hint="총대에게만 보이고, 팟이 취소되면 써요."
            value={refundAccount} onChange={(e) => setRefundAccount(e.target.value)} />
        )}
        {!pot.isHost && <p className="sub">참여하기를 누르면 {HOLD_MINUTES}분 동안 자리를 맡아 드려요. 그 안에 입금하고 '입금 완료했어요'를 눌러 주세요.</p>}
        <button className="go wide" disabled={busy || !total}>{total ? '참여하기' : single ? '수량을 골라 주세요' : '상품을 담아 주세요'}</button>
      </form>
    </Box>
  )
}
