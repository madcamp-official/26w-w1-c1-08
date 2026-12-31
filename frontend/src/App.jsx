import { lazy, Suspense, useEffect } from 'react'
import { Link, Navigate, Route, Routes, useLocation } from 'react-router'
import { SERVICE_NAME } from './config'
import { AuthProvider, useAuth } from './auth'
import { ToastProvider } from './toast'
import Home from './pages/Home'
import Login from './pages/Login'
import Signup from './pages/Signup'
import NewPot from './pages/NewPot'
import PotDetail from './pages/PotDetail'
import Me from './pages/Me'

// 진짜 백엔드를 쓰는 빌드에는 가짜 API 코드가 들어가지 않도록 필요할 때만 불러옵니다.
const TrialBar = import.meta.env.VITE_USE_MOCK === 'true' ? lazy(() => import('./mock/TrialBar')) : null

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        {TrialBar && <Suspense fallback={null}><TrialBar /></Suspense>}
        <Header />
        <main className="wrap">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/pots/new" element={<NeedLogin><NewPot /></NeedLogin>} />
            <Route path="/pots/:id" element={<PotDetail />} />
            <Route path="/me" element={<NeedLogin><Me /></NeedLogin>} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </main>
      </AuthProvider>
    </ToastProvider>
  )
}

function Header() {
  const { user } = useAuth()
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  return (
    <header>
      <div className="wrap top">
        <Link className="logo" to="/">{SERVICE_NAME}</Link>
        <nav className="nav" aria-label="주요 메뉴">
          {user && <Link className="btn" to="/me">{user.nickname}</Link>}
          {user === null && <Link className="btn" to={`/login?next=${encodeURIComponent(pathname)}`}>로그인</Link>}
          <Link className="btn go" to="/pots/new">팟 만들기</Link>
        </nav>
      </div>
    </header>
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
