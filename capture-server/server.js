// 내 컴퓨터에서 켜는 서버입니다. Vercel에서는 이 파일 대신 api/products/[action].js가 실행됩니다.
import http from 'node:http'
import { Readable } from 'node:stream'
import { handle } from './app.js'

const PORT = Number(process.env.PORT || 3000)

http.createServer(async (req, res) => {
  const hasBody = !['GET', 'HEAD'].includes(req.method)
  const request = new Request(`http://localhost${req.url}`, {
    method: req.method, headers: req.headers, ...(hasBody && { body: Readable.toWeb(req), duplex: 'half' }),
  })
  const response = await handle(request)
  res.writeHead(response.status, { ...Object.fromEntries(response.headers), ...(response.status === 413 && { Connection: 'close' }) })
  res.end(await response.text())
}).listen(PORT, '127.0.0.1', () => {
  console.log(`캡처 서버: http://localhost:${PORT}`)
  if (!process.env.GEMINI_API_KEY) console.log('주의: .env의 GEMINI_API_KEY가 비어 있어요. 키를 넣고 다시 실행해 주세요.')
})
