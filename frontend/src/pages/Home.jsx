import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useNavigationType } from 'react-router'
import { api } from '../api'
import { useAuth } from '../auth'
import { AREAS, KINDS, PAGE_SIZE, REAL_POT, SORTS, STATUSES } from '../config'
import { useLoad, useWide } from '../hooks'
import { lastList, rememberList, useLastList } from '../lastList'
import { useGlide } from '../motion'
import Hero from '../components/Hero'
import PotCard from '../components/PotCard'
import { LoadError } from '../components/ui'

export default function Home() {
  const { user } = useAuth()
  return REAL_POT && user === null ? <Guest /> : <PotList user={user} />
}

// 진짜 백엔드는 로그인한 사람에게만 팟을 보여 줍니다.
function Guest() {
  return (
    <>
      <Hero />
      <div className="box soft stack">
        <h2>로그인하면 팟이 보여요</h2>
        <p>내 기숙사와 권역에서 열린 팟을 모아서 보여 줘요. 학교 메일로 가입할 수 있어요.</p>
        <p className="row l"><Link className="btn go" to="/login">로그인</Link><Link className="btn" to="/signup">가입하기</Link></p>
      </div>
    </>
  )
}

function PotList({ user }) {
  const navigate = useNavigate()
  const { search: address } = useLocation() // 탭, 필터, 검색어를 주소에 남깁니다. 주소에 없으면 마지막으로 보던 목록을 이어서 보여 줍니다.
  const last = useLastList()
  const params = new URLSearchParams(address || last)
  const moved = useNavigationType()
  useEffect(() => { // 뒤로 가거나 주소로 들어온 경우만 기억합니다. 아래 setAll은 직접 기억하므로, 여기서 늦게 덮어쓰면 안 됩니다.
    if (address && moved !== 'REPLACE') rememberList(address)
  }, [address, moved])
  const asked = params.get('tab') ?? 'ALL'
  const tab = asked === 'MINE' && !user ? 'ALL' : asked
  const q = params.get('q') ?? ''
  const mine = tab === 'MINE'
  const usual = mine ? 'ALL' : 'RECRUITING' // 내 팟은 끝난 것도 함께, 나머지는 모집 중만 먼저 보여 줍니다.
  const usualArea = user && !mine && !REAL_POT ? (user.dorm ? 'dorm' : 'zone') : 'all' // 로그인하면 내가 참여할 수 있는 팟을 먼저 보여 줍니다. 자취생은 기숙사가 없어 권역으로 봅니다. 진짜 백엔드는 참여할 수 있는 팟만 주므로 전체로 봅니다.
  const canPick = (key) => key === 'all' || Boolean(key === 'dorm' ? user?.dorm : user)
  const area = AREAS[params.get('area')] && canPick(params.get('area')) ? params.get('area') : usualArea
  const status = STATUSES[params.get('status')] ? params.get('status') : usual
  const sort = SORTS[params.get('sort')] ? params.get('sort') : 'LATEST'
  const [pages, setPages] = useState(1)
  const [typed, setTyped] = useState(q)

  const setAll = (values) => {
    setPages(1)
    const next = new URLSearchParams(lastList())
    for (const [name, value] of Object.entries(values)) {
      if (value) next.set(name, value)
      else next.delete(name)
    }
    const search = next.size ? `?${next}` : ''
    rememberList(search)
    navigate({ pathname: '/', search }, { replace: true })
  }
  const set = (name, value) => setAll({ [name]: value })
  const sent = useRef(q) // 마지막으로 주소에 적은 검색어
  const search = (value) => {
    sent.current = value
    set('q', value)
  }
  useEffect(() => { // 뒤로 가서 주소가 바뀌면 입력칸도 맞춥니다.
    if (q === sent.current) return
    sent.current = q
    setTyped(q)
  }, [q])
  // 글자를 칠 때마다 요청하지 않도록 0.3초 기다립니다.
  useEffect(() => {
    if (typed === q) return
    const timer = setTimeout(() => search(typed), 300)
    return () => clearTimeout(timer)
  }, [typed, q])

  const { data: pots, error, reload } = useLoad(async () => {
    if (user === undefined) return undefined // 누구인지 알아야 기본 지역이 정해집니다.
    const query = { q, status, sort, ...(REAL_POT && area !== 'all' && { scope: area }), ...(area === 'zone' && { zoneId: user.zone.id }), ...(area === 'dorm' && { dormId: user.dorm.id }), ...(mine ? { mine: 'true' } : tab !== 'ALL' && { kind: tab }) }
    const lists = await Promise.all(Array.from({ length: pages }, (_, i) => api.pots({ ...query, page: i + 1 })))
    return lists.flat()
  }, [tab, q, area, status, sort, pages, user === undefined, user?.id, user?.zone.id, user?.dorm?.id], 15000) // 누구인지 확인이 끝나면 로그인하지 않았어도 다시 불러옵니다.

  const wide = useWide()
  const row = useRef(null)
  useEffect(() => { // 고른 탭이 화면 밖에 있으면 보이는 곳으로 옮깁니다.
    const nav = row.current
    const on = nav?.querySelector('[aria-pressed=true]')
    if (on) nav.scrollTo({ left: on.offsetLeft - nav.offsetLeft - (nav.clientWidth - on.offsetWidth) / 2, behavior: 'smooth' })
  }, [tab, user?.id, wide])

  const grid = useGlide(pots?.map((pot) => pot.id).join())

  const narrowed = area !== 'all' || status !== 'ALL' || tab !== 'ALL' // 검색어 말고도 걸러 낸 것이 있는지
  const filtered = area !== usualArea || status !== usual || sort !== 'LATEST'
  const own = user && { MINE: '내 팟' }
  const tabs = wide ? { ALL: '전체', ...KINDS, ...own } : { ALL: '전체', ...own, ...KINDS } // 휴대폰에서는 탭을 옆으로 밀어 보므로 '내 팟'을 앞에 둡니다.
  return (
    <>
      <Hero />
      <form className="search" role="search" onSubmit={(e) => { e.preventDefault(); search(typed) }}>
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m16.5 16.5 4.5 4.5" /></svg>
        <input type="search" placeholder="제목, 장소, 총대 이름으로 찾기" aria-label="팟 검색" enterKeyHint="search" maxLength="50" value={typed} onChange={(e) => setTyped(e.target.value)} />
      </form>
      <div className="filters">
        <nav className="tabs" aria-label="팟 종류" ref={row}>
          {Object.entries(tabs).map(([key, name]) => (
            <button key={key} type="button" aria-pressed={tab === key} onClick={() => set('tab', key === 'ALL' ? '' : key)}>{name}</button>
          ))}
        </nav>
        <div className="tools">
          <select aria-label="지역" value={area} onChange={(e) => set('area', e.target.value === usualArea ? '' : e.target.value)}>
            {Object.entries(AREAS).map(([key, name]) => <option key={key} value={key} disabled={!canPick(key)}>{name}</option>)}
          </select>
          <select aria-label="팟 상태" value={status} onChange={(e) => set('status', e.target.value === usual ? '' : e.target.value)}>
            {Object.entries(STATUSES).map(([key, { name }]) => <option key={key} value={key}>{name}</option>)}
          </select>
          <select aria-label="정렬" value={sort} onChange={(e) => set('sort', e.target.value === 'LATEST' ? '' : e.target.value)}>
            {Object.entries(SORTS).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
          </select>
          {filtered && <button type="button" className="reset" aria-label="필터 초기화" onClick={() => setAll({ area: '', status: '', sort: '' })}><span>필터 초기화</span><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 4v5h5M4.6 9A8 8 0 1 1 4 13" /></svg></button>}
        </div>
      </div>
      {q.trim() && pots && (
        <div className="found">
          <p role="status"><b>‘{q.trim()}’</b> 검색 결과 {pots.length}개{pots.length === pages * PAGE_SIZE && ' 이상'}</p>
          {narrowed && <button type="button" onClick={() => setAll({ tab: '', area: user ? 'all' : '', status: 'ALL' })}>모든 팟에서 찾기</button>}
        </div>
      )}
      {error && <LoadError error={error} retry={reload} />}
      {!pots && !error && <p>불러오는 중이에요.</p>}
      {pots?.length === 0 && (
        <div className="box soft">
          <h3>{q || status !== usual ? '찾는 팟이 없어요' : '아직 열린 팟이 없어요'}</h3>
          {area !== 'all' && !q.trim() && <p>지금은 {AREAS[area]} 팟만 보여요. <button type="button" onClick={() => set('area', usualArea === 'all' ? '' : 'all')}>전체 보기</button></p>}
          <p>먼저 총대를 메고 팟을 열어 보세요.</p>
          <p><Link className="btn go" to="/pots/new">팟 만들기</Link></p>
        </div>
      )}
      <div className="grid" ref={grid}>{pots?.map((pot, i) => <PotCard key={pot.id} pot={pot} index={i} />)}</div>
      <p className="more">{pots?.length === pages * PAGE_SIZE && <button type="button" onClick={() => setPages(pages + 1)}>더 보기</button>}</p>
    </>
  )
}
