import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { api } from '../api'
import { useAuth } from '../auth'
import { KINDS, PAGE_SIZE } from '../config'
import { useLoad } from '../hooks'
import Hero from '../components/Hero'
import PotCard from '../components/PotCard'
import { LoadError } from '../components/ui'

export default function Home() {
  const { user } = useAuth()
  const [params, setParams] = useSearchParams() // 탭과 검색어를 주소에 남겨, 뒤로 가도 그대로 보이게 합니다.
  const asked = params.get('tab') ?? 'ALL'
  const tab = asked === 'MINE' && !user ? 'ALL' : asked
  const q = params.get('q') ?? ''
  const all = params.get('all') === '1'
  const [pages, setPages] = useState(1)
  const [typed, setTyped] = useState(q)

  const set = (name, value) => {
    setPages(1)
    setParams((old) => {
      const next = new URLSearchParams(old)
      if (value) next.set(name, value)
      else next.delete(name)
      return next
    }, { replace: true })
  }
  // 글자를 칠 때마다 요청하지 않도록 0.3초 기다립니다.
  useEffect(() => {
    if (typed === q) return
    const timer = setTimeout(() => set('q', typed), 300)
    return () => clearTimeout(timer)
  }, [typed, q])

  const mine = tab === 'MINE'
  const { data: pots, error, reload } = useLoad(async () => {
    const query = { q, open: String(!all && !mine), ...(mine ? { mine: 'true' } : tab !== 'ALL' && { kind: tab }) }
    const lists = await Promise.all(Array.from({ length: pages }, (_, i) => api.pots({ ...query, page: i + 1 })))
    return lists.flat()
  }, [tab, q, all, pages, user?.id], 15000)

  const tabs = { ALL: '전체', ...KINDS, ...(user && { MINE: '내 팟' }) }
  return (
    <>
      <Hero />
      <nav className="tabs" aria-label="팟 종류">
        {Object.entries(tabs).map(([key, name]) => (
          <button key={key} type="button" aria-pressed={tab === key} onClick={() => set('tab', key === 'ALL' ? '' : key)}>{name}</button>
        ))}
      </nav>
      <div className="tools">
        <input type="search" placeholder="팟 검색" aria-label="팟 검색" value={typed} onChange={(e) => setTyped(e.target.value)} />
        {!mine && <label><input type="checkbox" checked={!all} onChange={(e) => set('all', e.target.checked ? '' : '1')} />모집 중만</label>}
      </div>
      {error && <LoadError error={error} retry={reload} />}
      {!pots && !error && <p>불러오는 중이에요.</p>}
      {pots?.length === 0 && (
        <div className="box soft">
          <h3>{q ? '찾는 팟이 없어요' : '아직 열린 팟이 없어요'}</h3>
          <p>먼저 총대를 메고 팟을 열어 보세요.</p>
          <p><Link className="btn go" to="/pots/new">팟 만들기</Link></p>
        </div>
      )}
      <div className="grid">{pots?.map((pot) => <PotCard key={pot.id} pot={pot} />)}</div>
      <p className="more">{pots?.length === pages * PAGE_SIZE && <button type="button" onClick={() => setPages(pages + 1)}>더 보기</button>}</p>
    </>
  )
}
