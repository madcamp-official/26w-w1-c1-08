import { useState } from 'react'
import { api } from '../api'
import { RETRY_HOURS } from '../config'
import { dateTime, safeUrl, shopName, won } from '../format'
import { useAction, useLoad, useWide } from '../hooks'
import { Period } from './Extend'
import Gathered from './Gathered'
import { CloseBuy, ExtendButton, freeIn, OrderOrSplit } from './HostPanel'
import ItemPhoto from './ItemPhoto'
import { itemsText, Mates, Payers } from './Mates'
import { HostReceipt } from './Receipt'
import { ConfirmButton, CopyButton, Field, LoadError, Person } from './ui'

// 진짜 백엔드를 쓸 때 총대에게 보이는 영역입니다. 체험용 화면의 총대 메뉴는 HostPanel.jsx에 있습니다.
export default function ManagePanel({ pot, reload }) {
  const [editing, setEditing] = useState(false)
  const action = useAction(reload)
  const { busy, run } = action
  const { stage } = pot
  const buy = pot.kind === 'BUY'
  const daiso = pot.buyType === 'DAISO'
  const late = stage === 'DECIDING' // 모집이 끝나 총대의 응답을 기다리는 중
  const open = late || stage === 'RECRUITING'
  const others = pot.members.filter((m) => m.user.id !== pot.host.id)
  const mine = pot.members.find((m) => m.user.id === pot.host.id)
  if (['REFUNDING', 'CANCELED'].includes(stage)) return buy ? <div data-in="pay"><Refunds pot={pot} onDone={reload} /></div> : null

  const edit = editing
    ? <EditPot pot={pot} reload={reload} close={() => setEditing(false)} />
    : <button type="button" className="wide" onClick={() => setEditing(true)}><span className="only-pc">제목, 장소, 설명 고치기</span><span className="only-phone">팟 내용 고치기</span></button>
  return (
    <>
      {buy && stage !== 'DONE' && (
        <section className="box stack" data-in="pay">
          <div className="row"><h2>입금 확인</h2><span className="only-phone sub">받은 돈 <b>{won(others.filter((m) => m.status === 'confirmed').reduce((sum, m) => sum + m.amount, 0))}</b></span></div>
          <People people={others} empty="아직 참여한 사람이 없어요." line={(m) => <Payment pot={pot} member={m} action={action} />} />
          {pot.account && <Account account={pot.account} />}
        </section>
      )}
      <section className="box stack" data-in="work">
        {!buy && open && (
          <>
            <h2>참여 신청</h2>
            <People people={others} empty="아직 신청한 사람이 없어요." line={(m) => <Request pot={pot} member={m} action={action} />} />
          </>
        )}
        {daiso && stage === 'ORDERING' && <OrderOrSplit pot={pot} action={action} />}
        {daiso && <Gathered pot={pot} reload={reload} />}
        <h2 className="only-pc">총대 메뉴</h2>
        {buy && <><Payers pot={pot} /><Mates pot={pot} /></>}
        {pot.buyType === 'SINGLE' && mine && <p>내가 가질 수량은 <b>{mine.quantity}개</b>{mine.quantity > 0 && <>, 내 몫은 <b>{won(mine.quantity * pot.unitPrice)}</b></>}이에요.</p>}
        {late && <p><b>모집이 마감됐어요.</b> {!others.length && '아직 참여한 사람이 없어요. '}{dateTime(pot.decideUntil)}까지 진행하거나 기간을 연장하지 않으면 팟이 취소{buy && others.length > 0 ? '되고, 받은 돈을 환불해야 해요.' : '돼요.'}</p>}
        {open && <Period pot={pot} />}
        {open && (daiso ? <CloseBuy pot={pot} action={action} /> : <Start pot={pot} others={others} late={late} action={action} />)}
        {late && !daiso && <ExtendButton pot={pot} action={action} />}
        {stage === 'ORDERING' && !daiso && (
          <>
            <p><b>이제 상품을 주문해 주세요.</b> 결제 금액이 {won(pot.itemPrice + pot.shippingFee)}인지 확인하고, 주문한 뒤 아래 버튼을 눌러 주세요.</p>
            {safeUrl(pot.link) && <a className="btn wide" href={safeUrl(pot.link)} target="_blank" rel="noopener noreferrer">{shopName(pot.link)}에서 상품 열기</a>}
            <button type="button" className="go wide" disabled={busy} onClick={() => run(() => api.next(pot.id, 'shipping'), '주문 완료로 바꿨어요.')}>주문 완료했어요</button>
          </>
        )}
        {stage === 'ORDERING' && <small>주문 완료를 누르면 팟을 취소할 수 없어요.</small>}
        {buy && ['SHIPPING', 'DONE'].includes(stage) && <HostReceipt pot={pot} action={action} />}
        {stage === 'ONGOING' && (
          <>
            <p><b>팟을 진행하고 있어요.</b> 모두 끝나면 아래 버튼을 눌러 주세요.</p>
            <ConfirmButton className="go wide" disabled={busy} confirm="한 번 더 누르면 팟이 끝나요" onConfirm={() => run(() => api.next(pot.id, 'done'), '팟을 마쳤어요.')}>팟 마치기</ConfirmButton>
          </>
        )}
        {/* 가끔 쓰는 두 버튼은 휴대폰에서 한 줄에 둡니다. 고치는 중이면 입력칸이 한 줄을 다 씁니다. */}
        <div className="pair">{stage === 'DONE' ? <p><b>팟이 끝났어요.</b> 수고했어요.</p> : edit}
        {(open || stage === 'ORDERING') && <ConfirmButton disabled={busy} confirm="한 번 더 누르면 취소돼요" onConfirm={() => run(() => api.cancel(pot.id), '팟을 취소했어요.')}>팟 취소하기</ConfirmButton>}</div>
      </section>
      {buy && <div data-in={stage === 'DONE' ? 'work' : 'pay'}><Refunds pot={pot} hideEmpty onDone={reload} /></div>}
    </>
  )
}

const People = ({ people, empty, line }) => (people.length ? <div>{people.map((m) => <div className="li" key={m.id}>{line(m)}</div>)}</div> : <p className="sub">{empty}</p>)

// 입금 확인 목록의 이름표: [글자, 색]
function stateOf(m) {
  if (m.status !== 'confirmed') return [m.depositorName ? '다시 입금하는 중' : '입금하는 중', '']
  if (m.shippingStatus === 'UNPAID') return ['배송비 입금 전', '']
  if (m.splitConsent && !m.shippingStatus) return m.splitConsent === 'AGREED' ? ['배송비 동의함', 'ok'] : ['배송비 대답 전', '']
  return ['확인됨', 'ok']
}

function Payment({ pot, member: m, action: { busy, run } }) {
  const wide = useWide()
  const [asking, setAsking] = useState(false) // '입금 안 됨'을 눌러 한 번 더 묻는 중
  const amount = won(m.amount)
  const shipping = m.shippingStatus !== null // 배송비를 나눈 뒤에는 배송비 입금을 확인합니다.
  const reject = async () => {
    if (await run(() => api.reject(pot.id, m.id), `${m.user.nickname} 님을 입금 전으로 되돌렸어요.`)) setAsking(false)
  }
  return (
    <>
      <span><Person name={m.user.nickname} />{m.amount > 0 && <small>{amount}{m.quantity > 0 && ` · ${m.quantity}개`}{shipping && ` + 배송비 ${won(m.shippingShare)}`}</small>}{m.depositorName && <><br /><small>입금자 <b>{m.depositorName}</b></small></>}</span>
      {m.status === 'paid'
        ? !asking && (
          <span className="row">
            <button type="button" disabled={busy} onClick={() => setAsking(true)}>입금 안 됨</button>
            <button type="button" className="go" disabled={busy} onClick={() => run(() => api.confirmPayment(pot.id, m.id), `${m.user.nickname} 님의 입금을 확인했어요.`)}>입금 확인</button>
          </span>
        )
        : m.shippingStatus === 'REPORTED'
          ? <button type="button" className="go" disabled={busy} onClick={() => run(() => api.confirmPayment(pot.id, m.id, 'SHIPPING'), `${m.user.nickname} 님의 배송비를 확인했어요.`)}>배송비 확인</button>
          : <span className={`tag ${stateOf(m)[1]}`}>{stateOf(m)[0]}</span>}
      {m.items.length > 0 && !wide && <small className="ask">{itemsText(m.items)}</small>}
      {m.items.length > 0 && wide && (
        <details>
          <summary>담은 상품 보기</summary>
          <ul>{m.items.map((i) => <li className="item" key={i.pdNo}><ItemPhoto src={i.imageUrl} /><span>{i.name} <b>{i.quantity}개</b></span></li>)}</ul>
        </details>
      )}
      {m.status === 'paid' && asking && (
        <div className="say stack tight ask" role="group" aria-label="입금 안 됨 확인">
          <p><b>통장에 입금이 없는지 확인하셨나요?</b></p>
          <p className="sub">'{m.depositorName}' 이름으로 {amount}이 들어왔는지 한 번 더 봐 주세요. 입금 전으로 되돌리면 {RETRY_HOURS}시간 안에 다시 알려야 하고, 시간이 지나면 자리가 풀려요. 그때까지는 모집을 마감할 수 없어요.</p>
          <div className="two">
            <button type="button" disabled={busy} onClick={() => setAsking(false)}>다시 볼게요</button>
            <button type="button" className="go" disabled={busy} onClick={reject}>네, 입금이 없어요</button>
          </div>
        </div>
      )}
    </>
  )
}

function Request({ pot, member: m, action: { busy, run } }) {
  return (
    <>
      <Person name={m.user.nickname} />
      {m.status === 'requested' ? (
        <span className="row">
          <ConfirmButton disabled={busy} confirm="정말 거절" onConfirm={() => run(() => api.reject(pot.id, m.id), `${m.user.nickname} 님의 신청을 거절했어요.`)}>거절</ConfirmButton>
          <button type="button" className="go" disabled={busy || pot.isFull} onClick={() => run(() => api.confirmPayment(pot.id, m.id), `${m.user.nickname} 님이 참여했어요.`)}>받기</button>
        </span>
      ) : <span className="tag ok">참여 확정</span>}
    </>
  )
}

// 모집을 끝내고 다음 단계로 넘어가는 버튼
function Start({ pot, others, late, action: { busy, run } }) {
  const count = (status) => others.filter((m) => m.status === status).length
  if (pot.kind !== 'BUY') {
    const asking = count('requested')
    return (
      <>
        {asking > 0 && <p className="sub">아직 답하지 않은 신청이 {asking}명 있어요. 지금 시작하면 거절돼요.</p>}
        <button type="button" className="go wide" disabled={busy} onClick={() => run(() => api.close(pot.id), '팟을 시작했어요.')}>{late ? '팟 시작하기' : '모집 마감하고 시작하기'}</button>
      </>
    )
  }
  const rest = pot.goalQuantity - pot.seats.confirmed
  const waiting = count('paid') > 0
  const paying = count('holding')
  const blocked = busy || waiting || paying > 0
  const label = late ? '주문하기' : '모집 마감하고 주문하기'
  return (
    <>
      {waiting && <p className="sub">입금 확인을 기다리는 사람이 있어요. 먼저 확인해 주세요.</p>}
      {paying > 0 && <p className="sub">{paying}명이 입금하는 중이에요. 길어도 {freeIn(others)}분 뒤에는 마감할 수 있어요.</p>}
      {rest > 0 && <p className="sub">아직 {rest}개가 남았어요. 지금 마감하면 남은 {rest}개({won(rest * pot.unitPrice)})는 총대가 사야 해요.</p>}
      {rest > 0
        ? <ConfirmButton key="rest" className="go wide" disabled={blocked} confirm={`한 번 더 누르면 남은 ${rest}개를 내가 사요`} onConfirm={() => run(() => api.close(pot.id, { buyRest: true }), '주문을 시작해요.')}>{label}</ConfirmButton>
        : <button type="button" className="go wide" disabled={blocked} onClick={() => run(() => api.close(pot.id), '주문을 시작해요.')}>{label}</button>}
    </>
  )
}

const missing = (r) => r.status === 'pending' && Boolean(r.sentAt) // 환불 완료를 눌렀지만 상대가 못 받았다고 알린 환불

// 보낼 환불 목록. hideEmpty: 진행 중인 팟에서는 환불받고 빠진 사람이 있을 때만 보입니다.
function Refunds({ pot, hideEmpty, onDone }) {
  const { data: rows, error, reload } = useLoad(() => api.refunds(pot.id), [pot])
  const { busy, run } = useAction(async () => { await reload(); await onDone() })
  if (hideEmpty && !rows?.length) return null
  return (
    <section className="box">
      <h2>환불할 사람</h2>
      {error && <LoadError error={error} retry={reload} />}
      {rows?.length === 0 && <p>환불할 금액이 없어요.</p>}
      {pot.stage === 'REFUNDING' && <p><b>모두 환불받았다고 확인하면 팟이 취소로 바뀌어요.</b></p>}
      {rows?.some((r) => r.status === 'pending') && <p className="sub">실제로 받은 돈인지 통장에서 확인한 뒤 보내 주세요.</p>}
      <div>
        {rows?.map((r) => (
          <div className="li" key={r.id}>
            <span>
              <Person name={r.nickname} /><b>{won(r.amount)}</b>
              {r.depositorName && <><br /><small>입금자 {r.depositorName}{!r.depositConfirmed && ', 총대가 아직 확인하지 않은 돈이 있어요'}</small></>}
              {r.account && <><br /><small>{r.account.bankName} {r.account.number} {r.account.holder}</small></>}
            </span>
            <span className="stack tight">
              {r.status === 'pending' && r.account && <CopyButton text={`${r.account.bankName} ${r.account.number}`}>계좌 복사</CopyButton>}
              {r.status === 'pending'
                ? <ConfirmButton className="go" disabled={busy} confirm="정말 보냈어요" onConfirm={() => run(() => api.refundSent(pot.id, r.id), '환불했다고 알렸어요.')}>환불 완료</ConfirmButton>
                : <span className={`tag ${r.status === 'received' ? 'ok' : ''}`}>{r.status === 'received' ? '받았어요' : '상대 확인 대기'}</span>}
            </span>
            {missing(r) && (
              <div className="say stack tight ask" role="status">
                <p><b>환불을 못 받았다고 해요.</b></p>
                <p className="sub">통장에서 보낸 내역과 계좌를 확인해 주세요. 안 보냈다면 보내고, 이미 보냈다면 그 사람과 이야기한 뒤 환불 완료를 다시 눌러 주세요.</p>
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  )
}

export function Account({ account }) {
  return (
    <div className="row">
      <span><small>입금받을 계좌</small><br /><b>{account.bankName} {account.number}</b><br /><small>예금주 {account.holder}</small></span>
      <CopyButton text={`${account.bankName} ${account.number}`}>계좌 복사</CopyButton>
    </div>
  )
}

function EditPot({ pot, reload, close }) {
  const { busy, run } = useAction(reload)
  const [form, setForm] = useState({ title: pot.title, place: pot.place ?? '', description: pot.description ?? '' })
  const bind = (name) => ({ value: form[name], onChange: (e) => setForm({ ...form, [name]: e.target.value }) })
  const save = async (e) => {
    e.preventDefault()
    if (await run(() => api.editPot(pot.id, form), '팟 내용을 고쳤어요.')) close()
  }
  return (
    <form onSubmit={save}>
      <Field label="제목" required maxLength="40" {...bind('title')} />
      <Field label="만날 장소" required maxLength="40" {...bind('place')} />
      <Field as="textarea" label="설명" maxLength="300" {...bind('description')} />
      <div className="two">
        <button type="button" disabled={busy} onClick={close}>그만두기</button>
        <button className="go" disabled={busy}>저장</button>
      </div>
    </form>
  )
}
