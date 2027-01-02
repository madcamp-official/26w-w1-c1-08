import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const backend = process.env.BACKEND_API || 'https://dorm-pot-backend.vercel.app'

// 배포된 백엔드의 로그인 쿠키는 https 전용(Secure)입니다. 개발 화면은 http라서 개발 중에만 그 표시를 뺍니다.
const dropSecure = (proxy) => proxy.on('proxyRes', (res) => {
  const cookies = res.headers['set-cookie']
  if (cookies) res.headers['set-cookie'] = cookies.map((c) => c.replace(/;\s*Secure/i, ''))
})

export default defineConfig({
  plugins: [react()],
  server: {
    // 개발 중에 회원과 팟은 배포된 백엔드(팀 DB)로 보내고, 캡처(/api/products)는 내 컴퓨터에서 켠 capture-server로 보냅니다.
    // 백엔드를 내 컴퓨터에서 켰으면 BACKEND_API=http://localhost:포트 로 바꿔 켭니다.
    proxy: {
      '^/api/(auth/|me$|users/|dorms$|banks$|pots)': { target: backend, changeOrigin: true, configure: dropSecure },
      '/api': 'http://localhost:3000',
    },
  },
})
