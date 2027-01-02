import { useState } from 'react'
import { useNavigate } from 'react-router'
import { api } from '../api'
import { useAuth } from '../auth'
import { CATEGORIES, DEFAULT_HOURS, FREE_SHIPPING, KINDS, LIMIT_HOURS, SHIPPING_FEE, TOTAL_HOURS, WAIT_HOURS } from '../config'
import { duration, pricePerPiece, safeUrl, toInputTime, won } from '../format'
import { useNow } from '../hooks'
import { lastList } from '../lastList'
import { KindIcon } from '../components/KindIcon'
import { PhotoPicker } from '../components/Photos'
import { Field, NumberField } from '../components/ui'

const HOUR = 3600000

export default function NewPot() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState(() => {
    const tab = new URLSearchParams(lastList()).get('tab')
    const kind = Object.hasOwn(KINDS, tab) ? tab : 'BUY' // 보던 탭의 종류를 먼저 골라 둡니다.
    return {
      kind, buyType: 'DAISO', title: '', description: '', scope: 'ZONE', place: '', deadline: null, // null이면 종류마다 정해 둔 기본 시간을 씁니다.
      maxMembers: '4', bankAccount: '', link: '', category: CATEGORIES[0], itemPrice: '', shippingFee: '', goalQuantity: '', perUserLimit: '',
    }
  })
  const [errors, setErrors] = useState({}) // 입력칸 이름 → 고칠 점
  const [photos, setPhotos] = useState([])
  const [reading, setReading] = useState(false) // 고른 사진을 줄이는 중
  const [busy, setBusy] = useState(false)

  const now = useNow()
  const deadlineFrom = (time) => (form.deadline === null ? time + DEFAULT_HOURS[form.kind] * HOUR : new Date(form.deadline).getTime())

  const buy = form.kind === 'BUY'
  const daiso = buy && form.buyType === 'DAISO'
  const single = buy && form.buyType === 'SINGLE'
  const update = (values) => {
    setForm({ ...form, ...values })
    setErrors({})
  }
  const bind = (name) => ({ value: form[name], error: errors[name], onChange: (e) => update({ [name]: e.target.value }) })

  const scopes = form.kind === 'WASH'
    ? [['DORM', `${user.dorm.name}만`]]
    : [['ZONE', `${user.zone.name} 전체`], ['DORM', `${user.dorm.name}만`]]
  const scope = scopes.some(([key]) => key === form.scope) ? form.scope : scopes[0][0]

  const submit = async (e) => {
    e.preventDefault()
    const found = {}
    const deadline = deadlineFrom(Date.now())
    if (!(deadline > Date.now())) found.deadline = '지금보다 늦은 시간으로 정해 주세요.'
    else if (deadline > Date.now() + LIMIT_HOURS[form.kind] * HOUR) found.deadline = `지금부터 ${LIMIT_HOURS[form.kind] / 24}일 안으로 정해 주세요.`
    if (single && !safeUrl(form.link)) found.link = 'https://로 시작하는 상품 링크를 넣어 주세요.'
    if (single && Number(form.perUserLimit) > Number(form.goalQuantity)) found.perUserLimit = '상품 전체 개수보다 많을 수 없어요.'
    setErrors(found)
    if (Object.keys(found).length) return

    setBusy(true)
    try {
      const pot = await api.createPot({
        kind: form.kind, title: form.title, description: form.description, scope, place: form.place, deadlineAt: new Date(deadline).toISOString(),
        ...(!single && { maxMembers: Number(form.maxMembers) }),
        ...(buy && { buyType: form.buyType, photos, bankAccount: form.bankAccount }),
        ...(single && {
          link: form.link, category: form.category, itemPrice: Number(form.itemPrice), shippingFee: Number(form.shippingFee),
          goalQuantity: Number(form.goalQuantity), perUserLimit: Number(form.perUserLimit),
        }),
      })
      navigate(`/pots/${pot.id}`, { replace: true })
    } catch (err) {
      setErrors({ form: err.message })
      setBusy(false)
    }
  }

  return (
    <form className="main middle" onSubmit={submit}>
      <h1>팟 만들기</h1>
      <div className="kinds" role="group" aria-label="팟 종류">
        {Object.entries(KINDS).map(([kind, name]) => (
          <button key={kind} type="button" aria-pressed={form.kind === kind} onClick={() => update({ kind, deadline: null })}>
            <KindIcon kind={kind} />{name}
          </button>
        ))}
      </div>
      {buy && (
        <div className="two" role="group" aria-label="공동구매 방식">
          <button type="button" aria-pressed={daiso} onClick={() => update({ buyType: 'DAISO' })}>다이소 같이 주문</button>
          <button type="button" aria-pressed={single} onClick={() => update({ buyType: 'SINGLE' })}>한 가지 상품 나눠 사기</button>
        </div>
      )}
      <Field label="제목" required maxLength="40" placeholder="어떤 팟인지 한눈에 보이게" {...bind('title')} />
      {buy && <PhotoPicker photos={photos} onChange={setPhotos} reading={reading} setReading={setReading} />}
      {single && (
        <>
          <Field label="상품 링크" type="url" required maxLength="500" placeholder="https://" {...bind('link')} />
          <Field as="select" label="품목 종류" {...bind('category')}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</Field>
          <div className="box stack">
            <div>
              <h3>수량과 가격</h3>
              <p className="sub">한 번에 주문한 상품을 여러 명이 나눠 사요. 예를 들어 24병에 16,800원인 생수는 한 병에 700원씩 나눠요.</p>
            </div>
            <div className="two">
              <Field label="상품 전체 개수" type="number" required min="1" max="999" placeholder="예: 24" hint="나눠 가질 낱개를 모두 센 수예요." {...bind('goalQuantity')} />
              <Field label="상품 전체 가격(원)" type="number" required min="1" max="10000000" placeholder="예: 16800" hint="전체 개수를 사는 값이에요. 배송비는 빼 주세요." {...bind('itemPrice')} />
              <Field label="배송비(원)" type="number" required min="0" max="100000" placeholder="예: 3000" hint="무료배송이면 0을 적어 주세요." {...bind('shippingFee')} />
              <Field label="한 사람이 살 수 있는 최대 개수" type="number" required min="1" max="999" placeholder="예: 4" hint="한 명이 너무 많이 가져가지 않게 정해요." {...bind('perUserLimit')} />
            </div>
            <Sum form={form} />
          </div>
        </>
      )}
      {!single && (
        <NumberField label="최대 인원" unit="명" min={2} max={30} value={form.maxMembers} onChange={(maxMembers) => update({ maxMembers })}
          hint={buy ? '총대도 상품을 담으면 인원에 포함돼요.' : '총대도 인원에 포함돼요.'} />
      )}
      {buy && <Field label="입금받을 계좌" required maxLength="60" autoComplete="off" placeholder="은행 이름과 계좌번호" hint="참여한 사람에게만 보여요." {...bind('bankAccount')} />}
      {daiso && <p className="sub">마감 때 {won(FREE_SHIPPING)}이 안 되면 배송비 {won(SHIPPING_FEE)}을 나누거나 총대가 낼 수 있고, 모집 기간을 연장할 수도 있어요.</p>}
      <div className="two">
        <Field as="select" label="모집 범위" value={scope} onChange={(e) => update({ scope: e.target.value })}>
          {scopes.map(([key, name]) => <option key={key} value={key}>{name}</option>)}
        </Field>
        <Field label="만날 장소" required maxLength="40" placeholder={`${user.dorm.name} 1층 로비`} {...bind('place')} />
      </div>
      <div className="stack tight">
        <Field label="모집 마감" type="datetime-local" required value={form.deadline ?? toInputTime(new Date(deadlineFrom(now)))} error={errors.deadline} onChange={(e) => update({ deadline: e.target.value })}
          hint={`처음에는 최대 ${LIMIT_HOURS[form.kind] / 24}일까지 정할 수 있고, 마감된 뒤에 연장하면 모두 합쳐 ${TOTAL_HOURS[form.kind] / 24}일까지 모집할 수 있어요. 마감되거나 자리가 다 차면 ${WAIT_HOURS[form.kind]}시간 안에 ${form.kind === 'BUY' ? '주문할지 정해' : '팟을 시작해'} 주세요.`} />
        <Until deadline={deadlineFrom(now)} now={now} limit={LIMIT_HOURS[form.kind]} />
      </div>
      <Field as="textarea" label="설명" maxLength="300" {...bind('description')} />
      {errors.form && <p className="error" role="alert">{errors.form}</p>}
      <button className="go wide" disabled={busy || (buy && reading)}>팟 열기</button>
    </form>
  )
}

// 고른 마감 시간이 지금부터 얼마 뒤인지 알려 줍니다.
function Until({ deadline, now, limit }) {
  const minutes = Math.ceil((deadline - now) / 60000)
  if (Number.isNaN(minutes)) return null
  return (
    <p className="say" role="status">
      {minutes <= 0 ? '이미 지난 시간이에요. 지금보다 늦은 시간으로 정해 주세요.' : <><b>{duration(minutes)} 뒤</b>에 마감이에요.{minutes > limit * 60 && ` 지금부터 ${limit / 24}일 안으로 정해 주세요.`}</>}
    </p>
  )
}

// 적은 숫자들이 서로 어떻게 이어지는지 계산해서 보여 줍니다.
function Sum({ form }) {
  const [goal, price, limit] = [form.goalQuantity, form.itemPrice, form.perUserLimit].map(Number)
  if (!(goal > 0 && price > 0) || form.shippingFee === '') return <p className="say" role="status">전체 개수, 전체 가격, 배송비를 적으면 한 개 가격을 계산해 드려요.</p>
  const people = Math.ceil(goal / limit)
  return (
    <div className="say" role="status">
      <p>한 개에 <b>{won(pricePerPiece(form))}</b>이에요.<br /><small>(상품 {won(price)} + 배송비 {won(Number(form.shippingFee))}) ÷ {goal}개{(price + Number(form.shippingFee)) % goal > 0 && ', 1원 아래는 반올림'}</small></p>
      {limit > 0 && limit <= goal && <p>{people > 1 ? <>한 사람이 {limit}개까지 살 수 있어서, 적어도 <b>{people}명</b>이 사야 {goal}개가 다 차요.</> : `한 사람이 ${goal}개를 모두 살 수도 있어요.`}</p>}
    </div>
  )
}
