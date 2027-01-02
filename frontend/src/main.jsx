import { createRoot } from 'react-dom/client'
import { BrowserRouter, MemoryRouter } from 'react-router'
import App from './App'
import { applyTheme, savedTheme } from './theme'
import './styles.css'
import './motion.css'

applyTheme(savedTheme()) // 화면을 그리기 전에 색부터 정해 깜빡이지 않게 합니다.

// 주소창을 쓸 수 없는 미리보기에서만 MemoryRouter를 씁니다.
const Router = import.meta.env.VITE_PREVIEW === 'true' ? MemoryRouter : BrowserRouter

createRoot(document.getElementById('root')).render(
  <Router>
    <App />
  </Router>,
)
