import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { api } from '../api'
import { safeNext, useAuth } from '../auth'
import { MAX_NICKNAME, REAL_ACCOUNT } from '../config'
import { SCHOOL_MAIL_HINT, schoolOf } from '../dorms'
import HomeFields, { homeBody, homeOf, LOCK_HINT } from '../components/HomeFields'
import { Field } from '../components/ui'
import { useToast } from '../toast'

// 메일 인증을 마친 뒤 새로고침해도 이어서 가입할 수 있게 메일 주소만 이 탭에 적어 둡니다. 본인 확인은 로그인 쿠키로 합니다.
const KEY = 'signup-email'
const STEPS = { mail: '학교 메일', code: '인증번호', info: '내 정보' }

// 가입은 메일 적기, 인증번호 확인, 나머지 정보 적기의 세 단계입니다.
export default function Signup() {
  const { setUser } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [step, setStep] = useState(() => (sessionStorage.getItem(KEY) ? 'info' : 'mail'))
  const [email, setEmail] = useState(() => sessionStorage.getItem(KEY) ?? '')
  const [code, setCode] = useState('')
  const [password, setPassword] = useState('')
  const [nickname, setNickname] = useState('')
  const [home, setHome] = useState(() => homeOf(null))
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const go = (next) => {
    setStep(next)
    setCode('')
    setError('')
    if (next === 'info') sessionStorage.setItem(KEY, email.trim())
    else sessionStorage.removeItem(KEY)
  }
  const enter = (user) => {
    sessionStorage.removeItem(KEY)
    setUser(user)
    navigate(safeNext(params.get('next')), { replace: true })
  }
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
    if (!schoolOf(email)) throw new Error(SCHOOL_MAIL_HINT)
    api.loadDorms().catch(() => {}) // 마지막 단계에서 기다리지 않게 미리 읽습니다.
    await api.sendCode(email.trim())
    go('code')
    toast('인증번호를 보냈어요.')
  })
  const verify = () => run(async () => {
    await api.verifyCode(email.trim(), code.trim())
    // 이미 가입한 메일이면 인증만으로 로그인이 끝납니다. 403은 아직 가입하지 않았다는 뜻입니다.
    const joined = await api.me().catch((e) => { if (e.status !== 403 && e.status !== 401) throw e })
    if (!joined) return go('info')
    enter(joined)
    toast('이미 가입한 메일이라 바로 로그인했어요.')
  })
  const signup = () => run(async () => {
    try {
      enter(await api.signup({ password, nickname: nickname.trim(), ...homeBody(home) }))
    } catch (e) {
      if (e.status === 403) go('mail') // 인증한 지 오래됐으면 메일부터 다시 합니다.
      throw e
    }
  })

  const submit = { mail: sendCode, code: verify, info: signup }[step]
  return (
    <form className="main narrow" onSubmit={(e) => { e.preventDefault(); submit() }}>
      <h1>가입하기</h1>
      <ol className="signup-steps">
        {Object.entries(STEPS).map(([key, name]) => <li key={key} aria-current={key === step ? 'step' : undefined}>{name}</li>)}
      </ol>
      <Field label="학교 메일" type="email" required autoComplete="email" maxLength="120" readOnly={step !== 'mail'} value={email} onChange={(e) => setEmail(e.target.value)}
        placeholder="아이디@kaist.ac.kr" hint={step === 'mail' ? SCHOOL_MAIL_HINT : undefined} />
      {step === 'code' && (
        <Field key="code" label="인증번호" required autoFocus inputMode="numeric" autoComplete="one-time-code" pattern="\s*[0-9]{6,10}\s*" maxLength="12" value={code} onChange={(e) => setCode(e.target.value)}
          hint={REAL_ACCOUNT ? '메일로 온 숫자를 적어 주세요. 안 보이면 스팸함도 확인해 주세요.' : '체험 모드의 인증번호는 123456이에요.'} />
      )}
      {step === 'info' && (
        <>
          <Field label="비밀번호" type="password" required autoFocus minLength="8" maxLength="72" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} hint="8자 이상으로 정해 주세요." />
          <Field label="닉네임" required maxLength={MAX_NICKNAME} value={nickname} onChange={(e) => setNickname(e.target.value)} hint={`나중에 내 정보에서 바꿀 수 있어요. ${LOCK_HINT}`} />
          <HomeFields school={schoolOf(email)} value={home} onChange={setHome} />
        </>
      )}
      {error && <p className="error" role="alert">{error}</p>}
      <button className="go wide" disabled={busy}>{{ mail: '인증번호 받기', code: '확인', info: '가입하기' }[step]}</button>
      {step === 'code' && <button type="button" disabled={busy} onClick={sendCode}>인증번호 다시 받기</button>}
      {step !== 'mail' && <button type="button" disabled={busy} onClick={() => go('mail')}>다른 메일로 가입하기</button>}
      {step === 'mail' && <p>이미 가입하셨나요? <Link to={`/login?${params}`}>로그인</Link></p>}
    </form>
  )
}
