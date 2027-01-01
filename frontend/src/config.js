// 자주 바꾸는 값은 여기에 모읍니다.
export const SERVICE_NAME = '기숙사 팟' // 서비스 이름이 정해지면 여기와 index.html의 title을 바꿉니다.
export const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true'

export const SAMPLE_CAPTURE = USE_MOCK && import.meta.env.VITE_CAPTURE_API !== 'true' // 캡처를 AI 대신 예시로 채움

export const KINDS = { BUY: '공동구매', FOOD: '배달 음식', WASH: '세탁·건조', ETC: '기타' }
export const LIMIT_HOURS = { BUY: 24, FOOD: 168, WASH: 24, ETC: 24 } // 최대 모집 시간
export const CATEGORIES = ['생활용품', '식품·음료', '세제·위생', '전자·문구', '기타']

export const FREE_SHIPPING = 30000
export const SHIPPING_FEE = 3000
export const PAGE_SIZE = 20

export const STAGES = {
  BUY: [['RECRUITING', '모집·입금'], ['ORDERING', '주문'], ['SHIPPING', '배송'], ['DONE', '나눔 완료']],
  OTHER: [['RECRUITING', '모집'], ['ONGOING', '진행'], ['DONE', '완료']],
}
export const stagesOf = (kind) => (kind === 'BUY' ? STAGES.BUY : STAGES.OTHER)
