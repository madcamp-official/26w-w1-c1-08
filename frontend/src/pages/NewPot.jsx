import { useState } from 'react'
import { useNavigate } from 'react-router'
import { api } from '../api'
import { useAuth } from '../auth'
import { CATEGORIES, KINDS, LIMIT_HOURS, SHIPPING_FEE } from '../config'
import { safeUrl, toInputTime, won } from '../format'
import { KindIcon } from '../components/KindIcon'
import { Field } from '../components/ui'

const HOUR = 3600000
const defaultDeadline = (kind) => toInputTime(new Date(Date.now() + Math.min(LIMIT_HOURS[kind], 12) * HOUR))

export default function NewPot() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({
    kind: 'BUY', buyType: 'DAISO', title: '', description: '', scope: 'ZONE', place: '', deadline: defaultDeadline('BUY'),
    maxMembers: '4', bankAccount: '', splitShipping: true, link: '', category: CATEGORIES[0], unitPrice: '', goalQuantity: '', perUserLimit: '',
  })
  const [errors, setErrors] = useState({}) // 입력칸 이름 → 고칠 점
  const [busy, setBusy] = useState(false)

  const buy = form.kind === 'BUY'
  const daiso = buy && form.buyType === 'DAISO'
  const single = buy && form.buyType === 'SINGLE'
  const update = (values) => {
    setForm({ ...form, ...values })
    setErrors({})
  }
  const bind = (name) => ({ value: form[name], error: errors[name], onChange: (e) => update({ [name]: e.target.value }) })

  const scopes = buy
    ? [['ZONE', `${user.zone.name} 권역`]]
    : form.kind === 'WASH'
      ? [['DORM', user.dorm.name]]
      : [['ZONE', `${user.zone.name} 권역`], ['DORM', user.dorm.name]]
  const scope = scopes.some(([key]) => key === form.scope) ? form.scope : scopes[0][0]

  const submit = async (e) => {
    e.preventDefault()
    const found = {}
    const deadline = new Date(form.deadline).getTime()
    if (!(deadline > Date.now())) found.deadline = '지금보다 늦은 시간으로 정해 주세요.'
    else if (deadline > Date.now() + LIMIT_HOURS[form.kind] * HOUR) found.deadline = `지금부터 ${LIMIT_HOURS[form.kind] / 24}일 안으로 정해 주세요.`
    if (single && !safeUrl(form.link)) found.link = 'https://로 시작하는 상품 링크를 넣어 주세요.'
    if (single && Number(form.perUserLimit) > Number(form.goalQuantity)) found.perUserLimit = '전체 수량보다 클 수 없어요.'
    setErrors(found)
    if (Object.keys(found).length) return

    setBusy(true)
    try {
      const pot = await api.createPot({
        kind: form.kind, title: form.title, description: form.description, scope, place: form.place, deadlineAt: new Date(deadline).toISOString(),
        ...(!single && { maxMembers: Number(form.maxMembers) }),
        ...(buy && { buyType: form.buyType, bankAccount: form.bankAccount }),
        ...(daiso && { splitShipping: form.splitShipping }),
        ...(single && {
          link: form.link, category: form.category, unitPrice: Number(form.unitPrice),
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
          <button key={kind} type="button" aria-pressed={form.kind === kind} onClick={() => update({ kind, deadline: defaultDeadline(kind) })}>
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
      {single && (
        <>
          <Field label="상품 링크" type="url" required maxLength="500" placeholder="https://" {...bind('link')} />
          <div className="two">
            <Field as="select" label="품목 종류" {...bind('category')}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</Field>
            <Field label="개당 가격(원)" type="number" required min="1" max="1000000" {...bind('unitPrice')} />
            <Field label="모을 전체 수량" type="number" required min="1" max="999" {...bind('goalQuantity')} />
            <Field label="한 사람 최대 개수" type="number" required min="1" max="999" {...bind('perUserLimit')} />
          </div>
        </>
      )}
      {!single && <Field label={buy ? '최대 인원' : '최대 인원(총대 포함)'} type="number" required min="2" max="30" {...bind('maxMembers')} />}
      {buy && <Field label="입금받을 계좌" required maxLength="60" autoComplete="off" placeholder="은행 이름과 계좌번호" hint="참여한 사람에게만 보여요." {...bind('bankAccount')} />}
      {daiso && (
        <label className="check">
          <input type="checkbox" checked={form.splitShipping} onChange={(e) => update({ splitShipping: e.target.checked })} />
          3만 원이 안 되면 배송비 {won(SHIPPING_FEE)} 나눠 내기
        </label>
      )}
      <div className="two">
        <Field as="select" label="모집 범위" value={scope} onChange={(e) => update({ scope: e.target.value })}>
          {scopes.map(([key, name]) => <option key={key} value={key}>{name}</option>)}
        </Field>
        <Field label="만날 장소" required maxLength="40" placeholder={`${user.dorm.name} 1층 로비`} {...bind('place')} />
      </div>
      <Field label="모집 마감" type="datetime-local" required hint={`최대 ${LIMIT_HOURS[form.kind] / 24}일까지 정할 수 있고, 지나면 자동으로 취소돼요.`} {...bind('deadline')} />
      <Field as="textarea" label="설명" maxLength="300" {...bind('description')} />
      {errors.form && <p className="error" role="alert">{errors.form}</p>}
      <button className="go wide" disabled={busy}>팟 열기</button>
    </form>
  )
}
