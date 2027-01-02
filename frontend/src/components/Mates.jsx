import { won } from '../format'
import ItemPhoto from './ItemPhoto'

// 총대가 팟원을 한눈에 보는 목록입니다. 팟원이 담은 상품은 백엔드가 총대에게만 줍니다.
const countOf = (m) => (m.items.length ? m.items.reduce((sum, i) => sum + i.quantity, 0) : m.quantity ?? 0) // 한 상품을 나눠 사는 팟은 수량만 있습니다.

// 상품이 있으면 줄을 눌러 펼칩니다.
function Row({ member: m, children }) {
  const count = <span>{countOf(m)}개{m.items.length > 0 && <i aria-hidden="true"> ▾</i>}</span>
  const line = <><b>{m.user.nickname}</b>{count}{children}</>
  if (!m.items.length) return <div className="mate">{line}</div>
  return (
    <details>
      <summary className="mate">{line}</summary>
      <ul>{m.items.map((i) => <li className="item" key={i.pdNo}><ItemPhoto src={i.imageUrl} /><span>{i.name} <b>{i.quantity}개</b></span></li>)}</ul>
    </details>
  )
}

// 입금했다고 알린 사람들. 통장 내역과 한 번에 맞춰 볼 수 있게 입금자명과 금액을 나란히 보여 줍니다.
export function Payers({ pot }) {
  const people = pot.members.filter((m) => m.user.id !== pot.host.id && ['REPORTED', 'CONFIRMED'].includes(m.paymentStatus))
  return (
    <details className="fold">
      <summary><h2>입금자 {people.length}명</h2><b>{won(people.reduce((sum, m) => sum + m.amount, 0))}</b></summary>
      {people.length > 0 ? (
        <div className="mates pay">
          <div className="mate head"><span>닉네임</span><span>상품</span><span>입금자명</span><span>금액</span></div>
          {people.map((m) => (
            <Row key={m.id} member={m}>
              <span>{m.depositorName ?? '-'}</span>
              <span>
                {won(m.amount)}
                {m.paymentStatus === 'REPORTED' && <small>확인 전</small>}
                {m.shippingShare > 0 && <small>배송비 {won(m.shippingShare)}{m.shippingStatus === 'UNPAID' ? ' 입금 전' : m.shippingStatus === 'REPORTED' ? ' 확인 전' : ''}</small>}
              </span>
            </Row>
          ))}
        </div>
      ) : <p className="sub">아직 입금한 사람이 없어요.</p>}
    </details>
  )
}

// 참여가 확정된 사람과 주문한 상품. 물건을 나눠 줄 때 보므로 총대 몫도 함께 보여 줍니다.
export function Mates({ pot }) {
  const people = pot.members.filter((m) => m.paymentStatus === 'CONFIRMED' && countOf(m) > 0)
  return (
    <details className="fold">
      <summary><h2>팟원별 상품</h2><b>{people.length}명</b></summary>
      {people.length > 0
        ? <div className="mates">{people.map((m) => <Row key={m.id} member={m.user.id === pot.host.id ? { ...m, user: { ...m.user, nickname: `${m.user.nickname} (나)` } } : m} />)}</div>
        : <p className="sub">아직 참여가 확정된 사람이 없어요.</p>}
    </details>
  )
}
