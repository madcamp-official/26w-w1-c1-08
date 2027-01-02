import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { api } from '../api'
import { safeNext, useAuth } from '../auth'
import { EMAIL_DOMAIN, USE_MOCK, VERIFY_EMAIL } from '../config'
import DormSelect, { FloorField, LOCK_HINT } from '../components/DormSelect'
import { Field } from '../components/ui'

export default function Signup() {
  const { setUser } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [form, setForm] = useState({ email: '', code: '', password: '', nickname: '', dormId: '', floor: '' })
  const [sent, setSent] = useState(false) // 인증번호를 보냈는지
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const ready = sent || !VERIFY_EMAIL // 나머지 칸을 보여 줄 때인지
  const bind = (name) => ({ value: form[name], onChange: (e) => setForm({ ...form, [name]: e.target.value }) })

  const run = async (action) => {
    setBusy(true)
    setError('')
    try {
      await action()
    } catch (e) {
      setError(e.message)
    }
    setBusy(false)
  }
  const sendCode = () => run(async () => {
    await api.sendEmailCode(form.email.trim())
    setSent(true)
  })
  const signup = () => run(async () => {
    setUser(await api.signup({ ...form, email: form.email.trim(), code: form.code.trim(), nickname: form.nickname.trim(), dormId: Number(form.dormId), floor: Number(form.floor) }))
    navigate(safeNext(params.get('next')), { replace: true })
  })

  return (
    <form className="main narrow" onSubmit={(e) => { e.preventDefault(); ready ? signup() : sendCode() }}>
      <h1>가입하기</h1>
      <Field label="카이스트 메일" type="email" required autoComplete="email" readOnly={sent} {...bind('email')} placeholder={`아이디@${EMAIL_DOMAIN}`} hint={VERIFY_EMAIL ? '인증번호를 보낼 주소예요.' : `@${EMAIL_DOMAIN} 주소만 가입할 수 있어요.`} />
      {ready && (
        <>
          {VERIFY_EMAIL && <Field label="인증번호 6자리" required inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength="6" {...bind('code')}
            hint={USE_MOCK ? '체험 모드의 인증번호는 123456이에요.' : '메일로 보낸 번호예요. 10분 안에 적어 주세요.'} />}
          <Field label="비밀번호" type="password" required minLength="8" autoComplete="new-password" {...bind('password')} hint="8자 이상으로 정해 주세요." />
          <Field label="닉네임" required maxLength="20" {...bind('nickname')} hint={`나중에 내 정보에서 바꿀 수 있어요. ${LOCK_HINT}`} />
          <DormSelect value={form.dormId} onChange={(dormId) => setForm({ ...form, dormId })} hint="목록에서 내가 참여할 수 있는 팟부터 보여 드려요." />
          <FloorField value={form.floor} onChange={(floor) => setForm({ ...form, floor })} />
        </>
      )}
      {error && <p className="error" role="alert">{error}</p>}
      <button className="go wide" disabled={busy}>{ready ? '가입하기' : '인증번호 받기'}</button>
      {sent && <button type="button" disabled={busy} onClick={() => { setSent(false); setForm({ ...form, code: '' }) }}>메일 주소 고치거나 다시 받기</button>}
    </form>
  )
}
