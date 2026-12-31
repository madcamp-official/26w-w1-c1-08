export const won = (n) => `${Number(n).toLocaleString('ko-KR')}원`

export function timeLeft(iso) {
  const minutes = Math.ceil((new Date(iso) - Date.now()) / 60000)
  if (minutes <= 0) return '마감'
  if (minutes < 60) return `${minutes}분 남음`
  if (minutes < 1440) return `${Math.floor(minutes / 60)}시간 남음`
  return `${Math.floor(minutes / 1440)}일 남음`
}

export const dateTime = (iso) =>
  new Date(iso).toLocaleString('ko-KR', { month: 'long', day: 'numeric', weekday: 'short', hour: 'numeric', minute: '2-digit' })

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
