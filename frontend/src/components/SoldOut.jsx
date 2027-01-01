import ItemPhoto from './ItemPhoto'
import { ConfirmButton } from './ui'

// 마감하려는데 살 수 없는 상품이 있을 때 보입니다. rows: [{ pdNo, name, problem, left, people, marked: 총대가 직접 표시함 }]
export default function SoldOut({ rows, blocked, onReopen, onIgnore, onUnmark }) {
  return (
    <section className="say stack tight" aria-label="주문할 수 없는 상품">
      <h3>주문할 수 없는 상품 {rows.length}가지</h3>
      <div>
        {rows.map((r) => (
          <div className="li" key={r.pdNo}>
            <span className="item"><ItemPhoto src={r.imageUrl} /><span>{r.name}<br /><b className="error">{r.problem}</b><br /><small>{r.people.join(', ')}</small></span></span>
            {r.marked && <button type="button" onClick={() => onUnmark(r)}>되돌리기</button>}
          </div>
        ))}
      </div>
      <p>살 수 없는 만큼 빼고 다시 모집해요. 뺀 상품값은 환불 목록에 들어가고, 참여자는 원하면 환불받고 빠질 수 있어요.</p>
      <ConfirmButton disabled={blocked} confirm="한 번 더 누르면 빼고 다시 모집해요" onConfirm={onReopen}>빼고 다시 모집하기</ConfirmButton>
      {onIgnore && <ConfirmButton disabled={blocked} confirm="한 번 더 누르면 진행돼요" onConfirm={() => onIgnore()}>그래도 진행하기</ConfirmButton>}
    </section>
  )
}
