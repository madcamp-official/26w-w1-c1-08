// AI가 장바구니 캡처에서 읽은 상품을 주문 목록과 맞춰 봅니다. 읽기만 AI가 하고, 비교는 여기에서 정해진 규칙으로 합니다.
const plain = (name) => name.normalize('NFKC').toLowerCase().replace(/[^0-9a-z가-힣]/g, '')
const marks = (name) => (name.normalize('NFKC').toLowerCase().match(/\d+(\.\d+)?|[a-z]+/g) ?? []).join(' ') // 숫자와 영어: 건전지 AA와 AAA, 150매와 280매를 가립니다.

// 0은 다른 상품, 1은 같은 이름입니다. 한글 몇 글자를 잘못 읽었거나 끝이 잘린 이름은 그 사이입니다.
function likeness(order, read) {
  const a = plain(order.name)
  const b = plain(read.name)
  if (!a || !b) return 0
  if (a === b) return 1
  if (read.price !== null && read.price !== order.unitPrice) return 0 // 이름이 조금 다르면 가격이라도 같아야 합니다.
  if (b.length >= 6 && a.startsWith(b)) return 0.9
  if (marks(order.name) !== marks(read.name)) return 0
  const score = 1 - distance(a, b) / Math.max(a.length, b.length)
  return score >= 0.75 ? score * 0.9 : 0
}

// 한 이름을 다른 이름으로 바꾸려면 몇 글자를 고쳐야 하는지 셉니다.
function distance(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, n) => n)
  for (let i = 1; i <= a.length; i++) {
    const next = [i]
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] !== b[j - 1]))
    row = next
  }
  return row[b.length]
}

// 답: { rows: [{ ...주문, state, read }], extra: 주문에 없는 상품 }
// state: OK 맞음, CHECK 흐리게 읽힘, QUANTITY 수량 다름, PRICE 가격 다름, MISSING 안 보임
export function compareCart(orders, items) {
  const pairs = orders.flatMap((order, o) => items.map((read, r) => ({
    o, r, score: likeness(order, read) + (read.price === order.unitPrice ? 0.02 : 0) + (read.quantity === order.quantity ? 0.01 : 0),
  }))).filter((p) => p.score > 0.5).sort((x, y) => y.score - x.score)
  const readOf = new Map()
  const used = new Set()
  for (const { o, r } of pairs) if (!readOf.has(o) && !used.has(r)) { readOf.set(o, items[r]); used.add(r) }

  const stateOf = (order, read) => {
    if (!read) return 'MISSING'
    if (read.needsCheck) return 'CHECK'
    if (read.quantity !== order.quantity) return 'QUANTITY'
    return read.price !== null && read.price !== order.unitPrice ? 'PRICE' : 'OK'
  }
  const seen = [...readOf.values()]
  const again = (i) => seen.some((s) => plain(s.name) === plain(i.name) && s.quantity === i.quantity && s.price === i.price) // 사진이 겹쳐 두 번 읽힌 줄
  return {
    rows: orders.map((order, o) => ({ ...order, read: readOf.get(o) ?? null, state: stateOf(order, readOf.get(o)) })),
    extra: items.filter((i, r) => !used.has(r) && !again(i)),
  }
}
