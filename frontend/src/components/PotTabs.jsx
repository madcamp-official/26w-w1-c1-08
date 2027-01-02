import { useLayoutEffect, useRef } from 'react'
import { useSearchParams } from 'react-router'
import { REAL_POT } from '../config'

const ICONS = {
  info: 'M12 11v6M12 7.5v.01M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z',
  work: 'M9 6h11M9 12h11M9 18h11M4 6l.8.8L6.5 5M4 12l.8.8L6.5 11M4 18l.8.8L6.5 17',
  pay: 'M3 7h18v11H3zM3 11h18M7 15h3',
  mine: 'M6 8h12l1 12H5zM9 8a3 3 0 0 1 6 0',
  talk: 'M4 5h16v11H10l-5 4v-4H4z',
  item: 'M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8',
  price: 'M4 12V4h8l8 8-8 8zM8.5 8.5v.01',
  recruit: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M3 20v-1a6 6 0 0 1 12 0v1M18 8v6M15 11h6',
}

// 휴대폰에서 팟 상세를 나눠 보는 탭입니다. 모두 그려 두고 CSS로 하나만 보여 주므로 쓰던 글과 읽은 캡처가 그대로 남습니다.
// badge는 할 일이 있다는 표시입니다. PC에서는 탭 없이 모두 한 화면에 보입니다.
function tabsOf(pot, blocked) {
  const { isHost, me, stage } = pot
  const buy = pot.kind === 'BUY'
  const over = ['REFUNDING', 'CANCELED'].includes(stage)
  if (REAL_POT) return realTabs(pot, blocked, buy, over)
  const reported = pot.members.filter((m) => m.paymentStatus === 'REPORTED' || m.shippingStatus === 'REPORTED').length
  const problems = pot.members.filter((m) => m.receipt === 'PROBLEM').length // 총대에게만 보이는 값입니다.
  const mustAnswer = me && !me.left && !isHost && stage === 'SHIPPING' && pot.receiveUntil && !me.receipt
  const mustPay = me && !me.left && !over && (me.paymentStatus === 'UNPAID' || me.shippingStatus === 'UNPAID' || me.splitConsent === 'PENDING')
  return [
    { key: 'info', name: '정보' },
    isHost && !over && { key: 'work', name: '진행', badge: stage === 'DECIDING' ? '!' : stage === 'SHIPPING' && problems },
    isHost && buy && stage !== 'DONE' && { key: 'pay', name: over ? '환불' : '입금', badge: !over && reported },
    !(isHost && pot.buyType === 'DAISO') && (me || (stage === 'RECRUITING' && !blocked)) && { key: 'mine', name: isHost && buy ? '내 몫' : me ? '내 참여' : '참여하기', badge: (mustPay || mustAnswer) && '!' },
    { key: 'talk', name: '대화' },
  ].filter(Boolean)
}

// 진짜 백엔드를 쓸 때의 탭입니다.
function realTabs({ isHost, me, stage, members, receiveUntil }, blocked, buy, over) {
  const mustPay = me && !me.left && !over && (me.status === 'holding' || me.splitConsent === 'PENDING' || me.shippingStatus === 'UNPAID')
  const count = (status) => members.filter((m) => m.status === status).length
  return [
    { key: 'info', name: '정보' },
    isHost && !over && { key: 'work', name: '진행', badge: stage === 'DECIDING' ? '!' : stage === 'SHIPPING' ? members.filter((m) => m.receipt === 'PROBLEM').length : count('requested') },
    isHost && buy && stage !== 'DONE' && { key: 'pay', name: over ? '환불' : '입금', badge: !over && count('paid') + members.filter((m) => m.shippingStatus === 'REPORTED').length },
    !isHost && (me || (stage === 'RECRUITING' && !blocked)) && { key: 'mine', name: me && over && buy ? '환불' : me ? '내 참여' : '참여하기', badge: (mustPay || (me?.status === 'confirmed' && stage === 'SHIPPING' && receiveUntil && !me.receipt)) && '!' },
    { key: 'talk', name: '대화' },
  ].filter(Boolean)
}

// 지금 탭과 탭을 바꾸는 함수. 주소에 남겨 새로고침해도 그대로 보이고, 탭마다 보던 위치를 기억합니다.
export function usePotTab(pot, blocked) {
  const [params, setParams] = useSearchParams()
  const places = useRef({})
  const tabs = pot ? tabsOf(pot, blocked) : []
  const has = (key) => tabs.some((t) => t.key === key)
  const asked = params.get('tab')
  const tab = has(asked) ? asked : asked === 'work' && has('pay') ? 'pay' : 'info' // 취소되면 진행 탭이 없어지므로 환불을 보여 줍니다.
  const shown = useRef(tab)
  useLayoutEffect(() => {
    if (shown.current === tab) return
    shown.current = tab
    window.scrollTo(0, places.current[tab] ?? 0)
  }, [tab])
  const open = (key) => {
    if (key === tab) return window.scrollTo({ top: 0, behavior: 'smooth' })
    places.current[tab] = window.scrollY
    setParams((old) => {
      const next = new URLSearchParams(old)
      if (key === 'info') next.delete('tab')
      else next.set('tab', key)
      return next
    }, { replace: true })
  }
  return { tabs, tab, open }
}

export default function PotTabs({ tabs, tab, open, label = '팟 화면' }) {
  if (tabs.length < 2) return null
  return (
    <nav className="tabbar" aria-label={label} style={{ '--n': tabs.length, '--at': tabs.findIndex(({ key }) => key === tab) }}>
      {tabs.map(({ key, name, badge }) => (
        <button key={key} type="button" aria-current={tab === key ? 'page' : undefined} onClick={() => open(key)}>
          <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ICONS[key]} /></svg>
          {name}
          {badge ? <span className="count">{badge}<span className="hide"> 할 일</span></span> : null}
        </button>
      ))}
    </nav>
  )
}
