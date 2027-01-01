import { useState } from 'react'
import { compareCart } from '../cartCheck'
import { SAMPLE_CAPTURE } from '../config'
import { won } from '../format'
import CaptureInput from './CaptureInput'
import ItemPhoto from './ItemPhoto'

const STATES = {
  MISSING: ['장바구니에 안 보여요', 'bad'],
  QUANTITY: ['수량이 달라요', 'bad'],
  PRICE: ['가격이 달라요', 'bad'],
  CHECK: ['흐리게 읽혔어요', ''],
  OK: ['맞아요', 'ok'],
}
const ORDER = Object.keys(STATES)
const explain = (message) => message.replace('상품 링크로 담아 주세요', '직접 확인해 주세요')

// 주문하기 전에 총대가 장바구니 캡처를 주문 목록과 대조하는 화면입니다. 참고용이라 원하지 않으면 건너뛸 수 있습니다.
export default function CartCheck({ pot, rows, title, onBack, onDone }) {
  const [open, setOpen] = useState(false) // 확인하기를 골랐는지
  const [items, setItems] = useState(null)
  const result = items && compareCart(rows, items)
  const right = result?.rows.filter((r) => r.state === 'OK').length
  const back = <button type="button" onClick={onBack}>이전으로</button>

  if (!open) {
    return (
      <>
        <h2 ref={title} tabIndex={-1}>결제하기 전에 장바구니를 확인할까요?</h2>
        <p className="sub">다이소몰 장바구니를 캡처해 올리면 빠뜨린 상품이나 다른 수량을 찾아 드려요. 확인하지 않아도 주문할 수 있어요.</p>
        <button type="button" className="go wide" onClick={() => setOpen(true)}>캡처로 확인하기</button>
        <button type="button" className="wide" onClick={onDone}>확인 없이 넘어가기</button>
        <div className="row l">{back}</div>
      </>
    )
  }
  return (
    <section className="stack tight" aria-label="장바구니 대조">
      <h2 ref={title} tabIndex={-1}>장바구니 확인하기</h2>
      <CaptureInput potId={pot.id} onStart={() => setItems(null)} onItems={setItems} explain={explain} />
      {SAMPLE_CAPTURE && <small>체험 모드라 사진을 읽지 않고 예시 결과를 보여 줘요.</small>}
      {result && (
        <div className="stack tight" role="status">
          <p className="say"><b>{right === rows.length && !result.extra.length ? '모두 맞아요.' : `주문할 상품 ${rows.length}가지 중 ${right}가지가 맞아요.`}</b><br /><small>AI가 읽은 결과라 틀릴 수 있어요. 결제하기 전에 직접 한 번 더 확인해 주세요.</small></p>
          <div>
            {result.rows.toSorted((a, b) => ORDER.indexOf(a.state) - ORDER.indexOf(b.state)).map((r) => (
              <div className="li" key={r.pdNo}>
                <span className="item"><ItemPhoto src={r.imageUrl} /><span>{r.name}<br /><small>{detail(r)}</small></span></span>
                <span className={`tag ${STATES[r.state][1]}`}>{STATES[r.state][0]}</span>
              </div>
            ))}
          </div>
          {result.extra.length > 0 && (
            <>
              <h3>주문 목록에 없는 상품 {result.extra.length}가지</h3>
              <div>{result.extra.map((i, n) => <div className="li" key={n}><span>{i.name}</span><small>{i.quantity}개</small></div>)}</div>
              <small>원래 장바구니에 있던 내 상품이면 빼고 주문해 주세요.</small>
            </>
          )}
        </div>
      )}
      <div className="two">
        {back}
        <button type="button" className={result ? 'go' : ''} onClick={onDone}>{result ? '다음으로' : '확인 없이 넘어가기'}</button>
      </div>
    </section>
  )
}

function detail({ state, quantity, unitPrice, read }) {
  if (state === 'QUANTITY') return `주문 ${quantity}개, 장바구니 ${read.quantity}개`
  if (state === 'PRICE') return `주문 ${won(unitPrice)}, 장바구니 ${won(read.price)}`
  if (state === 'CHECK') return `주문 ${quantity}개, 수량과 가격을 직접 봐 주세요.`
  return `${quantity}개`
}
