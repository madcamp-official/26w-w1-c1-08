// 캡처와 상품 링크를 읽는 작은 서버입니다. 백엔드가 정해지면 readCart.js, readLink.js, findProduct.js를 옮겨 쓰면 됩니다.
import http from 'node:http'
import { MODEL, explain, readCart } from './readCart.js'
import { findProduct } from './findProduct.js'
import { readLink } from './readLink.js'

const PORT = Number(process.env.PORT || 3000)
const DAILY_LIMIT = Number(process.env.CAPTURE_DAILY_LIMIT || 50) // 하루에 AI를 부르는 최대 횟수
const MAX_BODY = 15 * 1024 * 1024
const MAX_IMAGES = 8
const TYPES = ['image/jpeg', 'image/png', 'image/webp']

let day = ''
let used = 0

class Fail extends Error {
  constructor(status, code, message) {
    super(message)
    Object.assign(this, { status, code })
  }
}

async function readBody(req) {
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > MAX_BODY) throw new Fail(413, 'TOO_LARGE', '사진이 너무 커요. 나눠서 올려 주세요.')
    chunks.push(chunk)
  }
  try {
    return JSON.parse(Buffer.concat(chunks))
  } catch {
    throw new Fail(400, 'INVALID_INPUT', '보낸 내용을 읽지 못했어요.')
  }
}

async function capture(req) {
  const { images } = (await readBody(req)) ?? {}
  const valid = Array.isArray(images) && images.length >= 1 && images.length <= MAX_IMAGES &&
    images.every((i) => TYPES.includes(i?.type) && typeof i.data === 'string' && /^[A-Za-z0-9+/]+={0,2}$/.test(i.data))
  if (!valid) throw new Fail(400, 'INVALID_INPUT', '장바구니 캡처를 올려 주세요.')

  const today = new Date().toDateString()
  if (day !== today) { day = today; used = 0 }
  if (used >= DAILY_LIMIT) throw new Fail(429, 'LIMIT', '오늘은 캡처를 더 읽을 수 없어요. 상품 링크로 담아 주세요.')
  used++

  const start = Date.now()
  const seconds = () => `${((Date.now() - start) / 1000).toFixed(1)}초`
  const size = Math.round(images.reduce((sum, i) => sum + i.data.length * 0.75, 0) / 1024)
  console.log(`캡처 읽기 시작: 사진 ${images.length}조각, ${size}KB, ${MODEL}`)
  try {
    const items = await readCart(images) // 사진은 저장하지 않습니다.
    console.log(`캡처 읽기 완료: 상품 ${items.length}개, ${seconds()}`)
    return { items }
  } catch (e) {
    console.error(`캡처 읽기 실패 (${seconds()}): ${e.name}: ${e.message}`)
    const { status, message } = explain(e)
    throw new Fail(status, 'CAPTURE_FAILED', message)
  }
}

async function link(req) {
  const { pdNo } = (await readBody(req)) ?? {}
  if (!/^\d{1,20}$/.test(pdNo)) throw new Fail(400, 'INVALID_INPUT', '다이소몰 상품 링크나 상품 번호를 넣어 주세요.')
  try {
    return await readLink(pdNo)
  } catch (e) {
    console.error('링크 읽기 실패:', e.message)
    throw new Fail(502, 'PRODUCT_FETCH_FAILED', '상품 정보를 읽지 못했어요. 이름과 가격을 직접 적어 주세요.')
  }
}

// 캡처로 읽은 상품의 번호를 찾습니다. 찾지 못하면 product가 null입니다.
async function match(req) {
  const { name, price } = (await readBody(req)) ?? {}
  if (typeof name !== 'string' || !name.trim() || name.length > 200 || !Number.isInteger(price)) throw new Fail(400, 'INVALID_INPUT', '상품 이름과 가격을 보내 주세요.')
  const product = await findProduct(name.trim(), price).catch((e) => {
    console.error('상품 번호 찾기 실패:', e.message)
    return null
  })
  return { product }
}

const routes = { '/api/products/capture': capture, '/api/products/read-link': link, '/api/products/match': match }

http.createServer(async (req, res) => {
  let status = 200
  let body
  try {
    const run = req.method === 'POST' && Object.hasOwn(routes, req.url) && routes[req.url]
    if (!run) throw new Fail(404, 'NOT_FOUND', '없는 주소예요.')
    if (!req.headers['content-type']?.startsWith('application/json')) throw new Fail(415, 'INVALID_INPUT', 'JSON으로 보내 주세요.')
    body = await run(req)
  } catch (e) {
    status = e.status ?? 500
    body = { error: { code: e.code ?? 'UNKNOWN', message: e instanceof Fail ? e.message : '문제가 생겼어요.' } }
  }
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', ...(status === 413 && { Connection: 'close' }) })
  res.end(JSON.stringify(body))
}).listen(PORT, '127.0.0.1', () => {
  console.log(`캡처 서버: http://localhost:${PORT}`)
  if (!process.env.GEMINI_API_KEY) console.log('주의: .env의 GEMINI_API_KEY가 비어 있어요. 키를 넣고 다시 실행해 주세요.')
})
