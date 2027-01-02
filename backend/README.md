# 백엔드

회원, 팟, 상품 정보를 맡는 API 서버입니다. Express와 Supabase(Postgres)를 씁니다. 배포 주소는 https://dorm-pot-backend.vercel.app 입니다. API 문서는 저장소 맨 위 `README.md`에 있습니다.

## 실행

Node.js 22 이상이 필요합니다.

```bash
npm install
cp .env.example .env   # 값을 채웁니다
npm run dev            # http://localhost:3000
```

## 환경 변수

| 이름 | 하는 일 |
|---|---|
| `DATABASE_URL` | Postgres 연결 주소 |
| `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` | Supabase 로그인 |
| `GEMINI_API_KEY` | 캡처를 읽는 Gemini API 키. 비워 두면 캡처 읽기만 안 됩니다 |
| `CAPTURE_MODEL` | 캡처를 읽는 모델. 비우면 `gemini-3.5-flash-lite` |
| `CAPTURE_BACKUP_MODEL` | 위 모델이 붐비거나 늦을 때 대신 읽을 모델. 쉼표로 여러 개를 적을 수 있습니다 |
| `CAPTURE_DAILY_LIMIT` | 하루에 AI를 부르는 최대 횟수. 비우면 50 |

- Gemini API 키는 [Google AI Studio](https://aistudio.google.com/apikey)에서 만듭니다. 키는 `.env`와 Vercel에만 넣고 저장소, 프론트엔드, 채팅에는 넣지 않습니다.
- 무료 등급으로 보낸 내용은 Google이 제품 개선에 쓸 수 있습니다. 이름, 주소, 전화번호가 보이는 캡처는 보내지 않습니다.
- `CAPTURE_DAILY_LIMIT`은 모두가 함께 쓰는 횟수이고, 정확하지 않습니다. 서버가 여러 개 뜨거나 다시 켜지면 새로 셉니다.

## 캡처가 잘 안 읽힐 때

- `npm run check:ai`: 키와 모델이 되는지 확인합니다.
- `npm run check:ai -- 사진.png`: 장바구니 캡처 한 장을 바로 읽어 봅니다. 상품 화면 캡처는 뒤에 `상품`을 붙입니다.
- 서버 로그에 `캡처 읽기 시작`, `완료`, `실패`와 걸린 시간이 나옵니다.

## Vercel에 올리기

환경 변수를 바꾼 뒤에는 다시 올려야 적용됩니다. 캡처 읽기는 85초까지 걸릴 수 있으므로 함수의 최대 실행 시간이 120초 이상이어야 합니다.

## 상품 정보 파일 (`src/products/`)

| 파일 | 하는 일 |
|---|---|
| `askAI.js` | Gemini를 부름 |
| `readCart.js`, `readPage.js` | AI에게 줄 설명을 담고, 읽은 값을 확인 |
| `readLink.js`, `findProduct.js`, `checkStock.js` | 다이소몰의 상품 정보, 상품 번호, 재고 |
| `check.js` | `npm run check:ai`로 키와 모델을 확인 |
