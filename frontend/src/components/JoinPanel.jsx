import { useState } from 'react'
import { Link, useLocation } from 'react-router'
import { api } from '../api'
import { useAuth } from '../auth'
import { USE_MOCK } from '../config'
import { won } from '../format'
import { useAction } from '../hooks'
import { CATALOG, productUrl } from '../mock/seed'
import { scopeName } from './PotCard'
import { Field, Stepper } from './ui'

// 아직 참여하지 않은 사람에게 보이는 영역입니다.
export default function JoinPanel({ pot, reload }) {
  const { user } = useAuth()
  const { pathname } = useLocation()
  const { busy, run } = useAction(reload)

  if (pot.stage !== 'RECRUITING' || user === undefined) return null
  if (user === null) {
    return <Box title="같이 할래요?"><p><Link className="btn go wide" to={`/login?next=${encodeURIComponent(pathname)}`}>로그인하고 참여하기</Link></p></Box>
  }
  if (!pot.inScope) return <Box title="모집 범위가 달라요"><p>{scopeName(pot)}에 사는 사람만 참여할 수 있어요.</p></Box>
  if (pot.isFull) return <Box title="모집이 끝났어요"><p>자리가 나면 다시 참여할 수 있어요.</p></Box>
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
    run(() => api.join(pot.id, { items, ...(!pot.isHost && { refundAccount }) }), pot.isHost ? '내 몫을 담았어요.' : '참여했어요. 이제 입금해 주세요.')
  }
  return (
    <Box title={single ? '몇 개 살까요?' : '필요한 것을 담아요'}>
      {single ? (
        <div className="row">
          <span>개당 {won(pot.unitPrice)}<br /><small>한 사람 최대 {pot.perUserLimit}개, {remaining}개 남음</small></span>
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
        <button className="go wide" disabled={busy || !total}>{total ? '참여하기' : single ? '수량을 골라 주세요' : '상품을 담아 주세요'}</button>
      </form>
    </Box>
  )
}

// 다이소몰 링크를 붙여 넣으면 서버가 이름과 가격을 읽어 옵니다.
function DaisoCart({ cart, setCart }) {
  const [url, setUrl] = useState('')
  const [manual, setManual] = useState(null) // 서버가 읽지 못했을 때만 { name, price }
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const add = async (link, extra) => {
    setBusy(true)
    setError('')
    try {
      const product = await api.lookupProduct({ url: link, ...extra })
      setCart((old) => old.some((i) => i.pdNo === product.pdNo)
        ? old.map((i) => (i.pdNo === product.pdNo ? { ...i, quantity: Math.min(99, i.quantity + 1) } : i))
        : [...old, { ...product, quantity: 1 }])
      setUrl('')
      setManual(null)
    } catch (e) {
      if (e.code === 'PRODUCT_FETCH_FAILED') setManual({ name: '', price: '' })
      setError(e.message)
    }
    setBusy(false)
  }
  const change = (pdNo, quantity) =>
    setCart((old) => (quantity ? old.map((i) => (i.pdNo === pdNo ? { ...i, quantity } : i)) : old.filter((i) => i.pdNo !== pdNo)))

  return (
    <>
      <form onSubmit={(e) => { e.preventDefault(); add(url, manual && { name: manual.name, price: Number(manual.price) }) }}>
        <Field label="다이소몰 상품 링크" type="url" required placeholder="https://www.daisomall.co.kr/…pdNo=" value={url} error={error}
          onChange={(e) => { setUrl(e.target.value); setManual(null); setError('') }} hint="상품 페이지 주소를 복사해 붙여 넣어요." />
        {manual && (
          <div className="two">
            <Field label="상품 이름" required maxLength="200" value={manual.name} onChange={(e) => setManual({ ...manual, name: e.target.value })} />
            <Field label="가격(원)" type="number" required min="1" max="100000" value={manual.price} onChange={(e) => setManual({ ...manual, price: e.target.value })} />
          </div>
        )}
        <button disabled={busy}>{busy ? '읽는 중이에요' : '담기'}</button>
      </form>
      {USE_MOCK && (
        <div className="chips" role="group" aria-label="체험용 상품">
          {CATALOG.map((p) => <button key={p.pdNo} type="button" disabled={busy} onClick={() => add(productUrl(p.pdNo))}>{p.name}</button>)}
        </div>
      )}
      <div>
        {cart.map((i) => (
          <div className="li" key={i.pdNo}>
            <span className="item">
              {i.imageUrl && <img className="thumb" src={i.imageUrl} alt="" />}
              <span>{i.name}<br /><small>{won(i.price)}{i.isManual && ' · 직접 적은 가격'}</small></span>
            </span>
            <Stepper label={i.name} value={i.quantity} onChange={(n) => change(i.pdNo, n)} />
          </div>
        ))}
      </div>
    </>
  )
}
