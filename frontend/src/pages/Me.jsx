import { useState } from 'react'
import { useNavigate } from 'react-router'
import { api } from '../api'
import { useAuth } from '../auth'
import { MAX_NICKNAME, PROFILE_LOCK_DAYS } from '../config'
import { dateOnly } from '../format'
import { useAction, useLoad } from '../hooks'
import HomeFields, { homeBody, homeOf, LOCK_HINT, samePlace } from '../components/HomeFields'
import PotCard from '../components/PotCard'
import { Field, LoadError } from '../components/ui'

export default function Me() {
  const { user } = useAuth()
  return <Profile key={user.id} user={user} />
}

function Profile({ user }) {
  const { setUser } = useAuth()
  const navigate = useNavigate()
  const { busy, run } = useAction()
  const [nickname, setNickname] = useState(user.nickname)
  const saved = homeOf(user)
  const [home, setHome] = useState(saved)
  const [armed, setArmed] = useState(false) // 30일 동안 못 바꾸는 값을 고쳤을 때 한 번 더 확인합니다.
  const { data: pots, error, reload } = useLoad(() => api.pots({ mine: 'true', status: 'ALL' }), [user.id])

  const changes = [nickname.trim() !== user.nickname && '닉네임', !samePlace(home, saved) && '사는 곳'].filter(Boolean)
  const lockHint = (until) => (until ? `${dateOnly(until)}부터 다시 바꿀 수 있어요.` : LOCK_HINT)
  const save = async (e) => {
    e.preventDefault()
    if (changes.length && !armed) return setArmed(true)
    setArmed(false)
    await run(async () => setUser(await api.updateMe({ nickname: nickname.trim(), ...homeBody(home) })), '저장했어요.')
  }
  const logout = () => run(async () => {
    await api.logout()
    navigate('/')
    setUser(null)
  })
  const group = (title, list) => (
    <section className="stack">
      <h2>{title}</h2>
      {list.length ? <div className="grid">{list.map((pot) => <PotCard key={pot.id} pot={pot} />)}</div> : <p className="sub">아직 없어요.</p>}
    </section>
  )
  return (
    <div className="main stack">
      <h1>내 정보</h1>
      <form className="box" onSubmit={save}>
        <p className="sub">{user.school} · {user.email}</p>
        <Field label="닉네임" required maxLength={MAX_NICKNAME} disabled={Boolean(user.nicknameLockedUntil)} hint={lockHint(user.nicknameLockedUntil)}
          value={nickname} onChange={(e) => { setNickname(e.target.value); setArmed(false) }} />
        <HomeFields school={user.school} saved={saved} value={home} onChange={(next) => { setHome(next); setArmed(false) }} disabled={Boolean(user.dormLockedUntil)} hint={lockHint(user.dormLockedUntil)} />
        {armed && <p className="say" role="status"><b>{changes.join('과 ')}</b>을 바꾸면 {PROFILE_LOCK_DAYS}일 동안 다시 바꿀 수 없어요. 맞으면 한 번 더 눌러 주세요.</p>}
        <div className="row l">
          <button className="go" disabled={busy}>{armed ? '바꾸기' : '저장'}</button>
          <button type="button" disabled={busy} onClick={logout}>로그아웃</button>
        </div>
      </form>
      {error && <LoadError error={error} retry={reload} />}
      {pots && group('내가 연 팟', pots.filter((p) => p.isHost))}
      {pots && group('참여한 팟', pots.filter((p) => !p.isHost))}
    </div>
  )
}
