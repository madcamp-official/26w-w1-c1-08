// 체험 모드의 예시 데이터입니다. 기숙사와 권역은 팀 DB의 목록을 불러오면 그것으로 바뀝니다.
export const CATALOG = [
  { pdNo: '1023371', name: '템포 롤 화장지(24 m)', price: 500 },
  { pdNo: '1030480', name: '헬로 데일리 미용티슈 280매', price: 1000 },
  { pdNo: '1017947', name: '에끌라 깨끗한 물티슈 캡형 150매입', price: 1000 },
  { pdNo: '1039566', name: '네오셀 알카라인 건전지 AA 16개입', price: 3000 },
  { pdNo: '1049526', name: '뚜껑 수납함 17 X 17 X 3.5 cm', price: 1000 },
]
export const productUrl = (pdNo) => `https://www.daisomall.co.kr/pd/pdr/SCR_PDR_0001?pdNo=${pdNo}`

export function seed() {
  const hours = (h) => new Date(Date.now() + h * 3600000).toISOString()
  const now = new Date().toISOString()
  const item = (pdNo, quantity) => {
    const p = CATALOG.find((x) => x.pdNo === pdNo)
    return { pdNo, name: p.name, unitPrice: p.price, quantity, carted: false }
  }
  const water = (quantity) => [{ pdNo: null, name: '생수 2L 24병 나눠 사요', unitPrice: 700, quantity, carted: false }]
  const pot = (id, hostId, o) => ({
    id, hostId, kind: 'BUY', buyType: null, recruitMinutes: (o.kind ?? 'BUY') === 'BUY' ? 4320 : 720, title: '', description: '', zoneId: 1, dormId: null, place: '', deadlineAt: hours(6), maxMembers: null,
    stage: 'RECRUITING', cancelReason: null, bankAccount: null, link: null, category: null, unitPrice: null, goalQuantity: null, perUserLimit: null, ...o,
  })
  let memberId = 100
  const member = (potId, userId, items, paymentStatus) => ({
    id: ++memberId, potId, userId, items, paymentStatus, refundAccount: `예시은행 000-${userId}-0000`, shippingShare: 0, shippingStatus: null, refundedAt: null, holdUntil: null,
  })
  return {
    lastId: 1000,
    sessionUserId: 1,
    // 팀 DB(backend/db/seed.sql)의 카이스트 기숙사와 번호, 이름이 같습니다.
    zones: [{ id: 1, name: '북측' }, { id: 2, name: '서측' }, { id: 3, name: '세종' }],
    dorms: [
      ...['지혜관', '신뢰관', '아름관', '진리관', '성실관', '소망관', '사랑관'].map((name, i) => ({ id: i + 1, zoneId: 1, name })),
      ...['나래관', '미르관', '예지관', '희망관', '다솜관', '나들관', '여울관', '갈릴레이관'].map((name, i) => ({ id: i + 8, zoneId: 2, name })),
      ...['세종관B', '세종관A'].map((name, i) => ({ id: i + 16, zoneId: 3, name })),
    ],
    users: [
      { id: 1, email: 'haneul@example.ac.kr', nickname: '하늘', dormId: 1, floor: 3 },
      { id: 2, email: 'minjun@example.ac.kr', nickname: '민준', dormId: 2, floor: 5 },
      { id: 3, email: 'seoyeon@example.ac.kr', nickname: '서연', dormId: 1, floor: 2 },
      { id: 4, email: 'doyun@example.ac.kr', nickname: '도윤', dormId: 11, floor: 7 },
    ],
    pots: [
      pot(8, 3, { kind: 'FOOD', title: '떡볶이 나눠 먹어요', place: '지혜관 휴게실', deadlineAt: hours(-30), maxMembers: 4, stage: 'DONE' }),
      pot(9, 4, { kind: 'WASH', title: '이불 빨래 같이 돌릴 사람', zoneId: 2, dormId: 11, place: '희망관 세탁실', deadlineAt: hours(-20), maxMembers: 2, stage: 'CANCELED', cancelReason: 'DEADLINE' }),
      pot(10, 2, { kind: 'ETC', title: '보드게임 한 판 해요', place: '신뢰관 휴게실', deadlineAt: hours(-1), maxMembers: 4, stage: 'ONGOING' }),
      pot(11, 3, { kind: 'ETC', title: '주말에 영화 같이 볼 사람', description: '영화는 모인 사람끼리 골라요.', place: '지혜관 휴게실', deadlineAt: hours(20), recruitMinutes: 1440, maxMembers: 5 }),
      pot(12, 3, { kind: 'WASH', title: '흰 빨래 조금씩 모아서 돌려요', description: '수건이랑 흰 티 위주예요.', dormId: 1, place: '지혜관 세탁실', maxMembers: 3 }),
      pot(13, 4, { kind: 'FOOD', title: '야식으로 치킨 시킬 사람', description: '두 마리 시켜서 넷이 나눠 먹어요. 주문은 배달 앱에서 따로 해요.', zoneId: 2, place: '희망관 1층', deadlineAt: hours(2), maxMembers: 4 }),
      pot(14, 2, {
        buyType: 'SINGLE', title: '생수 2L 24병 나눠 사요', description: '무거워서 현관까지 배송시키고 거기서 나눠요.', place: '신뢰관 현관', deadlineAt: hours(5),
        bankAccount: '예시은행 456-000-0000', link: 'https://example.com/water', category: '식품·음료', itemPrice: 13800, shippingFee: 3000, unitPrice: 700, goalQuantity: 24, perUserLimit: 8,
      }),
      pot(15, 1, {
        buyType: 'DAISO', title: '다이소 같이 시켜서 배송비 아껴요', description: '휴지랑 건전지 살 겸 열었어요. 필요한 것 담아 주세요.', place: '지혜관 1층 로비', deadlineAt: hours(9),
        maxMembers: 6, bankAccount: '예시은행 123-000-0000',
      }),
    ],
    members: [
      member(8, 3, [], 'CONFIRMED'), member(8, 2, [], 'CONFIRMED'), member(9, 4, [], 'CONFIRMED'), member(10, 2, [], 'CONFIRMED'), member(10, 3, [], 'CONFIRMED'),
      member(11, 3, [], 'CONFIRMED'), member(12, 3, [], 'CONFIRMED'), member(13, 4, [], 'CONFIRMED'),
      member(14, 2, water(6), 'CONFIRMED'), member(14, 3, water(6), 'CONFIRMED'),
      member(15, 1, [item('1039566', 1), item('1023371', 6)], 'CONFIRMED'),
      member(15, 2, [item('1030480', 5), item('1017947', 4)], 'CONFIRMED'),
      member(15, 3, [item('1017947', 3), item('1049526', 4)], 'REPORTED'),
    ],
    products: CATALOG.map((p) => ({ ...p, imageUrl: null, isManual: false })),
    notifications: [
      { id: 301, userId: 1, potId: 15, type: 'JOINED', message: '민준 님이 팟에 참여했어요.', createdAt: hours(-2), readAt: hours(-1) },
      { id: 302, userId: 1, potId: 15, type: 'PAYMENT_REPORTED', message: '서연 님이 상품값을 보냈어요. 입금을 확인해 주세요.', createdAt: hours(-0.2), readAt: null },
    ],
    messages: [
      { id: 201, potId: 15, userId: 2, type: 'CHAT', parentId: null, body: '배송 오면 로비에서 나눌까요?', createdAt: now },
      { id: 202, potId: 15, userId: 1, type: 'CHAT', parentId: null, body: '네, 도착하면 여기에 올릴게요.', createdAt: now },
    ],
  }
}
