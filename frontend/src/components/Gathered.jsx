import { useState } from 'react'
import { api } from '../api'
import { won } from '../format'
import { useAction, useWide } from '../hooks'
import { checkStock } from '../stock'
import { useToast } from '../toast'
import DaisoCart from './DaisoCart'
import ItemPhoto from './ItemPhoto'
import { MateList } from './Mates'
import { Stepper } from './ui'

// 다이소 팟에 담긴 상품을 상품별로 모아 총대에게 보여 줍니다. 총대가 담은 것도 여기에서 보고 고칩니다.
// 아직 입금이 확인되지 않은 수량은 따로 적습니다.
export default function Gathered({ pot, reload }) {
  const { busy, run } = useAction(reload)
  const toast = useToast()
  const wide = useWide()
  const [picked, setPicked] = useState('all') // 볼 상품: 'all', 'mine', 휴대폰에서는 'people'(팟원별)도
  const [adding, setAdding] = useState(!pot.members.some((m) => m.items.length)) // 막 연 팟이면 바로 담을 수 있게 펼쳐 둡니다.
  const [checking, setChecking] = useState(false)
  const me = pot.me && !pot.me.left ? pot.me : null
  const canEdit = pot.stage === 'RECRUITING'

  const rows = new Map()
  for (const m of pot.members) {
    for (const item of m.items) {
      const row = rows.get(item.pdNo) ?? { ...item, confirmed: 0, waiting: 0, mine: 0 }
      row[m.paymentStatus === 'CONFIRMED' ? 'confirmed' : 'waiting'] += item.quantity
      if (m.user.id === pot.host.id) row.mine += item.quantity
      rows.set(item.pdNo, row)
    }
  }
  const all = [...rows.values()]
  const mine = all.filter((r) => r.mine > 0)
  const people = picked === 'people' && !wide
  const view = picked === 'mine' && mine.length > 0 // 내 것을 모두 빼면 전체 목록으로 돌아갑니다.
  const list = view ? mine : all
  const total = (key) => all.reduce((sum, r) => sum + r.unitPrice * r[key], 0)

  // 내 상품을 통째로 바꿔 저장합니다. 수량을 늘릴 때만 재고를 확인합니다.
  const save = (items, message) => run(() => api.setMyItems(pot.id, items), message)
  const change = async (row, quantity) => {
    if (quantity > row.mine) {
      setChecking(true)
      const [checked] = await checkStock([{ pdNo: row.pdNo, quantity }])
      setChecking(false)
      if (checked.problem) return toast(`${row.name}: ${checked.problem}`)
    }
    return save(me.items.map((i) => (i.pdNo === row.pdNo ? { ...i, quantity } : i)).filter((i) => i.quantity))
  }
  const add = async (cart) => {
    const items = new Map((me?.items ?? []).map((i) => [i.pdNo, i]))
    for (const i of cart) items.set(i.pdNo, { ...i, quantity: Math.min(99, (items.get(i.pdNo)?.quantity ?? 0) + i.quantity) })
    const next = [...items.values()]
    if (await (me ? save(next, '내 상품을 담았어요.') : run(() => api.join(pot.id, { items: next }), '내 상품을 담았어요.'))) setAdding(false)
  }
  const blocked = busy || checking

  return (
    <section className="stack tight" aria-label="모인 상품">
      {all.length > 0 ? (
        <>
          <details className="fold">
            <summary><h2>모인 상품 {all.length}가지</h2><b>{won(total('confirmed') + total('waiting'))}</b></summary>
            {(mine.length > 0 || !wide) && (
              <div className="ways" role="group" aria-label="볼 상품">
                <button type="button" aria-pressed={!view && !people} onClick={() => setPicked('all')}>모두 {all.length}</button>
                {mine.length > 0 && <button type="button" aria-pressed={view} onClick={() => setPicked('mine')}>{wide ? '내가 담은 것' : '내 것'} {mine.length}</button>}
                {!wide && <button type="button" aria-pressed={people} onClick={() => setPicked('people')}>팟원별</button>}
              </div>
            )}
            {people ? <MateList pot={pot} /> : <div>
              {list.map((r) => (
                <div className="li" key={r.pdNo}>
                  <span className="item"><ItemPhoto src={r.imageUrl} /><span>{r.name}<br /><small>{won(r.unitPrice)}{!view && r.waiting > 0 && ` · 확정 ${r.confirmed}개, 대기 ${r.waiting}개`}</small></span></span>
                  <b>{view ? won(r.unitPrice * r.mine) : `${r.confirmed + r.waiting}개`}</b>
                  {r.mine > 0 && (
                    <div className="my-line">
                      <span className="tag">내 것 {r.mine}개</span>
                      {canEdit && (
                        <span className="item">
                          <Stepper label={r.name} min={1} max={blocked ? r.mine : 99} value={r.mine} onChange={(n) => { if (!blocked) change(r, n) }} />
                          <button type="button" aria-label={`내 것에서 ${r.name} 빼기`} disabled={blocked} onClick={() => change(r, 0)}>빼기</button>
                        </span>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>}
          </details>
          <p className="say">
            입금 확인된 금액 <b>{won(total('confirmed'))}</b>{total('waiting') > 0 && <>, 대기 중인 금액 <b>{won(total('waiting'))}</b></>}
            {me?.amount > 0 && <><br />그중 내 상품 <b>{won(me.amount)}</b>{me.shippingShare > 0 && <>, 내가 낼 배송비 <b>{won(me.shippingShare)}</b></>}</>}
            {['RECRUITING', 'DECIDING'].includes(pot.stage) && <><br /><small>아직 바뀔 수 있어요. 주문은 아래에서 모집을 마친 뒤에 해 주세요.</small></>}
          </p>
        </>
      ) : (
        <><h2>모인 상품</h2><p className="sub">아직 담긴 상품이 없어요.</p></>
      )}
      {canEdit && (me || !pot.isFull) && <button type="button" className="wide" aria-expanded={adding} onClick={() => setAdding(!adding)}>{adding ? '그만 담기' : me?.items.length ? '내 상품 더 담기' : '내 상품 담기'}</button>}
      {canEdit && adding && <AddMine busy={blocked} onAdd={add} />}
    </section>
  )
}

function AddMine({ busy, onAdd }) {
  const [cart, setCart] = useState([])
  return (
    <section className="box soft" aria-label="내 상품 담기">
      <h2>필요한 것을 담아요</h2>
      <DaisoCart cart={cart} setCart={setCart} />
      {cart.length > 0 && <button type="button" className="go wide" disabled={busy} onClick={() => onAdd(cart)}>{won(cart.reduce((sum, i) => sum + i.price * i.quantity, 0))} 내 상품으로 넣기</button>}
    </section>
  )
}
