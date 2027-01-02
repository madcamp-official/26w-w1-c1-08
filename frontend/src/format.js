export const won = (n) => `${Number(n).toLocaleString('ko-KR')}원`

export function timeLeft(iso) {
  const minutes = Math.ceil((new Date(iso) - Date.now()) / 60000)
  if (minutes <= 0) return '마감'
  if (minutes < 60) return `${minutes}분 남음`
  if (minutes < 1440) return `${Math.floor(minutes / 60)}시간 남음`
  return `${Math.floor(minutes / 1440)}일 남음`
}

// 분을 '1일 6시간 30분'처럼 읽기 쉽게 바꿉니다.
export function duration(minutes) {
  const parts = [[Math.floor(minutes / 1440), '일'], [Math.floor((minutes % 1440) / 60), '시간'], [Math.floor(minutes % 60), '분']]
  return parts.filter(([n]) => n > 0).map(([n, unit]) => n + unit).join(' ') || '0분'
}

export function timeAgo(iso) {
  const minutes = Math.floor((Date.now() - new Date(iso)) / 60000)
  if (minutes < 1) return '방금'
  if (minutes < 60) return `${minutes}분 전`
  if (minutes < 1440) return `${Math.floor(minutes / 60)}시간 전`
  return dateTime(iso)
}

export const dateTime = (iso) =>
  new Date(iso).toLocaleString('ko-KR', { month: 'long', day: 'numeric', weekday: 'short', hour: 'numeric', minute: '2-digit' })

export const dateOnly = (iso) => new Date(iso).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' })

// <input type="datetime-local">이 쓰는 모양(2026-12-31T21:00)으로 바꿉니다.
export function toInputTime(date) {
  const p = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}T${p(date.getHours())}:${p(date.getMinutes())}`
}

// http, https 링크만 통과시킵니다. javascript: 같은 위험한 주소를 막습니다.
export function safeUrl(text) {
  try {
    const url = new URL(text)
    return ['http:', 'https:'].includes(url.protocol) ? url.href : null
  } catch {
    return null
  }
}

// 상품 링크의 주소로 어느 쇼핑몰인지 알려 줍니다. 모르는 곳이면 주소를 그대로 씁니다.
const SHOPS = { 'coupang.com': '쿠팡', 'naver.com': '네이버', 'naver.me': '네이버', '11st.co.kr': '11번가', 'gmarket.co.kr': 'G마켓', 'auction.co.kr': '옥션', 'ssg.com': 'SSG', 'daisomall.co.kr': '다이소몰' }
export function shopName(link) {
  if (!safeUrl(link)) return null
  const host = new URL(link).hostname.replace(/^(www|m)\./, '')
  const known = Object.keys(SHOPS).find((domain) => host === domain || host.endsWith(`.${domain}`))
  return known ? SHOPS[known] : host
}

// 한 가지 상품 팟의 한 개 금액: (상품 전체 가격 + 배송비) ÷ 상품 전체 개수. 1원 아래는 올립니다(백엔드와 같음).
export const pricePerPiece = ({ itemPrice, shippingFee, goalQuantity }) => Math.max(1, Math.ceil((Number(itemPrice) + Number(shippingFee)) / Number(goalQuantity)))
