// 백엔드가 준비되기 전까지 쓰는 가짜 API입니다. 데이터는 이 브라우저의 localStorage에만 저장됩니다.
// 규칙은 명세서와 같으므로, 진짜 백엔드를 만들 때 참고용으로 써도 됩니다.
import { COURIERS, TRACK_HOURS, FREE_SHIPPING, SHIPPING_FEE, SPLIT_HOURS, WAIT_HOURS, RECEIVE_HOURS, RECEIPT_PROBLEMS, REOPEN_HOURS, LIMIT_HOURS, TOTAL_HOURS, DEFAULT_HOURS, PROFILE_LOCK_DAYS, MAX_FLOOR, MAX_NICKNAME, PAGE_SIZE, KINDS, STATUSES, REAL_ACCOUNT, HOLD_MINUTES, MAX_PHOTOS } from '../config'
import { toZones } from '../dorms'
import { dateOnly, dateTime, duration, pricePerPiece, safeUrl, won } from '../format'
import { seed, CATALOG } from './seed'

const KEY = 'dorm-pot-mock-1'
const TRIAL_SCHOOL = '카이스트' // 예시 데이터의 학교
let db = load()
if (REAL_ACCOUNT) db.sessionUserId = null // 누구인지는 진짜 백엔드가 알려 줍니다(enterAs).

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY))
    return saved ? { notifications: [], ...saved } : seed() // 알림이 생기기 전에 저장한 데이터도 이어서 씁니다.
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
export const trialUsers = () => db.users.map((u) => ({ id: u.id, label: `${u.nickname} (${showHome(u).dormName ?? '자취'})` }))
export function trialLogin(id) {
  db.sessionUserId = id
  save()
}
// 진짜 백엔드로 로그인한 사람(api.js의 toUser)이 이 가짜 API의 팟을 쓸 수 있게 합니다. null이면 로그아웃입니다.
export function enterAs(account) {
  db.sessionUserId = account?.id ?? null
  if (account) {
    const { id, email, nickname, floor, zone, dorm } = account
    // 다른 학교의 권역과 기숙사는 예시 데이터에 없으므로 더해 둡니다.
    if (!zoneOf(zone.id)) db.zones.push({ ...zone, example: true })
    if (dorm && !dormOf(dorm.id)) db.dorms.push({ ...dorm, zoneId: zone.id, example: true })
    const user = { id, email, nickname, floor, dormId: dorm?.id ?? null, zoneId: zone.id }
    if (userOf(id)) Object.assign(userOf(id), user)
    else db.users.push(user)
  }
  save()
}
export function trialReset() {
  db = seed()
  dormsLoading = null // 처음으로 돌린 뒤에도 팀 DB의 목록을 다시 읽습니다.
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
const zoneIdOf = (user) => dormOf(user.dormId)?.zoneId ?? user.zoneId // 자취생은 기숙사(dormId)가 null이고 권역만 있습니다.
const userOf = (id) => db.users.find((u) => u.id === id)
const membersOf = (pot) => db.members.filter((m) => m.potId === pot.id && !m.left)
const everMembersOf = (pot) => db.members.filter((m) => m.potId === pot.id) // 배송비를 나누지 않고 빠진 사람(left)까지
const amountOf = (m) => sum(m.items, (i) => i.unitPrice * i.quantity)
// 품절로 빠져 돌려줘야 하는 금액. cuts: [{ name, unitPrice, quantity }]
const cutAmount = (m) => sum(m.cuts ?? [], (c) => c.unitPrice * c.quantity)
// 다이소 상품은 상품 정보의 사진을, 한 가지 상품 팟은 총대가 올린 첫 사진을 씁니다.
const photoOf = (pot, item) => (item.pdNo ? db.products.find((p) => p.pdNo === item.pdNo)?.imageUrl : pot.photos?.[0]) ?? null
const quantityOf = (m) => sum(m.items, (i) => i.quantity)
const brief = (id) => ({ id, nickname: userOf(id).nickname })
// 알림을 쌓습니다. 행동한 본인에게는 보내지 않습니다. 메일이나 알림톡을 더하면 여기에서 함께 보내면 됩니다.
function notify(pot, userIds, type, message, actorId) {
  for (const userId of new Set(userIds)) {
    if (userId !== actorId) db.notifications.push({ id: nextId(), userId, potId: pot.id, type, message, createdAt: new Date().toISOString(), readAt: null })
  }
}
// 확정된 자리와, 입금이나 확인을 기다리는 자리를 나눠 셉니다. 단일 품목은 사람 대신 개수로 셉니다.
function seatsOf(pot) {
  const count = (list) => (pot.buyType === 'SINGLE' ? sum(list, quantityOf) : list.length)
  const members = membersOf(pot)
  const confirmed = count(members.filter((m) => m.paymentStatus === 'CONFIRMED'))
  return { confirmed, waiting: count(members) - confirmed, max: pot.buyType === 'SINGLE' ? pot.goalQuantity : pot.maxMembers }
}
const isFull = (pot) =>
  pot.buyType === 'SINGLE' ? sum(membersOf(pot), quantityOf) >= pot.goalQuantity : membersOf(pot).length >= pot.maxMembers

// 지금까지 정한 모집 기간(분). 연장하면 늘어나고, 총대의 응답을 기다린 시간은 넣지 않습니다. 이 값이 생기기 전에 만든 팟은 기본값으로 봅니다.
const recruitOf = (pot) => pot.recruitMinutes ?? DEFAULT_HOURS[pot.kind] * 60
// 더 연장할 수 있는 시간(시간 단위). 1시간이 안 되는 나머지는 버립니다.
const extendLeft = (pot) => Math.max(0, Math.floor((TOTAL_HOURS[pot.kind] * 60 - recruitOf(pot)) / 60))

// 캡처 서버가 켜져 있으면 진짜 배송 상태를 읽습니다. 꺼져 있으면 예시이고, 송장번호가 6으로 끝나면 배달 완료입니다.
async function readTracking(code, trackingNo) {
  if (import.meta.env.VITE_CAPTURE_API !== 'true') {
    const done = trackingNo.endsWith('6')
    return { status: 'OK', level: done ? 6 : 3, done, text: done ? '배달 완료' : '간선 상차', where: '대전 허브', time: null }
  }
  const res = await fetch('/api/products/track', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code, trackingNo }) }).catch(() => null)
  return (res?.ok && await res.json().catch(() => null)) || { status: 'UNKNOWN' }
}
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
function showAccount(u) {
  const { dormName, zoneName, floor } = showHome(u)
  return {
    id: u.id, email: u.email, nickname: u.nickname, floor, schoolName: TRIAL_SCHOOL,
    dormId: u.dormId, dormName, zoneId: zoneIdOf(u), zoneName,
    nicknameChangeableAt: lockedUntil(u.nicknameChangedAt), dormChangeableAt: lockedUntil(u.dormChangedAt),
  }
}
const showHome = (u) => ({ zoneName: zoneOf(zoneIdOf(u)).name, dormName: dormOf(u.dormId)?.name ?? null, floor: u.floor ?? null })
// 마지막으로 바꾼 때부터 PROFILE_LOCK_DAYS가 지나야 다시 바꿀 수 있습니다. 가입할 때 정한 것은 바꾼 것으로 세지 않습니다.
function lockedUntil(changedAt) {
  const until = changedAt && new Date(changedAt).getTime() + PROFILE_LOCK_DAYS * 86400000
  return until > Date.now() ? new Date(until).toISOString() : null
}
function showMember(m, pot, viewer) {
  const out = { id: m.id, user: brief(m.userId) }
  if (viewer && (viewer.id === m.userId || viewer.id === pot.hostId)) {
    Object.assign(out, {
      items: m.items.map((i) => ({ ...i, imageUrl: photoOf(pot, i) })),
      amount: amountOf(m),
      quantity: quantityOf(m),
      paymentStatus: m.paymentStatus,
      shippingShare: m.shippingShare,
      shippingStatus: m.shippingStatus,
      splitConsent: m.splitConsent ?? null,
      left: Boolean(m.left),
      leftReason: m.leftReason ?? null,
      cuts: m.cuts ?? [],
      mayLeave: Boolean(m.mayLeave) && pot.stage === 'RECRUITING',
      refundDue: dueTo(pot, m),
      refundAccount: m.refundAccount,
      refundedAt: m.refundedAt,
      holdUntil: m.holdUntil,
      receipt: m.receipt ?? null, // 수령 확인: null(대답 전), RECEIVED, AUTO(시간이 지나 자동), PROBLEM
      receiptProblem: m.receiptProblem ?? null,
    })
  }
  return out
}
function showPot(pot, viewer) {
  const members = membersOf(pot)
  const mine = viewer && (membersOf(pot).find((m) => m.userId === viewer.id) ?? everMembersOf(pot).findLast((m) => m.userId === viewer.id))
  const isHost = viewer?.id === pot.hostId
  const { hostId, zoneId, dormId, bankAccount, recruitMinutes: _, courier = null, trackingNo = null, tracking = null, ...rest } = pot
  const inside = isHost || Boolean(mine && !mine.left)
  return {
    ...rest,
    itemPrice: pot.itemPrice ?? (pot.unitPrice ? pot.unitPrice * pot.goalQuantity : null), // 물품가와 배송비를 나눠 적기 전에 만든 팟
    shippingFee: pot.shippingFee ?? 0,
    photos: pot.photos ?? [], // 사진 기능이 생기기 전에 만든 팟에는 없습니다.
    host: brief(hostId),
    zone: zoneOf(zoneId),
    dorm: dormId ? { id: dormId, name: dormOf(dormId).name } : null,
    memberCount: members.length,
    seats: seatsOf(pot),
    totalQuantity: sum(members, quantityOf),
    totalAmount: sum(members, amountOf),
    isFull: isFull(pot),
    isHost,
    ...(isHost && { recruitMinutes: recruitOf(pot), extendLeft: extendLeft(pot) }), // 총대가 보는 모집 기간
    inScope: viewer ? inScope(pot, viewer) : null,
    me: mine ? showMember(mine, pot, viewer) : null,
    ...(inside && { courier, trackingNo, tracking }), // 송장은 참여자와 총대에게만
    bankAccount: mine || isHost ? bankAccount : null, // 계좌는 참여자와 총대에게만
  }
}
const inScope = (pot, user) => (pot.dormId ? user.dormId === pot.dormId : zoneIdOf(user) === pot.zoneId)

/* ── 요청 준비 ── */
function expirePots() {
  // 입금하지 않고 시간이 지난 자리를 풉니다. 입금 완료를 누른 사람의 자리는 총대가 확인할 때까지 그대로입니다.
  for (const m of db.members.filter((m) => m.paymentStatus === 'UNPAID' && !(new Date(m.holdUntil) > Date.now()))) {
    const pot = db.pots.find((p) => p.id === m.potId)
    if (pot.stage !== 'RECRUITING') continue
    db.members = db.members.filter((x) => x !== m)
    notify(pot, [m.userId], 'HOLD_EXPIRED', `${HOLD_MINUTES}분 안에 입금 완료를 누르지 않아 자리가 풀렸어요. 이미 돈을 보냈다면 총대에게 문의해 주세요.`)
  }
  for (const pot of db.pots) {
    if (pot.stage === 'RECRUITING') {
      const seats = seatsOf(pot)
      const late = new Date(pot.deadlineAt) < Date.now()
      const filled = isFull(pot) && !seats.waiting && !pot.reopened // 다시 모집할 때는 빠질 시간을 주려고 자리가 차 있어도 기다립니다.
      // 아무도 없이 끝났을 때, 더 연장할 수 있으면 총대에게 물어보고 없으면 바로 취소합니다.
      if (late && !extendLeft(pot) && !membersOf(pot).some((m) => m.userId !== pot.hostId)) cancelPot(pot, 'DEADLINE', '모집 시간이 지나 팟이 취소됐어요.', true)
      else if (late || filled) startWaiting(pot, late ? pot.deadlineAt : Date.now())
    }
    if (pot.stage === 'DECIDING' && new Date(pot.decideUntil) < Date.now()) cancelPot(pot, 'NO_ANSWER', '총대가 시간 안에 응답하지 않아 팟이 취소됐어요.', true)
    if (pot.stage === 'ORDERING' && pot.splitUntil && new Date(pot.splitUntil) < Date.now()) {
      for (const m of membersOf(pot).filter((m) => m.splitConsent === 'PENDING')) dropOut(pot, m, '시간 안에 대답하지 않아 팟에서 빠졌어요. 상품값은 총대가 환불해 드려요.')
      settleSplit(pot)
    }
    // 답하지 않은 사람은 받은 것으로 처리합니다. 문제가 있다고 한 사람이 있으면 해결될 때까지 끝나지 않습니다.
    if (pot.stage === 'SHIPPING' && pot.receiveUntil && new Date(pot.receiveUntil) < Date.now()) {
      for (const m of receivers(pot).filter((m) => !m.receipt)) m.receipt = 'AUTO'
      finishIfReceived(pot)
    }
  }
}
// 물건을 받아야 하는 사람(총대를 뺀 참여자)
const receivers = (pot) => membersOf(pot).filter((m) => m.userId !== pot.hostId)
// 모두 받았으면 팟을 마칩니다.
function finishIfReceived(pot) {
  if (!receivers(pot).every((m) => ['RECEIVED', 'AUTO'].includes(m.receipt))) return
  pot.stage = 'DONE'
  notify(pot, [pot.hostId, ...receivers(pot).map((m) => m.userId)], 'DONE', '모두 물건을 받아 팟이 끝났어요.')
}
// 모집이 끝나면 마감이 시작되고, 정해진 시간 동안 총대의 응답을 기다립니다.
function startWaiting(pot, from) {
  Object.assign(pot, { stage: 'DECIDING', decideUntil: new Date(new Date(from).getTime() + WAIT_HOURS[pot.kind] * 3600000).toISOString() })
  notify(pot, [pot.hostId], 'DECIDE', `모집이 마감됐어요. ${dateTime(pot.decideUntil)}까지 팟을 진행하거나 기간을 연장해 주세요.`)
  notify(pot, membersOf(pot).map((m) => m.userId), 'CLOSED', '모집이 마감됐어요. 총대가 진행할지, 기간을 연장할지 곧 정해요.', pot.hostId)
}
// 배송비를 나누지 않는 사람을 팟에서 뺍니다. 환불해야 하므로 기록은 남깁니다.
function dropOut(pot, member, message) {
  Object.assign(member, { splitConsent: 'DECLINED', left: true })
  if (message) notify(pot, [member.userId], 'SPLIT_LEFT', message)
  notify(pot, [pot.hostId], 'SPLIT_LEFT', `${userOf(member.userId).nickname} 님이 빠졌어요. 상품값을 환불해 주세요.`)
}
// 모두 대답했거나 기한이 지나면 동의한 사람 수로 배송비를 나눕니다.
function settleSplit(pot) {
  const members = membersOf(pot)
  if (members.some((m) => m.splitConsent === 'PENDING')) return
  pot.splitUntil = null
  if (!members.length) { // 총대도 담은 것이 없고 아무도 동의하지 않았습니다.
    return cancelPot(pot, 'SPLIT', '배송비를 나눌 사람이 없어 팟이 취소됐어요.', true)
  }
  const share = Math.ceil(SHIPPING_FEE / members.length)
  for (const m of members) Object.assign(m, { shippingShare: share, shippingStatus: m.userId === pot.hostId ? 'CONFIRMED' : 'UNPAID' })
  const others = members.map((m) => m.userId).filter((id) => id !== pot.hostId)
  notify(pot, others, 'SPLIT_DONE', `${members.length}명이 배송비를 나눠요. ${won(share)}을 보내 주세요.`)
  notify(pot, [pot.hostId], 'SPLIT_DONE', others.length ? `${members.length}명이 배송비를 ${won(share)}씩 나눠요. 입금을 확인해 주세요.` : '배송비를 나눌 사람이 없어 총대 혼자 남았어요.')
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
function commentPot(id, visibility) {
  const user = needLogin()
  const pot = findPot(id)
  if (visibility === 'public') return { user, pot, type: 'PUBLIC' }
  if (visibility !== 'members') throw invalid('대화 종류를 다시 골라 주세요.')
  const member = membersOf(pot).find((m) => m.userId === user.id)
  if (pot.hostId !== user.id && member?.paymentStatus !== 'CONFIRMED') throw forbidden('확정된 사람만 대화할 수 있어요.')
  return { user, pot, type: 'CHAT' }
}
// 낱말을 모두 포함하는 팟을 찾습니다. 띄어쓰기와 대소문자는 가리지 않습니다.
const plain = (v) => v.normalize('NFC').toLowerCase().replace(/\s+/g, '')
function matches(pot, q) {
  const all = plain([pot.title, pot.description, pot.place, pot.category ?? '', KINDS[pot.kind], pot.buyType === 'DAISO' ? '다이소' : '', userOf(pot.hostId).nickname, scopeText(pot)].join('\n'))
  return q.split(/\s+/).every((word) => all.includes(plain(word)))
}
const scopeText = (pot) => (pot.dormId ? dormOf(pot.dormId).name : zoneOf(pot.zoneId).name)
function checkPhotos(list) {
  if (!Array.isArray(list) || list.length > MAX_PHOTOS) throw invalid(`사진은 ${MAX_PHOTOS}장까지 올릴 수 있어요.`)
  if (!list.every((p) => typeof p === 'string' && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(p) && p.length <= 200000)) throw invalid('올릴 수 없는 사진이에요.')
  // 브라우저 저장 공간이 꽉 차면 다른 내용까지 저장되지 않으므로 미리 막습니다. 진짜 서버에서는 사진을 따로 저장합니다.
  if (list.length && JSON.stringify(db).length + JSON.stringify(list).length > 2000000) throw invalid('체험 모드에 사진을 더 저장할 수 없어요. 사진을 빼거나 "예시 처음으로"를 눌러 주세요.')
  return list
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
      const row = map.get(key) ?? { pdNo: i.pdNo, name: i.name, unitPrice: i.unitPrice, imageUrl: photoOf(pot, i), quantity: 0, amount: 0, carted: true }
      row.carted &&= i.carted // 담은 뒤에 수량이 늘었으면 다시 확인하게 합니다.
      row.quantity += i.quantity
      row.amount += i.unitPrice * i.quantity
      map.set(key, row)
    }
  }
  return [...map.values()]
}
const showComment = (m, pot) => ({ id: m.id, parentId: m.parentId, user: brief(m.userId), isHost: m.userId === pot.hostId, body: m.body, createdAt: m.createdAt })
function checkNickname(value, userId) {
  const nickname = text(value, MAX_NICKNAME, '닉네임')
  if (db.users.some((u) => u.nickname === nickname && u.id !== userId)) throw new Fail(409, 'ALREADY_EXISTS', '이미 쓰고 있는 닉네임이에요.')
  return nickname
}
// 기숙사에 살면 dormId와 floor를, 자취하면 zoneId만 받습니다.
function checkHome({ dormId = null, zoneId, floor }) {
  if (dormId !== null) {
    if (!dormOf(dormId)) throw invalid('우리 학교 기숙사나 권역을 골라 주세요.')
    return { dormId, zoneId: dormOf(dormId).zoneId, floor: whole(floor, 1, MAX_FLOOR, '층') }
  }
  if (!zoneOf(zoneId)) throw invalid('우리 학교 기숙사나 권역을 골라 주세요.')
  return { dormId, zoneId, floor: null }
}
function checkEmail(value) {
  const email = text(value, 255, '학교 메일').toLowerCase()
  const [id, domain, ...rest] = email.split('@')
  if (!/^[a-z0-9._+-]+$/.test(id) || domain !== 'kaist.ac.kr' || rest.length) throw invalid('체험 모드에서는 아이디@kaist.ac.kr 주소만 쓸 수 있어요.')
  return email
}

// 비밀번호는 그대로 저장하지 않고 되돌릴 수 없는 값으로 바꿔 저장합니다. 진짜 서버에서는 bcrypt 같은 도구를 씁니다.
async function hashPassword(email, password) {
  if (!globalThis.crypto?.subtle) return null // https나 localhost가 아니면 쓸 수 없어 확인을 건너뜁니다.
  const bytes = (t) => new TextEncoder().encode(t)
  const key = await crypto.subtle.importKey('raw', bytes(password), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: bytes(email), iterations: 100000 }, key, 256)
  return btoa(String.fromCharCode(...new Uint8Array(bits)))
}

// 권역과 기숙사는 팀 DB의 목록을 씁니다. 백엔드에 연결되지 않으면 예시 데이터에 든 같은 목록을 씁니다.
let dormsLoading = null
const loadDorms = () => (dormsLoading ??= fetchDorms())
async function fetchDorms() {
  const data = await fetch('/api/dorms', { signal: AbortSignal.timeout(5000) }).then((r) => (r.ok ? r.json() : null)).catch(() => null)
  const zones = toZones(data, TRIAL_SCHOOL)
  if (!zones.some((z) => z.dorms?.length)) {
    console.warn('백엔드에서 우리 학교 기숙사 목록을 읽지 못해 예시 데이터의 목록을 보여 줍니다.')
    dormsLoading = null // 다음에 다시 읽습니다.
    return
  }
  // 예시 데이터가 쓰는 곳은 지우지 않고 목록에서만 감춥니다.
  const merge = (fresh, old) => [...fresh, ...old.filter((o) => !fresh.some((f) => f.id === o.id)).map((o) => ({ ...o, example: true }))]
  db.zones = merge(zones.map(({ id, name }) => ({ id, name })), db.zones)
  db.dorms = merge(zones.flatMap((z) => z.dorms.map(({ id, name }) => ({ id, name, zoneId: z.id }))), db.dorms)
}

if (!REAL_ACCOUNT) loadDorms() // 사이트를 열 때 미리 읽어 둡니다.

/* ── 주소별 동작: [방식, 주소, 함수] ── */
const routes = [
  ['POST', '/api/auth/send-code', ({ body }) => {
    checkEmail(body.email)
    return [200, { ok: true }]
  }],
  ['POST', '/api/auth/verify-code', ({ body }) => {
    const email = checkEmail(body.email)
    if (body.code !== '123456') throw new Fail(422, 'CODE_INVALID', '인증번호가 틀렸거나 만료됐어요.')
    db.verifiedEmail = email
    db.sessionUserId = db.users.find((u) => u.email === email)?.id ?? null // 이미 가입한 사람은 바로 로그인됩니다.
    return [200, { verified: true }]
  }],
  ['POST', '/api/auth/signup', async ({ body }) => {
    const email = db.verifiedEmail
    if (!email) throw forbidden('학교 메일 인증을 먼저 해주세요.')
    if (db.users.some((u) => u.email === email)) throw new Fail(409, 'CONFLICT', '이미 가입한 메일이에요.')
    if (String(body.password ?? '').length < 8) throw invalid('비밀번호는 8자 이상으로 정해 주세요.')
    const nickname = checkNickname(body.nickname)
    const user = { id: nextId(), email, passwordHash: await hashPassword(email, body.password), nickname, ...checkHome(body) }
    db.users.push(user)
    db.sessionUserId = user.id
    db.verifiedEmail = null
    return [201, { user: showAccount(user) }]
  }],
  ['POST', '/api/auth/login', async ({ body }) => {
    const user = db.users.find((u) => u.email === String(body.email).trim().toLowerCase())
    const wrong = new Fail(401, 'LOGIN_REQUIRED', '메일이나 비밀번호가 맞지 않아요.')
    if (!user || !body.password) throw wrong
    if (user.passwordHash && user.passwordHash !== await hashPassword(user.email, body.password)) throw wrong // 예시 사람은 비밀번호가 없습니다.
    db.sessionUserId = user.id
    return [200, { user: showAccount(user) }]
  }],
  ['POST', '/api/auth/logout', () => {
    needLogin()
    db.sessionUserId = null
    return [200, { ok: true }]
  }],
  ['GET', '/api/dorms', async () => {
    // 백엔드가 쉬다가 깨어나면 몇 초 걸립니다. 0.3초만 기다리고, 늦으면 가지고 있는 목록을 먼저 보여 줍니다.
    await Promise.race([loadDorms(), new Promise((r) => setTimeout(r, 300))])
    return [200, { dorms: db.dorms.filter((d) => !d.example).map(({ id, name, zoneId }) => ({ id, name, zoneId, zoneName: zoneOf(zoneId).name, schoolName: TRIAL_SCHOOL })) }]
  }],
  ['GET', '/api/me', () => [200, { user: showAccount(needLogin()), myPots: [], joinedPots: [] }]],
  ['PATCH', '/api/me', ({ body }) => {
    const user = needLogin()
    const nickname = checkNickname(body.nickname, user.id)
    const home = checkHome(body) // 층은 언제든 바꿀 수 있습니다.
    const change = (key, changed, label) => {
      if (!changed) return {}
      const until = lockedUntil(user[key])
      if (until) throw new Fail(409, 'CHANGE_LOCKED', `${label} ${dateOnly(until)}부터 다시 바꿀 수 있어요.`)
      return { [key]: new Date().toISOString() }
    }
    const moved = home.dormId !== user.dormId || home.zoneId !== zoneIdOf(user)
    Object.assign(user, { ...change('nicknameChangedAt', nickname !== user.nickname, '닉네임은'), ...change('dormChangedAt', moved, '사는 곳은'), nickname, ...home })
    return [200, { user: showAccount(user) }]
  }],

  ['GET', '/api/pots', ({ query }) => {
    const viewer = query.mine === 'true' ? needLogin() : session()
    const q = (query.q ?? '').trim()
    const page = Number(query.page) || 1
    const stages = STATUSES[query.status ?? 'RECRUITING']?.stages
    if (!stages) throw invalid('팟 상태를 다시 골라 주세요.')
    const list = db.pots
      .filter((p) => !query.kind || p.kind === query.kind)
      .filter((p) => stages.includes(p.stage))
      .filter((p) => !query.zoneId || p.zoneId === Number(query.zoneId))
      .filter((p) => !query.dormId || inScope(p, { dormId: Number(query.dormId) })) // 그 기숙사 사람이 참여할 수 있는 팟
      .filter((p) => query.mine !== 'true' || p.hostId === viewer.id || everMembersOf(p).some((m) => m.userId === viewer.id))
      .filter((p) => matches(p, q))
      .sort(query.sort === 'DEADLINE' ? byDeadline : (a, b) => b.id - a.id)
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
    // 세탁은 기숙사로 고정하고 나머지는 권역 전체와 내 기숙사 중에 고른 대로 합니다.
    const dormOnly = body.kind === 'WASH' || body.scope === 'DORM'
    if (dormOnly && !user.dormId) throw invalid('기숙사에 사는 사람만 기숙사 팟을 만들 수 있어요.')
    const pot = {
      id: nextId(),
      hostId: user.id,
      kind: body.kind,
      buyType: buy ? body.buyType : null,
      title: text(body.title, 40, '제목'),
      description: text(body.description, 300, '설명', false),
      zoneId: zoneIdOf(user),
      dormId: dormOnly ? user.dormId : null,
      place: text(body.place, 40, '만날 장소'),
      deadlineAt: new Date(deadline).toISOString(),
      recruitMinutes: Math.min(LIMIT_HOURS[body.kind] * 60, Math.round((deadline - Date.now()) / 60000)), // 연장하면 늘어납니다.
      maxMembers: single ? null : whole(body.maxMembers, 2, 30, '최대 인원'),
      stage: 'RECRUITING',
      cancelReason: null,
      bankAccount: buy ? text(body.bankAccount, 60, '입금받을 계좌') : null,
      courier: null, // 택배사 이름
      trackingNo: null, // 송장번호
      tracking: null, // 마지막으로 확인한 배송 상태
      decideUntil: null, // 마감된 팟: 총대의 응답을 기다리는 시간
      splitUntil: null, // 배송비 나누기: 대답을 기다리는 시간
      photos: buy ? checkPhotos(body.photos ?? []) : [],
      link: single ? safeUrl(body.link) : null,
      category: single ? text(body.category, 20, '품목 종류') : null,
      itemPrice: single ? whole(body.itemPrice, 1, 10000000, '상품 전체 가격') : null,
      shippingFee: single ? whole(body.shippingFee, 0, 100000, '배송비') : null,
      goalQuantity: single ? whole(body.goalQuantity, 1, 999, '상품 전체 개수') : null,
      perUserLimit: single ? whole(body.perUserLimit, 1, 999, '한 사람이 살 수 있는 최대 개수') : null,
    }
    pot.unitPrice = single ? pricePerPiece(pot) : null // 한 개 금액은 서버가 계산합니다.
    db.pots.push(pot)
    if (!buy) db.members.push(newMember(pot, user, [], 'CONFIRMED'))
    return [201, showPot(pot, user)]
  }],
  ['GET', '/api/pots/:id', ({ id }) => {
    const pot = findPot(id)
    const viewer = session()
    return [200, { ...showPot(pot, viewer), members: membersOf(pot).map((m) => showMember(m, pot, viewer)) }]
  }],
  // 사람의 정보입니다. 팟에 참여하지 않았어도 로그인한 사람이면 볼 수 있습니다.
  // 층은 개인정보라 로그인 없이 열리는 팟 상세에는 넣지 않고 여기에서만 줍니다.
  ['GET', '/api/users/:id', ({ id }) => {
    needLogin()
    const target = db.users.find((u) => String(u.id) === id)
    if (!target) throw new Fail(404, 'NOT_FOUND', '없는 회원이에요.')
    return [200, { profile: showHome(target) }]
  }],
 // 체험 모드에서는 사진을 읽지 않고 예시를 돌려줍니다.
  ['POST', '/api/products/capture', ({ body }) => {
    needLogin()
    if (body.potId) { // 주문 대조 예시: 첫 상품은 수량이 다르고 마지막 상품은 빠져 있습니다.
      const rows = mergedOrder(hostPot(body.potId).pot)
      const items = rows.map((r, n) => ({ name: r.name, price: r.unitPrice, quantity: r.quantity + (n === 0 ? 1 : 0), needsCheck: false }))
      return [200, { items: items.length > 2 ? items.slice(0, -1) : items }]
    }
    return [200, { items: [
      { name: '신년양 개운법 스티커 4매입', price: 1000, quantity: 1, needsCheck: false },
      { name: '신년양 인형 도어벨 달', price: 2000, quantity: 3, needsCheck: false },
      { name: '네오셀 알카라인 건전지 AA 16개입', price: null, quantity: 1, needsCheck: true },
    ] }]
  }],
  // 체험 모드의 예시 상품은 모두 살 수 있다고 답합니다.
  ['POST', '/api/products/read-page', () => {
    needLogin()
    return [200, { product: { name: '제주 삼다수, 2L, 12개', category: '식품·음료', count: 12, pieces: 12, packs: 1, price: 13200, shippingFee: null, photo: null } }]
  }],
  ['POST', '/api/products/stock', ({ body }) => [200, { items: body.pdNos.map((pdNo) => ({ pdNo, status: 'OK', left: 999 })) }]],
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
    if (isFull(pot)) throw new Fail(409, 'POT_FULL', '방금 다른 사람이 먼저 자리를 맡았어요.')

    let items = []
    if (pot.kind === 'BUY') {
      if (!Array.isArray(body?.items) || !body.items.length) throw invalid('상품을 골라 주세요.')
      if (pot.buyType === 'SINGLE') {
        const quantity = whole(body.items[0].quantity, 1, pot.perUserLimit, '수량')
        if (quantity > pot.goalQuantity - sum(membersOf(pot), quantityOf)) throw new Fail(409, 'POT_FULL', '남은 수량보다 많아요.')
        items = [{ pdNo: null, name: pot.title, unitPrice: pot.unitPrice, quantity, carted: false }]
      } else {
        items = daisoItems(body.items)
      }
    }
    const paid = pot.kind !== 'BUY' || isHost // 돈을 보낼 필요가 없으면 바로 확정
    const refundAccount = paid ? null : text(body.refundAccount, 60, '환불받을 계좌')
    const member = newMember(pot, user, items, paid ? 'CONFIRMED' : 'UNPAID', refundAccount)
    db.members.push(member)
    if (paid) notify(pot, [pot.hostId], 'JOINED', `${user.nickname} 님이 팟에 참여했어요.`, user.id) // 공동구매는 입금 완료를 누를 때 알립니다.
    return [201, { ...showMember(member, pot, user), bankAccount: pot.bankAccount }]
  }],
  // 다이소 팟의 총대가 담은 상품을 통째로 바꿉니다. 총대는 입금하지 않으므로 모집 중에는 언제든 고칠 수 있습니다.
  ['PATCH', '/api/pots/:id/members/me', ({ id, body }) => {
    const { user, pot, member } = myMember(id)
    if (pot.hostId !== user.id) throw forbidden('총대만 할 수 있어요.')
    if (pot.buyType !== 'DAISO' || pot.stage !== 'RECRUITING') throw wrongStage()
    if (!Array.isArray(body.items)) throw invalid('상품을 골라 주세요.')
    member.items = daisoItems(body.items, member.items)
    if (!member.items.length) db.members = db.members.filter((m) => m !== member)
    return [200, showPot(pot, user)]
  }],
  // 참여자가 물건을 받았는지 답합니다. 총대가 나눠 줬다고 하기 전에도 받았다고는 할 수 있습니다.
  ['POST', '/api/pots/:id/members/me/receipt', ({ id, body }) => {
    const { user, pot, member } = myMember(id)
    if (pot.kind !== 'BUY' || pot.stage !== 'SHIPPING' || pot.hostId === user.id || member.receipt === 'RECEIVED') throw wrongStage()
    if (body.received === true) {
      Object.assign(member, { receipt: 'RECEIVED', receiptProblem: null, receivedAt: new Date().toISOString() })
      notify(pot, [pot.hostId], 'RECEIVED', `${user.nickname} 님이 물건을 받았다고 했어요.`)
      finishIfReceived(pot)
    } else {
      if (!pot.receiveUntil) throw wrongStage()
      if (!Object.hasOwn(RECEIPT_PROBLEMS, body.problem)) throw invalid('어떤 문제인지 골라 주세요.')
      Object.assign(member, { receipt: 'PROBLEM', receiptProblem: body.problem })
      notify(pot, [pot.hostId], 'RECEIPT_PROBLEM', `${user.nickname} 님이 문제를 알렸어요. ${RECEIPT_PROBLEMS[body.problem]} 팟원 대화에서 이야기해 주세요.`)
    }
    return [200, showMember(member, pot, user)]
  }],
  ['DELETE', '/api/pots/:id/members/me', ({ id }) => {
    const { user, pot, member } = myMember(id)
    if (pot.stage !== 'RECRUITING') throw wrongStage()
    if (pot.kind !== 'BUY' && pot.hostId === user.id) throw forbidden('총대는 팟을 취소해 주세요.')
    if (member.mayLeave && pot.hostId !== user.id && member.paymentStatus !== 'UNPAID') {
      Object.assign(member, { left: true, leftReason: 'SELF' })
      notify(pot, [pot.hostId], 'LEFT', `${user.nickname} 님이 팟에서 빠졌어요. 상품값을 환불해 주세요.`, user.id)
      return [204]
    }
    if (pot.kind === 'BUY' && pot.hostId !== user.id && member.paymentStatus !== 'UNPAID') throw new Fail(409, 'WRONG_STAGE', '입금한 뒤에는 총대에게 문의해 주세요.')
    db.members = db.members.filter((m) => m !== member)
    if (member.paymentStatus === 'CONFIRMED') notify(pot, [pot.hostId], 'LEFT', `${user.nickname} 님이 참여를 취소했어요.`, user.id)
    return [204]
  }],
  ['POST', '/api/pots/:id/members/me/payment', ({ id, body }) => {
    const joined = membersOf(findPot(id)).some((m) => m.userId === needLogin().id)
    if (!joined) throw new Fail(409, 'HOLD_EXPIRED', '시간이 지나 자리가 풀렸어요. 이미 돈을 보냈다면 총대에게 문의해 주세요.')
    const { user, pot, member } = myMember(id)
    const key = statusKey(body.target)
    if (isOver(pot) || member[key] !== 'UNPAID') throw wrongStage()
    member[key] = 'REPORTED'
    member.holdUntil = null
    notify(pot, [pot.hostId], 'PAYMENT_REPORTED', `${user.nickname} 님이 ${body.target === 'SHIPPING' ? '배송비를' : '상품값을'} 보냈어요. 입금을 확인해 주세요.`, user.id)
    return [200, showMember(member, pot, user)]
  }],

  ['POST', '/api/pots/:id/members/:memberId/confirm', ({ id, memberId, body }) => {
    const { user, pot } = hostPot(id)
    const member = membersOf(pot).find((m) => m.id === Number(memberId))
    if (!member) throw new Fail(404, 'NOT_FOUND', '참여자를 찾을 수 없어요.')
    const key = statusKey(body.target)
    if (isOver(pot) || member[key] !== 'REPORTED') throw wrongStage()
    member[key] = 'CONFIRMED'
    notify(pot, [member.userId], 'PAYMENT_CONFIRMED', body.target === 'SHIPPING' ? '총대가 배송비 입금을 확인했어요.' : '총대가 입금을 확인했어요. 이제 팟원 대화에 참여할 수 있어요.', user.id)
    return [200, showMember(member, pot, user)]
  }],
  ['POST', '/api/pots/:id/close', ({ id }) => {
    const { user, pot } = hostPot(id)
    if (!['RECRUITING', 'DECIDING'].includes(pot.stage)) throw wrongStage()
    if (pot.kind !== 'BUY') {
      Object.assign(pot, { stage: 'ONGOING', decideUntil: null })
      notify(pot, membersOf(pot).map((m) => m.userId), 'CLOSED', '팟이 시작됐어요.', user.id)
      return [200, showPot(pot, user)]
    }
    const members = readyMembers(pot)
    if (pot.buyType === 'DAISO' && sum(members, amountOf) < FREE_SHIPPING) throw new Fail(409, 'SHORTFALL', `${won(FREE_SHIPPING)}이 안 돼요. 배송비를 어떻게 할지 골라 주세요.`)
    notify(pot, members.map((m) => m.userId), 'CLOSED', pot.stage === 'DECIDING' ? '총대가 곧 주문해요.' : '모집이 마감됐어요. 총대가 곧 주문해요.', user.id)
    Object.assign(pot, { stage: 'ORDERING', decideUntil: null })
    return [200, showPot(pot, user)]
  }],
  // 품절 상품을 빼고 다시 모집합니다. items: [{ pdNo, left }]. left는 아직 살 수 있는 개수이고, 먼저 참여한 사람부터 갖습니다.
  // 다시 모집하는 동안에는 이미 입금한 사람도 환불받고 빠질 수 있습니다. 진짜 서버에서는 left도 서버가 직접 확인합니다.
  ['POST', '/api/pots/:id/sold-out', ({ id, body }) => {
    const { user, pot } = hostPot(id)
    if (pot.buyType !== 'DAISO' || pot.splitUntil || !['RECRUITING', 'DECIDING', 'ORDERING'].includes(pot.stage)) throw wrongStage()
    const members = readyMembers(pot)
    if (!Array.isArray(body.items) || !body.items.length) throw invalid('품절된 상품을 골라 주세요.')
    const gone = body.items.map(({ pdNo, left }) => ({ pdNo, left: whole(left ?? 0, 0, 999, '남은 수량') }))
    if (!gone.every((g) => members.some((m) => m.items.some((i) => i.pdNo === g.pdNo)))) throw new Fail(404, 'NOT_FOUND', '상품을 찾을 수 없어요.')
    const deadline = Math.max(new Date(pot.deadlineAt).getTime(), Date.now() + REOPEN_HOURS * 3600000)
    // 품절 재모집은 참여자가 빠질 시간이 필요해서 총 기간을 다 썼어도 할 수 있습니다. 늘어난 만큼은 모집 기간에 더합니다.
    const added = Math.round((deadline - Math.max(new Date(pot.deadlineAt).getTime(), Date.now())) / 60000)
    Object.assign(pot, { stage: 'RECRUITING', reopened: true, decideUntil: null, deadlineAt: new Date(deadline).toISOString(), recruitMinutes: recruitOf(pot) + added })
    for (const m of members) {
      const cuts = []
      for (const g of gone) {
        const item = m.items.find((i) => i.pdNo === g.pdNo)
        if (!item) continue
        const keep = Math.min(item.quantity, g.left)
        g.left -= keep
        if (keep < item.quantity) cuts.push({ name: item.name, unitPrice: item.unitPrice, quantity: item.quantity - keep })
        item.quantity = keep
      }
      m.items = m.items.filter((i) => i.quantity)
      const names = cuts.map((c) => `‘${c.name}’`).join(', ')
      // 배송비를 이미 나눴다면 처음부터 다시 정합니다. 보낸 배송비는 돌려줍니다.
      if (['REPORTED', 'CONFIRMED'].includes(m.shippingStatus)) cuts.push({ name: '나눠 낸 배송비', unitPrice: m.shippingShare, quantity: 1, shipping: true })
      Object.assign(m, { shippingShare: 0, shippingStatus: null, splitConsent: null, mayLeave: true })
      if (m.userId === pot.hostId) { // 총대는 환불할 것이 없습니다. 남은 상품이 없으면 다시 담을 수 있게 기록을 지웁니다.
        if (!m.items.length) db.members = db.members.filter((x) => x !== m)
        continue
      }
      m.cuts = [...(m.cuts ?? []), ...cuts]
      const back = sum(cuts, (c) => c.unitPrice * c.quantity)
      const refund = back ? ` ${won(back)}은 총대가 환불해 드려요.` : ''
      if (!m.items.length) Object.assign(m, { left: true, leftReason: 'SOLD_OUT' })
      notify(pot, [m.userId], 'SOLD_OUT', `${names ? `${names} 상품이 품절이라 빠졌어요.` : '품절된 상품이 있어 다시 모집해요.'}${refund} ${m.left ? '원하면 다른 상품으로 다시 참여할 수 있어요.' : `${dateTime(pot.deadlineAt)}까지는 환불받고 빠질 수 있어요.`}`, user.id)
    }
    return [200, showPot(pot, user)]
  }],
  // 모집 기간을 연장합니다. 횟수 제한은 없고, 처음 기간까지 모두 더해 TOTAL_HOURS를 넘을 수 없습니다.
  // 마감된 팟은 지금부터, 아직 모집 중인 팟은 정해 둔 마감 시간부터 늘어납니다.
  ['POST', '/api/pots/:id/extend', ({ id, body }) => {
    const { user, pot } = hostPot(id)
    if (!['RECRUITING', 'DECIDING'].includes(pot.stage)) throw wrongStage()
    if (isFull(pot)) throw new Fail(409, 'POT_FULL', '자리가 모두 차서 연장해도 더 참여할 수 없어요.')
    const left = extendLeft(pot)
    if (!left) throw new Fail(409, 'EXTEND_LIMIT', `최대 ${duration(TOTAL_HOURS[pot.kind] * 60)}을 모두 써서 더 연장할 수 없어요.`)
    const hours = Number(body.hours)
    if (!Number.isInteger(hours) || hours < 1 || hours > left) throw invalid(`${duration(left * 60)}까지만 더 연장할 수 있어요.`)
    const from = Math.max(new Date(pot.deadlineAt).getTime(), Date.now())
    Object.assign(pot, { stage: 'RECRUITING', decideUntil: null, deadlineAt: new Date(from + hours * 3600000).toISOString(), recruitMinutes: recruitOf(pot) + hours * 60 })
    for (const m of membersOf(pot)) {
      if (pot.kind === 'BUY') m.mayLeave = true // 처음 약속보다 길어졌으므로, 입금한 사람도 환불받고 빠질 수 있습니다.
      const out = pot.kind === 'BUY' && m.paymentStatus !== 'UNPAID' ? ' 원하지 않으면 그 전에 환불받고 빠질 수 있어요.' : ''
      notify(pot, [m.userId], 'EXTENDED', `총대가 모집 기간을 ${duration(hours * 60)} 연장했어요. ${dateTime(pot.deadlineAt)}에 마감돼요.${out}`, user.id)
    }
    return [200, showPot(pot, user)]
  }],
  // 다이소 팟이 3만 원이 안 될 때 총대가 배송비 나누기, 혼자 내기 중에 고릅니다. 기간 연장은 위의 extend, 그만두기는 cancel을 씁니다.
  ['POST', '/api/pots/:id/shortfall', ({ id, body }) => {
    const { user, pot } = hostPot(id)
    if (pot.buyType !== 'DAISO' || !['RECRUITING', 'DECIDING'].includes(pot.stage)) throw wrongStage()
    const everyone = membersOf(pot).map((m) => m.userId)
    const time = (value, hours, label) => {
      const t = new Date(value).getTime()
      if (!(t > Date.now() && t <= Date.now() + hours * 3600000 + 60000)) throw invalid(`${label}을 다시 확인해 주세요.`)
      return new Date(t).toISOString()
    }
    if (!['split', 'host'].includes(body.decision)) throw invalid('어떻게 할지 골라 주세요.')
    const members = readyMembers(pot)
    if (sum(members, amountOf) >= FREE_SHIPPING) throw new Fail(409, 'WRONG_STAGE', '무료배송이라 배송비가 없어요.')
    if (body.decision === 'host') { // 총대가 배송비를 모두 내고 바로 주문합니다.
      Object.assign(pot, { stage: 'ORDERING', decideUntil: null })
      const mine = members.find((m) => m.userId === pot.hostId)
      if (mine) Object.assign(mine, { shippingShare: SHIPPING_FEE, shippingStatus: 'CONFIRMED' })
      notify(pot, everyone, 'CLOSED', '총대가 배송비를 내고 주문하기로 했어요. 더 보낼 돈은 없어요.', user.id)
      return [200, showPot(pot, user)]
    }
    const splitUntil = time(body.splitDeadline, Math.max(...SPLIT_HOURS), '대답 기한')
    Object.assign(pot, { stage: 'ORDERING', splitUntil, decideUntil: null })
    for (const m of members) m.splitConsent = m.userId === pot.hostId ? 'AGREED' : 'PENDING' // 총대는 나누기를 골랐으므로 동의한 것으로 봅니다.
    notify(pot, everyone, 'SPLIT_ASKED', `3만 원이 안 돼서 배송비를 나누려고 해요. ${dateTime(splitUntil)}까지 대답해 주세요.`, user.id)
    settleSplit(pot) // 물어볼 사람이 없으면 바로 끝납니다.
    return [200, showPot(pot, user)]
  }],
  ['POST', '/api/pots/:id/split-consent', ({ id, body }) => {
    const { user, pot, member } = myMember(id)
    if (pot.stage !== 'ORDERING' || member.splitConsent !== 'PENDING') throw wrongStage()
    if (typeof body.agree !== 'boolean') throw invalid('동의할지 골라 주세요.')
    if (body.agree) {
      member.splitConsent = 'AGREED'
      notify(pot, [pot.hostId], 'SPLIT_AGREED', `${user.nickname} 님이 배송비 나누기에 동의했어요.`)
    } else dropOut(pot, member)
    settleSplit(pot)
    return [200, showMember(member, pot, user)]
  }],
  ['POST', '/api/pots/:id/shipping', ({ id, body }) => {
    const { user, pot } = hostPot(id)
    if (pot.kind !== 'BUY' || pot.splitUntil || !['ORDERING', 'SHIPPING'].includes(pot.stage)) throw wrongStage()
    const courier = COURIERS.find((c) => c.name === body.courier)
    if (!courier) throw invalid('택배사를 골라 주세요.')
    const trackingNo = String(body.trackingNo ?? '').replace(/[\s-]/g, '')
    if (!(courier.code ? /^\d{9,14}$/ : /^[A-Za-z0-9]{5,40}$/).test(trackingNo)) throw invalid('송장번호를 다시 확인해 주세요.')
    if (pot.courier === courier.name && pot.trackingNo === trackingNo) return [200, showPot(pot, user)]
    const edited = Boolean(pot.trackingNo)
    Object.assign(pot, { stage: 'SHIPPING', courier: courier.name, trackingNo, tracking: null }) // 번호가 바뀌면 배송 상태도 처음부터 확인합니다.
    notify(pot, membersOf(pot).map((m) => m.userId), 'TRACKING', edited ? '총대가 송장번호를 고쳤어요.' : '송장번호가 나왔어요. 배송 상태를 볼 수 있어요.', user.id)
    return [200, showPot(pot, user)]
  }],
  // 배송 상태는 누군가 팟을 열 때 확인하고, TRACK_HOURS 동안은 저장해 둔 것을 씁니다.
  ['POST', '/api/pots/:id/track', async ({ id }) => {
    const user = needLogin()
    const pot = findPot(id)
    if (pot.hostId !== user.id && !membersOf(pot).some((m) => m.userId === user.id)) throw forbidden('참여한 사람만 볼 수 있어요.')
    const code = COURIERS.find((c) => c.name === pot.courier)?.code
    const fresh = pot.tracking && Date.now() < new Date(pot.tracking.nextAt)
    if (pot.stage !== 'SHIPPING' || !code || pot.tracking?.done || fresh) return [200, pot.tracking ?? null]
    const { trackingNo } = pot
    const found = await readTracking(code, trackingNo)
    const now = findPot(id) // 기다리는 동안 송장이 바뀌거나 다른 사람이 먼저 확인했을 수 있습니다.
    if (now.trackingNo !== trackingNo || now.tracking?.done) return [200, now.tracking ?? null]
    const ok = found.status === 'OK'
    const wait = ok ? TRACK_HOURS * 60 : found.status === 'NO_KEY' ? 1 : 30 // 분. 확인하지 못했으면 조금 뒤에 다시 물어봅니다.
    now.tracking = { ...(ok ? found : { ...now.tracking, status: now.tracking?.level === undefined ? 'UNKNOWN' : 'OK' }), nextAt: new Date(Date.now() + wait * 60000).toISOString() }
    if (ok) now.tracking.checkedAt = new Date().toISOString()
    if (now.tracking.done) {
      notify(now, membersOf(now).map((m) => m.userId).filter((u) => u !== now.hostId), 'ARRIVED', '택배가 도착했어요. 총대와 나눔 시간을 정해 주세요.')
      notify(now, [now.hostId], 'ARRIVED', '택배가 도착했어요. 물건을 받아 팟원과 나눠 주세요.')
    }
    return [200, now.tracking]
  }],
  // 총대가 물건을 나눠 줬다고 알립니다. 팟은 참여자가 모두 받았다고 답해야 끝납니다.
  ['POST', '/api/pots/:id/handout', ({ id }) => {
    const { user, pot } = hostPot(id)
    if (pot.kind !== 'BUY' || pot.stage !== 'SHIPPING' || pot.receiveUntil) throw wrongStage()
    pot.receiveUntil = new Date(Date.now() + RECEIVE_HOURS * 3600000).toISOString()
    const waiting = receivers(pot).filter((m) => !m.receipt).map((m) => m.userId)
    notify(pot, waiting, 'HANDED_OUT', `총대가 물건을 나눠 줬어요. ${dateTime(pot.receiveUntil)}까지 잘 받았는지 답해 주세요.`)
    finishIfReceived(pot) // 받을 사람이 없거나 이미 모두 받았으면 바로 끝납니다.
    return [200, showPot(pot, user)]
  }],
  ['POST', '/api/pots/:id/next', ({ id }) => {
    const { user, pot } = hostPot(id)
    if (pot.splitUntil) throw wrongStage() // 배송비 대답을 기다리는 동안에는 주문할 수 없습니다.
    const next = { ORDERING: 'SHIPPING', ONGOING: 'DONE' }[pot.stage] // 공동구매는 모두 받았다고 답하면 끝납니다.
    if (!next) throw wrongStage()
    pot.stage = next
    const message = next === 'SHIPPING' ? '총대가 주문했어요. 배송을 기다려 주세요.' : '팟이 끝났어요.'
    notify(pot, membersOf(pot).map((m) => m.userId), next, message, user.id)
    return [200, showPot(pot, user)]
  }],
  ['POST', '/api/pots/:id/cancel', ({ id }) => {
    const { user, pot } = hostPot(id)
    if (!['RECRUITING', 'DECIDING', 'ORDERING'].includes(pot.stage)) throw wrongStage()
    cancelPot(pot, 'HOST', '총대가 팟을 취소했어요.')
    return [200, showPot(pot, user)]
  }],
  ['GET', '/api/pots/:id/order', ({ id }) => [200, mergedOrder(hostPot(id).pot)]],
  ['PATCH', '/api/pots/:id/order/:pdNo', ({ id, pdNo, body }) => {
    const { pot } = hostPot(id)
    if (pot.stage !== 'ORDERING' || pot.splitUntil) throw wrongStage()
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
    if (!row.refundedAt) {
      const member = db.members.find((m) => m.id === row.memberId)
      Object.assign(member, { refundedAt: new Date().toISOString(), refundedTotal: owedTo(pot, member) })
      if (pot.stage === 'REFUNDING' && refundsDone(pot)) pot.stage = 'CANCELED' // 마지막 환불까지 끝나면 그때 취소로 바꿉니다.
      notify(pot, [row.user.id], 'REFUNDED', `총대가 ${won(row.amount)}을 환불했어요. 계좌를 확인해 주세요.`, pot.hostId)
    }
    return [200, refundList(pot).find((r) => r.memberId === row.memberId)]
  }],

  // visibility: public(전체 대화, 로그인한 누구나), members(팟원 대화, 확정된 사람끼리)
  ['GET', '/api/pots/:id/comments', ({ id, query }) => {
    const { pot, type } = commentPot(id, query.visibility)
    return [200, db.messages.filter((m) => m.potId === pot.id && m.type === type && m.id > (Number(query.after) || 0)).map((m) => showComment(m, pot))]
  }],
  ['POST', '/api/pots/:id/comments', ({ id, body }) => {
    const { user, pot, type } = commentPot(id, body.visibility)
    const parent = body.parentId ? db.messages.find((m) => m.id === Number(body.parentId) && m.potId === pot.id && m.type === type && !m.parentId) : null
    if (body.parentId && !parent) throw new Fail(404, 'NOT_FOUND', '답글을 달 글을 찾을 수 없어요.')
    const comment = { id: nextId(), potId: pot.id, userId: user.id, type, parentId: parent?.id ?? null, body: text(body.body, 200, '내용'), createdAt: new Date().toISOString() }
    db.messages.push(comment)
    if (type === 'PUBLIC') {
      if (parent) notify(pot, [parent.userId], 'REPLY', `${user.nickname} 님이 내 글에 답글을 남겼어요.`, user.id)
      if (parent?.userId !== pot.hostId) notify(pot, [pot.hostId], 'COMMENT', `${user.nickname} 님이 전체 대화에 글을 남겼어요.`, user.id)
    }
    return [201, showComment(comment, pot)]
  }],

  // 최근 50개와 읽지 않은 전체 개수를 돌려줍니다.
  ['GET', '/api/notifications', () => {
    const user = needLogin()
    const list = db.notifications.filter((n) => n.userId === user.id)
    const items = list.slice(-50).reverse().map(({ userId: _, ...n }) => ({ ...n, potTitle: findPot(n.potId).title }))
    return [200, { items, unreadCount: list.filter((n) => !n.readAt).length }]
  }],
  // ids를 보내면 그 알림만, 보내지 않으면 모두 읽음으로 바꿉니다.
  ['POST', '/api/notifications/read', ({ body }) => {
    const user = needLogin()
    if (body?.ids && !Array.isArray(body.ids)) throw invalid('읽을 알림을 다시 골라 주세요.')
    for (const n of db.notifications) {
      if (n.userId === user.id && (!body?.ids || body.ids.includes(n.id))) n.readAt ??= new Date().toISOString()
    }
    return [204]
  }],
]

// 모집 중인 팟은 곧 마감할 것부터, 나머지는 그 뒤에 최근에 마감한 것부터 보여 줍니다.
function byDeadline(a, b) {
  const open = (p) => p.stage === 'RECRUITING'
  const gap = new Date(a.deadlineAt) - new Date(b.deadlineAt)
  return open(b) - open(a) || (open(a) ? gap : -gap) || b.id - a.id
}

// 다이소 상품 목록을 확인해 저장할 모양으로 바꿉니다. 이미 담아 둔 상품(old)은 담을 때의 가격을 그대로 씁니다.
function daisoItems(list, old = []) {
  if (new Set(list.map((i) => i.pdNo)).size !== list.length) throw invalid('같은 상품은 한 줄로 담아 주세요.')
  return list.map((i) => {
    const had = old.find((o) => o.pdNo === i.pdNo)
    const product = db.products.find((p) => p.pdNo === i.pdNo)
    if (!had && !product) throw new Fail(404, 'NOT_FOUND', '상품을 찾을 수 없어요.')
    return { pdNo: i.pdNo, name: had?.name ?? product.name, unitPrice: had?.unitPrice ?? product.price, quantity: whole(i.quantity, 1, 99, '수량'), carted: false }
  })
}

function newMember(pot, user, items, paymentStatus, refundAccount = null) {
  const holdUntil = paymentStatus === 'UNPAID' ? new Date(Math.min(Date.now() + HOLD_MINUTES * 60000, new Date(pot.deadlineAt))).toISOString() : null
  return { id: nextId(), potId: pot.id, userId: user.id, items, paymentStatus, refundAccount, shippingShare: 0, shippingStatus: null, refundedAt: null, holdUntil }
}
// 마감할 수 있는지 확인하고 참여자를 돌려줍니다.
function readyMembers(pot) {
  const members = membersOf(pot)
  if (members.some((m) => m.paymentStatus === 'REPORTED')) throw new Fail(409, 'PAYMENT_PENDING', '확인을 기다리는 입금이 있어요.')
  if (members.some((m) => m.paymentStatus === 'UNPAID')) throw new Fail(409, 'PAYMENT_PENDING', `지금 입금하는 사람이 있어요. 길어도 ${HOLD_MINUTES}분이면 끝나요.`)
  if (!members.length) throw new Fail(409, 'WRONG_STAGE', '입금이 확인된 상품이 없어요.')
  return members
}
const isOver = (pot) => ['REFUNDING', 'CANCELED'].includes(pot.stage)
const refundsDone = (pot) => refundList(pot).every((r) => r.refundedAt)
// 팟을 취소합니다. 환불할 사람이 있으면 마감(REFUNDING)으로 두고, 환불이 모두 끝나면 취소로 바꿉니다.
// tellHost: 총대가 직접 누른 것이 아니면 총대에게도 알립니다.
function cancelPot(pot, cancelReason, message, tellHost = false) {
  Object.assign(pot, { stage: 'REFUNDING', cancelReason, decideUntil: null, splitUntil: null })
  const done = refundsDone(pot)
  if (done) pot.stage = 'CANCELED'
  if (tellHost) notify(pot, [pot.hostId], 'CANCELED', done ? message : `${message} 받은 돈을 환불해 주세요.`)
  const refunds = refundList(pot).map((r) => r.user.id)
  const others = membersOf(pot).map((m) => m.userId).filter((id) => !refunds.includes(id))
  const stillIn = (id) => membersOf(pot).some((m) => m.userId === id) // 먼저 빠진 사람에게는 다시 알리지 않습니다.
  notify(pot, refunds.filter(stillIn), 'CANCELED', `${message} 보낸 돈은 총대가 환불해 드려요.`, pot.hostId)
  notify(pot, others, 'CANCELED', message, pot.hostId)
}
// 총대가 돌려줘야 하는 돈 전부입니다. 취소되거나 빠진 사람은 보낸 돈 전부, 나머지는 품절로 빠진 상품값만입니다.
function owedTo(pot, m) {
  if (pot.kind !== 'BUY' || m.userId === pot.hostId || m.paymentStatus === 'UNPAID') return 0
  const shipping = ['REPORTED', 'CONFIRMED'].includes(m.shippingStatus) ? m.shippingShare : 0
  return cutAmount(m) + (m.left || isOver(pot) ? amountOf(m) + shipping : 0)
}
// 품절 상품값을 먼저 환불한 뒤 팟이 취소될 수 있어, 이미 돌려준 금액(refundedTotal)을 뺍니다.
const dueTo = (pot, m) => owedTo(pot, m) - (m.refundedTotal ?? (m.refundedAt ? owedTo(pot, m) : 0))
function refundList(pot) {
  return everMembersOf(pot).filter((m) => owedTo(pot, m) > 0).map((m) => {
    const due = dueTo(pot, m)
    return { memberId: m.id, user: brief(m.userId), amount: due || owedTo(pot, m), refundAccount: m.refundAccount, refundedAt: due ? null : m.refundedAt }
  })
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
