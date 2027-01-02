# 프론트엔드

모아방 서비스의 웹 화면입니다. React와 Vite를 씁니다. 배포 주소는 https://moa-bang.vercel.app 입니다.

## 실행

Node.js 22 이상이 필요합니다.

```bash
npm install
cp .env.example .env.local   # Windows 명령 프롬프트에서는 copy
npm run dev
```

터미널에 나오는 주소(보통 http://localhost:5173)를 엽니다. `.env.local`은 저장소에 올라가지 않습니다.

캡처와 상품 정보까지 쓰려면 다른 터미널에서 `capture-server`도 켭니다. 켜는 방법은 `capture-server/README.md`에 있습니다.

## 환경 변수

| 이름 | 처음 값 | 하는 일 |
|---|---|---|
| `VITE_USE_MOCK` | `false` | `false`면 진짜 백엔드를 쓰고, `true`면 체험 모드로 켭니다 |
| `VITE_API_BASE_URL` | 비움 | 백엔드 주소. 비워 두면 화면과 같은 주소의 `/api`를 부릅니다 |
| `VITE_CAPTURE_API` | `true` | 체험 모드에서만 씁니다. `true`면 캡처와 상품 정보는 `capture-server`가 처리하고, `false`면 예시만 나옵니다 |
| `VITE_ACCOUNT_API` | `false` | 체험 모드에서만 씁니다. `true`면 가입, 로그인, 내 정보는 진짜 백엔드를 쓰고 팟만 가짜 API를 씁니다 |

값을 바꾼 뒤에는 `npm run dev`를 다시 실행합니다. `VITE_`로 시작하는 값은 누구나 볼 수 있으니 비밀 키를 넣지 않습니다.

## 진짜 백엔드와 체험 모드

- **진짜 백엔드(`VITE_USE_MOCK=false`):** 개발 중에도 배포된 백엔드(https://dorm-pot-backend.vercel.app)를 부릅니다. 여기서 만든 팟과 회원은 **팀 DB에 저장**됩니다.
- **체험 모드(`VITE_USE_MOCK=true`):** 백엔드 없이 `src/mock/server.js`가 API를 흉내 냅니다. 데이터는 브라우저에만 저장됩니다.

개발 중에 `/api` 요청을 어디로 보낼지는 `vite.config.js`에 있습니다.

| 요청 | 보내는 곳 |
|---|---|
| `/api/auth`, `/api/me`, `/api/users`, `/api/dorms`, `/api/banks`, `/api/pots` | 배포된 백엔드 |
| 나머지(`/api/products`) | 내 컴퓨터의 `capture-server` (http://localhost:3000) |

내 컴퓨터에서 켠 백엔드를 쓰려면 `BACKEND_API`에 주소를 넣고 켭니다. 백엔드도 3000번 포트를 쓰므로 `capture-server`와 함께 켜려면 백엔드의 포트를 바꿔야 합니다.

```powershell
# Windows PowerShell. 백엔드를 3001번으로 켰을 때
$env:BACKEND_API="http://localhost:3001"; npm run dev
```

## Vercel에 올리기

```bash
cd frontend
npx vercel --prod
```

- `vercel.json`의 `buildCommand`가 진짜 백엔드를 쓰도록 빌드하므로, Vercel에 환경 변수를 따로 넣지 않아도 됩니다.
- `vercel.json`의 `rewrites`가 `/api/products/*`는 `capture-server`로, 나머지 API는 백엔드로 보냅니다.
- **`/api/notifications`처럼 새로운 이름의 API가 생기면** `vercel.json`의 `rewrites`와 `vite.config.js`의 `proxy`에 그 주소를 더합니다. `/api/pots/` 아래에 생긴 API는 더하지 않아도 됩니다.
- 여러 폴더를 함께 바꿨으면 Supabase SQL, `backend`, `capture-server`, `frontend` 순서로 올립니다.

## 폴더

| 경로 | 하는 일 |
|---|---|
| `src/pages/` | 주소마다 하나씩 있는 화면 |
| `src/components/` | 화면을 이루는 조각 |
| `src/api.js` | 백엔드 주소를 모아 둔 곳. 화면은 이 파일의 함수만 부름 |
| `src/pots.js` | 백엔드의 팟을 화면이 쓰는 모양으로, 화면에서 적은 것을 백엔드가 받는 모양으로 바꿈 |
| `src/config.js` | 서비스 이름, 모집 시간, 배송비, 택배사, 테마처럼 바꾸기 쉬운 값 |
| `src/auth.jsx` | 로그인한 사람을 기억하는 곳 |
| `src/banks.js` | 은행 초성 검색과 계좌번호로 은행 추천 |
| `src/stock.js` | 다이소 상품의 재고 확인 |
| `src/cartCheck.js` | 장바구니 캡처와 주문 목록 비교 |
| `src/images.js` | 올리기 전에 사진을 줄이고 자르기 |
| `src/styles.css`, `src/motion.css` | 모양과 움직임 |
| `src/mock/` | 체험 모드의 가짜 API와 예시 데이터 |

팟 상세 화면은 모드에 따라 쓰는 조각이 다릅니다.

| | 진짜 백엔드 | 체험 모드 |
|---|---|---|
| 참여자 | `RealMine.jsx` | `JoinPanel.jsx`, `MyPanel.jsx` |
| 총대 | `ManagePanel.jsx` | `HostPanel.jsx` |

## 백엔드와 주고받는 값

주소와 값은 저장소 맨 위 `README.md`의 API 문서와 같습니다. 화면에서는 이름을 조금 바꿔 쓰고, 바꾸는 일은 `src/pots.js`의 `toPot`과 `src/api.js`의 `toUser`가 합니다. 백엔드의 이름이 바뀌면 이 두 파일만 고치면 됩니다.

| 백엔드 | 화면 |
|---|---|
| `category` (`single`, `daiso`, `delivery`, `laundry`, `etc`) | `kind` (`BUY`, `FOOD`, `WASH`, `ETC`)와 `buyType` (`SINGLE`, `DAISO`) |
| `status` (`waiting`은 `DECIDING`, 나머지는 대문자로) | `stage` |
| `meetPlace`, `deadline`, `productUrl` | `place`, `deadlineAt`, `link` |
| `totalQty`, `maxPerPerson`, `extendHours` | `goalQuantity`, `perUserLimit`, `extendLeft` |
| `ownerId`, `ownerNickname` | `host { id, nickname }` |
| `myMembership` | `me` |
| 참여 상태와 배송비 상태 (`holding`·`unpaid`, `paid`, `confirmed`) | `paymentStatus`, `shippingStatus` (`UNPAID`, `REPORTED`, `CONFIRMED`) |
| 상품의 `key`, `price` | `pdNo`, `unitPrice` |
| 주문 목록의 `inCart` | `carted` |

시간은 `2026-12-31T12:00:00.000Z` 모양의 문자열로 주고받습니다.

## 아직 연결하지 않은 것

- **알림:** 화면은 만들어 두었고 체험 모드에서만 보입니다. 백엔드에 생기면 연결합니다.
- **배송 상태 자동 확인:** 체험 모드에서만 씁니다. 진짜 모드에서는 택배사 조회 링크를 보여 줍니다.
