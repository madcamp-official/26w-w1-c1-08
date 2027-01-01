# 프론트엔드

기숙사 팟 서비스의 웹 화면입니다. React와 Vite를 씁니다.

## 실행

Node.js 22 이상이 필요합니다.

```bash
npm install
cp .env.example .env.local   # Windows 명령 프롬프트에서는 copy
npm run dev
```

터미널에 나오는 주소(보통 http://localhost:5173)를 엽니다. `.env.local`은 저장소에 올라가지 않습니다.

## 체험 모드와 백엔드 연결

- `VITE_USE_MOCK=true`: 백엔드 없이 `src/mock/server.js`가 API를 흉내 냅니다. 데이터는 브라우저에만 저장됩니다.
- `VITE_USE_MOCK=false`: 진짜 백엔드를 부릅니다. 개발 중에는 `vite.config.js`가 `/api` 요청을 `http://localhost:3000`으로 넘깁니다.

- `VITE_CAPTURE_API=true`: 체험 모드에서도 장바구니 캡처와 상품 링크, 번호는 `capture-server`가 처리합니다. 그래서 `capture-server`도 켜야 합니다. `false`면 예시만 나옵니다.

값을 바꾼 뒤에는 `npm run dev`를 다시 실행합니다.

## Vercel에 올려 보기

`vercel.json`은 체험 모드로 빌드합니다. 로그인과 팟은 가짜 API로 움직이고, 캡처와 상품 정보(`/api/products/*`)만 따로 올린 `capture-server`로 보냅니다. `capture-server`를 먼저 올려야 합니다.

```bash
cd frontend
npx vercel --prod
```

백엔드가 준비되면 `vercel.json`의 `buildCommand`를 지우고, Vercel의 환경 변수에 진짜 값을 넣습니다. `VITE_`로 시작하는 값은 누구나 볼 수 있으니 비밀 키를 넣지 않습니다.

## 폴더

| 경로 | 하는 일 |
|---|---|
| `src/pages/` | 주소마다 하나씩 있는 화면 |
| `src/components/` | 화면을 이루는 조각 |
| `src/api.js` | 백엔드 주소를 모아 둔 곳. 화면은 이 함수만 부름 |
| `src/config.js` | 서비스 이름, 모집 시간, 배송비처럼 바꾸기 쉬운 값 |
| `src/mock/` | 체험 모드의 가짜 API와 예시 데이터 |

## 백엔드가 돌려줘야 하는 값

주소와 오류 모양은 명세서의 API 문서와 같습니다. 아래는 화면이 실제로 읽는 이름입니다. 정확한 예는 `src/mock/server.js`의 `showUser`, `showPot`, `showMember`에 있습니다.

- **user**: `id, email, nickname, dorm {id, name}, zone {id, name}`
- **zone 목록**: `id, name, dorms [{id, name}]`
- **pot**: `id, kind, buyType, title, description, host {id, nickname}, zone, dorm(권역 전체면 null), place, deadlineAt, maxMembers, stage, cancelReason, splitShipping, link, category, unitPrice, goalQuantity, perUserLimit, memberCount, totalQuantity, totalAmount, isFull, isHost, inScope, me(참여하지 않았으면 null), bankAccount(참여자와 총대에게만)`
- **팟 상세**에는 `members [member]`가 더 있습니다.
- **member**: `id, user {id, nickname}`. 본인과 총대에게는 `items [{pdNo, name, unitPrice, quantity}], amount, quantity, paymentStatus, shippingShare, shippingStatus, refundAccount, refundedAt`도 줍니다.
- **product**: `pdNo, name, price, imageUrl, isManual`
- **캡처 결과**(`POST /api/products/capture`): `items [{name, price(못 읽으면 null), quantity, needsCheck}]`
- **번호 없는 상품**: `POST /api/products/lookup`에 `{name, price}`만 보내면 백엔드가 `c`로 시작하는 `pdNo`를 만들어 줍니다. 이름과 가격이 같으면 같은 번호를 줍니다.
- **주문 목록**: `pdNo, name, unitPrice, quantity, amount, carted`
- **환불 목록**: `memberId, user, amount, refundAccount, refundedAt`
- **message**: `id, user, body, createdAt`. **question**은 여기에 `answer(없으면 null)`가 더 있습니다.

시간은 `2026-12-31T12:00:00.000Z` 모양의 문자열로 주고받습니다.
