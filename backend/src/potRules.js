const HOUR = 60 * 60 * 1000

export const FREE_SHIPPING = 30000 // 다이소몰에서 이 금액부터 배송비가 없음
export const SHIPPING_FEE = 3000

export const isBuy = (pot) => ['single', 'daiso'].includes(pot.category)
export const isOpen = (pot) => pot.status === 'recruiting' && pot.deadline > new Date()
export const isOver = (pot) => ['done', 'refunding', 'canceled'].includes(pot.status)

// 이만큼 더 들어올 자리가 있는지
export function hasRoom(pot, quantity) {
  if (pot.category === 'single') {
    return pot.joinedQty + pot.waitingQty + quantity <= pot.totalQty
  }
  return pot.maxMembers === null || pot.memberCount + pot.waitingCount < pot.maxMembers
}

// 환불할 금액. 단일 품목은 한 개 값 × 수량, 다이소는 담은 상품값과 이미 보낸 배송비
export function refundAmount(pot, member) {
  if (pot.category === 'single') return pot.unitPrice * member.quantity
  return member.itemAmount + sentShipping(member)
}

// 총대에게 이미 보낸 배송비
export const sentShipping = (member) =>
  (['paid', 'confirmed'].includes(member.shippingStatus) ? member.shippingShare : 0)

// 모두 확정돼서 자리가 다 찼는지
export const isFull = (pot) => pot.waitingCount === 0 && !hasRoom(pot, 1)

// 앞으로 더 연장할 수 있는 시간. 처음 기간까지 더해 공동구매는 8일, 나머지는 24시간
export function extendHours(pot) {
  const total = isBuy(pot) ? 8 * 24 : 24
  return Math.max(0, Math.floor(total - pot.recruitMinutes / 60))
}

// 모집이 끝난 뒤 총대가 정해야 하는 시각. 공동구매는 24시간, 나머지는 1시간 안
export const decideUntil = (pot, from) => new Date(from.getTime() + (isBuy(pot) ? 24 : 1) * HOUR)

// 시간이 지나서 상태를 바꿔야 하는지
export const isDue = (pot) =>
  (pot.status === 'recruiting' && pot.deadline <= new Date())
  || (pot.status === 'waiting' && pot.decideUntil <= new Date())
  || (pot.status === 'ordering' && pot.splitUntil !== null && pot.splitUntil <= new Date())
  || (pot.status === 'shipping' && pot.receiveUntil !== null && pot.receiveUntil <= new Date())