// 화면은 이 파일의 함수만 부릅니다. 주소와 값은 명세서의 'API 문서'와 같습니다.
import { toZones } from './dorms'

const BASE = import.meta.env.VITE_API_BASE_URL || ''

export class ApiError extends Error {
  constructor(status, code, message) {
    super(message)
    this.status = status
    this.code = code
  }
}

async function request(method, path, body) {
  const realCapture = import.meta.env.VITE_CAPTURE_API === 'true' && ['/api/products/capture', '/api/products/read-page', '/api/products/stock'].includes(path)
  if (import.meta.env.VITE_USE_MOCK === 'true' && !realCapture) {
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
      signal: AbortSignal.timeout(100000), // 100초 안에 답이 없으면 멈춥니다.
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

export const api = {
  // 회원
  sendEmailCode: (email) => post('/api/auth/email-code', { email }),
  // { email, code, password, nickname, dormId, floor }
  signup: (form) => post('/api/auth/signup', form),
  login: (email, password) => post('/api/auth/login', { email, password }),
  logout: () => post('/api/auth/logout'),
  zones: async () => toZones(await get('/api/dorms')),
  me: () => get('/api/me'),
  // { nickname, dormId, floor }. 닉네임과 기숙사는 바꾼 뒤 30일 동안 다시 바꿀 수 없습니다.
  updateMe: (form) => request('PATCH', '/api/me', form),

  // 팟과 참여
  // query: kind, status(config.js의 STATUSES), sort(SORTS), mine, q, page
  pots: (query) => get(`/api/pots?${new URLSearchParams(query)}`),
  createPot: (form) => post('/api/pots', form),
  pot: (id) => get(`/api/pots/${id}`),
  lookupProduct: (form) => post('/api/products/lookup', form), // { url }, { pdNo }, 번호를 모를 때 { name, price }
  readCapture: (images, potId) => post('/api/products/capture', { images, potId }),
  readPage: (images) => post('/api/products/read-page', { images }), // 쇼핑몰 상품 화면 캡처: { product: { name, category, count, pieces, packs, price, shippingFee, photo } }. 못 읽은 값은 null
  stock: (pdNos) => post('/api/products/stock', { pdNos }), // 화면은 stock.js의 checkStock으로 부릅니다.
  join: (id, form) => post(`/api/pots/${id}/members`, form),
  setMyItems: (id, items) => request('PATCH', `/api/pots/${id}/members/me`, { items }), // 총대가 담은 상품을 통째로 바꿈: [{ pdNo, quantity }]. 비우면 내 몫이 빠집니다.
  receipt: (id, form) => post(`/api/pots/${id}/members/me/receipt`, form), // 수령 확인: { received: true }, { received: false, problem }
  leave: (id) => request('DELETE', `/api/pots/${id}/members/me`),
  person: (id, userId) => get(`/api/pots/${id}/people/${userId}`), // 팟 사람의 정보. 로그인하면 누구나 봄: { id, nickname, zone, dorm, floor, isHost }
  reportPayment: (id, target) => post(`/api/pots/${id}/members/me/payment`, { target }),

  // 총대
  confirmPayment: (id, memberId, target) => post(`/api/pots/${id}/members/${memberId}/confirm`, { target }),
  close: (id) => post(`/api/pots/${id}/close`),
  soldOut: (id, form) => post(`/api/pots/${id}/sold-out`, form), // 품절 상품을 빼고 다시 모집: { items: [{ pdNo, left }] }
  // 3만 원이 안 될 때 총대의 결정: { decision: 'split', splitDeadline }, { decision: 'host' }(총대가 냄)
  shortfall: (id, form) => post(`/api/pots/${id}/shortfall`, form),
  extend: (id, hours) => post(`/api/pots/${id}/extend`, { hours }), // 모집 기간을 hours시간 연장
  splitConsent: (id, agree) => post(`/api/pots/${id}/split-consent`, { agree }), // 참여자의 배송비 나누기 대답
  shipping: (id, form) => post(`/api/pots/${id}/shipping`, form), // 송장 입력과 수정: { courier, trackingNo }
  track: (id) => post(`/api/pots/${id}/track`), // 배송 상태 확인. 참여자도 부릅니다.
  handOut: (id) => post(`/api/pots/${id}/handout`), // 총대가 물건을 나눠 줬다고 알림. 모두 받았다고 답하면 완료됩니다.
  next: (id) => post(`/api/pots/${id}/next`),
  cancel: (id) => post(`/api/pots/${id}/cancel`),
  order: (id) => get(`/api/pots/${id}/order`),
  setCarted: (id, pdNo, carted) => request('PATCH', `/api/pots/${id}/order/${pdNo}`, { carted }),
  refunds: (id) => get(`/api/pots/${id}/refunds`),
  markRefunded: (id, memberId) => post(`/api/pots/${id}/refunds/${memberId}`),

  // 알림
  notifications: () => get('/api/notifications'), // { items, unreadCount }
  readNotifications: (ids) => post('/api/notifications/read', ids ? { ids } : {}), // ids가 없으면 모두 읽음

  // 대화. visibility: 'public'(전체 대화), 'members'(팟원 대화). after보다 나중에 쓴 글만 받습니다.
  comments: (id, visibility, after = 0) => get(`/api/pots/${id}/comments?${new URLSearchParams({ visibility, after })}`),
  comment: (id, form) => post(`/api/pots/${id}/comments`, form), // { visibility, body, parentId }
}
