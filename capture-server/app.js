// 요청을 받아 답을 만드는 곳입니다. 내 컴퓨터(server.js)와 Vercel(api/products/[action].js)이 함께 씁니다.
import { MODEL, explain } from './askAI.js'
import { readCart } from './readCart.js'
import { readPage } from './readPage.js'
import { findProduct } from './findProduct.js'
import { readLink } from './readLink.js'
import { checkStock } from './checkStock.js'
import { trackParcel } from './trackParcel.js'

const DAILY_LIMIT = Number(process.env.CAPTURE_DAILY_LIMIT || 50) // 하루에 AI를 부르는 최대 횟수. Vercel에서는 서버가 여러 개 뜰 수 있어 어림값입니다.
const MAX_BODY = 4.5 * 1024 * 1024 // Vercel이 한 번에 받는 최대 크기
const MAX_IMAGES = 8
const MAX_STOCK = 100 // 한 번에 재고를 확인하는 상품 수
const TYPES = ['image/jpeg', 'image/png', 'image/webp']

let day = ''
let used = 0

class Fail extends Error {
  constructor(status, code, message) {
    super(message)
    Object.assign(this, { status, code })
  }
}

// 캡처를 확인하고 AI로 읽습니다. 사진은 저장하지 않습니다.
async function read(images, reader) {
  const valid = Array.isArray(images) && images.length >= 1 && images.length <= MAX_IMAGES &&
    images.every((i) => TYPES.includes(i?.type) && typeof i.data === 'string' && /^[A-Za-z0-9+/]+={0,2}$/.test(i.data))
  if (!valid) throw new Fail(400, 'INVALID_INPUT', '캡처를 올려 주세요.')

  const today = new Date().toDateString()
  if (day !== today) { day = today; used = 0 }
  if (used >= DAILY_LIMIT) throw new Fail(429, 'LIMIT', '오늘은 캡처를 더 읽을 수 없어요. 상품 링크로 담아 주세요.')
  used++

  const start = Date.now()
  const seconds = () => `${((Date.now() - start) / 1000).toFixed(1)}초`
  const size = Math.round(images.reduce((sum, i) => sum + i.data.length * 0.75, 0) / 1024)
  console.log(`캡처 읽기 시작: 사진 ${images.length}조각, ${size}KB, ${MODEL}`)
  try {
    const result = await reader(images)
    console.log(`캡처 읽기 완료: ${Array.isArray(result) ? `상품 ${result.length}개, ` : ''}${seconds()}`)
    return result
  } catch (e) {
    console.error(`캡처 읽기 실패 (${seconds()}): ${e.name}: ${e.message}`)
    const { status, message } = explain(e)
    throw new Fail(status, 'CAPTURE_FAILED', message)
  }
}

const capture = async ({ images }) => ({ items: await read(images, readCart) })
// 쿠팡, 네이버 같은 쇼핑몰의 상품 화면을 읽습니다. 상품 화면이 아니면 product가 null입니다.
const page = async ({ images }) => ({ product: await read(images, readPage) })

async function link({ pdNo }) {
  if (!/^\d{1,20}$/.test(pdNo)) throw new Fail(400, 'INVALID_INPUT', '다이소몰 상품 링크나 상품 번호를 넣어 주세요.')
  try {
    return await readLink(pdNo)
  } catch (e) {
    console.error('링크 읽기 실패:', e.message)
    throw new Fail(502, 'PRODUCT_FETCH_FAILED', '상품 정보를 읽지 못했어요. 이름과 가격을 직접 적어 주세요.')
  }
}

// 캡처로 읽은 상품의 번호를 찾습니다. 찾지 못하면 product가 null입니다.
async function match({ name, price }) {
  if (typeof name !== 'string' || !name.trim() || name.length > 200 || !Number.isInteger(price)) throw new Fail(400, 'INVALID_INPUT', '상품 이름과 가격을 보내 주세요.')
  const product = await findProduct(name.trim(), price).catch((e) => {
    console.error('상품 번호 찾기 실패:', e.message)
    return null
  })
  return { product }
}

// 지금 택배로 살 수 있는지 확인합니다. 확인하지 못한 상품은 UNKNOWN입니다.
async function stock({ pdNos }) {
  const valid = Array.isArray(pdNos) && pdNos.length >= 1 && pdNos.length <= MAX_STOCK && pdNos.every((n) => typeof n === 'string' && /^\d{1,20}$/.test(n))
  if (!valid) throw new Fail(400, 'INVALID_INPUT', '상품 번호를 보내 주세요.')
  return { items: await checkStock([...new Set(pdNos)]) }
}

// 배송 상태를 확인합니다. code는 스마트택배의 택배사 코드입니다.
async function track({ code, trackingNo }) {
  if (typeof code !== 'string' || !/^\d{2,3}$/.test(code) || typeof trackingNo !== 'string' || !/^\d{9,14}$/.test(trackingNo)) throw new Fail(400, 'INVALID_INPUT', '택배사와 송장번호를 보내 주세요.')
  return trackParcel(code, trackingNo)
}

const routes = { capture, 'read-page': page, 'read-link': link, match, stock, track }

// request와 response는 브라우저의 fetch와 같은 모양입니다.
export async function handle(request) {
  try {
    const url = new URL(request.url)
    const action = url.searchParams.get('action') ?? url.pathname.match(/^\/api\/products\/([\w-]+)$/)?.[1] // Vercel은 action을 붙여 줍니다.
    if (request.method !== 'POST' || !Object.hasOwn(routes, action ?? '')) throw new Fail(404, 'NOT_FOUND', '없는 주소예요.')
    if (!request.headers.get('content-type')?.startsWith('application/json')) throw new Fail(415, 'INVALID_INPUT', 'JSON으로 보내 주세요.')
    if (Number(request.headers.get('content-length')) > MAX_BODY) throw new Fail(413, 'TOO_LARGE', '사진이 너무 커요. 나눠서 올려 주세요.')
    const body = await request.json().catch(() => null)
    if (!body || typeof body !== 'object') throw new Fail(400, 'INVALID_INPUT', '보낸 내용을 읽지 못했어요.')
    return Response.json(await routes[action](body))
  } catch (e) {
    if (!(e instanceof Fail)) console.error(e)
    return Response.json({ error: { code: e.code ?? 'UNKNOWN', message: e instanceof Fail ? e.message : '문제가 생겼어요.' } }, { status: e.status ?? 500 })
  }
}
