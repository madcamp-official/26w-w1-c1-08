import { useEffect, useState } from 'react'
import { api } from '../api'
import { SAMPLE_CAPTURE } from '../config'
import { won } from '../format'
import { toSlices } from '../images'
import { CATALOG, productUrl } from '../mock/seed'
import { Field, Stepper } from './ui'

// 다이소 상품을 담습니다. 장바구니 캡처와 상품 링크·번호 중에서 고릅니다.
export default function DaisoCart({ cart, setCart }) {
  const put = (product, quantity) =>
    setCart((old) => old.some((i) => i.pdNo === product.pdNo)
      ? old.map((i) => (i.pdNo === product.pdNo ? { ...i, quantity: Math.min(99, i.quantity + quantity) } : i))
      : [...old, { ...product, quantity }])
  const change = (pdNo, quantity) =>
    setCart((old) => (quantity ? old.map((i) => (i.pdNo === pdNo ? { ...i, quantity } : i)) : old.filter((i) => i.pdNo !== pdNo)))

  const [way, setWay] = useState('capture')
  const WAYS = { capture: '장바구니 캡처', link: '링크·번호' }

  return (
    <>
      <div className="ways" role="group" aria-label="담는 방법">
        {Object.entries(WAYS).map(([key, label]) => (
          <button key={key} type="button" aria-pressed={way === key} onClick={() => setWay(key)}>{label}</button>
        ))}
      </div>
      {way === 'capture' && <Capture put={put} />}
      {way === 'link' && <ByLink put={put} />}
      <h3>담은 상품 {cart.length}개</h3>
      {!cart.length && <p className="sub">아직 담은 상품이 없어요.</p>}
      <div className="cart">
        {cart.map((i) => (
          <div className="li" key={i.pdNo}>
            <span className="item">
              {i.imageUrl && <img className="thumb" src={i.imageUrl} alt="" />}
              <span>{i.name}<br /><small>{won(i.price)}{i.isManual && ' · 직접 확인한 가격'}</small></span>
            </span>
            <span className="item">
              <Stepper label={i.name} min={1} value={i.quantity} onChange={(n) => change(i.pdNo, n)} />
              <button type="button" aria-label={`${i.name} 빼기`} onClick={() => change(i.pdNo, 0)}>빼기</button>
            </span>
          </div>
        ))}
      </div>
    </>
  )
}

function Waiting() {
  const [seconds, setSeconds] = useState(0)
  useEffect(() => {
    const timer = setInterval(() => setSeconds((n) => n + 1), 1000)
    return () => clearInterval(timer)
  }, [])
  return <p><span role="status">캡처를 읽는 중이에요. 길면 1분 30초쯤 걸려요.</span> <small>{seconds}초 지났어요.</small></p>
}

// 캡처 → AI가 읽은 목록 → 사용자가 확인하고 고침 → 담기
function Capture({ put }) {
  const [rows, setRows] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const read = async (files) => {
    const images = files.filter((f) => f.type.startsWith('image/'))
    if (!images.length || busy) return
    setBusy(true)
    setError('')
    setRows(null)
    try {
      const slices = await toSlices(images).catch((e) => {
        throw e instanceof DOMException ? new Error('이 사진은 열 수 없어요. PNG나 JPG로 올려 주세요.') : e
      })
      const { items } = await api.readCapture(slices)
      if (items.length) setRows(items.map((i, id) => ({ ...i, id, price: i.price ?? '' })))
      else setError('장바구니 상품을 찾지 못했어요. 상품 이름과 수량이 보이게 다시 캡처해 주세요.')
    } catch (e) {
      setError(e.message)
    }
    setBusy(false)
  }
  useEffect(() => { // 캡처한 사진을 화면 어디에서든 붙여 넣을 수 있습니다.
    const paste = (e) => {
      const files = [...e.clipboardData.files]
      if (files.length) { e.preventDefault(); read(files) }
    }
    document.addEventListener('paste', paste)
    return () => document.removeEventListener('paste', paste)
  })
  const edit = (id, change) => setRows((old) => old.map((r) => (r.id === id ? { ...r, ...change } : r)))
  const save = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const products = []
      for (let n = 0; n < rows.length; n += 5) { // 서버가 상품 번호를 찾으므로 다섯 개씩 나눠 부릅니다.
        products.push(...await Promise.all(rows.slice(n, n + 5).map((r) => api.lookupProduct({ name: r.name, price: Number(r.price) }))))
      }
      products.forEach((product, n) => put(product, rows[n].quantity))
      setRows(null)
    } catch (e) {
      setError(e.message)
    }
    setBusy(false)
  }

  return (
    <div className="stack tight">
      <Field label="장바구니 캡처를 여기에 올려요" className="drop" type="file" accept="image/*" multiple disabled={busy} error={error}
        hint="사진을 끌어다 놓거나 Ctrl+V로 붙여 넣어도 되고, 여러 장도 돼요. 이름과 주소는 안 보이게 잘라 주세요."
        onChange={(e) => { read([...e.target.files]); e.target.value = '' }} />
      {SAMPLE_CAPTURE && <small>체험 모드라 사진을 읽지 않고 예시 목록을 보여 줘요.</small>}
      {busy && !rows && <Waiting />}
      {rows && (
        <form className="capture" onSubmit={save}>
          <h3>읽은 내용이 맞나요?</h3>
          {rows.map((r, n) => (
            <fieldset key={r.id} className={r.needsCheck ? 'warn' : ''}>
              <legend>상품 {n + 1}</legend>
              {r.needsCheck && <b className="error">가격과 수량을 확인해 주세요.</b>}
              <Field label="이름" required maxLength="200" value={r.name} onChange={(e) => edit(r.id, { name: e.target.value })} />
              <div className="row">
                <Field label="한 개 가격(원)" type="number" required min="1" max="100000" value={r.price} onChange={(e) => edit(r.id, { price: e.target.value })} />
                <Stepper label={r.name} min={1} value={r.quantity} onChange={(quantity) => edit(r.id, { quantity })} />
              </div>
              <button type="button" aria-label={`읽은 목록에서 ${r.name} 빼기`} onClick={() => setRows(rows.length > 1 ? rows.filter((x) => x.id !== r.id) : null)}>빼기</button>
            </fieldset>
          ))}
          <div className="row"><span>읽은 상품 합계</span><b>{won(rows.reduce((sum, r) => sum + Number(r.price) * r.quantity, 0))}</b></div>
          <small>다이소몰의 총 상품 금액과 같은지 확인해 주세요.</small>
          <button className="go wide" disabled={busy}>{busy ? '상품을 확인하는 중이에요' : `${rows.length}개 상품 담기`}</button>
        </form>
      )}
    </div>
  )
}

// 다이소몰 링크나 상품 번호를 넣으면 서버가 이름과 가격을 읽어 옵니다.
function ByLink({ put }) {
  const [url, setUrl] = useState('')
  const [manual, setManual] = useState(null) // 서버가 읽지 못했을 때만 { name, price }
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const add = async (link, extra) => {
    setBusy(true)
    setError('')
    try {
      const value = link.trim()
      put(await api.lookupProduct({ ...(/^\d+$/.test(value) ? { pdNo: value } : { url: value }), ...extra }), 1)
      setUrl('')
      setManual(null)
    } catch (e) {
      if (e.code === 'PRODUCT_FETCH_FAILED') setManual({ name: '', price: '' })
      setError(e.message)
    }
    setBusy(false)
  }

  return (
    <>
      <form onSubmit={(e) => { e.preventDefault(); add(url, manual && { name: manual.name, price: Number(manual.price) }) }}>
        <Field label="다이소몰 상품 링크나 번호" required placeholder="링크 또는 1087892" value={url} error={error}
          onChange={(e) => { setUrl(e.target.value); setManual(null); setError('') }} hint="상품 페이지 주소를 붙여 넣거나, 주소의 pdNo= 뒤 숫자만 적어도 돼요." />
        {manual && (
          <div className="two">
            <Field label="상품 이름" required maxLength="200" value={manual.name} onChange={(e) => setManual({ ...manual, name: e.target.value })} />
            <Field label="가격(원)" type="number" required min="1" max="100000" value={manual.price} onChange={(e) => setManual({ ...manual, price: e.target.value })} />
          </div>
        )}
        <button disabled={busy}>{busy ? '읽는 중이에요' : '담기'}</button>
      </form>
      {SAMPLE_CAPTURE && (
        <div className="chips" role="group" aria-label="체험용 상품">
          {CATALOG.map((p) => <button key={p.pdNo} type="button" disabled={busy} onClick={() => add(productUrl(p.pdNo))}>{p.name}</button>)}
        </div>
      )}
    </>
  )
}
