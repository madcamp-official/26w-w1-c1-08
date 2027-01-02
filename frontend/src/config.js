// 자주 바꾸는 값은 여기에 모읍니다.
export const SERVICE_NAME = '모아방!' // 바꾸면 index.html의 title도 함께 바꿉니다.
export const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true'
export const REAL_ACCOUNT = !USE_MOCK || import.meta.env.VITE_ACCOUNT_API === 'true' // 가입, 로그인, 내 정보를 진짜 백엔드로 보냅니다.
export const REAL_POT = !USE_MOCK // 팟을 진짜 백엔드에 저장합니다. 다이소 상품 담기, 배송 상태 자동 확인, 대화, 알림은 백엔드에 생길 때까지 화면에서 숨깁니다.

export const SAMPLE_CAPTURE = USE_MOCK && import.meta.env.VITE_CAPTURE_API !== 'true' // 캡처를 AI 대신 예시로 채움

export const HOLD_MINUTES = 5 // 공동구매에 참여한 뒤 입금할 때까지 자리를 맡아 두는 시간
export const RETRY_HOURS = 1 // 총대가 입금을 찾지 못했을 때, 참여자가 다시 알릴 때까지 자리를 맡아 두는 시간. 백엔드의 potMembers.js와 같아야 합니다.

export const PROFILE_LOCK_DAYS = 30 // 닉네임이나 기숙사를 바꾸면 이 기간 동안 다시 바꿀 수 없습니다.
export const MAX_FLOOR = 30 // 적을 수 있는 가장 높은 층
export const MAX_NICKNAME = 30 // 닉네임 글자 수

export const KINDS = { BUY: '공동구매', FOOD: '배달 음식', WASH: '세탁·건조', ETC: '기타' }
export const LIMIT_HOURS = { BUY: 168, FOOD: 24, WASH: 24, ETC: 24 } // 팟을 만들 때 고를 수 있는 최대 모집 시간. 공동구매는 7일, 나머지는 하루
export const TOTAL_HOURS = { BUY: 192, FOOD: 24, WASH: 24, ETC: 24 } // 연장까지 더한 최대 모집 시간. 공동구매는 8일, 나머지는 하루
export const DEFAULT_HOURS = { BUY: 72, FOOD: 12, WASH: 12, ETC: 12 } // 팟을 만들 때 미리 채워 두는 모집 시간
export const WAIT_HOURS = { BUY: 24, FOOD: 1, WASH: 1, ETC: 1 } // 모집이 끝난 뒤(마감) 총대의 응답을 기다리는 시간
export const RECEIVE_HOURS = 48 // 총대가 나눠 줬다고 한 뒤 받았는지 답을 기다리는 시간. 지나면 받은 것으로 처리합니다.
export const RECEIPT_PROBLEMS = { NOT_RECEIVED: '아직 못 받았어요.', MISSING: '빠진 상품이 있어요.', DAMAGED: '상품이 잘못됐거나 망가졌어요.' } // 받은 사람이 고르는 문제
export const REOPEN_HOURS = 24 // 품절 상품을 빼고 다시 모집할 때 적어도 이만큼은 더 모집합니다.
export const CATEGORIES = ['생활용품', '식품·음료', '세제·위생', '전자·문구', '기타']

export const FREE_SHIPPING = 30000
export const SHIPPING_FEE = 3000
export const SPLIT_HOURS = [24, 48] // 배송비를 나눌지 묻고 기다리는 시간. 총대가 이 가운데에서 고릅니다.
// 총대가 고르는 택배사. code는 스마트택배의 택배사 코드, url 뒤에는 송장번호가 붙습니다.
export const COURIERS = [
  { name: 'CJ대한통운', code: '04', url: 'https://trace.cjlogistics.com/next/tracking.html?wblNo=' },
  { name: '한진택배', code: '05', url: 'https://www.hanjin.com/kor/CMS/DeliveryMgr/WaybillResult.do?mCode=MN038&schLang=KR&wblnumText2=' },
  { name: '롯데택배', code: '08', url: 'https://www.lotteglogis.com/home/reservation/tracking/linkView?InvNo=' },
  { name: '우체국택배', code: '01', url: 'https://service.epost.go.kr/trace.RetrieveDomRigiTraceList.comm?sid1=' },
  { name: '로젠택배', code: '06', url: 'https://www.ilogen.com/web/personal/trace/' },
  { name: '기타' }, // 조회할 수 없어 송장번호만 보여 줍니다.
]
export const TRACK_HOURS = 3 // 배송 상태를 다시 확인하는 간격. 같은 송장은 하루 10번까지만 조회할 수 있습니다.
export const PAGE_SIZE = 20
export const MAX_PHOTOS = 3 // 공동구매 팟에 올릴 수 있는 상품 사진 수

export const STAGES = {
  BUY: [['RECRUITING', '모집·입금'], ['ORDERING', '주문'], ['SHIPPING', '배송'], ['DONE', '나눔 완료']],
  OTHER: [['RECRUITING', '모집'], ['ONGOING', '진행'], ['DONE', '완료']],
}
// 목록에서 고르는 상태와, 그 안에 들어가는 팟의 단계
// DECIDING: 모집이 끝나 총대의 응답을 기다리는 중, REFUNDING: 팟을 취소하려고 환불하는 중. 둘 다 화면에는 '마감'으로 보입니다.
export const STATUSES = {
  RECRUITING: { name: '모집 중', stages: ['RECRUITING'] },
  CLOSED: { name: '마감', stages: ['DECIDING', 'ORDERING', 'SHIPPING', 'ONGOING', 'REFUNDING'] },
  DONE: { name: '완료', stages: ['DONE'] },
  CANCELED: { name: '취소', stages: ['CANCELED'] },
  ALL: { name: '모든 상태', stages: ['RECRUITING', 'DECIDING', 'ORDERING', 'SHIPPING', 'ONGOING', 'REFUNDING', 'DONE', 'CANCELED'] },
}
export const SORTS = { LATEST: '최신순', DEADLINE: '마감 임박순' }
export const stagesOf = (kind) => (kind === 'BUY' ? STAGES.BUY : STAGES.OTHER)

// 팟 목록의 지역 필터. 내 권역과 내 기숙사는 로그인해야 고를 수 있습니다.
export const AREAS = { all: '전체', zone: '내 권역', dorm: '내 기숙사' }

// 설정에서 고르는 테마 색. 학교를 더하려면 여기에 한 줄, styles.css에 같은 이름의 [data-color=...] 한 줄을 더합니다.
export const THEMES = {
  orange: { name: '기본', color: '주황' },
  kaist: { name: 'KAIST', color: '파랑' },
  dgist: { name: 'DGIST', color: '하늘' },
  sookmyung: { name: '숙명여대', color: '남색과 은색' },
  ewha: { name: '이화여대', color: '진초록과 연두' },
  hanyang: { name: '한양대', color: '파랑과 은색' },
  korea: { name: '고려대', color: '크림슨' },
  yonsei: { name: '연세대', color: '파랑과 노랑' },
  unist: { name: 'UNIST', color: '남색과 에메랄드' },
  gist: { name: 'GIST', color: '빨강과 회색' },
  skku: { name: '성균관대', color: '진초록과 노랑' },
  pusan: { name: '부산대', color: '파랑과 초록' },
  snu: { name: '서울대', color: '남색과 베이지' },
}
export const DEFAULT_THEME = 'orange'
