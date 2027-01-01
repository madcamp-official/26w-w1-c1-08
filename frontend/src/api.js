// 화면은 이 파일의 함수만 부릅니다. 주소와 값은 명세서의 'API 문서'와 같습니다.
const BASE = import.meta.env.VITE_API_BASE_URL || ''

export class ApiError extends Error {
  constructor(status, code, message) {
    super(message)
    this.status = status
    this.code = code
  }
}

async function request(method, path, body) {
  const realCapture = import.meta.env.VITE_CAPTURE_API === 'true' && path === '/api/products/capture'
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
  signup: (form) => post('/api/auth/signup', form),
  login: (email, password) => post('/api/auth/login', { email, password }),
  logout: () => post('/api/auth/logout'),
  zones: () => get('/api/dorms'),
  me: () => get('/api/me'),
  updateMe: (form) => request('PATCH', '/api/me', form),

  // 팟과 참여
  pots: (query) => get(`/api/pots?${new URLSearchParams(query)}`),
  createPot: (form) => post('/api/pots', form),
  pot: (id) => get(`/api/pots/${id}`),
  lookupProduct: (form) => post('/api/products/lookup', form), // { url }, { pdNo }, 번호를 모를 때 { name, price }
  readCapture: (images) => post('/api/products/capture', { images }),
  join: (id, form) => post(`/api/pots/${id}/members`, form),
  leave: (id) => request('DELETE', `/api/pots/${id}/members/me`),
  reportPayment: (id, target) => post(`/api/pots/${id}/members/me/payment`, { target }),

  // 총대
  confirmPayment: (id, memberId, target) => post(`/api/pots/${id}/members/${memberId}/confirm`, { target }),
  close: (id) => post(`/api/pots/${id}/close`),
  next: (id) => post(`/api/pots/${id}/next`),
  cancel: (id) => post(`/api/pots/${id}/cancel`),
  order: (id) => get(`/api/pots/${id}/order`),
  setCarted: (id, pdNo, carted) => request('PATCH', `/api/pots/${id}/order/${pdNo}`, { carted }),
  refunds: (id) => get(`/api/pots/${id}/refunds`),
  markRefunded: (id, memberId) => post(`/api/pots/${id}/refunds/${memberId}`),

  // 대화와 문의
  messages: (id, after) => get(`/api/pots/${id}/messages?after=${after}`),
  sendMessage: (id, body) => post(`/api/pots/${id}/messages`, { body }),
  questions: (id) => get(`/api/pots/${id}/questions`),
  ask: (id, body) => post(`/api/pots/${id}/questions`, { body }),
  answer: (questionId, body) => post(`/api/questions/${questionId}/answer`, { body }),
}
