import { createRoot } from 'react-dom/client'
import { BrowserRouter, MemoryRouter } from 'react-router'
import App from './App'
import './styles.css'

// 주소창을 쓸 수 없는 미리보기에서만 MemoryRouter를 씁니다.
const Router = import.meta.env.VITE_PREVIEW === 'true' ? MemoryRouter : BrowserRouter

createRoot(document.getElementById('root')).render(
  <Router>
    <App />
  </Router>,
)
