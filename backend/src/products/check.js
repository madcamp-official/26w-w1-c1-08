// 키와 모델을 확인합니다.
//   npm run check:ai                키와 모델이 되는지 글로 물어보기
//   npm run check:ai -- 사진.png     장바구니 캡처 한 장을 실제로 읽어 보기
//   npm run check:ai -- 사진.png 상품   쿠팡, 네이버 같은 상품 화면 캡처 한 장을 읽어 보기
import { readFile } from 'node:fs/promises'
import { extname } from 'node:path'
import { BACKUP_MODELS, MODEL, explain, ping } from './askAI.js'
import { readCart } from './readCart.js'
import { readPage } from './readPage.js'

const TYPES = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp' }

async function step(label, work) {
  const start = Date.now()
  const seconds = () => `${((Date.now() - start) / 1000).toFixed(1)}초`
  try {
    const result = await work()
    console.log(`[성공] ${label} (${seconds()})`)
    return result
  } catch (e) {
    console.log(`[실패] ${label} (${seconds()})\n  할 일: ${explain(e).message}\n  원문: ${e.message}`)
    return null
  }
}

if (!process.env.GEMINI_API_KEY) {
  console.log('[실패] .env의 GEMINI_API_KEY가 비어 있어요. 키를 넣고 저장해 주세요.')
  process.exit(1)
}
const main = await step(`${MODEL} 확인`, () => ping(MODEL))
let ready = Boolean(main)
for (const model of BACKUP_MODELS) ready = Boolean(await step(`${model} 확인 (예비 모델)`, () => ping(model))) || ready
if (!ready) process.exit(1)

const file = process.argv[2]
if (file) {
  const type = TYPES[extname(file).toLowerCase()]
  if (!type) {
    console.log('[실패] png, jpg, webp 사진만 읽을 수 있어요.')
    process.exit(1)
  }
  const read = process.argv[3] === '상품' ? readPage : readCart
  const items = await step('사진 읽기', async () => read([{ type, data: (await readFile(file)).toString('base64') }]))
  if (!items) process.exit(1)
  console.table(items)
}
