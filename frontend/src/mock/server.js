// 백엔드가 준비되기 전까지 쓰는 가짜 API입니다. 데이터는 이 브라우저의 localStorage에만 저장됩니다.
// 규칙은 명세서와 같으므로, 진짜 백엔드를 만들 때 참고용으로 써도 됩니다.
import { FREE_SHIPPING, SHIPPING_FEE, LIMIT_HOURS, PAGE_SIZE, KINDS } from '../config'
import { safeUrl } from '../format'
import { seed, CATALOG } from './seed'

const KEY = 'dorm-pot-mock-1'
let db = load()

function load() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) ?? seed()
  } catch {
    return seed()
  }
}
function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(db))
  } catch {
    // 저장할 수 없는 환경이면 새로고침 전까지만 유지됩니다.
  }
}

/* ── 체험 모드에서만 쓰는 기능 ── */
export const trialUsers = () => db.users.map((u) => ({ id: u.id, label: `${u.nickname} (${dormOf(u.dormId).name})` }))
export function trialLogin(id) {
  db.sessionUserId = id
  save()
}
export function trialReset() {
  db = seed()
  save()
}

/* ── 오류 ── */
class Fail extends Error {
  constructor(status, code, message) {
    super(message)
    Object.assign(this, { status, code })
  }
}
const invalid = (message) => new Fail(400, 'INVALID_INPUT', message)
const forbidden = (message) => new Fail(403, 'FORBIDDEN', message)
const wrongStage = () => new Fail(409, 'WRONG_STAGE', '지금 단계에서는 할 수 없어요.')

/* ── 자주 쓰는 계산 ── */
const nextId = () => ++db.lastId
const sum = (list, fn) => list.reduce((total, x) => total + fn(x), 0)
const dormOf = (id) => db.dorms.find((d) => d.id === id)
const zoneOf = (id) => db.zones.find((z) => z.id === id)
const userOf = (id) => db.users.find((u) => u.id === id)
const membersOf = (pot) => db.members.filter((m) => m.potId === pot.id)
const amountOf = (m) => sum(m.items, (i) => i.unitPrice * i.quantity)
const quantityOf = (m) => sum(m.items, (i) => i.quantity)
const brief = (id) => ({ id, nickname: userOf(id).nickname })
const isFull = (pot) =>
  pot.buyType === 'SINGLE' ? sum(membersOf(pot), quantityOf) >= pot.goalQuantity : membersOf(pot).length >= pot.maxMembers

// 캡처 서버가 켜져 있으면 진짜 상품 페이지에서 이름과 가격을 읽습니다.
async function readLink(pdNo) {
  const fail = (message) => new Fail(502, 'PRODUCT_FETCH_FAILED', `${message} 이름과 가격을 직접 적어 주세요.`)
  if (import.meta.env.VITE_CAPTURE_API !== 'true') throw fail('체험 모드에서는 예시 상품만 읽을 수 있어요.')
  const res = await fetch('/api/products/read-link', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pdNo }),
  }).catch(() => null)
  const data = await res?.json().catch(() => null)
  if (!data) throw fail('캡처 서버가 꺼져 있어요.')
  if (!res.ok) throw fail('상품 정보를 읽지 못했어요.')
  return data
}

// 캡처로 읽은 상품의 번호를 찾습니다. 못 찾으면 null입니다.
async function matchProduct(name, price) {
  if (import.meta.env.VITE_CAPTURE_API !== 'true') return null
  const res = await fetch('/api/products/match', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, price }),
  }).catch(() => null)
  return res?.ok ? (await res.json()).product : null
}

function text(value, max, label, required = true) {
  const v = String(value ?? '').trim()
  if (required && !v) throw invalid(`${label}을(를) 적어 주세요.`)
  if (v.length > max) throw invalid(`${label}은(는) ${max}자까지 적을 수 있어요.`)
  return v
}
function whole(value, min, max, label) {
  const n = Number(value)
  if (!Number.isInteger(n) || n < min || n > max) throw invalid(`${label}은(는) ${min}부터 ${max.toLocaleString()}까지의 숫자로 적어 주세요.`)
  return n
}

/* ── 응답 모양 만들기 ── */
function showUser(u) {
  const dorm = dormOf(u.dormId)
  return { id: u.id, email: u.email, nickname: u.nickname, dorm: { id: dorm.id, name: dorm.name }, zone: zoneOf(dorm.zoneId) }
}
function showMember(m, pot, viewer) {
  const out = { id: m.id, user: brief(m.userId) }
  if (viewer && (viewer.id === m.userId || viewer.id === pot.hostId)) {
    Object.assign(out, {
      items: m.items,
      amount: amountOf(m),
      quantity: quantityOf(m),
      paymentStatus: m.paymentStatus,
      shippingShare: m.shippingShare,
      shippingStatus: m.shippingStatus,
      refundAccount: m.refundAccount,
      refundedAt: m.refundedAt,
    })
  }
  return out
}
function showPot(pot, viewer) {
  const members = membersOf(pot)
  const mine = viewer && members.find((m) => m.userId === viewer.id)
  const isHost = viewer?.id === pot.hostId
  const { hostId, zoneId, dormId, bankAccount, ...rest } = pot
  return {
    ...rest,
    host: brief(hostId),
    zone: zoneOf(zoneId),
    dorm: dormId ? { id: dormId, name: dormOf(dormId).name } : null,
    memberCount: members.length,
    totalQuantity: sum(members, quantityOf),
    totalAmount: sum(members, amountOf),
    isFull: isFull(pot),
    isHost,
    inScope: viewer ? inScope(pot, viewer) : null,
    me: mine ? showMember(mine, pot, viewer) : null,
    bankAccount: mine || isHost ? bankAccount : null, // 계좌는 참여자와 총대에게만
  }
}
const inScope = (pot, user) => (pot.dormId ? user.dormId === pot.dormId : dormOf(user.dormId).zoneId === pot.zoneId)

/* ── 요청 준비 ── */
function expirePots() {
  for (const pot of db.pots) {
    if (pot.stage === 'RECRUITING' && new Date(pot.deadlineAt) < Date.now()) {
      Object.assign(pot, { stage: 'CANCELED', cancelReason: 'DEADLINE' })
    }
  }
}
const session = () => userOf(db.sessionUserId) ?? null
function needLogin() {
  const user = session()
  if (!user) throw new Fail(401, 'LOGIN_REQUIRED', '로그인이 필요해요.')
  return user
}
function findPot(id) {
  const pot = db.pots.find((p) => p.id === Number(id))
  if (!pot) throw new Fail(404, 'NOT_FOUND', '팟을 찾을 수 없어요.')
  return pot
}
function hostPot(id) {
  const user = needLogin()
  const pot = findPot(id)
  if (pot.hostId !== user.id) throw forbidden('총대만 할 수 있어요.')
  return { user, pot }
}
function myMember(id) {
  const user = needLogin()
  const pot = findPot(id)
  const member = membersOf(pot).find((m) => m.userId === user.id)
  if (!member) throw forbidden('참여한 사람만 할 수 있어요.')
  return { user, pot, member }
}
function chatPot(id) {
  const user = needLogin()
  const pot = findPot(id)
  const member = membersOf(pot).find((m) => m.userId === user.id)
  if (pot.hostId !== user.id && member?.paymentStatus !== 'CONFIRMED') throw forbidden('확정된 사람만 대화할 수 있어요.')
  return { user, pot }
}
const statusKey = (target) => {
  if (target === 'ITEMS') return 'paymentStatus'
  if (target === 'SHIPPING') return 'shippingStatus'
  throw invalid('확인할 입금의 종류가 잘못됐어요.')
}

function mergedOrder(pot) {
  const map = new Map()
  for (const m of membersOf(pot)) {
    for (const i of m.items) {
      const key = i.pdNo ?? 'single'
      const row = map.get(key) ?? { pdNo: i.pdNo, name: i.name, unitPrice: i.unitPrice, quantity: 0, amount: 0, carted: i.carted }
      row.quantity += i.quantity
      row.amount += i.unitPrice * i.quantity
      map.set(key, row)
    }
  }
  return [...map.values()]
}
const showMessage = (m) => ({ id: m.id, user: brief(m.userId), body: m.body, createdAt: m.createdAt })
function showQuestion(q) {
  const answer = db.messages.find((m) => m.type === 'ANSWER' && m.parentId === q.id)
  return { ...showMessage(q), answer: answer ? showMessage(answer) : null }
}
function addMessage(pot, user, type, body, parentId = null) {
  const message = { id: nextId(), potId: pot.id, userId: user.id, type, parentId, body: text(body, 200, '내용'), createdAt: new Date().toISOString() }
  db.messages.push(message)
  return message
}
function checkNickname(value, userId) {
  const nickname = text(value, 20, '닉네임')
  if (db.users.some((u) => u.nickname === nickname && u.id !== userId)) throw new Fail(409, 'ALREADY_EXISTS', '이미 쓰고 있는 닉네임이에요.')
  return nickname
}
function checkDorm(id) {
  if (!dormOf(Number(id))) throw invalid('기숙사를 골라 주세요.')
  return Number(id)
}
function checkEmail(value) {
  const email = text(value, 255, '학교 메일').toLowerCase()
  if (!/^[^\s@]+@([a-z0-9-]+\.)+ac\.kr$/.test(email)) throw invalid('학교 메일(ac.kr) 주소를 적어 주세요.')
  if (db.users.some((u) => u.email === email)) throw new Fail(409, 'ALREADY_EXISTS', '이미 가입한 메일이에요.')
  return email
}

/* ── 주소별 동작: [방식, 주소, 함수] ── */
const routes = [
  ['POST', '/api/auth/email-code', ({ body }) => {
    checkEmail(body.email)
    return [204]
  }],
  ['POST', '/api/auth/signup', ({ body }) => {
    const email = checkEmail(body.email)
    if (body.code !== '123456') throw invalid('인증번호가 맞지 않아요.')
    if (String(body.password ?? '').length < 8) throw invalid('비밀번호는 8자 이상으로 정해 주세요.')
    // 체험 모드라 비밀번호는 저장하지 않습니다. 진짜 서버는 해시로 바꿔 저장해야 합니다.
    const user = { id: nextId(), email, nickname: checkNickname(body.nickname), dormId: checkDorm(body.dormId) }
    db.users.push(user)
    db.sessionUserId = user.id
    return [201, showUser(user)]
  }],
  ['POST', '/api/auth/login', ({ body }) => {
    const user = db.users.find((u) => u.email === String(body.email).trim().toLowerCase())
    if (!user || !body.password) throw new Fail(401, 'LOGIN_REQUIRED', '메일이나 비밀번호가 맞지 않아요.')
    db.sessionUserId = user.id
    return [200, showUser(user)]
  }],
  ['POST', '/api/auth/logout', () => {
    needLogin()
    db.sessionUserId = null
    return [204]
  }],
  ['GET', '/api/dorms', () => [200, db.zones.map((z) => ({ ...z, dorms: db.dorms.filter((d) => d.zoneId === z.id).map(({ id, name }) => ({ id, name })) }))]],
  ['GET', '/api/me', () => [200, showUser(needLogin())]],
  ['PATCH', '/api/me', ({ body }) => {
    const user = needLogin()
    const nickname = checkNickname(body.nickname, user.id)
    const dormId = checkDorm(body.dormId)
    Object.assign(user, { nickname, dormId })
    return [200, showUser(user)]
  }],

  ['GET', '/api/pots', ({ query }) => {
    const viewer = query.mine === 'true' ? needLogin() : session()
    const q = (query.q ?? '').trim().toLowerCase()
    const page = Number(query.page) || 1
    const list = db.pots
      .filter((p) => !query.kind || p.kind === query.kind)
      .filter((p) => query.open !== 'true' || p.stage === 'RECRUITING')
      .filter((p) => query.mine !== 'true' || p.hostId === viewer.id || membersOf(p).some((m) => m.userId === viewer.id))
      .filter((p) => `${p.title} ${p.description} ${p.place}`.toLowerCase().includes(q))
      .sort((a, b) => b.id - a.id)
      .slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
    return [200, list.map((p) => showPot(p, viewer))]
  }],
  ['POST', '/api/pots', ({ body }) => {
    const user = needLogin()
    if (!KINDS[body.kind]) throw invalid('팟 종류를 골라 주세요.')
    const buy = body.kind === 'BUY'
    if (buy && !['DAISO', 'SINGLE'].includes(body.buyType)) throw invalid('공동구매 방식을 골라 주세요.')
    const single = buy && body.buyType === 'SINGLE'
    const deadline = new Date(body.deadlineAt).getTime()
    const limit = Date.now() + LIMIT_HOURS[body.kind] * 3600000 + 60000
    if (!(deadline > Date.now() && deadline <= limit)) throw invalid('모집 마감 시간을 다시 확인해 주세요.')
    if (single && !safeUrl(body.link)) throw invalid('상품 링크는 https://로 시작해야 해요.')
    // 공동구매는 권역, 세탁은 기숙사로 고정하고 나머지는 고른 대로 합니다.
    const dormOnly = body.kind === 'WASH' || (!buy && body.scope === 'DORM')
    const pot = {
      id: nextId(),
      hostId: user.id,
      kind: body.kind,
      buyType: buy ? body.buyType : null,
      title: text(body.title, 40, '제목'),
      description: text(body.description, 300, '설명', false),
      zoneId: dormOf(user.dormId).zoneId,
      dormId: dormOnly ? user.dormId : null,
      place: text(body.place, 40, '만날 장소'),
      deadlineAt: new Date(deadline).toISOString(),
      maxMembers: single ? null : whole(body.maxMembers, 2, 30, '최대 인원'),
      stage: 'RECRUITING',
      cancelReason: null,
      bankAccount: buy ? text(body.bankAccount, 60, '입금받을 계좌') : null,
      splitShipping: body.buyType === 'DAISO' && Boolean(body.splitShipping),
      link: single ? safeUrl(body.link) : null,
      category: single ? text(body.category, 20, '품목 종류') : null,
      unitPrice: single ? whole(body.unitPrice, 1, 1000000, '개당 가격') : null,
      goalQuantity: single ? whole(body.goalQuantity, 1, 999, '전체 수량') : null,
      perUserLimit: single ? whole(body.perUserLimit, 1, 999, '1인 최대 개수') : null,
    }
    db.pots.push(pot)
    if (!buy) db.members.push(newMember(pot, user, [], 'CONFIRMED'))
    return [201, showPot(pot, user)]
  }],
  ['GET', '/api/pots/:id', ({ id }) => {
    const pot = findPot(id)
    const viewer = session()
    return [200, { ...showPot(pot, viewer), members: membersOf(pot).map((m) => showMember(m, pot, viewer)) }]
  }],
  // 체험 모드에서는 사진을 읽지 않고 예시를 돌려줍니다.
  ['POST', '/api/products/capture', () => {
    needLogin()
    return [200, { items: [
      { name: '신년양 개운법 스티커 4매입', price: 1000, quantity: 1, needsCheck: false },
      { name: '신년양 인형 도어벨 달', price: 2000, quantity: 3, needsCheck: false },
      { name: '네오셀 알카라인 건전지 AA 16개입', price: null, quantity: 1, needsCheck: true },
    ] }]
  }],
  ['POST', '/api/products/lookup', async ({ body }) => {
    needLogin()
    if (!body.url && !body.pdNo) { // 캡처에는 상품 번호가 없어서 이름과 가격으로 찾습니다.
      const name = text(body.name, 200, '상품 이름').replace(/\s+/g, ' ')
      const price = whole(body.price, 1, 100000, '가격')
      const found = await matchProduct(name, price)
      if (found) {
        const old = db.products.find((p) => p.pdNo === found.pdNo)
        if (old) return [200, Object.assign(old, found, { isManual: false })]
        db.products.push({ ...found, isManual: false })
        return [200, db.products.at(-1)]
      }
      let product = db.products.find((p) => p.pdNo.startsWith('c') && p.name === name && p.price === price)
      if (!product) db.products.push(product = { pdNo: `c${nextId()}`, name, price, imageUrl: null, isManual: true })
      return [200, product]
    }
    const url = safeUrl(body.url)
    const parsed = url && new URL(url)
    const pdNo = body.pdNo || (parsed && /(^|\.)daisomall\.co\.kr$/.test(parsed.hostname) && parsed.searchParams.get('pdNo'))
    if (!pdNo || !/^\d{1,20}$/.test(pdNo)) throw invalid('다이소몰 상품 링크나 상품 번호를 넣어 주세요.')
    let product = db.products.find((p) => p.pdNo === pdNo)
    if (!product) {
      const known = CATALOG.find((p) => p.pdNo === pdNo)
      const found = known ? { ...known, imageUrl: null } : !body.name && await readLink(pdNo)
      product = found
        ? { ...found, isManual: false }
        : { pdNo, name: text(body.name, 200, '상품 이름'), price: whole(body.price, 1, 100000, '가격'), imageUrl: null, isManual: true }
      db.products.push(product)
    }
    return [200, product]
  }],
  ['POST', '/api/pots/:id/members', ({ id, body }) => {
    const user = needLogin()
    const pot = findPot(id)
    const isHost = pot.hostId === user.id
    if (pot.stage !== 'RECRUITING') throw wrongStage()
    if (membersOf(pot).some((m) => m.userId === user.id)) throw new Fail(409, 'ALREADY_EXISTS', '이미 참여한 팟이에요.')
    if (!inScope(pot, user)) throw forbidden('모집 범위에 있는 기숙사만 참여할 수 있어요.')
    if (isFull(pot)) throw new Fail(409, 'POT_FULL', '모집이 끝났어요.')

    let items = []
    if (pot.kind === 'BUY') {
      if (!Array.isArray(body?.items) || !body.items.length) throw invalid('상품을 골라 주세요.')
      if (pot.buyType === 'SINGLE') {
        const quantity = whole(body.items[0].quantity, 1, pot.perUserLimit, '수량')
        if (quantity > pot.goalQuantity - sum(membersOf(pot), quantityOf)) throw new Fail(409, 'POT_FULL', '남은 수량보다 많아요.')
        items = [{ pdNo: null, name: pot.title, unitPrice: pot.unitPrice, quantity, carted: false }]
      } else {
        if (new Set(body.items.map((i) => i.pdNo)).size !== body.items.length) throw invalid('같은 상품은 한 줄로 담아 주세요.')
        items = body.items.map((i) => {
          const product = db.products.find((p) => p.pdNo === i.pdNo)
          if (!product) throw new Fail(404, 'NOT_FOUND', '상품을 찾을 수 없어요.')
          return { pdNo: product.pdNo, name: product.name, unitPrice: product.price, quantity: whole(i.quantity, 1, 99, '수량'), carted: false }
        })
      }
    }
    const paid = pot.kind !== 'BUY' || isHost // 돈을 보낼 필요가 없으면 바로 확정
    const refundAccount = paid ? null : text(body.refundAccount, 60, '환불받을 계좌')
    const member = newMember(pot, user, items, paid ? 'CONFIRMED' : 'UNPAID', refundAccount)
    db.members.push(member)
    return [201, { ...showMember(member, pot, user), bankAccount: pot.bankAccount }]
  }],
  ['DELETE', '/api/pots/:id/members/me', ({ id }) => {
    const { user, pot, member } = myMember(id)
    if (pot.stage !== 'RECRUITING') throw wrongStage()
    if (pot.kind !== 'BUY' && pot.hostId === user.id) throw forbidden('총대는 팟을 취소해 주세요.')
    if (pot.kind === 'BUY' && pot.hostId !== user.id && member.paymentStatus !== 'UNPAID') throw new Fail(409, 'WRONG_STAGE', '입금한 뒤에는 총대에게 문의해 주세요.')
    db.members = db.members.filter((m) => m !== member)
    return [204]
  }],
  ['POST', '/api/pots/:id/members/me/payment', ({ id, body }) => {
    const { user, pot, member } = myMember(id)
    const key = statusKey(body.target)
    if (pot.stage === 'CANCELED' || member[key] !== 'UNPAID') throw wrongStage()
    member[key] = 'REPORTED'
    return [200, showMember(member, pot, user)]
  }],

  ['POST', '/api/pots/:id/members/:memberId/confirm', ({ id, memberId, body }) => {
    const { user, pot } = hostPot(id)
    const member = membersOf(pot).find((m) => m.id === Number(memberId))
    if (!member) throw new Fail(404, 'NOT_FOUND', '참여자를 찾을 수 없어요.')
    const key = statusKey(body.target)
    if (pot.stage === 'CANCELED' || member[key] !== 'REPORTED') throw wrongStage()
    member[key] = 'CONFIRMED'
    return [200, showMember(member, pot, user)]
  }],
  ['POST', '/api/pots/:id/close', ({ id }) => {
    const { user, pot } = hostPot(id)
    if (pot.stage !== 'RECRUITING') throw wrongStage()
    if (pot.kind !== 'BUY') {
      pot.stage = 'ONGOING'
      return [200, showPot(pot, user)]
    }
    const members = membersOf(pot)
    if (members.some((m) => m.paymentStatus === 'REPORTED')) throw new Fail(409, 'PAYMENT_PENDING', '확인을 기다리는 입금이 있어요.')
    const confirmed = members.filter((m) => m.paymentStatus === 'CONFIRMED')
    if (!confirmed.length) throw new Fail(409, 'WRONG_STAGE', '입금이 확인된 상품이 없어요.')
    db.members = db.members.filter((m) => m.potId !== pot.id || m.paymentStatus === 'CONFIRMED')
    if (pot.buyType === 'DAISO' && pot.splitShipping && sum(confirmed, amountOf) < FREE_SHIPPING) {
      const share = Math.ceil(SHIPPING_FEE / confirmed.length)
      for (const m of confirmed) Object.assign(m, { shippingShare: share, shippingStatus: m.userId === pot.hostId ? 'CONFIRMED' : 'UNPAID' })
    }
    pot.stage = 'ORDERING'
    return [200, showPot(pot, user)]
  }],
  ['POST', '/api/pots/:id/next', ({ id }) => {
    const { user, pot } = hostPot(id)
    const next = { ORDERING: 'SHIPPING', SHIPPING: 'DONE', ONGOING: 'DONE' }[pot.stage]
    if (!next) throw wrongStage()
    pot.stage = next
    return [200, showPot(pot, user)]
  }],
  ['POST', '/api/pots/:id/cancel', ({ id }) => {
    const { user, pot } = hostPot(id)
    if (!['RECRUITING', 'ORDERING'].includes(pot.stage)) throw wrongStage()
    Object.assign(pot, { stage: 'CANCELED', cancelReason: 'HOST' })
    return [200, showPot(pot, user)]
  }],
  ['GET', '/api/pots/:id/order', ({ id }) => [200, mergedOrder(hostPot(id).pot)]],
  ['PATCH', '/api/pots/:id/order/:pdNo', ({ id, pdNo, body }) => {
    const { pot } = hostPot(id)
    if (pot.stage !== 'ORDERING') throw wrongStage()
    for (const m of membersOf(pot)) for (const i of m.items) if (i.pdNo === pdNo) i.carted = Boolean(body.carted)
    const row = mergedOrder(pot).find((r) => r.pdNo === pdNo)
    if (!row) throw new Fail(404, 'NOT_FOUND', '상품을 찾을 수 없어요.')
    return [200, row]
  }],
  ['GET', '/api/pots/:id/refunds', ({ id }) => [200, refundList(hostPot(id).pot)]],
  ['POST', '/api/pots/:id/refunds/:memberId', ({ id, memberId }) => {
    const { pot } = hostPot(id)
    const row = refundList(pot).find((r) => r.memberId === Number(memberId))
    if (!row) throw new Fail(404, 'NOT_FOUND', '환불할 사람을 찾을 수 없어요.')
    db.members.find((m) => m.id === row.memberId).refundedAt ??= new Date().toISOString()
    return [200, refundList(pot).find((r) => r.memberId === row.memberId)]
  }],

  ['GET', '/api/pots/:id/messages', ({ id, query }) => {
    const { pot } = chatPot(id)
    return [200, db.messages.filter((m) => m.potId === pot.id && m.type === 'CHAT' && m.id > (Number(query.after) || 0)).map(showMessage)]
  }],
  ['POST', '/api/pots/:id/messages', ({ id, body }) => {
    const { user, pot } = chatPot(id)
    return [201, showMessage(addMessage(pot, user, 'CHAT', body.body))]
  }],
  ['GET', '/api/pots/:id/questions', ({ id }) => {
    const user = needLogin()
    const pot = findPot(id)
    return [200, db.messages.filter((m) => m.potId === pot.id && m.type === 'QUESTION' && (pot.hostId === user.id || m.userId === user.id)).map(showQuestion)]
  }],
  ['POST', '/api/pots/:id/questions', ({ id, body }) => {
    const user = needLogin()
    return [201, showQuestion(addMessage(findPot(id), user, 'QUESTION', body.body))]
  }],
  ['POST', '/api/questions/:id/answer', ({ id, body }) => {
    const question = db.messages.find((m) => m.id === Number(id) && m.type === 'QUESTION')
    if (!question) throw new Fail(404, 'NOT_FOUND', '문의를 찾을 수 없어요.')
    const { user, pot } = hostPot(question.potId)
    if (showQuestion(question).answer) throw new Fail(409, 'ALREADY_EXISTS', '이미 답변한 문의예요.')
    addMessage(pot, user, 'ANSWER', body.body, question.id)
    return [201, showQuestion(question)]
  }],
]

function newMember(pot, user, items, paymentStatus, refundAccount = null) {
  return { id: nextId(), potId: pot.id, userId: user.id, items, paymentStatus, refundAccount, shippingShare: 0, shippingStatus: null, refundedAt: null }
}
function refundList(pot) {
  if (pot.stage !== 'CANCELED' || pot.kind !== 'BUY') return []
  return membersOf(pot)
    .filter((m) => m.userId !== pot.hostId && m.paymentStatus !== 'UNPAID')
    .map((m) => ({
      memberId: m.id,
      user: brief(m.userId),
      amount: amountOf(m) + (['REPORTED', 'CONFIRMED'].includes(m.shippingStatus) ? m.shippingShare : 0),
      refundAccount: m.refundAccount,
      refundedAt: m.refundedAt,
    }))
}

const compiled = routes.map(([method, path, run]) => {
  const names = []
  const pattern = path.replace(/:(\w+)/g, (_, name) => (names.push(name), '([^/]+)'))
  return { method, regex: new RegExp(`^${pattern}$`), names, run }
})

export async function handle(method, fullPath, body = {}) {
  await new Promise((r) => setTimeout(r, 120)) // 진짜 서버처럼 조금 기다립니다.
  const url = new URL(fullPath, 'http://mock')
  const before = JSON.stringify(db)
  try {
    expirePots()
    for (const { method: m, regex, names, run } of compiled) {
      const match = m === method && url.pathname.match(regex)
      if (!match) continue
      const params = Object.fromEntries(names.map((n, i) => [n, decodeURIComponent(match[i + 1])]))
      const [status, data = null] = await run({ ...params, query: Object.fromEntries(url.searchParams), body })
      if (JSON.stringify(db) !== before) save()
      return { status, body: structuredClone(data) }
    }
    throw new Fail(404, 'NOT_FOUND', '없는 주소예요.')
  } catch (e) {
    if (!(e instanceof Fail)) throw e
    return { status: e.status, body: { error: { code: e.code, message: e.message } } }
  }
}
