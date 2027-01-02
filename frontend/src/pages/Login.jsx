import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { api } from '../api'
import { safeNext, useAuth } from '../auth'
import { REAL_ACCOUNT } from '../config'
import { Field } from '../components/ui'

export default function Login() {
  const { setUser } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      setUser(await api.login(email.trim(), password))
      navigate(safeNext(params.get('next')), { replace: true })
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }
  return (
    <form className="main narrow" onSubmit={submit}>
      <h1>로그인</h1>
      <Field label="학교 메일" type="email" required placeholder="아이디@kaist.ac.kr" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)}
        hint={REAL_ACCOUNT ? undefined : '체험 모드에서 만든 계정은 이 브라우저에만 저장돼요.'} />
      <Field label="비밀번호" type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
      {error && <p className="error" role="alert">{error}</p>}
      <button className="go wide" disabled={busy}>로그인</button>
      <p>처음이신가요? <Link to={`/signup?${params}`}>가입하기</Link></p>
      <p className="sub">비밀번호를 잊었다면 가입하기에서 메일 인증만 해도 로그인돼요.</p>
    </form>
  )
}
