import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    // 개발 중에는 /api 요청을 백엔드로 넘깁니다. 백엔드 포트가 다르면 여기를 고칩니다.
    // 권역과 기숙사 목록만 배포된 백엔드(팀 DB)에서 가져옵니다.
    proxy: {
      '/api/dorms': { target: 'https://dorm-pot-backend.vercel.app', changeOrigin: true },
      '/api': 'http://localhost:3000',
    },
  },
})
