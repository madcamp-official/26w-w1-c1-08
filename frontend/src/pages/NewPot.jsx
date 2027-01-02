import { useState } from 'react'
import { flushSync } from 'react-dom'
import { useNavigate } from 'react-router'
import { api } from '../api'
import { useAuth } from '../auth'
import { CATEGORIES, DEFAULT_HOURS, FREE_SHIPPING, KINDS, LIMIT_HOURS, MAX_PHOTOS, REAL_POT, SHIPPING_FEE, TOTAL_HOURS, WAIT_HOURS } from '../config'
import { duration, pricePerPiece, safeUrl, shopName, toInputTime, won } from '../format'
import { useNow } from '../hooks'
import { lastList } from '../lastList'
import BankFields, { bankBody, checkBank, EMPTY_BANK } from '../components/BankFields'
import { KindIcon } from '../components/KindIcon'
import { PhotoPicker } from '../components/Photos'
import PotTabs from '../components/PotTabs'
import ProductCapture from '../components/ProductCapture'
import { Field, NumberField } from '../components/ui'

const HOUR = 3600000
const TABS = [{ key: 'item', name: '상품' }, { key: 'price', name: '수량·가격' }, { key: 'recruit', name: '모집' }] // 휴대폰에서 공동구매를 나눠 적는 탭. '수량·가격'은 한 가지 상품을 나눠 살 때만 있습니다.

export default function NewPot() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState(() => {
    const tab = new URLSearchParams(lastList()).get('tab')
    const kind = Object.hasOwn(KINDS, tab) && (tab !== 'WASH' || user.dorm) ? tab : 'BUY' // 보던 탭의 종류를 먼저 골라 둡니다.
    return {
      kind, buyType: 'DAISO', title: '', description: '', scope: 'ZONE', place: '', deadline: null, // null이면 종류마다 정해 둔 기본 시간을 씁니다.
      maxMembers: '4', bankAccount: '', bank: EMPTY_BANK, link: '', category: CATEGORIES[0], itemPrice: '', shippingFee: '', goalQuantity: '', perUserLimit: '', ownerQuantity: '',
    }
  })
  const [errors, setErrors] = useState({}) // 입력칸 이름 → 고칠 점
  const [photos, setPhotos] = useState([])
  const [reading, setReading] = useState(false) // 고른 사진을 줄이는 중
  const [capturing, setCapturing] = useState(true) // 상품 화면 캡처 칸이 열려 있음. 이때 Ctrl+V는 캡처 칸이 받습니다.
  const [auto, setAuto] = useState({}) // 캡처에서 채운 값. 다시 읽으면 이것만 새것으로 바꿉니다.
  const [busy, setBusy] = useState(false)
  const [tab, setTab] = useState('item')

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

  // 상품 화면 캡처에서 읽은 값으로 칸을 채웁니다. 직접 쓴 제목과 직접 올린 사진은 그대로 둡니다.
  const fill = (product, photo) => {
    const title = !form.title.trim() || form.title === auto.title ? shorten(product.name, 40) : form.title
    const values = { category: product.category, goalQuantity: product.count, itemPrice: product.price, shippingFee: product.shippingFee }
    for (const key in values) {
      if (values[key] !== null) values[key] = String(values[key])
      else if (form[key] === auto.values?.[key] && key !== 'category') values[key] = '' // 앞 캡처에서 읽은 값이 남지 않게 비웁니다.
      else values[key] = form[key]
    }
    setForm({ ...form, title, ...values })
    setErrors({})
    const mine = photos.filter((p) => p !== auto.photo)
    const added = photo && mine.length < MAX_PHOTOS
    if (photo || auto.photo) setPhotos(added ? [photo, ...mine] : mine)
    setAuto({ values, title: title === form.title && title !== auto.title ? undefined : title, photo: added ? photo : undefined })
  }

  const scopes = form.kind === 'WASH'
    ? [['DORM', `${user.dorm.name}만`]]
    : [['ZONE', `${user.zone.name} 전체`], ...(user.dorm ? [['DORM', `${user.dorm.name}만`]] : [])] // 자취생은 권역으로만 모집합니다.
  const scope = scopes.some(([key]) => key === form.scope) ? form.scope : scopes[0][0]

  const open = (key) => {
    flushSync(() => setTab(key)) // 탭을 바로 그려야 맨 위로 올리거나 칸을 가리킬 수 있습니다.
    window.scrollTo(0, 0)
  }
  // 비었거나 잘못 적은 첫 칸이 가려진 탭에 있으면 그 탭을 엽니다. 그러면 브라우저가 그 칸을 짚어 줍니다.
  const showInvalid = (e) => {
    if (e.target === e.currentTarget.querySelector('input:invalid, select:invalid, textarea:invalid') && !e.target.offsetParent) open(e.target.closest('[data-in]').dataset.in)
  }

  const submit = async (e) => {
    e.preventDefault()
    const page = e.currentTarget
    if (!page.querySelector('.go[type=submit]').offsetParent) return open(single && tab === 'item' ? 'price' : 'recruit') // 앞쪽 탭에서 Enter를 눌렀을 때
    const found = {}
    const deadline = deadlineFrom(Date.now())
    if (!(deadline > Date.now())) found.deadline = '지금보다 늦은 시간으로 정해 주세요.'
    else if (deadline > Date.now() + LIMIT_HOURS[form.kind] * HOUR) found.deadline = `지금부터 ${LIMIT_HOURS[form.kind] / 24}일 안으로 정해 주세요.`
    if (single && !safeUrl(form.link)) found.link = 'https://로 시작하는 상품 링크를 넣어 주세요.'
    if (REAL_POT && single && Number(form.ownerQuantity) >= Number(form.goalQuantity)) found.ownerQuantity = '상품 전체 개수보다 적어야 해요.'
    else if (single && limitOf(form) > restOf(form)) found.perUserLimit = tooMany(form)
    if (REAL_POT && buy) Object.assign(found, checkBank(form.bank))
    flushSync(() => setErrors(found))
    if (Object.keys(found).length) {
      if (buy) open(found.link ? 'item' : found.perUserLimit || found.ownerQuantity ? 'price' : 'recruit')
      page.querySelector('[aria-invalid=true]')?.focus()
      return
    }

    setBusy(true)
    try {
      const pot = await api.createPot({
        kind: form.kind, title: form.title, description: form.description, scope, place: form.place, deadlineAt: new Date(deadline).toISOString(),
        ...(!single && { maxMembers: Number(form.maxMembers) }),
        ...(buy && { buyType: form.buyType, photos, ...(REAL_POT ? { account: bankBody(form.bank) } : { bankAccount: form.bankAccount }) }),
        ...(single && {
          link: form.link, category: form.category, itemPrice: Number(form.itemPrice), shippingFee: Number(form.shippingFee),
          goalQuantity: Number(form.goalQuantity), perUserLimit: limitOf(form), ownerQuantity: Number(form.ownerQuantity),
        }),
      })
      navigate(`/pots/${pot.id}`, { replace: true })
    } catch (err) {
      setErrors({ form: err.message })
      setBusy(false)
    }
  }

  return (
    <form className="main middle" data-tab={buy ? tab : undefined} onSubmit={submit} onInvalidCapture={showInvalid}>
      <h1>팟 만들기</h1>
      <div className="part" data-in="item">
        <div className="kinds" role="group" aria-label="팟 종류">
          {Object.entries(KINDS).map(([kind, name]) => (
            <button key={kind} type="button" aria-pressed={form.kind === kind} disabled={kind === 'WASH' && !user.dorm} onClick={() => update({ kind, deadline: null })}>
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
        {single && <ProductCapture open={capturing} setOpen={setCapturing} onRead={fill} />}
        <Field label="제목" required maxLength="40" placeholder="어떤 팟인지 한눈에 보이게" {...bind('title')} />
        {buy && <PhotoPicker photos={photos} onChange={setPhotos} reading={reading} setReading={setReading} canPaste={!(single && capturing)} />}
        {single && (
          <>
            <Field label="상품 링크" type="url" required maxLength="500" placeholder="https://" {...bind('link')}
              hint={shopName(form.link) ? `${shopName(form.link)} 상품이에요.` : '쿠팡, 네이버 같은 쇼핑몰의 상품 주소를 붙여 넣어 주세요.'}
              onChange={(e) => update({ link: e.target.value.match(/https?:\/\/\S+/)?.[0] ?? e.target.value })} />
            {!REAL_POT && <Field as="select" label="품목 종류" {...bind('category')}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</Field>}
          </>
        )}
        {buy && <button type="button" className="go wide only-phone" onClick={() => open(single ? 'price' : 'recruit')}>다음</button>}
      </div>
      <div className="part" data-in="price">
        {single && (
          <>
            <div className="box stack">
              <div>
                <h3>수량과 가격</h3>
                <p className="sub">한 번에 주문한 상품을 여러 명이 나눠 사요. 예를 들어 24병에 16,800원인 생수는 한 병에 700원씩 나눠요.</p>
              </div>
              <div className="two">
                <Field label="상품 전체 개수" type="number" required min={REAL_POT ? 2 : 1} max="999" placeholder="예: 24" hint="나눠 가질 낱개를 모두 센 수예요." {...bind('goalQuantity')} />
                <Field label="상품 전체 가격(원)" type="number" required min="1" max="10000000" placeholder="예: 16800" hint="전체 개수를 사는 값이에요. 배송비는 빼 주세요." {...bind('itemPrice')} />
                <Field label="배송비(원)" type="number" required min="0" max="100000" placeholder="예: 3000" hint="무료배송이면 0을 적어 주세요." {...bind('shippingFee')} />
                <Field label="한 사람 최대 개수(선택)" type="number" min="1" max="999" placeholder="예: 4" hint="비워 두면 한 사람이 1개씩만 살 수 있어요." {...bind('perUserLimit')} error={errors.perUserLimit ?? (restOf(form) > 0 && limitOf(form) > restOf(form) ? tooMany(form) : undefined)} />
                {REAL_POT && <Field label="내가 가질 개수" type="number" required min="0" max="998" placeholder="예: 6" hint="총대인 내 몫이에요. 안 사면 0을 적어 주세요." {...bind('ownerQuantity')} />}
              </div>
              <Sum form={form} />
            </div>
          </>
        )}
        {single && <button type="button" className="go wide only-phone" onClick={() => open('recruit')}>다음</button>}
      </div>
      <div className="part" data-in="recruit">
        {!single && (
          <NumberField label="최대 인원" unit="명" min={2} max={30} value={form.maxMembers} onChange={(maxMembers) => update({ maxMembers })}
            hint={buy && !REAL_POT ? '총대도 상품을 담으면 인원에 포함돼요.' : '총대도 인원에 포함돼요.'} />
        )}
        {REAL_POT && buy && <BankFields value={form.bank} errors={errors} onChange={(bank) => update({ bank })} />}
        {!REAL_POT && buy && <Field label="입금받을 계좌" required maxLength="60" autoComplete="off" placeholder="은행 이름과 계좌번호" hint="참여한 사람에게만 보여요." {...bind('bankAccount')} />}
        {daiso && <p className="sub">마감 때 {won(FREE_SHIPPING)}이 안 되면 배송비 {won(SHIPPING_FEE)}을 나누거나 총대가 낼 수 있고, 모집 기간을 연장할 수도 있어요.</p>}
        <div className="two">
          <Field as="select" label="모집 범위" value={scope} onChange={(e) => update({ scope: e.target.value })}>
            {scopes.map(([key, name]) => <option key={key} value={key}>{name}</option>)}
          </Field>
          <Field label="만날 장소" required maxLength="40" placeholder={`${user.dorm?.name ?? user.zone.name} 1층 로비`} {...bind('place')} />
        </div>
        <div className="stack tight">
          <Field label="모집 마감" type="datetime-local" required value={form.deadline ?? toInputTime(new Date(deadlineFrom(now)))} error={errors.deadline} onChange={(e) => update({ deadline: e.target.value })}
            hint={`지금은 최대 ${LIMIT_HOURS[form.kind] / 24}일, 마감 뒤 연장까지 모두 ${TOTAL_HOURS[form.kind] / 24}일이에요. 마감되거나 자리가 다 차면 ${WAIT_HOURS[form.kind]}시간 안에 ${form.kind === 'BUY' ? '주문할지 정해' : '팟을 시작해'} 주세요.`} />
          <Until deadline={deadlineFrom(now)} now={now} limit={LIMIT_HOURS[form.kind]} />
        </div>
        <Field as="textarea" label="설명" maxLength="300" {...bind('description')} />
        {errors.form && <p className="error" role="alert">{errors.form}</p>}
        <button type="submit" className="go wide" disabled={busy || (buy && reading)}>팟 열기</button>
      </div>
      {buy && <PotTabs label="팟 만들기 단계" tabs={single ? TABS : TABS.filter(({ key }) => key !== 'price')} tab={tab} open={open} />}
    </form>
  )
}

// 한 사람이 살 수 있는 최대 개수. 비워 두면 1개입니다.
const limitOf = (form) => Number(form.perUserLimit || 1)
// 총대의 몫을 뺀, 다른 사람들이 나눠 살 수 있는 개수
const restOf = (form) => Number(form.goalQuantity) - Number(form.ownerQuantity)
const tooMany = (form) => (Number(form.ownerQuantity) > 0 ? `내 몫을 빼면 ${restOf(form)}개가 남아서 그보다 많을 수 없어요.` : '상품 전체 개수보다 많을 수 없어요.')

// 긴 상품 이름을 낱말 사이에서 자릅니다.
function shorten(name, max) {
  if (name.length <= max) return name
  const cut = name.slice(0, max + 1)
  return cut.slice(0, cut.lastIndexOf(' ') > max / 2 ? cut.lastIndexOf(' ') : max).replace(/[\s,/(-]+$/, '')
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
  const [goal, price, mine] = [form.goalQuantity, form.itemPrice, form.ownerQuantity].map(Number)
  const [limit, rest] = [limitOf(form), restOf(form)]
  if (!(goal > 0 && price > 0) || form.shippingFee === '') return <p className="say" role="status">전체 개수, 전체 가격, 배송비를 적으면 한 개 가격을 계산해 드려요.</p>
  const people = Math.ceil(rest / limit)
  return (
    <div className="say" role="status">
      <p>한 개에 <b>{won(pricePerPiece(form))}</b>이에요.<br /><small>(상품 {won(price)} + 배송비 {won(Number(form.shippingFee))}) ÷ {goal}개{(price + Number(form.shippingFee)) % goal > 0 && ', 1원 아래는 올림'}</small></p>
      {limit > 0 && limit <= rest && <p>{people > 1 ? <>한 사람이 {limit}개까지 살 수 있어서, 적어도 <b>{people}명</b>이 {mine > 0 ? '더 사야' : '사야'} {mine > 0 ? `내 몫을 뺀 ${rest}` : goal}개가 다 차요.</> : `한 사람이 ${mine > 0 ? '남은 ' : ''}${rest}개를 모두 살 수도 있어요.`}</p>}
    </div>
  )
}
