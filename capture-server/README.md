# 장바구니 캡처 서버

장바구니 캡처는 Gemini API로, 상품 링크는 다이소몰 상품 페이지를 한 번 열어 상품 이름과 가격을 읽습니다. Node.js 22 이상이 필요합니다.

## 실행

1. [Google AI Studio](https://aistudio.google.com/apikey)에서 API 키를 만듭니다.
2. `npm install`을 실행합니다.
3. `.env.example`을 `.env`로 복사하고 키를 넣습니다.
4. `npm start`를 실행합니다.
5. 프론트엔드의 `.env.local`에 `VITE_CAPTURE_API=true`를 적고 `npm run dev`를 다시 실행합니다.

무료 등급으로 보낸 내용은 Google이 제품 개선에 쓸 수 있습니다. 이름, 주소, 전화번호가 보이는 캡처는 보내지 않습니다.

키는 `.env`에만 둡니다. 프론트엔드, 저장소, 채팅에는 넣지 않습니다.

## 잘 안 될 때

- `npm run check`: 키와 모델이 되는지 확인합니다.
- `npm run check -- 사진.png`: 장바구니 캡처 한 장을 화면 없이 바로 읽어 봅니다. 상품 화면 캡처는 뒤에 `상품`을 붙입니다.
- `gemini-3.8-flash`가 붐비면(503) `gemini-3.5-flash-lite`로 한 번 더 읽습니다. 모델은 `.env`의 `CAPTURE_MODEL`과 `CAPTURE_BACKUP_MODEL`로 바꿉니다.
- 서버를 켠 터미널에 `캡처 읽기 시작`, `완료`, `실패`와 걸린 시간이 나옵니다.

## Vercel에 올리기

같은 코드가 내 컴퓨터(`server.js`)와 Vercel(`api/products/[action].js`)에서 모두 돌아갑니다. 공통 처리는 `app.js`에 있습니다.

```bash
npx vercel link                                            # 새 프로젝트 이름: dorm-pot-capture
npx vercel env add GEMINI_API_KEY --environment production
npx vercel --prod
```

- 아직 로그인 확인이 없어 주소를 아는 사람은 누구나 부를 수 있습니다. 결제를 연결하지 않은 Gemini 키를 쓰고, 백엔드 로그인이 생기면 로그인한 사람만 부르게 바꿉니다.
- 나온 주소가 `https://dorm-pot-capture.vercel.app`이 아니면 `frontend/vercel.json`의 주소를 바꾸고 프론트를 다시 올립니다.
- 환경 변수를 바꾼 뒤에는 `npx vercel --prod`를 다시 실행해야 적용됩니다.
- `CAPTURE_DAILY_LIMIT`은 Vercel에서 정확하지 않습니다. 서버가 여러 개 뜨거나 다시 켜지면 횟수를 새로 셉니다.

## API

`POST /api/products/capture`

- 보내는 값: `{ "images": [{ "type": "image/jpeg", "data": "base64" }] }` (1~8장, 모두 합쳐 4.5MB까지).
- 받는 값: `{ "items": [{ "name": "상품", "price": 2000, "quantity": 3, "needsCheck": false }] }`
- `needsCheck`는 읽지 못한 값이 있거나 `가격 × 수량`이 총 금액과 다르면 `true`입니다. 가격을 읽지 못하면 `price`가 `null`입니다.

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
- 캡처에는 상품 번호가 없어서, 다이소몰에서 이름과 가격이 모두 같은 상품이 하나일 때만 번호를 붙입니다. 못 찾으면 `product`가 `null`이고 이름으로만 담깁니다.
- 다이소몰이 문서로 공개한 API가 아니라서 바뀌거나 막힐 수 있습니다.

`askAI.js`가 AI를 부르고, `readCart.js`와 `readPage.js`가 읽은 값을 확인합니다. 백엔드가 정해지면 이 파일들의 내용을 옮기고, 로그인한 사람만 부르도록 막고 한 사람당 횟수도 제한합니다.
