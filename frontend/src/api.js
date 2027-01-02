// 화면은 이 파일의 함수만 부릅니다. 회원과 팟 API의 주소와 값은 백엔드 코드(backend/src/routes)와 같습니다.
import { REAL_ACCOUNT, REAL_POT, USE_MOCK } from './config'
import { toZones } from './dorms'
import { fromForm, fromItem, manualNo, toOrder, toPot, toQuery } from './pots'

const BASE = import.meta.env.VITE_API_BASE_URL || ''

export class ApiError extends Error {
  constructor(status, code, message) {
    super(message)
    this.status = status
    this.code = code
  }
}

// 회원 API인지. 체험용 사람의 번호는 숫자이고 진짜 회원의 번호는 길어서(UUID), 회원 정보는 번호를 보고 나눕니다.
const isAccount = (path) => /^\/api\/(auth\/|me$|dorms$|users\/.*-)/.test(path)

async function request(method, path, body) {
  const realCapture = import.meta.env.VITE_CAPTURE_API === 'true' && ['/api/products/capture', '/api/products/read-page', '/api/products/stock'].includes(path)
  const realAccount = REAL_ACCOUNT && isAccount(path)
  if (USE_MOCK && !realCapture && !realAccount) {
    const { handle } = await import('./mock/server')
    const res = await handle(method, path, body)
    if (res.status >= 400) throw new ApiError(res.status, res.body.error.code, res.body.error.message)
    return res.body
  }

  let res
  try {
    res = await fetch(BASE + path, {
      method,
      credentials: 'include', // 로그인 쿠키를 함께 보냅니다.
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(path.startsWith('/api/products/') ? 100000 : 20000), // 이 시간 안에 답이 없으면 멈춥니다. 캡처는 오래 걸립니다.
    })
  } catch (e) {
    if (e.name === 'TimeoutError') throw new ApiError(0, 'NETWORK', '오랫동안 답이 없어요. 잠시 뒤 다시 시도해 주세요.')
    throw new ApiError(0, 'NETWORK', '서버에 연결하지 못했어요. 잠시 뒤 다시 시도해 주세요.')
  }
  if (res.status === 204) return null
  const data = await res.json().catch(() => null)
  if (!res.ok) {
    if (realCapture && !data) throw new ApiError(res.status, 'NETWORK', '캡처 서버가 꺼져 있어요. capture-server 폴더에서 npm start를 실행해 주세요.')
    throw new ApiError(res.status, data?.error?.code ?? 'UNKNOWN', data?.error?.message ?? '문제가 생겼어요. 잠시 뒤 다시 시도해 주세요.')
  }
  return data
}

const get = (path) => request('GET', path)
const post = (path, body) => request('POST', path, body)

// 백엔드의 회원 정보를 화면이 쓰는 모양으로 바꿉니다. 자취생은 dorm과 floor가 null입니다.
const future = (time) => (new Date(time) > new Date() ? time : null) // 이미 지난 시각이면 지금 바꿀 수 있습니다.
const toUser = (u) => ({
  id: u.id, email: u.email, nickname: u.nickname, floor: u.floor, school: u.schoolName,
  dorm: u.dormId ? { id: u.dormId, name: u.dormName } : null,
  zone: { id: u.zoneId, name: u.zoneName },
  nicknameLockedUntil: future(u.nicknameChangeableAt), dormLockedUntil: future(u.dormChangeableAt),
})
let myId = null // 로그인한 사람. 팟에서 내가 총대인지 알아볼 때 씁니다.
// 팟만 가짜 API로 쓸 때는 진짜로 로그인한 사람을 가짜 API에도 알려 줍니다.
async function enter(user) {
  myId = user?.id ?? null
  if (USE_MOCK && REAL_ACCOUNT) (await import('./mock/server')).enterAs(user)
  return user
}
async function me() {
  try {
    return await enter(toUser((await get('/api/me')).user))
  } catch (e) {
    await enter(null)
    throw e
  }
}
let dorms = null // 기숙사 목록은 거의 바뀌지 않아 한 번만 읽습니다.
const loadDorms = () => (dorms ??= get('/api/dorms').catch((e) => { dorms = null; throw e }))

// 다이소 상품의 이름, 가격, 사진을 캡처 서버에서 읽습니다. 번호를 찾지 못한 상품은 적은 이름과 가격 그대로 담습니다.
async function lookup({ url, pdNo, name, price }) {
  if (!url && !pdNo) {
    const clean = name.trim().replace(/\s+/g, ' ')
    const found = (await post('/api/products/match', { name: clean, price }).catch(() => null))?.product
    return found ?? { pdNo: manualNo(clean, price), name: clean, price, imageUrl: null, isManual: true }
  }
  const link = url && URL.canParse(url) ? new URL(url) : null
  const no = pdNo ?? (link && /(^|\.)daisomall\.co\.kr$/.test(link.hostname) ? link.searchParams.get('pdNo') : null)
  if (!/^\d{1,20}$/.test(no)) throw new ApiError(400, 'INVALID_INPUT', '다이소몰 상품 링크나 상품 번호를 넣어 주세요.')
  return name ? { pdNo: no, name: name.trim(), price, imageUrl: null, isManual: true } : post('/api/products/read-link', { pdNo: no })
}

const toComment = ({ nickname, isOwner, ...c }) => ({ ...c, user: { nickname }, isHost: isOwner })

export const api = {
  // 회원
  // 가입은 세 단계입니다: 인증번호 보내기, 인증번호 확인(로그인 쿠키를 받음), 나머지 정보로 가입.
  sendCode: (email) => post('/api/auth/send-code', { email }),
  verifyCode: (email, code) => post('/api/auth/verify-code', { email, code }),
  // { password, nickname, dormId, floor }, 자취생은 { password, nickname, zoneId }
  signup: async (form) => { await post('/api/auth/signup', form); return me() },
  login: async (email, password) => { await post('/api/auth/login', { email, password }); return me() },
  logout: async () => { await post('/api/auth/logout'); await enter(null) },
  loadDorms,
  zones: async (school) => toZones(await loadDorms(), school),
  me,
  // { nickname, dormId, floor }, 자취생은 { nickname, zoneId }. 닉네임과 사는 곳은 바꾼 뒤 30일 동안 다시 바꿀 수 없습니다.
  updateMe: async (form) => enter(toUser((await request('PATCH', '/api/me', form)).user)),
  person: async (userId) => (await get(`/api/users/${userId}`)).profile, // 로그인하면 봄: { zoneName, dormName, floor }. 자취생은 dormName과 floor가 null

  // 팟과 참여
  // query: kind, status(config.js의 STATUSES), sort(SORTS), mine, q, page
  pots: async (query) => {
    if (!REAL_POT) return get(`/api/pots?${new URLSearchParams(query)}`)
    return (await get(`/api/pots?${toQuery(query)}`)).pots.map((pot) => toPot(pot, myId))
  },
  createPot: async (form) => (REAL_POT ? (await post('/api/pots', fromForm(form))).pot : post('/api/pots', form)),
  pot: async (id) => {
    const data = await get(`/api/pots/${id}`)
    return REAL_POT ? toPot(data.pot, myId, data.members, data.myMembership) : data
  },
  editPot: (id, { title, description, place }) => request('PATCH', `/api/pots/${id}`, { title, description, meetPlace: place }), // 총대만
  banks: async () => (await get('/api/banks')).banks, // [{ id, name }]
  lookupProduct: (form) => (REAL_POT ? lookup(form) : post('/api/products/lookup', form)), // { url }, { pdNo }, 번호를 모를 때 { name, price }
  readCapture: (images, potId) => post('/api/products/capture', { images, potId }),
  readPage: (images) => post('/api/products/read-page', { images }), // 쇼핑몰 상품 화면 캡처: { product: { name, category, count, pieces, packs, price, shippingFee, photo } }. 못 읽은 값은 null
  stock: (pdNos) => post('/api/products/stock', { pdNos }), // 화면은 stock.js의 checkStock으로 부릅니다.
  join: (id, form) => (REAL_POT ? post(`/api/pots/${id}/join`, { ...form, items: form.items?.map(fromItem) }) : post(`/api/pots/${id}/members`, form)), // 진짜 백엔드: 한 가지 상품은 { quantity, refundAccount }, 다이소는 { items, refundAccount }, 공동구매가 아니면 {}
  setMyItems: (id, items) => (REAL_POT ? request('PUT', `/api/pots/${id}/members/me/items`, { items: items.map(fromItem) }) : request('PATCH', `/api/pots/${id}/members/me`, { items })), // 총대가 담은 상품을 통째로 바꿈: [{ pdNo, name, unitPrice, imageUrl, quantity }]. 비우면 내 몫이 빠집니다.
  receipt: (id, form) => post(`/api/pots/${id}/members/me/receipt`, REAL_POT ? { ...form, problem: form.problem?.toLowerCase() } : form), // 수령 확인: { received: true }, { received: false, problem }
  leave: (id) => request('DELETE', `/api/pots/${id}/${REAL_POT ? 'leave' : 'members/me'}`),
  paid: (id, depositorName) => post(`/api/pots/${id}/members/me/paid`, { depositorName }), // 진짜 백엔드의 입금 완료
  reportPayment: (id, target) => (REAL_POT ? post(`/api/pots/${id}/members/me/shipping-paid`) : post(`/api/pots/${id}/members/me/payment`, { target })), // 진짜 백엔드에서는 배송비에만 씁니다. 상품값은 paid로 알립니다.

  // 총대
  confirmPayment: (id, memberId, target) => post(`/api/pots/${id}/members/${memberId}/${REAL_POT && target === 'SHIPPING' ? 'shipping-confirm' : 'confirm'}`, { target }),
  reject: (id, memberId) => post(`/api/pots/${id}/members/${memberId}/reject`), // 신청 거절. 공동구매에서는 입금이 없다고 알려서 입금 전으로 되돌립니다.
  close: (id, form) => post(`/api/pots/${id}/close`, form), // 진짜 백엔드에서 남은 개수를 총대가 살 때 { buyRest: true }
  soldOut: (id, { items }) => post(`/api/pots/${id}/sold-out`, { items: REAL_POT ? items.map(({ pdNo, left }) => ({ key: pdNo, left })) : items }), // 품절 상품을 빼고 다시 모집: { items: [{ pdNo, left }] }
  // 3만 원이 안 될 때 총대의 결정: { decision: 'split', splitHours }, { decision: 'host' }(총대가 냄)
  shortfall: (id, { splitHours, ...form }) => post(`/api/pots/${id}/shortfall`, { ...form, ...(splitHours && (REAL_POT ? { splitHours } : { splitDeadline: new Date(Date.now() + splitHours * 3600000).toISOString() })) }),
  extend: (id, hours) => post(`/api/pots/${id}/extend`, { hours }), // 모집 기간을 hours시간 연장
  splitConsent: (id, agree) => post(`/api/pots/${id}/split-consent`, { agree }), // 참여자의 배송비 나누기 대답
  shipping: (id, form) => post(`/api/pots/${id}/shipping`, form), // 송장 입력과 수정: { courier, trackingNo }
  track: (id) => post(`/api/pots/${id}/track`), // 배송 상태 확인. 참여자도 부릅니다.
  handOut: (id) => post(`/api/pots/${id}/handout`), // 총대가 물건을 나눠 줬다고 알림. 모두 받았다고 답하면 완료됩니다.
  next: (id, to) => (REAL_POT ? post(`/api/pots/${id}/advance`, { to }) : post(`/api/pots/${id}/next`)), // 진짜 백엔드의 to: 'shipping'(주문 완료), 'done'(팟 마치기)
  cancel: (id) => post(`/api/pots/${id}/cancel`),
  order: async (id) => { const data = await get(`/api/pots/${id}/order`); return REAL_POT ? data.items.map(toOrder) : data },
  setCarted: (id, pdNo, carted) => (REAL_POT ? request('PUT', `/api/pots/${id}/order/cart`, { key: pdNo, inCart: carted }) : request('PATCH', `/api/pots/${id}/order/${pdNo}`, { carted })),
  refunds: async (id) => { const data = await get(`/api/pots/${id}/refunds`); return REAL_POT ? data.refunds : data },
  refundSent: (id, refundId) => post(`/api/pots/${id}/refunds/${refundId}/sent`), // 진짜 백엔드: 총대가 보냄
  refundReceived: (id, refundId) => post(`/api/pots/${id}/refunds/${refundId}/received`), // 진짜 백엔드: 받은 사람이 확인
  refundMissing: (id, refundId) => post(`/api/pots/${id}/refunds/${refundId}/missing`), // 진짜 백엔드: 받은 사람이 못 받았다고 알림. 환불하기 전으로 돌아가고 sentAt은 남습니다.
  markRefunded: (id, memberId) => post(`/api/pots/${id}/refunds/${memberId}`),

  // 알림
  notifications: () => get('/api/notifications'), // { items, unreadCount }
  readNotifications: (ids) => post('/api/notifications/read', ids ? { ids } : {}), // ids가 없으면 모두 읽음

  // 대화. visibility: 'public'(전체 대화), 'members'(팟원 대화). after보다 나중에 쓴 글만 받습니다.
  comments: async (id, visibility, after = 0) => { const data = await get(`/api/pots/${id}/comments?${new URLSearchParams({ visibility, after })}`); return REAL_POT ? data.comments.map(toComment) : data },
  comment: (id, form) => post(`/api/pots/${id}/comments`, form), // { visibility, body, parentId }
}
