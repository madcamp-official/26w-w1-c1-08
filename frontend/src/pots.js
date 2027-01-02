// 백엔드의 팟을 화면이 쓰는 모양으로, 화면에서 적은 것을 백엔드가 받는 모양으로 바꿉니다.
// 값의 이름은 백엔드 코드(backend/src/pots.js, potInput.js)와 같습니다.
const KIND = { single: 'BUY', daiso: 'BUY', delivery: 'FOOD', laundry: 'WASH', etc: 'ETC' }
const CATEGORY = { BUY: 'buy', FOOD: 'delivery', WASH: 'laundry', ETC: 'etc' }

const receiptOf = (m) => ({ receipt: m.receipt?.toUpperCase() ?? null, receiptProblem: m.receiptProblem?.toUpperCase() ?? null }) // 물건을 받았는지에 대한 대답

// 다이소 상품. 화면은 pdNo로 상품을 구별하고, 번호를 찾지 못한 상품은 백엔드가 만든 '이름/가격'을 대신 씁니다.
const isNumber = (pdNo) => /^\d{1,20}$/.test(pdNo)
export const manualNo = (name, price) => `${name}/${price}`
const toItem = (i) => ({ pdNo: i.key ?? i.pdNo, name: i.name, unitPrice: i.price, imageUrl: i.imageUrl, quantity: i.quantity })
export const fromItem = (i) => ({ pdNo: isNumber(i.pdNo) ? i.pdNo : null, name: i.name, price: i.unitPrice ?? i.price, imageUrl: i.imageUrl ?? null, quantity: i.quantity })
export const toOrder = (i) => ({ pdNo: i.key, name: i.name, imageUrl: i.imageUrl, quantity: i.quantity, amount: i.amount, unitPrice: Math.round(i.amount / i.quantity), carted: i.inCart })

// 참여자가 담은 것과 돈의 상태. UNPAID 보내기 전, REPORTED 보냈다고 알림, CONFIRMED 총대가 확인함
const PAYMENT = { holding: 'UNPAID', paid: 'REPORTED', confirmed: 'CONFIRMED' }
const moneyOf = (m, pot) => ({
  paymentStatus: PAYMENT[m.status] ?? null, items: m.items?.map(toItem) ?? [], amount: pot.unitPrice ? pot.unitPrice * m.quantity : m.itemAmount ?? 0,
  splitConsent: m.splitConsent?.toUpperCase() ?? null, shippingShare: m.shippingShare ?? 0, shippingStatus: PAYMENT[m.shippingStatus] ?? (m.shippingStatus === 'unpaid' ? 'UNPAID' : null),
})

// members와 membership은 상세에만 있습니다. myId는 로그인한 사람의 번호입니다.
export function toPot(p, myId, members = [], membership = null) {
  const single = p.category === 'single'
  const max = single ? p.totalQty : p.maxMembers // 다이소 팟은 인원 제한이 없을 수 있습니다(null).
  const confirmed = single ? p.joinedQty : p.memberCount
  const waiting = single ? p.waitingQty : p.waitingCount // 자리를 맡았거나 입금 확인을 기다리는 몫
  const stage = p.status === 'waiting' ? 'DECIDING' : p.status.toUpperCase()
  const mine = membership ?? (p.myStatus ? { status: p.myStatus } : null)
  const isHost = p.ownerId === myId
  return {
    id: p.id, kind: KIND[p.category], buyType: single ? 'SINGLE' : p.category === 'daiso' ? 'DAISO' : null,
    title: p.title, description: p.description, place: p.meetPlace, photos: p.photos, stage, deadlineAt: p.deadline,
    host: { id: p.ownerId, nickname: p.ownerNickname }, isHost,
    dorm: p.scope === 'dorm' ? { id: p.dormId, name: p.dormName } : null, zone: { id: p.zoneId, name: p.zoneName },
    inScope: true, // 참여할 수 없는 범위의 팟은 백엔드가 아예 주지 않습니다.
    link: p.productUrl, itemPrice: p.itemPrice, shippingFee: p.shippingFee, unitPrice: p.unitPrice, goalQuantity: p.totalQty, perUserLimit: p.maxPerPerson,
    totalAmount: p.itemAmount, memberCount: p.memberCount, splitUntil: p.splitUntil ?? null, reopened: Boolean(p.reopened), // 다이소: 입금이 확인된 상품 금액, 배송비 대답을 기다리는 시각, 품절 상품을 빼고 다시 모집하는지
    seats: { confirmed, waiting, max }, isFull: max !== null && confirmed + waiting >= max,
    decideUntil: p.decideUntil, cancelReason: p.cancelReason?.toUpperCase(), recruitMinutes: p.recruitMinutes, extendLeft: p.extendHours,
    members: members.map((m) => ({ id: m.id, user: { id: m.userId, nickname: m.nickname }, quantity: m.quantity, status: m.status, depositorName: m.depositorName, heldUntil: m.heldUntil, ...moneyOf(m, p), ...receiptOf(m) })),
    me: mine && { ...mine, ...moneyOf(mine, p), ...receiptOf(mine), left: ['rejected', 'left'].includes(mine.status) }, // left: 지금은 이 팟에 없음(거절됐거나 나감)
    receiveUntil: p.receiveUntil, courier: p.courier ?? null, trackingNo: p.trackingNo ?? null, // 송장은 총대와 참여자에게만 옵니다.
    account: p.account ?? null, // 총대와 참여자에게만 옵니다. { bankName, number, holder }
  }
}

export function toQuery({ q = '', status = 'RECRUITING', sort = 'LATEST', page = 1, kind, mine, scope }) {
  const query = { q, status: status.toLowerCase(), sort: sort.toLowerCase(), page }
  if (kind) query.category = CATEGORY[kind]
  if (mine) query.mine = 'true'
  if (scope) query.scope = scope
  return new URLSearchParams(query)
}

export function fromForm(form) {
  const single = form.buyType === 'SINGLE'
  return {
    category: form.kind === 'BUY' ? (single ? 'single' : 'daiso') : CATEGORY[form.kind],
    title: form.title, description: form.description, scope: form.scope.toLowerCase(), meetPlace: form.place, deadline: form.deadlineAt,
    maxMembers: form.maxMembers, account: form.account, photos: form.photos,
    ...(single && {
      singleItem: {
        productUrl: form.link, itemPrice: form.itemPrice, shippingFee: form.shippingFee,
        totalQty: form.goalQuantity, maxPerPerson: form.perUserLimit, ownerQuantity: form.ownerQuantity,
      },
    }),
  }
}
