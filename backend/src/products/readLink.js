// 다이소몰 상품 페이지 하나를 열어 이름, 가격, 사진을 읽습니다.
const SHOP = process.env.SHOP_ORIGIN || 'https://www.daisomall.co.kr'

export async function readLink(pdNo) {
  const res = await fetch(`${SHOP}/pd/pdr/SCR_PDR_0001?pdNo=${pdNo}`, { signal: AbortSignal.timeout(10_000) })
  if (!res.ok) throw new Error(`상품 페이지 응답 ${res.status}`)
  const product = parseProduct(await res.text())
  if (!product) throw new Error('상품 정보를 찾지 못함')
  return { pdNo, ...product }
}

// og:title은 '이름 | 브랜드 | 분류 | 1,000원 - 다이소몰' 모양입니다.
export function parseProduct(html) {
  const title = meta(html, 'og:title')
  const match = title?.match(/^(.+?) \| .*?([\d,]+)원 - 다이소몰$/)
  const price = Number(match?.[2].replace(/,/g, ''))
  if (!price) return null
  const image = meta(html, 'og:image')
  return { name: match[1].trim().slice(0, 200), price, imageUrl: image?.startsWith('https://') ? image : null }
}

function meta(html, property) {
  const tag = html.match(new RegExp(`<meta[^>]*property="${property}"[^>]*>`))?.[0]
  const value = tag?.match(/content="([^"]*)"/)?.[1]
  const marks = { amp: '&', quot: '"', lt: '<', gt: '>', '#39': "'", '#x27': "'" }
  return value?.replace(/&(amp|quot|lt|gt|#39|#x27);/g, (_, name) => marks[name])
}
