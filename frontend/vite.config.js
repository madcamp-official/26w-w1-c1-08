import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const backend = process.env.BACKEND_API || 'https://dorm-pot-backend.vercel.app'

// 배포된 백엔드의 로그인 쿠키는 https 전용(Secure)입니다. 개발 화면은 http라서 개발 중에만 그 표시를 뺍니다.
const dropSecure = (proxy) => proxy.on('proxyRes', (res) => {
  const cookies = res.headers['set-cookie']
  if (cookies) res.headers['set-cookie'] = cookies.map((c) => c.replace(/;\s*Secure/i, ''))
})

// 자동 담기 북마크가 다이소몰에서 불러오는 /daiso-cart.js를 만듭니다. 두 파일을 이어, 창을 바로 띄우게 합니다.
const read = (name) => readFileSync(new URL(`./src/${name}`, import.meta.url), 'utf8').trim()
const daisoCart = () => `(${read('daisoPanel.js')})(${read('daisoScript.js')})\n`
const daisoCartFile = {
  name: 'daiso-cart',
  configureServer: (server) => {
    server.middlewares.use('/daiso-cart.js', (req, res) => res.setHeader('Content-Type', 'text/javascript').end(daisoCart()))
  },
  generateBundle() {
    this.emitFile({ type: 'asset', fileName: 'daiso-cart.js', source: daisoCart() })
  },
}

export default defineConfig({
  plugins: [react(), daisoCartFile],
  server: {
    // 개발 중에 회원과 팟은 배포된 백엔드(팀 DB)로 보내고, 캡처(/api/products)는 내 컴퓨터에서 켠 capture-server로 보냅니다.
    // 백엔드를 내 컴퓨터에서 켰으면 BACKEND_API=http://localhost:포트 로 바꿔 켭니다.
    proxy: {
      '^/api/(auth/|me$|users/|dorms$|banks$|pots)': { target: backend, changeOrigin: true, configure: dropSecure },
      '/api': 'http://localhost:3000',
    },
  },
})
