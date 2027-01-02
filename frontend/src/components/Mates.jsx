import { won } from '../format'
import { useWide } from '../hooks'
import ItemPhoto from './ItemPhoto'

// 총대가 팟원을 한눈에 보는 목록입니다. 팟원이 담은 상품은 백엔드가 총대에게만 줍니다.
const countOf = (m) => (m.items.length ? m.items.reduce((sum, i) => sum + i.quantity, 0) : m.quantity ?? 0) // 한 상품을 나눠 사는 팟은 수량만 있습니다.

// 담은 상품을 한 문장으로 적습니다. 휴대폰에서는 펼치는 줄 대신 이것을 바로 보여 줍니다.
export const itemsText = (items) => items.map((i) => `${i.name} ${i.quantity}개`).join(', ')

// PC에서는 줄을 눌러 사진과 함께 펼치고, 휴대폰에서는 누르지 않아도 상품이 보입니다.
function Row({ member: m, children }) {
  const wide = useWide()
  const count = <span>{countOf(m)}개{wide && m.items.length > 0 && <i aria-hidden="true"> ▾</i>}</span>
  const line = <><b>{m.user.nickname}</b>{count}{children}</>
  if (!wide || !m.items.length) return <div className="mate">{line}{m.items.length > 0 && <small className="ask">{itemsText(m.items)}</small>}</div>
  return (
    <details>
      <summary className="mate">{line}</summary>
      <ul>{m.items.map((i) => <li className="item" key={i.pdNo}><ItemPhoto src={i.imageUrl} /><span>{i.name} <b>{i.quantity}개</b></span></li>)}</ul>
    </details>
  )
}

// 입금했다고 알린 사람들. 통장 내역과 한 번에 맞춰 볼 수 있게 입금자명과 금액을 나란히 보여 줍니다.
// 휴대폰에서는 입금 탭에 같은 내용이 있어, 그 탭이 없어지는 나눔 완료 뒤에만 보입니다.
export function Payers({ pot }) {
  const people = pot.members.filter((m) => m.user.id !== pot.host.id && ['REPORTED', 'CONFIRMED'].includes(m.paymentStatus))
  return (
    <details className={`fold ${pot.stage === 'DONE' ? '' : 'only-pc'}`}>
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
// 다이소 팟은 휴대폰에서 '모인 상품' 안의 '팟원별'로 보여 줍니다(Gathered.jsx).
const matesOf = (pot) => pot.members.filter((m) => m.paymentStatus === 'CONFIRMED' && countOf(m) > 0)

export function MateList({ pot }) {
  const people = matesOf(pot)
  if (!people.length) return <p className="sub">아직 참여가 확정된 사람이 없어요.</p>
  return <div className="mates">{people.map((m) => <Row key={m.id} member={m.user.id === pot.host.id ? { ...m, user: { ...m.user, nickname: `${m.user.nickname} (나)` } } : m} />)}</div>
}

export function Mates({ pot }) {
  return (
    <details className={`fold ${pot.buyType === 'DAISO' ? 'only-pc' : ''}`}>
      <summary><h2>팟원별 상품</h2><b>{matesOf(pot).length}명</b></summary>
      <MateList pot={pot} />
    </details>
  )
}
