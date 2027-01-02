# 장바구니 캡처 서버

상품 정보를 읽는 서버입니다. 장바구니와 상품 화면 캡처는 Gemini API로 읽고, 다이소몰에서 상품의 이름, 가격, 번호, 재고를 확인합니다. 회원과 팟은 `backend`가 맡습니다. Node.js 22 이상이 필요합니다.

## 실행

1. [Google AI Studio](https://aistudio.google.com/apikey)에서 API 키를 만듭니다.
2. `npm install`을 실행합니다.
3. `.env.example`을 `.env`로 복사하고 키를 넣습니다.
4. `npm start`를 실행합니다.
5. `frontend` 폴더에서 `npm run dev`를 실행합니다. 개발 중에는 화면이 `/api/products` 요청을 이 서버(http://localhost:3000)로 보냅니다.

무료 등급으로 보낸 내용은 Google이 제품 개선에 쓸 수 있습니다. 이름, 주소, 전화번호가 보이는 캡처는 보내지 않습니다.

키는 `.env`에만 둡니다. 프론트엔드, 저장소, 채팅에는 넣지 않습니다.

## 환경 변수

| 이름 | 하는 일 |
|---|---|
| `GEMINI_API_KEY` | Gemini API 키. 꼭 필요합니다 |
| `CAPTURE_MODEL` | 캡처를 읽는 모델. 비우면 `gemini-3.5-flash-lite` |
| `CAPTURE_BACKUP_MODEL` | 위 모델이 붐비거나 늦을 때 대신 읽을 모델. 쉼표로 여러 개를 적을 수 있습니다 |
| `CAPTURE_DAILY_LIMIT` | 하루에 AI를 부르는 최대 횟수. 비우면 50 |
| `SWEET_TRACKER_KEY` | 스마트택배 조회 키. 지금 서비스에서는 쓰지 않아 비워 두어도 됩니다 |
| `PORT` | 내 컴퓨터에서 켤 포트. 비우면 3000. 바꾸면 `frontend/vite.config.js`의 주소도 바꿉니다 |

## 잘 안 될 때

- `npm run check`: 키와 모델이 되는지 확인합니다.
- `npm run check -- 사진.png`: 장바구니 캡처 한 장을 화면 없이 바로 읽어 봅니다. 상품 화면 캡처는 뒤에 `상품`을 붙입니다.
- `.env.example`의 값대로면 `gemini-3.8-flash`로 읽고, 붐비거나(503) 늦으면 `gemini-3.5-flash-lite`로 읽습니다.
- 서버를 켠 터미널에 `캡처 읽기 시작`, `완료`, `실패`와 걸린 시간이 나옵니다.

## Vercel에 올리기

같은 코드가 내 컴퓨터(`server.js`)와 Vercel(`api/products/[action].js`)에서 모두 돌아갑니다. 공통 처리는 `app.js`에 있습니다.

```bash
# 처음 한 번만
npx vercel link                                            # 프로젝트 이름: dorm-pot-capture
npx vercel env add GEMINI_API_KEY --environment production

# 코드를 바꿀 때마다
npx vercel --prod
```

- 아직 로그인 확인이 없어 주소를 아는 사람은 누구나 부를 수 있습니다. 그래서 결제를 연결하지 않은 Gemini 키를 씁니다. 로그인한 사람만 부르게 막는 일이 남아 있습니다.
- 나온 주소가 `https://dorm-pot-capture.vercel.app`이 아니면 `frontend/vercel.json`의 주소를 바꾸고 프론트를 다시 올립니다.
- 환경 변수를 바꾼 뒤에는 `npx vercel --prod`를 다시 실행해야 적용됩니다.
- `CAPTURE_DAILY_LIMIT`은 Vercel에서 정확하지 않습니다. 서버가 여러 개 뜨거나 다시 켜지면 횟수를 새로 셉니다.

## API

모두 `POST`이고 JSON으로 주고받습니다. 오류는 백엔드와 같은 `{ "error": { "code": "...", "message": "..." } }` 모양입니다.

| 주소 | 하는 일 |
|---|---|
| `/api/products/capture` | 다이소 장바구니 캡처 읽기 |
| `/api/products/read-page` | 쇼핑몰 상품 화면 캡처 읽기 |
| `/api/products/read-link` | 다이소 상품 번호로 정보 읽기 |
| `/api/products/match` | 이름과 가격으로 다이소 상품 번호 찾기 |
| `/api/products/stock` | 지금 택배로 살 수 있는지 확인 |
| `/api/products/track` | 배송 상태 확인 (지금은 쓰지 않음) |

`POST /api/products/capture`

- 보내는 값: `{ "images": [{ "type": "image/jpeg", "data": "base64" }] }` (1~8장, 모두 합쳐 4.5MB까지).
- 받는 값: `{ "items": [{ "name": "상품", "price": 2000, "quantity": 3, "needsCheck": false }] }`
- `needsCheck`는 읽지 못한 값이 있거나 `가격 × 수량`이 총 금액과 다르면 `true`입니다. 가격을 읽지 못하면 `price`가 `null`이고, 수량을 읽지 못하면 `quantity`가 1입니다.
- 참여자가 상품을 담을 때와, 총대가 장바구니를 주문 목록과 비교할 때 함께 씁니다.

`POST /api/products/read-page`

- 쿠팡, 네이버 같은 쇼핑몰의 상품 화면 캡처에서 상품 하나를 읽습니다. 쇼핑몰에는 접속하지 않습니다.
- 보내는 값: `capture`와 같습니다.
- 받는 값: `{ "product": { "name": "생수, 2L, 12개", "category": "식품·음료", "count": 12, "pieces": 12, "packs": 1, "price": 10800, "shippingFee": 0, "photo": { "image": 0, "box": [120, 40, 620, 480] } } }`
- `count`는 나눠 가질 낱개 수(`pieces × packs`)이고 `price`는 그만큼 사는 값입니다. 읽지 못한 값은 `null`입니다.
- `photo`는 상품 사진의 위치입니다. `image`는 몇 번째 사진인지, `box`는 `[위, 왼쪽, 아래, 오른쪽]`을 0~1000으로 나타냅니다. 자르는 일은 화면이 합니다.
- 상품 화면이 아니면 `product`가 `null`입니다.

`POST /api/products/read-link`

- 보내는 값: `{ "pdNo": "1087892" }`
- 받는 값: `{ "pdNo": "1087892", "name": "상품", "price": 1000, "imageUrl": "https://..." }`

`POST /api/products/match`

- 보내는 값: `{ "name": "상품", "price": 1000 }`
- 받는 값: `{ "product": { "pdNo": "1087892", "name": "상품", "price": 1000, "imageUrl": "https://..." } }`
- 캡처에는 상품 번호가 없어서, 다이소몰에서 이름과 가격이 같은 상품을 하나로 정할 수 있을 때만 번호를 붙입니다. AI가 한글 한 글자를 잘못 읽은 정도면 바로잡습니다. 못 찾으면 `product`가 `null`이고 이름으로만 담깁니다.

`POST /api/products/stock`

- 보내는 값: `{ "pdNos": ["1087892"] }` (100개까지)
- 받는 값: `{ "items": [{ "pdNo": "1087892", "status": "OK", "left": 120 }] }`
- `status`는 `OK`(살 수 있음), `SOLD_OUT`(품절), `NO_DELIVERY`(매장 픽업만 됨), `UNKNOWN`(확인하지 못함)입니다. `left`는 남은 택배 재고이고 `OK`일 때만 있습니다.

`POST /api/products/track`

- 보내는 값: `{ "code": "04", "trackingNo": "123456789012" }` (`code`는 스마트택배의 택배사 코드)
- 받는 값: `{ "status": "OK", "level": 3, "done": false, "text": "...", "where": "...", "time": "..." }`. 확인하지 못하면 `status`가 `UNKNOWN`, 키가 없으면 `NO_KEY`입니다.
- 체험 모드에서만 쓰는 기능이라 지금 서비스에서는 부르지 않습니다. 대신 택배사 조회 링크를 보여 줍니다.

`read-link`, `match`, `stock`이 부르는 다이소몰 주소는 문서로 공개된 API가 아니라서 바뀌거나 막힐 수 있습니다.

### 오류 코드

| 코드 | 뜻 |
|---|---|
| `400 INVALID_INPUT` | 보낸 값이 잘못됨 |
| `404 NOT_FOUND` | 없는 주소 |
| `413 TOO_LARGE` | 사진이 4.5MB보다 큼 |
| `415 INVALID_INPUT` | JSON이 아님 |
| `429 LIMIT` | 하루 캡처 횟수를 넘음 |
| `500`~`504` `CAPTURE_FAILED` | AI가 캡처를 읽지 못함 |
| `502 PRODUCT_FETCH_FAILED` | 다이소몰에서 상품 정보를 읽지 못함 |

## 파일

| 파일 | 하는 일 |
|---|---|
| `app.js` | 요청을 받아 알맞은 파일로 넘기고, 값과 횟수를 확인 |
| `server.js` | 내 컴퓨터에서 켤 때 쓰는 서버 |
| `api/products/[action].js` | Vercel에서 실행되는 파일 |
| `askAI.js` | Gemini를 부름 |
| `readCart.js`, `readPage.js` | AI에게 줄 설명을 담고, 읽은 값을 확인 |
| `readLink.js`, `findProduct.js`, `checkStock.js` | 다이소몰의 상품 정보, 상품 번호, 재고 |
| `trackParcel.js` | 스마트택배 배송 조회 |
| `check.js` | `npm run check`로 키와 모델을 확인 |

## 남은 일

- 로그인한 사람만 부르게 막고, 한 사람당 횟수를 제한합니다.
