import { useEffect, useRef, useState } from 'react'
import { api } from '../api'
import { FREE_SHIPPING, HOLD_MINUTES } from '../config'
import { dateTime, safeUrl, won } from '../format'
import { useAction, useLoad } from '../hooks'
import { checkStock } from '../stock'
import { useToast } from '../toast'
import CartCheck from './CartCheck'
import Extend, { extendBlock, Period } from './Extend'
import ItemPhoto from './ItemPhoto'
import SoldOut from './SoldOut'
import Shortfall from './Shortfall'
import { Bar, ConfirmButton, CopyButton, LoadError, Person } from './ui'

const daisoUrl = (pdNo) => `https://www.daisomall.co.kr/pd/pdr/SCR_PDR_0001?pdNo=${encodeURIComponent(pdNo)}`

// 총대에게만 보이는 영역입니다. 단계마다 필요한 것만 보여 줍니다.
export default function HostPanel({ pot, reload }) {
  const action = useAction(reload)
  const { busy, run } = action
  const buy = pot.kind === 'BUY'
  const next = (label, message) => <button type="button" className="go wide" disabled={busy} onClick={() => run(() => api.next(pot.id), message)}>{label}</button>

  const late = pot.stage === 'DECIDING' // 모집이 끝나 총대의 응답을 기다리는 중
  const open = late || pot.stage === 'RECRUITING'
  const alone = !pot.members.some((m) => m.user.id !== pot.host.id) // 총대 말고는 아무도 없음

  if (['REFUNDING', 'CANCELED'].includes(pot.stage)) return buy ? <Refunds pot={pot} onDone={reload} /> : null
  return (
    <>
      <section className="box" data-in="work pay">
        <div className="part" data-in="work">
          {pot.stage === 'ORDERING' && <OrderOrSplit pot={pot} action={action} />}
          {open && pot.buyType === 'DAISO' && <Gathered members={pot.members} />}
        </div>
        {buy && pot.stage !== 'DONE' && <div className="part" data-in="pay"><Payments pot={pot} action={action} /></div>}
        <div className="part" data-in="work">
          {!buy && <h2>총대 메뉴</h2>}
          {late && <p><b>모집이 마감됐어요.</b> {alone && '아직 참여한 사람이 없어요. '}{dateTime(pot.decideUntil)}까지 {alone ? '진행하거나 기간을 연장하지 않으면 팟이 취소돼요.' : buy ? '주문하거나 기간을 연장하지 않으면 팟이 취소되고, 받은 돈을 환불해야 해요.' : '시작하거나 기간을 연장하지 않으면 팟이 취소돼요.'}</p>}
          {open && <Period pot={pot} />}
          {open && (buy
            ? <CloseBuy pot={pot} action={action} />
            : <button type="button" className="go wide" disabled={busy} onClick={() => run(() => api.close(pot.id), '팟을 시작했어요.')}>{late ? '팟 시작하기' : '모집 마감하고 시작하기'}</button>)}
          {late && !buy && <ExtendButton pot={pot} action={action} />}
          {pot.stage === 'SHIPPING' && next('도착해서 모두 나눠 줬어요', '팟을 마쳤어요.')}
          {pot.stage === 'ONGOING' && next('팟 마치기', '팟을 마쳤어요.')}
          {pot.stage === 'DONE' && <p><b>팟이 끝났어요.</b> 수고했어요.</p>}
          {(open || pot.stage === 'ORDERING') && (
            <ConfirmButton disabled={busy} confirm="한 번 더 누르면 취소돼요" onConfirm={() => run(() => api.cancel(pot.id), '팟을 취소했어요.')}>팟 취소하기</ConfirmButton>
          )}
        </div>
      </section>
      {buy && <Refunds pot={pot} hideEmpty />}
    </>
  )
}

// 마감 전에도 지금까지 담긴 상품을 상품별로 모아 보여 줍니다. 아직 입금이 확인되지 않은 수량은 따로 적습니다.
function Gathered({ members }) {
  const rows = new Map()
  for (const m of members) {
    for (const item of m.items) {
      const row = rows.get(item.pdNo) ?? { ...item, confirmed: 0, waiting: 0 }
      row[m.paymentStatus === 'CONFIRMED' ? 'confirmed' : 'waiting'] += item.quantity
      rows.set(item.pdNo, row)
    }
  }
  const list = [...rows.values()]
  const total = (key) => list.reduce((sum, r) => sum + r.unitPrice * r[key], 0)
  return (
    <section className="stack tight" aria-label="모인 상품">
      <h2>모인 상품 {list.length > 0 && `${list.length}가지`}</h2>
      {!list.length && <p className="sub">아직 담긴 상품이 없어요.</p>}
      <div>
        {list.map((r) => (
          <div className="li" key={r.pdNo}>
            <span className="item"><ItemPhoto src={r.imageUrl} /><span>{r.name}<br /><small>{won(r.unitPrice)}{r.waiting > 0 && ` · 확정 ${r.confirmed}개, 대기 ${r.waiting}개`}</small></span></span>
            <b>{r.confirmed + r.waiting}개</b>
          </div>
        ))}
      </div>
      {list.length > 0 && (
        <p className="say">
          입금 확인된 금액 <b>{won(total('confirmed'))}</b>{total('waiting') > 0 && <>, 대기 중인 금액 <b>{won(total('waiting'))}</b></>}
          <br /><small>아직 바뀔 수 있어요. 주문은 아래에서 모집을 마친 뒤에 해 주세요.</small>
        </p>
      )}
    </section>
  )
}

function Payments({ pot, action: { busy, run } }) {
  const others = pot.members.filter((m) => m.user.id !== pot.host.id)
  return (
    <>
      <h2>입금 확인</h2>
      {!others.length && <p className="sub">아직 참여한 사람이 없어요.</p>}
      <div>
        {others.map((m) => {
          const shipping = m.shippingStatus !== null // 배송비를 나눈 뒤에는 배송비 입금을 확인합니다.
          const status = shipping ? m.shippingStatus : m.paymentStatus
          return (
            <div className="li" key={m.id}>
              <span><Person name={m.user.nickname} /><small>{shipping ? `배송비 ${won(m.shippingShare)}` : `${won(m.amount)} · ${m.quantity}개`}</small></span>
              {status === 'REPORTED'
                ? <button type="button" className="go" disabled={busy} onClick={() => run(() => api.confirmPayment(pot.id, m.id, shipping ? 'SHIPPING' : 'ITEMS'), `${m.user.nickname} 님의 입금을 확인했어요.`)}>입금 확인</button>
                : <span className={`tag ${status === 'CONFIRMED' && m.splitConsent !== 'PENDING' ? 'ok' : ''}`}>{m.splitConsent && !shipping ? (m.splitConsent === 'AGREED' ? '동의함' : '대답 전') : status === 'CONFIRMED' ? '확인됨' : shipping ? '입금 전' : '입금하는 중'}</span>}
              {pot.buyType === 'DAISO' && (
                <details>
                  <summary>담은 상품 보기</summary>
                  <ul>{m.items.map((i) => <li className="item" key={i.pdNo}><ItemPhoto src={i.imageUrl} /><span>{i.name} <b>{i.quantity}개</b></span></li>)}</ul>
                </details>
              )}
            </div>
          )
        })}
      </div>
    </>
  )
}

// 마감된 팟에서 누르면 기간을 고르는 칸이 펼쳐집니다. 연장할 수 없으면 나오지 않습니다.
function ExtendButton({ pot, action }) {
  const [open, setOpen] = useState(false)
  if (extendBlock(pot)) return null
  return (
    <>
      <button type="button" className="wide" aria-expanded={open} onClick={() => setOpen(!open)}>기간 연장하기</button>
      {open && <section className="say stack tight" aria-label="기간 연장"><Extend pot={pot} action={action} /></section>}
    </>
  )
}

function CloseBuy({ pot, action }) {
  const { busy, run } = action
  const toast = useToast()
  const [checking, setChecking] = useState(false)
  const [stopped, setStopped] = useState(null) // 살 수 없는 상품이 있어 멈췄을 때 { problems, go }
  const [choosing, setChoosing] = useState(false)
  const confirmed = pot.members.filter((m) => m.paymentStatus === 'CONFIRMED')
  const waiting = pot.members.some((m) => m.paymentStatus === 'REPORTED')
  const paying = pot.members.filter((m) => m.paymentStatus === 'UNPAID').length
  const amount = confirmed.reduce((sum, m) => sum + m.amount, 0)
  const short = pot.buyType === 'DAISO' && amount < FREE_SHIPPING
  const late = pot.stage === 'DECIDING' // 모집이 이미 마감돼 총대의 응답을 기다리는 중

  // 담은 뒤에 품절될 수 있어, 주문하거나 배송비를 나누기 직전에 모인 상품을 한 번 더 확인합니다.
  const gather = () => {
    const rows = new Map()
    for (const m of confirmed) {
      for (const i of m.items) {
        const row = rows.get(i.pdNo) ?? { pdNo: i.pdNo, name: i.name, imageUrl: i.imageUrl, quantity: 0, people: [] }
        row.quantity += i.quantity
        row.people.push(`${m.user.nickname} ${i.quantity}개`)
        rows.set(i.pdNo, row)
      }
    }
    return [...rows.values()]
  }
  const marked = stopped?.problems.filter((r) => r.marked) ?? [] // 총대가 직접 품절로 표시한 상품
  const check = async (go) => {
    if (pot.buyType !== 'DAISO') return go()
    setChecking(true)
    const isMarked = (r) => marked.some((x) => x.pdNo === r.pdNo)
    const checked = await checkStock(gather().filter((r) => !isMarked(r)))
    const problems = [...checked.filter((r) => r.problem), ...marked]
    const unknown = checked.filter((r) => r.unknown).length
    setStopped(problems.length ? { problems, go } : null)
    setChecking(false)
    if (problems.length) return toast('주문할 수 없는 상품이 있어요.')
    return go(unknown ? ` 상품 ${unknown}가지는 재고를 확인하지 못했어요.` : '')
  }
  const markSoldOut = (row) => setStopped({ go: null, ...stopped, problems: [...(stopped?.problems ?? []), { ...row, left: 0, problem: '총대가 품절로 표시했어요.', marked: true }] })
  const solved = (row) => {
    const problems = stopped.problems.filter((r) => r !== row)
    setStopped(problems.length ? { ...stopped, problems } : null)
  }
  const reopen = async () => {
    const items = stopped.problems.map((r) => ({ pdNo: r.pdNo, left: r.left ?? 0 }))
    if (await run(() => api.soldOut(pot.id, { items }), '품절 상품을 빼고 다시 모집해요.')) setStopped(null)
  }
  const close = (note = '') => run(() => api.close(pot.id), `${late ? '주문을 시작해요.' : '모집을 마감했어요.'}${note}`)
  const split = (splitDeadline) => check((note = '') => run(() => api.shortfall(pot.id, { decision: 'split', splitDeadline }), `배송비를 나눌지 물어봤어요.${note}`))
  const unsold = pot.buyType === 'SINGLE' ? pot.goalQuantity - confirmed.reduce((sum, m) => sum + m.quantity, 0) : 0 // 아직 안 팔린 개수
  const blocked = busy || checking || waiting || paying > 0 || !confirmed.length
  return (
    <>
      {waiting && <p className="sub">입금 확인을 기다리는 사람이 있어요. 먼저 확인해 주세요.</p>}
      {paying > 0 && <p className="sub">{paying}명이 입금하는 중이에요. 길어도 {HOLD_MINUTES}분 뒤에는 마감할 수 있어요.</p>}
      {short && (late || choosing) && <Shortfall pot={pot} amount={amount} people={confirmed.length} hostPays={() => check((note = '') => run(() => api.shortfall(pot.id, { decision: 'host' }), `배송비를 내고 주문을 시작해요.${note}`))} blocked={blocked} action={action} split={split} />}
      {checking && <p role="status" className="loading">재고를 확인하는 중이에요.</p>}
      {stopped && (
        <SoldOut rows={stopped.problems} blocked={blocked} onReopen={reopen} onIgnore={stopped.go} onUnmark={(row) => solved(row)} />
      )}
      {pot.buyType === 'DAISO' && confirmed.length > 0 && (
        <details className="more-info">
          <summary>품절인 상품 직접 표시하기</summary>
          <p className="sub">마감할 때 자동으로 확인하지만, 다이소몰에서 먼저 봤다면 눌러 주세요.</p>
          <div className="chips">{gather().filter((r) => !stopped?.problems.some((x) => x.pdNo === r.pdNo)).map((r) => <button key={r.pdNo} type="button" disabled={blocked} onClick={() => markSoldOut(r)}>{r.name}</button>)}</div>
        </details>
      )}
      {unsold > 0 && confirmed.length > 0 && <p className="sub">아직 {unsold}개가 남았어요. 지금 마감하면 남은 {won(pot.itemPrice + pot.shippingFee - amount)}은 총대가 내야 해요.</p>}
      {late && !short && <ExtendButton pot={pot} action={action} />}
      {short
        ? !late && !choosing && <button type="button" className="go wide" disabled={blocked} onClick={() => setChoosing(true)}>모집 마감하기</button>
        : <button type="button" className="go wide" disabled={blocked} onClick={() => check(close)}>{stopped ? (late ? '재고 다시 확인하고 주문하기' : '재고 다시 확인하고 마감하기') : late ? '주문하기' : '모집 마감하고 주문하기'}</button>}
    </>
  )
}

// 배송비를 나눌지 묻고, 동의한 사람의 배송비를 받는 동안 총대에게 보입니다. 끝나면 주문 목록이 나옵니다.
function OrderOrSplit({ pot, action }) {
  const [early, setEarly] = useState(false)
  const others = pot.members.filter((m) => m.user.id !== pot.host.id)
  if (pot.splitUntil) {
    const agreed = others.filter((m) => m.splitConsent === 'AGREED').length
    return (
      <div className="say stack tight">
        <h2>배송비 나누기 대답 {agreed}/{others.length}</h2>
        <p>{dateTime(pot.splitUntil)}까지 기다려요. 모두 대답하면 바로 배송비가 정해져요.</p>
      </div>
    )
  }
  const unpaid = others.filter((m) => m.shippingStatus && m.shippingStatus !== 'CONFIRMED').length
  if (!unpaid || early) return <Order pot={pot} action={action} />
  return (
    <div className="say stack tight">
      <h2>배송비 입금을 기다려요</h2>
      <p>{unpaid}명의 배송비를 확인하면 주문할 상품이 나와요.</p>
      <ConfirmButton confirm="한 번 더 누르면 주문 목록이 나와요" onConfirm={() => setEarly(true)}>기다리지 않고 주문하기</ConfirmButton>
    </div>
  )
}

// 다이소 주문은 담기(CART) → 장바구니 확인(CHECK, 건너뛸 수 있음) → 결제(PAY) 순서로 한 화면에 하나씩 보여 줍니다.
function Order({ pot, action }) {
  const { data: rows, error, reload } = useLoad(() => api.order(pot.id), [pot.id])
  const mark = useAction(reload)
  const [step, setStep] = useState(pot.buyType === 'DAISO' ? 'CART' : 'PAY')
  const title = useRef(null)
  const moved = useRef(false)
  useEffect(() => { // 단계를 옮기면 새 화면의 제목부터 보이게 합니다.
    if (moved.current) title.current?.focus()
  }, [step])
  const go = (next) => {
    moved.current = true
    setStep(next)
  }
  if (!rows) return error ? <LoadError error={error} retry={reload} /> : <p>주문 목록을 불러오는 중이에요.</p>

  if (step === 'CART') return <FillCart pot={pot} rows={rows} mark={mark} action={action} title={title} onDone={() => go('CHECK')} />
  if (step === 'CHECK') return <CartCheck pot={pot} rows={rows} title={title} onBack={() => go('CART')} onDone={() => go('PAY')} />

  const daiso = pot.buyType === 'DAISO'
  const got = rows.reduce((sum, r) => sum + r.amount, 0)
  const cost = pot.itemPrice + pot.shippingFee
  return (
    <>
      <h2 ref={title} tabIndex={-1}>{daiso ? '결제하기' : '주문할 상품'}</h2>
      {!daiso && <p><a className="btn" href={safeUrl(pot.link) ?? undefined} target="_blank" rel="noopener noreferrer">상품 열기</a></p>}
      <div className="say">{daiso
        ? <>결제 화면의 상품 금액이 <b>{won(got)}</b>인지 확인해 주세요.</>
        : <>결제 금액이 <b>{won(cost)}</b>인지 확인해 주세요.<br /><small>상품 {won(pot.itemPrice)}, 배송비 {won(pot.shippingFee)}. 모인 금액은 {won(got)}이에요.</small></>}</div>
      {!daiso && <div>{rows.map((r) => <OrderRow key="single" row={r} />)}</div>}
      <button type="button" className="go wide" disabled={action.busy} onClick={() => action.run(() => api.next(pot.id), '주문 완료로 바꿨어요.')}>주문 완료했어요</button>
      {daiso && <button type="button" className="wide" disabled={action.busy} onClick={() => go('CHECK')}>이전으로</button>}
    </>
  )
}

const OrderRow = ({ row, children }) => (
  <div className="li">
    <span className="item"><ItemPhoto src={row.imageUrl} /><span>{row.name} <small>{row.quantity}개</small></span></span>
    {children}
  </div>
)

function FillCart({ pot, rows, mark, action, title, onDone }) {
  const left = rows.filter((r) => !r.carted)
  const setCarted = (row, carted) => mark.run(() => api.setCarted(pot.id, row.pdNo, carted))
  return (
    <>
      <h2 ref={title} tabIndex={-1}>주문할 상품 {rows.length - left.length}/{rows.length}</h2>
      <Bar value={rows.length - left.length} max={rows.length} />
      {left.length > 0 ? (
        <div className="say stack">
          <div className="item"><ItemPhoto src={left[0].imageUrl} /><div><h3>{left[0].name}</h3><b className="big">{left[0].quantity}개</b> <span className="sub">{won(left[0].amount)}</span></div></div>
          <div className="two">
            {left[0].pdNo.startsWith('c')
              ? <CopyButton text={left[0].name}>이름 복사</CopyButton> // 캡처로 담은 상품은 번호가 없어 이름으로 찾습니다.
              : <a className="btn" href={daisoUrl(left[0].pdNo)} target="_blank" rel="noopener noreferrer">다이소몰에서 열기</a>}
            <button type="button" className="go" disabled={mark.busy} onClick={() => setCarted(left[0], true)}>담았어요</button>
          </div>
          <ConfirmButton key={left[0].pdNo} disabled={mark.busy || action.busy} confirm="한 번 더 누르면 빼고 다시 모집해요"
            onConfirm={() => action.run(() => api.soldOut(pot.id, { items: [{ pdNo: left[0].pdNo, left: 0 }] }), '품절 상품을 빼고 다시 모집해요.')}>품절이라 못 담아요</ConfirmButton>
        </div>
      ) : (
        <button type="button" className="go wide" disabled={mark.busy} onClick={onDone}>다 담았어요</button>
      )}
      <div>
        {rows.map((r) => (
          <OrderRow key={r.pdNo} row={r}>
            {r.carted ? <button type="button" disabled={mark.busy} onClick={() => setCarted(r, false)}>되돌리기</button> : <small>아직</small>}
          </OrderRow>
        ))}
      </div>
    </>
  )
}

// hideEmpty: 진행 중인 팟에서는 배송비를 나누지 않고 빠진 사람이 있을 때만 보입니다.
function Refunds({ pot, hideEmpty, onDone }) {
  const { data: rows, error, reload } = useLoad(() => api.refunds(pot.id), [pot.id, pot.memberCount, pot.totalAmount])
  const { busy, run } = useAction(() => { reload(); onDone?.() }) // 마지막 환불이 끝나면 팟이 취소로 바뀌므로 팟도 다시 읽습니다.
  if (hideEmpty && !rows?.length) return null
  return (
    <section className="box" data-in={pot.stage === 'DONE' ? 'work' : 'pay'}>
      <h2>환불할 사람</h2>
      {error && <LoadError error={error} retry={reload} />}
      {rows?.length === 0 && <p>환불할 금액이 없어요.</p>}
      {pot.stage === 'REFUNDING' && <p><b>모두 환불하면 팟이 취소로 바뀌어요.</b></p>}
      {rows?.length > 0 && <p className="sub">실제로 받은 돈인지 통장에서 확인한 뒤 보내 주세요.</p>}
      <div>
        {rows?.map((r) => (
          <div className="li" key={r.memberId}>
            <span><Person name={r.user.nickname} /><b>{won(r.amount)}</b><br /><small>{r.refundAccount}</small></span>
            <span className="stack tight">
              <CopyButton text={r.refundAccount}>계좌 복사</CopyButton>
              {r.refundedAt
                ? <span className="tag ok">환불 완료</span>
                : <button type="button" className="go" disabled={busy} onClick={() => run(() => api.markRefunded(pot.id, r.memberId), '환불 완료로 표시했어요.')}>환불 완료</button>}
            </span>
          </div>
        ))}
      </div>
    </section>
  )
}
