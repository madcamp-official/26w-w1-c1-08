import { api } from './api'

// 지금 다이소몰에서 택배로 살 수 있는지 확인합니다. items는 [{ pdNo, quantity }]입니다.
// problem이 있으면 살 수 없고, unknown이면 확인하지 못한 것입니다. 확인에 실패해도 오류를 내지 않습니다.
export async function checkStock(items) {
  const pdNos = [...new Set(items.map((i) => i.pdNo).filter((n) => /^\d+$/.test(n)))] // 캡처로만 담은 상품은 번호가 없습니다.
  const found = new Map()
  for (let n = 0; n < pdNos.length; n += 100) {
    const res = await api.stock(pdNos.slice(n, n + 100)).catch(() => null)
    res?.items?.forEach((s) => found.set(s.pdNo, s))
  }
  return items.map((i) => {
    const { status = 'UNKNOWN', left = null } = found.get(i.pdNo) ?? {}
    return { ...i, left, unknown: status === 'UNKNOWN', problem: problemOf(status, left, i.quantity) }
  })
}

function problemOf(status, left, quantity) {
  if (status === 'SOLD_OUT') return '지금 다이소몰에서 품절이에요.'
  if (status === 'NO_DELIVERY') return '매장 픽업만 되고 택배로는 살 수 없어요.'
  if (status === 'OK' && left !== null && quantity > left) return `${quantity}개가 필요한데 ${left}개만 남았어요.`
  return null
}
