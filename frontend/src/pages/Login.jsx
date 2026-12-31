import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { api } from '../api'
import { safeNext, useAuth } from '../auth'
import { USE_MOCK } from '../config'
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
      <Field label="학교 메일" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)}
        hint={USE_MOCK ? '체험용 메일은 haneul@example.ac.kr이고, 비밀번호는 아무거나 적으면 돼요.' : undefined} />
      <Field label="비밀번호" type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
      {error && <p className="error" role="alert">{error}</p>}
      <button className="go wide" disabled={busy}>로그인</button>
      <p>처음이신가요? <Link to={`/signup?${params}`}>가입하기</Link></p>
    </form>
  )
}
