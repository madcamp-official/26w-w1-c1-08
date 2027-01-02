import { lazy, Suspense } from 'react'
import { Link, Navigate, Route, Routes, useLocation } from 'react-router'
import { REAL_POT, SERVICE_NAME } from './config'
import { AuthProvider, useAuth } from './auth'
import { NotificationProvider, useNotifications } from './notifications'
import { ToastProvider } from './toast'
import { usePageMove } from './motion'
import Home from './pages/Home'
import Login from './pages/Login'
import Signup from './pages/Signup'
import NewPot from './pages/NewPot'
import PotDetail from './pages/PotDetail'
import Me from './pages/Me'
import Settings from './pages/Settings'
import Notifications from './pages/Notifications'

// 진짜 백엔드를 쓰는 빌드에는 가짜 API 코드가 들어가지 않도록 필요할 때만 불러옵니다.
const TrialBar = import.meta.env.VITE_USE_MOCK === 'true' ? lazy(() => import('./mock/TrialBar')) : null

export default function App() {
  const main = usePageMove()
  return (
    <ToastProvider>
      <AuthProvider><NotificationProvider>
        {TrialBar && <Suspense fallback={null}><TrialBar /></Suspense>}
        <Header />
        <main className="wrap" ref={main}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/pots/new" element={<NeedLogin><NewPot /></NeedLogin>} />
            <Route path="/pots/:id" element={REAL_POT ? <NeedLogin><PotDetail /></NeedLogin> : <PotDetail />} />
            <Route path="/me" element={<NeedLogin><Me /></NeedLogin>} />
            {!REAL_POT && <Route path="/notifications" element={<NeedLogin><Notifications /></NeedLogin>} />}
            <Route path="/settings" element={<Settings />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </main>
      </NotificationProvider></AuthProvider>
    </ToastProvider>
  )
}

function Header() {
  const { user } = useAuth()
  const { pathname } = useLocation()
  return (
    <header>
      <div className="wrap top">
        <Link className="logo" to="/" aria-label={SERVICE_NAME}>
          <svg viewBox="0 0 30 30" aria-hidden="true">
            <path d="M5 9h20v19H5z" fill="var(--wall)" stroke="var(--edge)" strokeWidth="2" strokeLinejoin="round" />
            <path d="M3 9 15 2l12 7z" fill="var(--roof)" stroke="var(--edge)" strokeWidth="2" strokeLinejoin="round" />
            {[[9, 13], [17, 13], [17, 20], [9, 20]].map(([x, y], i) => <rect key={i} x={x} y={y} width="4" height="4" rx="1" fill="#ffe08a" style={{ '--i': i }} />)}
          </svg>
          {[...SERVICE_NAME].map((letter, i) => <span key={i} aria-hidden="true" style={{ '--i': i }}>{letter}</span>)}
        </Link>
        <nav className="nav" aria-label="주요 메뉴">
          {user && !REAL_POT && <Bell />}
          {user && <Link className="btn me" to="/me">{user.nickname}</Link>}
          {user === null && <Link className="btn" to={`/login?next=${encodeURIComponent(pathname)}`}>로그인</Link>}
          <Link className="btn icon" to="/settings" aria-label="설정" title="설정">
            <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
            </svg>
          </Link>
          <Link className="btn go" to="/pots/new">팟 만들기</Link>
        </nav>
      </div>
    </header>
  )
}

function Bell() {
  const { unreadCount } = useNotifications()
  return (
    <Link className="btn icon bell" to="/notifications" aria-label={unreadCount ? `알림, 새 알림 ${unreadCount}개` : '알림'}>
      <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M6 9a6 6 0 0 1 12 0c0 6 2 7 2 7H4s2-1 2-7M10 20a2 2 0 0 0 4 0" />
      </svg>
      {unreadCount > 0 && <span className="count" key={unreadCount}>{unreadCount > 99 ? '99+' : unreadCount}</span>}
    </Link>
  )
}

// 로그인이 필요한 화면을 감쌉니다. 로그인하면 보던 화면으로 돌아옵니다.
function NeedLogin({ children }) {
  const { user } = useAuth()
  const { pathname } = useLocation()
  if (user === undefined) return <p className="main">불러오는 중이에요.</p>
  if (user === null) return <Navigate to={`/login?next=${encodeURIComponent(pathname)}`} replace />
  return children
}

function NotFound() {
  return (
    <div className="main stack">
      <h1>없는 페이지예요</h1>
      <p><Link className="btn go" to="/">팟 목록으로</Link></p>
    </div>
  )
}
