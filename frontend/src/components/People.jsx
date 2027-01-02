import { useState } from 'react'
import { Link } from 'react-router'
import { api } from '../api'
import { useAuth } from '../auth'
import { useLoad } from '../hooks'
import { Person } from './ui'

// 팟 사람들입니다. 이름을 누르면 바로 아래에 그 사람의 정보가 스르륵 펼쳐지고, 다시 누르면 접힙니다.
export default function People({ pot }) {
  const { user } = useAuth()
  const [picked, setPicked] = useState(null)
  const [last, setLast] = useState(null) // 접히는 동안에도 내용이 보이게 마지막에 고른 사람을 기억합니다.
  const people = [pot.host, ...pot.members.filter((m) => !m.status || m.status === 'confirmed').map((m) => m.user).filter((u) => u.id !== pot.host.id)]
  const shown = people.find((p) => p.id === last)
  const open = Boolean(shown) && picked === last
  const pick = (id) => {
    setPicked(picked === id ? null : id)
    setLast(id)
  }
  // 다 펼쳐졌을 때 화면 밖에 있으면 보이는 곳까지만 살짝 내립니다.
  const show = (e) => { if (open && e.target === e.currentTarget) e.currentTarget.scrollIntoView({ block: 'nearest', behavior: 'smooth' }) }
  return (
    <div>
      <div className="people" role="group" aria-label="팟 사람들">
        {people.map((p) => (
          <button key={p.id} type="button" aria-expanded={open && p.id === last} onClick={() => pick(p.id)}>
            <Person name={p.nickname} />{p.id === pot.host.id && <span className="tag">총대</span>}
          </button>
        ))}
      </div>
      <div className="drawer" data-open={open} inert={!open} onTransitionEnd={show}>
        <div>{shown && <PersonCard key={`${shown.id}-${user?.id}`} pot={pot} person={shown} user={user} />}</div>
      </div>
    </div>
  )
}

// 팟에 참여하지 않았어도 볼 수 있지만, 로그인은 해야 합니다.
function PersonCard({ pot, person, user }) {
  const mine = person.id === user?.id
  const { data, error } = useLoad(() => (user ? api.person(person.id) : Promise.resolve(null)), [pot.id, person.id])
  return (
    <section className="person" aria-label={`${person.nickname} 님의 정보`}>
      <Building floor={data?.floor} />
      <div className="stack tight" role="status">
        <h3>{person.nickname}{mine && ' (나)'}</h3>
        {data && (
          <>
            <p>{data.zoneName} · {data.dormName ?? '자취'}</p>
            {data.dormName && <p>{data.floor ? <b className="big">{data.floor}층</b> : <small>아직 층을 적지 않았어요.</small>}</p>}
            {mine && <Link to="/me">내 정보 고치기</Link>}
          </>
        )}
        {user === null && <p className="sub"><Link to={`/login?next=${encodeURIComponent(`/pots/${pot.id}`)}`}>로그인</Link>하면 권역, 기숙사, 층을 볼 수 있어요.</p>}
        {error && <p className="sub">{error.message}</p>}
      </div>
    </section>
  )
}

// 그 사람이 사는 층의 창문에 불이 켜지는 작은 기숙사입니다. 5층보다 높으면 그 층이 맨 위에 오게 그립니다.
function Building({ floor }) {
  const top = Math.max(5, floor ?? 0)
  return (
    <svg viewBox="0 0 112 104" aria-hidden="true">
      <rect x="18" y="8" width="88" height="96" rx="4" fill="var(--wall)" />
      <rect x="13" y="4" width="98" height="8" rx="3" fill="var(--roof)" />
      {Array.from({ length: 5 }, (_, row) => {
        const y = 17 + row * 17
        const home = top - row === floor
        return (
          <g key={row}>
            <text x="14" y={y + 10} textAnchor="end" fontSize="9" fontWeight={home ? 800 : 400} fill={home ? 'var(--ink)' : 'var(--sub)'}>{top - row}</text>
            {[26, 46, 66, 86].map((x) => <rect key={x} x={x} y={y} width="13" height="12" rx="2" fill="var(--dark-window)" />)}
            {home && (
              <g className="lit">
                <rect x="46" y={y} width="13" height="12" rx="2" fill="#ffe08a" />
                <circle cx="52.5" cy={y + 6} r="2.6" fill="var(--deep)" />
                <path d={`M48 ${y + 12}a4.5 4 0 0 1 9 0z`} fill="var(--deep)" />
              </g>
            )}
          </g>
        )
      })}
    </svg>
  )
}
