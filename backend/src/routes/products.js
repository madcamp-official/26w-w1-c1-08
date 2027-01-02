import { Router } from 'express'
import { explain, MODEL } from '../products/askAI.js'
import { checkStock } from '../products/checkStock.js'
import { findProduct } from '../products/findProduct.js'
import { readCart } from '../products/readCart.js'
import { readLink } from '../products/readLink.js'
import { readPage } from '../products/readPage.js'
import { fail } from '../utils.js'

const DAILY_LIMIT = Number(process.env.CAPTURE_DAILY_LIMIT || 50) // 하루에 AI를 부르는 최대 횟수
const MAX_IMAGES = 8
const MAX_STOCK = 100 // 한 번에 재고를 확인하는 상품 수
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']

// 오늘 AI를 부른 횟수. 메모리에 세서 서버가 다시 켜지거나 여러 개 뜨면 정확하지 않음
let day = ''
let used = 0

// 로그인 확인과 JSON 읽기는 index.js에서 먼저 함
const router = Router()

const isImage = (image) =>
  IMAGE_TYPES.includes(image?.type) &&
  typeof image.data === 'string' && /^[A-Za-z0-9+/]+={0,2}$/.test(image.data)

// 캡처를 확인하고 AI로 읽기. 사진은 저장하지 않음
async function readImages(req, res, reader, toBody) {
  const images = req.body?.images
  if (!Array.isArray(images) || images.length < 1 || images.length > MAX_IMAGES || !images.every(isImage)) {
    return fail(res, 400, 'INVALID_INPUT', '캡처를 올려 주세요.')
  }

  const today = new Date().toDateString()
  if (day !== today) {
    day = today
    used = 0
  }
  if (used >= DAILY_LIMIT) {
    return fail(res, 429, 'LIMIT', '오늘은 캡처를 더 읽을 수 없어요. 상품 링크로 담아 주세요.')
  }
  used++

  const start = Date.now()
  const seconds = () => `${((Date.now() - start) / 1000).toFixed(1)}초`
  console.log(`캡처 읽기 시작: 사진 ${images.length}조각, ${MODEL}`)
  try {
    const result = await reader(images)
    console.log(`캡처 읽기 완료: ${seconds()}`)
    res.json(toBody(result))
  } catch (e) {
    console.error(`캡처 읽기 실패 (${seconds()}): ${e.name}: ${e.message}`)
    const { status, message } = explain(e)
    fail(res, status, 'CAPTURE_FAILED', message)
  }
}

// 다이소 장바구니 캡처 읽기
router.post('/capture', (req, res) => readImages(req, res, readCart, (items) => ({ items })))

// 쿠팡, 네이버 같은 쇼핑몰의 상품 화면 캡처 읽기. 상품 화면이 아니면 product가 null
router.post('/read-page', (req, res) => readImages(req, res, readPage, (product) => ({ product })))

// 다이소 상품 번호로 이름, 가격, 사진 읽기
router.post('/read-link', async (req, res) => {
  const pdNo = req.body?.pdNo
  if (typeof pdNo !== 'string' || !/^\d{1,20}$/.test(pdNo)) {
    return fail(res, 400, 'INVALID_INPUT', '다이소몰 상품 링크나 상품 번호를 넣어 주세요.')
  }
  try {
    res.json(await readLink(pdNo))
  } catch (e) {
    console.error('링크 읽기 실패:', e.message)
    fail(res, 502, 'PRODUCT_FETCH_FAILED', '상품 정보를 읽지 못했어요. 이름과 가격을 직접 적어 주세요.')
  }
})

// 캡처로 읽은 이름과 가격으로 상품 번호 찾기. 못 찾으면 product가 null
router.post('/match', async (req, res) => {
  const { name, price } = req.body ?? {}
  if (typeof name !== 'string' || !name.trim() || name.length > 200 || !Number.isInteger(price)) {
    return fail(res, 400, 'INVALID_INPUT', '상품 이름과 가격을 보내 주세요.')
  }
  const product = await findProduct(name.trim(), price).catch((e) => {
    console.error('상품 번호 찾기 실패:', e.message)
    return null
  })
  res.json({ product })
})

// 지금 택배로 살 수 있는지 확인하기. 확인하지 못한 상품은 UNKNOWN
router.post('/stock', async (req, res) => {
  const pdNos = req.body?.pdNos
  if (
    !Array.isArray(pdNos) || pdNos.length < 1 || pdNos.length > MAX_STOCK ||
    !pdNos.every((n) => typeof n === 'string' && /^\d{1,20}$/.test(n))
  ) {
    return fail(res, 400, 'INVALID_INPUT', '상품 번호를 보내 주세요.')
  }
  res.json({ items: await checkStock([...new Set(pdNos)]) })
})

export default router
