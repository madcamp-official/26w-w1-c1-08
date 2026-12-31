import { useState } from 'react'
import { useNavigate } from 'react-router'
import { api } from '../api'
import { useAuth } from '../auth'
import { useAction, useLoad } from '../hooks'
import DormSelect from '../components/DormSelect'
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
  const [dormId, setDormId] = useState(String(user.dorm.id))
  const { data: pots, error, reload } = useLoad(() => api.pots({ mine: 'true', open: 'false' }), [user.id])

  const save = (e) => {
    e.preventDefault()
    run(async () => setUser(await api.updateMe({ nickname: nickname.trim(), dormId: Number(dormId) })), '저장했어요.')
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
        <p className="sub">{user.email}</p>
        <Field label="닉네임" required maxLength="20" value={nickname} onChange={(e) => setNickname(e.target.value)} />
        <DormSelect value={dormId} onChange={setDormId} />
        <div className="row l">
          <button className="go" disabled={busy}>저장</button>
          <button type="button" disabled={busy} onClick={logout}>로그아웃</button>
        </div>
      </form>
      {error && <LoadError error={error} retry={reload} />}
      {pots && group('내가 연 팟', pots.filter((p) => p.isHost))}
      {pots && group('참여한 팟', pots.filter((p) => !p.isHost))}
    </div>
  )
}
