# 모아방 — 기숙사 팟 서비스

기숙사에서 같이 사고, 같이 시키고, 같이 돌릴 사람을 모으는 일회성 모임(팟) 웹 서비스입니다.

## 공통과제 I : 웹 기반 프로젝트 (2인 1팀)

**목적:** 공통 과제를 함께 수행하며 웹 개발의 전체 흐름을 빠르게 익히고 협업에 적응하기

**결과물:** 기획부터 배포까지 완료된 웹 서비스와 관련 문서 일체

---

## 팀원

| 이름 | 학교 | GitHub | 역할 |
|---|---|---|---|
| 송의영 | 성균관대학교 | hosicuro | 프론트엔드 |
| 조수인 | 한양대학교 | sooin923 | 백엔드 |

---

## 기획안

- **주제:** 기숙사 공동생활에 필요한 일회성 모임(팟)을 만들고 참여하는 웹 서비스
- **목적:** 혼자 사면 배송비나 최소 수량이 부담되는 물건, 혼자 시키기 많은 음식, 적은 양의 빨래를 가까운 사람과 나눌 수 있게 합니다.
- **예상 사용자:** 기숙사에 사는 학생. 팟을 여는 사람을 **총대**, 들어오는 사람을 **참여자**라고 부릅니다.
- **핵심 기능:**
  - 카테고리(공동구매 / 배달 음식 / 세탁·건조 / 기타)를 고르는 팟 만들기와 참여
  - 공동구매의 입금 확인, 배송비 나누기, 환불 목록
  - 다이소몰 상품을 골라 주문 목록 하나로 합치기
  - 팟 대화(팟원 전용)와 총대 문의(공개)
- **부가 기능:** 기숙사 사람들끼리의 질문/도움 게시판과 기타 팟 모집(커뮤니티)

> 결제는 참여자가 총대 계좌로 직접 보내고, 서비스는 입금 확인 여부만 기록합니다.

### 개발 일정

| 날짜 | 목표 |
|---|---|
| Day 1 (12/31) | 기획안 확정, 프로토타입 |
| Day 2 (1/1) | 명세서, DB스키마, API , 배포 테스트 |
| Day 3 (1/2) | 팟 만들기, 목록, 상세 |
| Day 4 (1/3) | 단일 품목 공동구매, 입금 확인 |
| Day 5 (1/4) | 취소와 환불, 다이소 공동구매 |
| Day 6 (1/5) | 팟 대화와 문의, 나머지 팟, 오류 고치기 |
| Day 7 (1/6) | 데모 촬영, README와 회고, 발표 준비 |

---

## 기능 명세서

구현할 기능을 사용자 관점에서 정리하고, 우선순위를 3단계로 구분했습니다.

- **MVP**: 이것만 돼도 서비스가 돌아가는 최소 한 덩어리. 가장 먼저 완성합니다.
- **필수**: 최종 결과물에 꼭 있어야 하는 기능. MVP 다음으로 만듭니다.
- **선택**: 시간이 남으면 얹는 확장 기능.

| 기능 | 설명 | 우선순위 |
|---|---|---|
| 학교 메일 가입·로그인 | 학교 메일로 받은 6자리 번호로 인증하고, 비밀번호, 닉네임, 사는 곳(기숙사와 층 또는 자취 권역)을 정합니다 | MVP |
| 팟 목록 | 카테고리 탭과 '내 팟'으로 팟을 나눠 봅니다. 로그인해야 볼 수 있습니다 | MVP |
| 팟 만들기 | 공동구매·배달·세탁·기타 중 **카테고리를 고르고**, 제목·모집 범위·장소·마감·설명을 적습니다 | MVP |
| 참여 신청·수락 | 배달·세탁·기타 팟은 참여를 신청하면 총대가 수락하거나 거절합니다 | MVP |
| 단일 품목 공동구매 | 총대가 상품 링크·물품가·배송비·전체 수량·총대가 가질 개수·1인 최대 개수를 적고, 참여자가 수량을 고릅니다. 1인 최대 개수를 비우면 1개입니다. **1인 금액 = (물품가 + 배송비) ÷ 전체 수량(원 단위 올림) × 내 수량** | MVP |
| 입금 완료·입금 확인 | 참여자가 입금자명을 적고 '입금 완료'를 누르면 총대가 확인하고, 확인되면 팟원으로 확정됩니다 | MVP |
| 입금 안 됨 알리기 | 총대가 통장에서 입금을 찾지 못하면 한 번 더 확인한 뒤 알립니다. 참여자는 입금 전으로 돌아가고, **1시간 안에** 다시 '입금 완료'를 누르지 않으면 자리가 풀립니다 | 필수 |
| 계좌 입력 돕기 | 은행을 초성으로 검색하고, 계좌번호를 적으면 맞을 만한 은행을 추천합니다. 예금주 이름은 총대 본인이 아니면 가운데를 가립니다 | 필수 |
| 자리 맡기 | 공동구매에 참여하면 **5분 동안** 자리를 맡아 둡니다. 그 안에 '입금 완료'를 누르지 않으면 자리가 풀립니다 | 필수 |
| 검색·필터 | 제목·장소·총대 이름으로 검색하고, 지역·상태·정렬을 골라 팟을 찾습니다 | 필수 |
| 내 정보 | 닉네임과 사는 곳(기숙사와 층 또는 자취 권역)을 고칩니다. 닉네임과 사는 곳은 한 번 바꾸면 각각 30일 동안 다시 바꿀 수 없습니다(층은 언제든 가능) | 필수 |
| 사람 정보 보기 | 팟에서 이름을 누르면 권역·기숙사·층이 펼쳐집니다. 자취생은 권역만 보입니다. 로그인하면 참여하지 않은 팟에서도 볼 수 있습니다 | 필수 |
| 다이소 공동구매 | 참여자가 장바구니 캡처나 상품 링크·번호로 상품을 담으면 모두의 상품이 한 목록으로 합쳐집니다. 캡처는 AI가 상품명·가격·수량을 읽습니다 | 필수 |
| 상품 정보 채우기 | 팟을 만들 때 쇼핑몰의 상품 화면 캡처를 올리면 AI가 상품명·가격·수량·배송비를 읽어 채웁니다 | 선택 |
| 품절 확인 | 상품을 담을 때와 주문 직전에 살 수 있는지 확인합니다. 주문 직전에 품절이면 그 상품을 빼고 다시 모집합니다 | 필수 |
| 배송비 나누기(n빵) | 다이소 팟이 마감 때 30,000원 미만이면 총대가 **배송비 n빵 / 총대가 배송비 내기 / 기간 연장** 중에 고릅니다. n빵은 동의한 사람 중 상품을 담은 사람끼리 배송비(3,000원)를 나눕니다 | 필수 |
| 기간 연장 | 자리가 남은 채 마감되면 총대가 다시 모집합니다. 공동구매는 이미 입금한 참여자도 환불받고 빠질 수 있습니다 | 필수 |
| 주문 목록·담기 | 총대가 합쳐진 상품을 하나씩 열어 장바구니에 담고 '담았어요'로 표시합니다 | 필수 |
| 배송 현황 | 총대가 택배사·송장번호를 입력하면 팟원이 택배사 조회 화면에서 배송 상태를 봅니다 | 필수 |
| 수령 확인 | 총대가 나눠 줬다고 알리면 팟원이 받았는지 답합니다. 문제가 있으면 '못 받음·빠짐·망가짐' 중에서 고릅니다. 모두 받으면 팟이 끝납니다 | 필수 |
| 취소·환불 목록 | 총대가 취소하거나 마감 뒤 제한 시간 안에 정하지 않으면 팟이 취소됩니다. 총대에게 환불 계좌·금액·환불 완료 버튼을 보여 줍니다 | 필수 |
| 환불 확인 | 총대가 환불 완료를 누르면 받을 사람이 '받았어요' 또는 '못 받았어요'로 답합니다. 못 받았다고 하면 총대가 다시 확인합니다. 모두 받아야 환불이 끝납니다 | 필수 |
| 댓글 | 팟 상세의 **전체 대화**(누구나, 총대 문의용)와 **팟원 대화**(확정된 사람끼리)로 나뉩니다. 글은 200자까지이고 답글을 달 수 있습니다 | 필수 |
| 서비스 안 알림 | 참여·입금·마감·배송·환불·답글 소식을 알림 화면에 모아 보여 줍니다 | 필수 |
| 담김 확인 | 총대가 장바구니 화면을 캡처해 올리면 AI가 주문 목록과 상품명·수량을 대조합니다 (참고용, 최종 확인은 총대) | 선택 |
| 상품 사진 | 공동구매 팟에 사진을 3장까지 올립니다. Ctrl+V로도 넣을 수 있고, 첫 사진이 목록에 보입니다 | 선택 |
| 테마 색 | 기본색과 학교별 색 중에서 화면 색을 고릅니다 | 선택 |
| 알림(알림톡) | 입금 확인, 배송비 요청, 취소를 카카오 알림톡으로 보냅니다 | 선택 |
| 커뮤니티 | 권역/기숙사를 골라 질문·도움 글과 기타 팟 모집 글을 올립니다 | 선택 |

> **아직 만들지 않은 기능(1월 2일 기준):** 서비스 안 알림은 만드는 중이고, 알림톡과 커뮤니티는 시작하지 않았습니다.

### 시간 규칙

| 항목 | 공동구매 | 배달·세탁·기타 |
|---|---|---|
| 처음 모집 기간 | 최대 7일 (처음 값 3일) | 최대 24시간 (처음 값 12시간) |
| 연장을 포함한 모집 기간 | 최대 8일 | 최대 24시간 |
| 자리 맡기 | 5분 | - |
| 입금 안 됨을 받은 뒤 다시 입금 | 1시간 이내 | - |
| 마감 후 총대 결정 | 24시간 이내 | 1시간 이내 |
| 품절 상품을 빼고 다시 모집 | 24시간 이상 | - |
| n빵 동의 | 1일 또는 2일 이내 | - |
| 수령 확인 | 48시간 이내 | - |

> 수령 확인에 답하지 않으면 받은 것으로 봅니다. 연장 횟수에는 제한이 없습니다.

### 공동구매 진행 단계

**팟의 단계**

```mermaid
flowchart LR
    A[모집·입금] -->|마감 시각이 지나거나<br/>자리가 다 참| W[마감<br/>총대 결정 대기]
    W -->|기간 연장| A
    W -->|주문하기| B[주문]
    A -->|총대가 먼저 마감| B
    B -->|품절 상품 빼고<br/>다시 모집| A
    B -->|주문 완료| C[배송]
    C -->|총대가 나눠 줌| G[수령 확인]
    G -->|모두 받음| D[나눔 완료]
    A -->|총대가 취소| R[마감<br/>환불하는 중]
    W -->|총대가 취소하거나<br/>응답 없음| R
    B -->|총대가 취소| R
    R -->|환불을 모두 끝냄| X[취소됨]
```

> 환불할 돈이 없으면 환불 단계를 건너뛰고 바로 취소됩니다.

**참여자의 입금 상태**

```mermaid
flowchart LR
    P1[입금 전<br/>5분 동안 자리 맡기] -->|입금 완료 누름| P2[확인 중]
    P1 -->|5분이 지남| P0[자리 풀림]
    P2 -->|총대가 입금 확인| P3[확정<br/>팟원 대화 참여]
    P2 -->|입금 안 됨| P4[입금 전<br/>1시간 동안 자리 맡기]
    P4 -->|다시 입금 완료 누름| P2
    P4 -->|1시간이 지남| P0
```

**환불 상태**

```mermaid
flowchart LR
    F1[환불 전] -->|총대가 환불 완료 누름| F2[보냄]
    F2 -->|받았어요| F3[환불 끝]
    F2 -->|못 받았어요| F1
```

**다이소 팟 — 마감 후 주문까지**

```mermaid
flowchart TD
    M[모집 마감] --> T{상품값 30,000원 이상?}
    T -->|예| Q[재고 확인]
    T -->|아니오| O{총대 결정}
    O -->|기간 연장| E[다시 모집]
    O -->|총대가 배송비 내기| Q
    O -->|배송비 n빵| Q2[재고 확인]
    Q2 -->|모두 살 수 있음| S[참여자에게 동의 요청]
    S -->|동의| PAY[배송비 몫 입금과 확인]
    S -->|거부하거나 답이 없음| LV[팟에서 빠짐<br/>상품값 환불]
    Q -->|품절 상품 있음| SO[품절 상품 빼고<br/>다시 모집]
    Q2 -->|품절 상품 있음| SO
    Q -->|모두 살 수 있음| R[상품 담기]
    PAY --> R
    R --> VF[장바구니 대조<br/>건너뛸 수 있음]
    VF --> P[결제하고 주문 완료]
```

> n빵은 **동의한 사람끼리만** 나눕니다. 상품값은 신청 때 이미 받았고, 배송비 몫만 동의가 끝난 뒤 추가로 받습니다. 기한 안에 답하지 않으면 거부로 봅니다.

### 배달·세탁·기타 진행 단계

```mermaid
flowchart LR
    A[모집<br/>신청과 수락] -->|마감 시각이 지나거나<br/>자리가 다 참| W[마감<br/>총대 결정 대기]
    W -->|기간 연장| A
    A -->|총대가 먼저 시작| B[진행]
    W -->|팟 시작하기| B
    B -->|팟 마치기| D[완료]
    A -->|총대가 취소| X[취소됨]
    W -->|총대가 취소하거나<br/>응답 없음| X
```

### 팟 대화

팟 상세에 들어가면 로그인한 누구나 **전체 대화**에 글을 남길 수 있습니다(총대 문의용). 팟에 참여해 입금이 확인되면 **팟원 대화**가 열리고, 대화 칸에서 `전체 대화 | 팟원 대화`를 탭으로 전환합니다.

```mermaid
flowchart TD
    D[팟 상세 열기] --> V{팟원인가?}
    V -->|아니오| P[전체 대화만 보임<br/>글 작성 가능 = 총대 문의]
    V -->|예| TAB[탭: 전체 대화 · 팟원 대화]
    TAB --> PUB[전체 대화]
    TAB --> MEM[팟원 대화<br/>확정된 사람끼리]
    P -.참여 후 입금 확인.-> TAB
```

---

## IA 및 화면 설계서

### 서비스 구조 (IA)

```text
모아방
├── 홈 (/)
│   ├── 카테고리 탭: 전체, 공동구매, 배달 음식, 세탁·건조, 기타, 내 팟
│   ├── 검색, 지역·상태·정렬
│   └── 팟 카드 목록
├── 가입 (/signup)
├── 로그인 (/login)
├── 팟 만들기 (/pots/new)
├── 팟 상세 (/pots/:id)
│   ├── 누구나: 팟 정보, 모집 현황, 수량 고르기·상품 담기, 전체 대화(총대 문의)
│   ├── 참여자: 보낼 금액과 총대 계좌, 입금 완료, 참여 취소,
│   │           n빵 동의, 수령 확인, 환불 확인, 팟원 대화
│   └── 총대: 입금 확인, 모집 마감, 주문 목록, 단계 넘기기,
│             미달 결정, 팟 취소, 환불 목록, 문의 답변,
│             기간 연장, 품절 처리, 송장 입력, 나눔 완료
├── 커뮤니티 (/community)          ← 선택
│   ├── 탭: 질문·도움, 기타 팟 모집
│   └── 글 상세 (/community/:id)
├── 내 정보 (/me)
│   └── 닉네임·사는 곳 수정, 로그아웃
├── 알림 (/notifications)          ← 만드는 중
└── 설정 (/settings)
```

### 이동 흐름

```mermaid
flowchart TD
    H[홈] -->|팟 카드| D[팟 상세]
    H -->|팟 만들기| N[팟 만들기]
    H -->|닉네임| M[내 정보]
    H -->|커뮤니티| CM[커뮤니티]
    H -->|로그인| L[로그인]
    L -->|처음| S[가입]
    L -->|완료| H
    S -->|완료| H
    N -->|팟 열기| D
    H -->|내 팟 탭| D
```

로그인하지 않고 팟 화면을 열면 로그인으로 보내고, 로그인 후 보던 화면으로 돌아옵니다.

### 페이지별 화면 설계

| 페이지 | 주요 UI 요소 | 입력 요소 | 사용자 행동 | 비고 |
|---|---|---|---|---|
| 가입·로그인 | 메일·인증번호 입력, 타이머 | 학교 메일, 6자리 코드, 비밀번호, 닉네임, 기숙사·층 또는 자취 권역 | 인증번호 받기, 인증, 가입, 로그인 | 허용한 학교 메일만 |
| 홈 | 카테고리 탭, 검색창, 팟 카드 | 검색어, 지역·상태·정렬 선택 | 팟 찾기, 상세 이동, 팟 만들기 | 로그인 필요 |
| 팟 만들기 | 카테고리 선택, 폼 | 제목, 모집 범위, 장소, 마감, 설명 (+공동구매: 계좌·상품 정보, 사진{3장까지}) | 팟 열기 | 카테고리별 입력 항목이 달라짐 |
| 팟 상세(참여자) | 단계 뱃지, 모집 현황, 상품 담기, 보낼 금액, `전체 대화 \| 팟원 대화` 탭 | 수량, 다이소 상품, 입금자명, 환불 계좌, n빵 동의 | 참여, 입금 완료, 취소, 수령 확인, 환불 확인, 대화 | 팟원 대화 탭은 참여·입금 확인 후 보임 |
| 팟 상세(총대) | 입금 확인 목록, 주문 목록, 환불 목록 | 택배사·송장번호, 담았어요 체크, 장바구니 캡처 | 입금 확인, 입금 안 됨 알리기, 마감, 연장, 단계 넘기기, 미달 결정, 품절 처리, 환불 완료, 취소 | 총대에게만 보임 |
| 커뮤니티 | 탭, 글 목록, 글쓰기 | 제목, 내용, 범위 | 글 작성, 댓글 | 선택 기능 |
| 내 정보 | 닉네임·사는 곳 | 닉네임, 기숙사·층 또는 자취 권역 | 수정, 로그아웃 | 내 팟은 홈의 '내 팟' 탭에서 봄 |

### 와이어프레임 (텍스트 스케치)

```text
[홈 — 모바일]              [팟 상세 — 참여자]
┌────────────────┐        ┌────────────────┐
│ 모아방     🔍 👤│        │ ← 다이소 공구    │
│ [전체][공구][배달]│        │ 모집중 · D-2     │
│ [세탁][기타][내팟]│        │ 3/5명 · 24,000원 │
│ ☑ 모집 중만     │        │ ─────────────── │
│ ┌────────────┐ │        │ 내 상품 담기 [+] │
│ │ 🛒 다이소 공구│ │        │ 보낼 금액 5,000원│
│ │ 3/5 · D-2   │ │        │ [입금 완료]      │
│ └────────────┘ │        │ ─────────────── │
│ ┌────────────┐ │        │ 💬 공개 | 팟원   │
│ │ 🍗 배달 팟   │ │        │ ...              │
│ └────────────┘ │        └────────────────┘
│      [+ 팟 만들기]│
└────────────────┘
```

---

## DB 스키마

PostgreSQL 기준입니다. (Supabase를 쓰면 그대로 사용 가능. MySQL이면 `SERIAL`→`AUTO_INCREMENT`, `TIMESTAMPTZ`→`DATETIME`으로 바꾸세요.) 상태 값은 `CHECK`로 제한합니다.

### 테이블 목록

| 테이블 | 설명 | 우선순위 |
|---|---|---|
| `schools` | 가입을 허용한 학교 | 필수 |
| `school_domains` | 학교별 메일 도메인(한 학교에 여러 개 가능) | 필수 |
| `zones` | 학교 안의 권역 | 필수 |
| `dorms` | 기숙사와 소속 권역 | 필수 |
| `users` | 사용자(학교 메일, 닉네임, 권역, 기숙사). 자취생은 기숙사 없이 권역만 가짐. 비밀번호와 인증번호는 Supabase Auth의 `auth.users`가 관리 | 필수 |
| `banks` | 고를 수 있는 은행 목록 | 필수 |
| `pots` | 팟(카테고리·범위·마감·상태·총대 계좌·송장·사진) | 필수 |
| `single_item_buys` | 단일 품목 공동구매 정보 (pots 1:1) | 필수 |
| `pot_members` | 팟 참여자와 입금·환불 계좌·배송비·수령 상태 | 필수 |
| `daiso_items` | 참여자가 담은 다이소 상품 | 필수 |
| `comments` | 팟 대화(전체 대화/팟원 대화) | 필수 |
| `refunds` | 환불 목록(금액·보냄·받음) | 필수 |
| `community_posts` | 커뮤니티 글 (아직 만들지 않음) | 선택 |
| `community_comments` | 커뮤니티 댓글 (아직 만들지 않음) | 선택 |

### 관계 (ERD)

```mermaid
erDiagram
    schools ||--o{ school_domains : "메일 도메인"
    schools ||--o{ zones : "권역"
    zones ||--o{ dorms : "기숙사"
    zones ||--o{ users : "소속"
    dorms |o--o{ users : "소속(자취생은 없음)"
    zones ||--o{ pots : "모집 범위"
    dorms |o--o{ pots : "모집 범위"
    banks |o--o{ pots : "총대 계좌"
    banks |o--o{ pot_members : "환불 계좌"
    users ||--o{ pots : "총대"
    users ||--o{ pot_members : "참여"
    pots ||--o| single_item_buys : "단일 품목만"
    pots ||--o{ pot_members : "팟원"
    pots ||--o{ comments : "대화"
    pots ||--o{ refunds : "환불"
    pot_members ||--o{ daiso_items : "담은 상품"
    pot_members ||--o{ refunds : "받을 환불"
    users ||--o{ comments : "작성"
    comments |o--o{ comments : "답글"

    schools {
        int id PK
        string name UK "학교"
    }
    school_domains {
        string domain PK "메일 도메인"
        int school_id FK
    }
    zones {
        int id PK
        int school_id FK
        string name "권역"
    }
    dorms {
        int id PK
        int zone_id FK
        string name "기숙사"
    }
    banks {
        int id PK
        string name UK "은행"
    }
    users {
        uuid id PK "auth.users.id와 같음"
        string email UK "학교 메일"
        string nickname UK
        int zone_id FK
        int dorm_id FK "자취생은 NULL"
        int floor "층"
        timestamp nickname_changed_at "30일 제한"
        timestamp dorm_changed_at "30일 제한"
    }
    pots {
        int id PK
        uuid owner_id FK "총대"
        string category "single|daiso|delivery|laundry|etc"
        string title
        int zone_id FK
        int dorm_id FK "자취생이 만든 팟은 NULL"
        string scope "dorm|zone"
        timestamp deadline
        int max_members
        string status "recruiting|waiting|ordering|shipping|ongoing|done|refunding|canceled"
        timestamp decide_until "총대가 정할 시각"
        string cancel_reason "host|deadline|no_answer|split"
        timestamp split_until "n빵 대답 기한"
        bool reopened "품절로 다시 모집"
        int recruit_minutes "연장까지 더한 모집 기간"
        int bank_id FK
        string account_number "총대 계좌"
        string courier "택배사"
        string tracking_no "송장번호"
        timestamp receive_until "수령 확인 기한"
        string photo_paths "사진 3장까지"
    }
    single_item_buys {
        int pot_id PK, FK
        string product_url
        int item_price "물품가"
        int shipping_fee
        int total_qty "전체 수량"
        int max_per_person "1인 최대"
    }
    pot_members {
        int id PK
        int pot_id FK
        uuid user_id FK
        int quantity "고른 수량"
        string status "holding|paid|requested|confirmed|rejected|left"
        timestamp held_until "자리 맡기 끝"
        string depositor_name "입금자명"
        int refund_bank_id FK "환불 계좌"
        string receipt "received|auto|problem"
        string receipt_problem "not_received|missing|damaged"
        string split_consent "pending|agreed|declined"
        int shipping_share "내야 할 배송비"
        string shipping_status "unpaid|paid|confirmed"
    }
    daiso_items {
        int id PK
        int member_id FK
        string pd_no "상품 번호, 모르면 NULL"
        string name
        int price
        string image_url
        int quantity
        string item_key "같은 상품을 묶는 값"
        bool in_cart "담았어요"
    }
    comments {
        int id PK
        int pot_id FK
        uuid user_id FK
        string visibility "public=전체|members=팟원"
        int parent_id FK "답글"
        string body "200자까지"
    }
    refunds {
        int id PK
        int pot_id FK
        int member_id FK
        int amount
        bool deposit_confirmed "입금을 확인했던 사람"
        string status "pending|sent|received"
        timestamp sent_at
        timestamp received_at
    }
```

### 주요 테이블 스키마

```sql
-- 가입을 허용한 학교
CREATE TABLE schools (
  id           SERIAL PRIMARY KEY,
  name         VARCHAR(60)  UNIQUE NOT NULL
);

-- 학교 하나가 메일 도메인을 여러 개 쓸 수 있다
CREATE TABLE school_domains (
  domain    VARCHAR(100) PRIMARY KEY,
  school_id INT NOT NULL REFERENCES schools(id)
);

-- 학교 안의 권역
CREATE TABLE zones (
  id        SERIAL PRIMARY KEY,
  school_id INT NOT NULL REFERENCES schools(id),
  name      VARCHAR(40) NOT NULL
);

-- 기숙사
CREATE TABLE dorms (
  id      SERIAL PRIMARY KEY,
  zone_id INT NOT NULL REFERENCES zones(id),
  name    VARCHAR(60) NOT NULL,
  CONSTRAINT dorms_id_zone_key UNIQUE (id, zone_id)
);

-- 사용자 (비밀번호와 인증번호는 Supabase Auth가 관리)
CREATE TABLE public.users (
  id         UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email      VARCHAR(120) UNIQUE NOT NULL,
  nickname   VARCHAR(30)  UNIQUE NOT NULL,
  zone_id    INT NOT NULL REFERENCES zones(id),
  dorm_id    INT REFERENCES dorms(id), -- 자취생은 NULL
  floor      INT CHECK (floor BETWEEN 1 AND 30),
  nickname_changed_at TIMESTAMPTZ,
  dorm_changed_at     TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT users_dorm_zone_fkey FOREIGN KEY (dorm_id, zone_id) REFERENCES dorms (id, zone_id),
  CONSTRAINT users_floor_needs_dorm CHECK (dorm_id IS NOT NULL OR floor IS NULL)
);

-- 은행 목록
CREATE TABLE banks (
  id   SERIAL PRIMARY KEY,
  name VARCHAR(30) UNIQUE NOT NULL
);

-- 팟
CREATE TABLE pots (
  id             SERIAL PRIMARY KEY,
  owner_id       UUID NOT NULL REFERENCES users(id),
  category       VARCHAR(20) NOT NULL
                 CHECK (category IN ('single', 'daiso', 'delivery', 'laundry', 'etc')),
  title          VARCHAR(100) NOT NULL,
  description    TEXT NOT NULL DEFAULT '',
  zone_id        INT NOT NULL REFERENCES zones(id),
  dorm_id        INT REFERENCES dorms(id), -- 자취생이 만든 팟은 NULL
  scope          VARCHAR(10) NOT NULL CHECK (scope IN ('dorm', 'zone')),
  meet_place     VARCHAR(100),
  deadline       TIMESTAMPTZ NOT NULL,
  max_members    INT CHECK (max_members >= 2),
  status         VARCHAR(12) NOT NULL DEFAULT 'recruiting'
                 CHECK (status IN ('recruiting', 'waiting', 'ordering', 'shipping', 'ongoing', 'done', 'refunding', 'canceled')),
  decide_until   TIMESTAMPTZ,  -- 총대가 이때까지 정해야 함
  cancel_reason  VARCHAR(20)
                 CONSTRAINT pots_cancel_reason_check CHECK (cancel_reason IN ('host', 'deadline', 'no_answer', 'split')),
  split_until    TIMESTAMPTZ,  -- 배송비 나누기에 이때까지 대답해야 함
  reopened       BOOLEAN NOT NULL DEFAULT false, -- 품절 상품을 빼고 다시 모집하는지
  recruit_minutes INT NOT NULL, -- 연장까지 더한 모집 기간(분)
  bank_id        INT REFERENCES banks(id), -- 목록에서 고른 은행
  bank_name      VARCHAR(30),              -- '기타'를 골라 직접 적은 은행
  account_number VARCHAR(40),
  account_holder VARCHAR(30),
  courier        VARCHAR(30),
  tracking_no    VARCHAR(40),
  receive_until  TIMESTAMPTZ,  -- 팟원이 이때까지 받았는지 답해야 함
  photo_paths    TEXT[] NOT NULL DEFAULT '{}', -- 상품 사진의 저장 위치
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),

  CHECK (category <> 'laundry' OR scope = 'dorm'),
  CHECK (category IN ('single', 'daiso') OR max_members IS NOT NULL),
  CONSTRAINT pots_account_number_digits CHECK (account_number ~ '^[0-9]{10,16}$'),
  CONSTRAINT pots_account_holder_korean CHECK (account_holder ~ '^[가-힣]{2,20}$'),
  CONSTRAINT pots_account_all_or_none CHECK (
    num_nonnulls(bank_id, bank_name) <= 1
    AND num_nonnulls(bank_id, bank_name, account_number, account_holder) IN (0, 3)
  ),
  CONSTRAINT pots_dorm_zone_fkey FOREIGN KEY (dorm_id, zone_id) REFERENCES dorms (id, zone_id),
  CONSTRAINT pots_dorm_scope_needs_dorm CHECK (scope <> 'dorm' OR dorm_id IS NOT NULL)
);
CREATE INDEX idx_pots_dorm ON pots(dorm_id, status);
CREATE INDEX idx_pots_zone ON pots(zone_id, status);

-- 단일 품목 공동구매. 1인 금액 = CEIL((item_price + shipping_fee) / total_qty) * 수량
CREATE TABLE single_item_buys (
  pot_id         INT PRIMARY KEY REFERENCES pots(id) ON DELETE CASCADE,
  product_url    TEXT NOT NULL,
  item_price     INT NOT NULL CHECK (item_price > 0),
  shipping_fee   INT NOT NULL DEFAULT 0 CHECK (shipping_fee >= 0),
  total_qty      INT NOT NULL CHECK (total_qty > 0),
  max_per_person INT CHECK (max_per_person > 0)
);

-- 팟 참여자 (총대도 들어감)
CREATE TABLE pot_members (
  id             SERIAL PRIMARY KEY,
  pot_id         INT NOT NULL REFERENCES pots(id) ON DELETE CASCADE,
  user_id        UUID NOT NULL REFERENCES users(id),
  quantity       INT NOT NULL DEFAULT 0 CHECK (quantity >= 0),
  status         VARCHAR(12) NOT NULL
                 CHECK (status IN ('holding', 'paid', 'requested', 'confirmed', 'rejected', 'left')),
  held_until     TIMESTAMPTZ,
  depositor_name VARCHAR(30),
  refund_bank_id   INT REFERENCES banks(id), -- 환불받을 계좌. 환불이 끝나면 지움
  refund_bank_name VARCHAR(30),
  refund_number    VARCHAR(40),
  refund_holder    VARCHAR(30),
  receipt          VARCHAR(10) -- 물건을 받았는지. 대답 전에는 NULL
                   CONSTRAINT pot_members_receipt_check CHECK (receipt IN ('received', 'auto', 'problem')),
  receipt_problem  VARCHAR(20)
                   CONSTRAINT pot_members_receipt_problem_check
                   CHECK (receipt_problem IN ('not_received', 'missing', 'damaged')),
  split_consent    VARCHAR(10) -- 배송비 나누기에 대한 대답. 묻지 않았으면 NULL
                   CONSTRAINT pot_members_split_consent_check CHECK (split_consent IN ('pending', 'agreed', 'declined')),
  shipping_share   INT NOT NULL DEFAULT 0 -- 내야 할 배송비
                   CONSTRAINT pot_members_shipping_share_check CHECK (shipping_share >= 0),
  shipping_status  VARCHAR(10) -- 배송비 입금 상태. 낼 것이 없으면 NULL
                   CONSTRAINT pot_members_shipping_status_check CHECK (shipping_status IN ('unpaid', 'paid', 'confirmed')),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),

  UNIQUE (pot_id, user_id),
  CHECK (status <> 'paid' OR depositor_name IS NOT NULL),
  CONSTRAINT pot_members_problem_has_reason
    CHECK ((receipt IS NOT DISTINCT FROM 'problem') = (receipt_problem IS NOT NULL)),
  CONSTRAINT pot_members_refund_number_digits CHECK (refund_number ~ '^[0-9]{10,16}$'),
  CONSTRAINT pot_members_refund_holder_korean CHECK (refund_holder ~ '^[가-힣]{2,20}$'),
  CONSTRAINT pot_members_refund_all_or_none CHECK (
    num_nonnulls(refund_bank_id, refund_bank_name) <= 1
    AND num_nonnulls(refund_bank_id, refund_bank_name, refund_number, refund_holder) IN (0, 3)
  )
);

-- 담은 다이소 상품
CREATE TABLE daiso_items (
  id         SERIAL PRIMARY KEY,
  member_id  INT NOT NULL REFERENCES pot_members(id) ON DELETE CASCADE, -- 담은 사람
  pd_no      VARCHAR(20),             -- 다이소몰 상품 번호. 캡처에서 못 찾았으면 NULL
  name       VARCHAR(200) NOT NULL,
  price      INT NOT NULL CHECK (price BETWEEN 1 AND 100000), -- 담은 순간의 한 개 가격
  image_url  TEXT,
  quantity   INT NOT NULL CHECK (quantity BETWEEN 1 AND 99),
  item_key   TEXT NOT NULL            -- 같은 상품끼리 묶는 값. DB가 알아서 채움
             GENERATED ALWAYS AS (COALESCE(pd_no, name || '/' || price::text)) STORED,
  in_cart    BOOLEAN NOT NULL DEFAULT false -- 총대가 장바구니에 담았는지
);
CREATE INDEX idx_daiso_items_member ON daiso_items(member_id);

-- 환불 목록
CREATE TABLE refunds (
  id                SERIAL PRIMARY KEY,
  pot_id            INT NOT NULL REFERENCES pots(id) ON DELETE CASCADE,
  member_id         INT NOT NULL REFERENCES pot_members(id) ON DELETE CASCADE,
  amount            INT NOT NULL CHECK (amount > 0),
  deposit_confirmed BOOLEAN NOT NULL, -- 총대가 입금을 확인했던 사람인지
  status            VARCHAR(10) NOT NULL DEFAULT 'pending'
                    CHECK (status IN ('pending', 'sent', 'received')),
  sent_at           TIMESTAMPTZ,
  received_at       TIMESTAMPTZ,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_refunds_pot ON refunds(pot_id);

-- 대화
CREATE TABLE comments (
  id         SERIAL PRIMARY KEY,
  pot_id     INT NOT NULL REFERENCES pots(id) ON DELETE CASCADE,
  user_id    UUID NOT NULL REFERENCES users(id),
  visibility VARCHAR(8) NOT NULL CHECK (visibility IN ('public', 'members')), -- 전체 대화 / 팟원 대화
  parent_id  INT REFERENCES comments(id), -- 답글이면 원래 글
  body       VARCHAR(200) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_comments_pot ON comments(pot_id, visibility, id);
```

> 위 내용은 `backend/db/schema.sql`에서 표만 옮긴 것입니다. 모든 표는 RLS를 켜서 백엔드로만 접근합니다. 실제로 적용한 SQL은 `backend/db/schema.sql`, 학교·권역·기숙사 데이터는 `backend/db/seed.sql`에 있습니다. 이미 만든 DB를 바꾸는 SQL은 `backend/db/migrations/`에 있습니다. 허용한 학교 메일인지는 `check_signup_domain` 함수를 Supabase의 Before User Created Hook에 연결해 한 번 더 검사합니다.

> **동시성 주의:** 마지막 한 자리에 두 명이 동시에 참여할 수 있으므로, 참여 저장은 트랜잭션 안에서 팟 행을 잠그고(`SELECT ... FOR UPDATE`) 남은 자리를 확인한 뒤 진행합니다. (회고에 쓰기 좋은 소재)

---

## API 문서

- **Base URL:** `/api`
- **인증:** 로그인하면 Supabase Auth의 토큰을 `HttpOnly` 쿠키(`access_token`, `refresh_token`)에 담습니다. 아래 '인증' 열의 🔒는 로그인 필요, 👑은 해당 팟의 총대만.
- **공통 에러 형식:** `{ "error": { "code": "STRING", "message": "사람이 읽을 설명" } }`
- **공통 에러 코드:** `400 INVALID_JSON`, `401 UNAUTHORIZED`, `403 FORBIDDEN`, `404 NOT_FOUND`, `409 CONFLICT`, `413 TOO_LARGE`, `422 VALIDATION_ERROR`, `429 TOO_MANY_REQUESTS`, `500 INTERNAL_ERROR`
- **팟 에러:** 지금 할 수 없는 요청은 `409`와 함께 아래 코드를 돌려줍니다.

| 코드 | 뜻 |
|---|---|
| `WRONG_STATUS` | 지금 단계나 상태에서는 할 수 없음 |
| `CLOSED` | 모집이 끝났거나 끝난 팟 |
| `POT_FULL` | 남은 자리가 없음 |
| `ALREADY_JOINED` / `NOT_JOINED` | 이미 참여함 / 참여자가 아님 |
| `HOLD_EXPIRED` | 맡아 둔 자리의 시간이 지남 |
| `REFUND_LEFT` | 받을 환불이 끝나야 다시 참여할 수 있음 |
| `UNCONFIRMED` | 입금을 확인하지 않은 사람이 있음 |
| `LEFTOVER` | 단일 품목의 수량이 남음 |
| `SHORTFALL` / `FREE_SHIPPING` | 상품값이 3만 원 미만 / 3만 원 이상이라 배송비를 정할 필요가 없음 |
| `SPLIT_WAITING` | 배송비 나누기 대답을 기다리는 중 |
| `EXTEND_LIMIT` | 연장할 수 있는 시간을 넘음 |
| `EMPTY` / `NO_ITEM` / `NOT_SOLD_OUT` | 담긴 상품이 없음 / 주문 목록에 없는 상품 / 주문할 만큼 남아 있음 |
| `NO_REFUND` | 환불 내역을 찾을 수 없음 |

### 인증 · 사용자

| Method | Endpoint | 설명 | 요청 | 응답 | 인증 |
|---|---|---|---|---|---|
| POST | `/auth/send-code` | 인증번호 발송 | `{ email }` | `{ ok: true }` | — |
| POST | `/auth/verify-code` | 인증번호 확인 | `{ email, code }` | `{ verified: true }` + 쿠키 | — |
| POST | `/auth/signup` | 가입 | 기숙사 `{ password, nickname, dormId, floor }`, 자취 `{ password, nickname, zoneId }` | `{ user }` (201) | 메일 인증 쿠키 |
| POST | `/auth/login` | 로그인 | `{ email, password }` | `{ user }` + 쿠키 | — |
| POST | `/auth/logout` | 로그아웃 | — | `{ ok: true }` | 🔒 |
| GET | `/me` | 내 정보 | — | `{ user, myPots, joinedPots }` | 🔒 |
| PATCH | `/me` | 내 정보 수정 | `{ nickname?, dormId?, zoneId?, floor? }` | `{ user }` | 🔒 |
| GET | `/users/:id` | 사람 정보 보기 | — | `{ profile: { zoneName, dormName, floor } }` | 🔒 |
| GET | `/dorms` | 학교·권역·기숙사 목록 | — | `{ dorms: [{ id, name, zoneId, zoneName, schoolId, schoolName }] }` | — |
| GET | `/banks` | 은행 목록 | — | `{ banks: [{ id, name }] }` | — |
| GET | `/health` | 서버 확인 | — | `{ ok: true }` | — |

- **user:** 가입·로그인은 `{ id, email, nickname, dormId, zoneId, floor }`, `/me`는 여기에 `dormName, zoneName, schoolId, schoolName, nicknameChangeableAt, dormChangeableAt`을 더합니다. `id`는 UUID 문자열입니다.
- **가입 순서:** `send-code` → `verify-code` → `signup`. 이메일은 `verify-code`가 준 쿠키에서 확인하므로 `signup` 요청에는 보내지 않습니다.
- **입력 규칙:** 비밀번호 8~72자, 닉네임 1~30자(중복 불가), 층 1~30. 기숙사와 권역은 메일 도메인에 해당하는 학교의 것만 가능합니다.
- **기숙사·자취:** 기숙사생은 `dormId`와 `floor`를 보내고 권역은 자동으로 정해집니다. 자취생은 `dormId` 없이 `zoneId`만 보내며 `dormId, dormName, floor`가 `null`입니다. 자취생은 동일권역 팟만 보고 만들 수 있습니다(세탁 팟 불가).
- **30일 제한:** 닉네임과 사는 곳은 바꾼 뒤 각각 30일 동안 다시 바꿀 수 없습니다. 다시 바꿀 수 있는 시각은 `nicknameChangeableAt`, `dormChangeableAt`입니다. 층은 언제든 바꿀 수 있습니다.
- **`/me`:** `myPots`, `joinedPots`는 항상 빈 배열입니다. 내 팟은 `GET /pots?mine=true`로 봅니다.
- **`/users/:id`:** 같은 학교 사람만 볼 수 있고, 다른 학교 사람이면 `404`입니다.
- **에러:** `send-code` 허용한 학교 도메인이 아니면 `422`. `verify-code` 만료·불일치 `422 CODE_INVALID`. `signup` 이메일 미인증 `403`, 이미 가입했거나 닉네임 중복 `409`. `login` 불일치 `401`, 가입을 마치지 않았으면 `403`. `PATCH /me` 바꿀 내용이 없거나 다른 학교 기숙사·권역이면 `422`, 닉네임 중복 `409`, 30일이 지나지 않았으면 `409 CHANGE_LOCKED`. 인증번호와 로그인 요청이 너무 잦으면 `429`.

### 팟

| Method | Endpoint | 설명 | 요청 | 응답 | 인증 |
|---|---|---|---|---|---|
| GET | `/pots` | 팟 목록 (한 쪽에 20개) | 쿼리: `mine, category, scope, status, sort, q, page` | `{ pots, page }` | 🔒 |
| POST | `/pots` | 팟 만들기 | `{ category, title, description?, scope, meetPlace?, deadline, maxMembers?, account?, photos?, singleItem? }` | `{ pot }` (201) | 🔒 |
| GET | `/pots/:id` | 팟 상세 | — | `{ pot, members, myMembership }` | 🔒 |
| PATCH | `/pots/:id` | 팟 수정 | `{ title?, description?, meetPlace? }` | `{ pot }` | 👑 |
| POST | `/pots/:id/close` | 모집 마감하고 진행하기 | `{ buyRest? }` | `{ pot }` (공동구매 `ordering`, 나머지 `ongoing`) | 👑 |
| POST | `/pots/:id/extend` | 모집 기간 연장 | `{ hours }` | `{ pot }` (`recruiting`) | 👑 |
| POST | `/pots/:id/cancel` | 팟 취소 | — | `{ pot }` (환불할 돈이 있으면 `refunding`, 없으면 `canceled`) | 👑 |

- **목록 쿼리:** `category`는 `all`(기본)·`buy`(단일 품목과 다이소)·`single`·`daiso`·`delivery`·`laundry`·`etc`, `scope`는 `dorm`·`zone`(없으면 전체), `status`는 `recruiting`(기본)·`closed`·`done`·`canceled`·`all`, `sort`는 `latest`(기본)·`deadline`, `q`는 제목·장소·총대 닉네임 검색(50자까지)입니다. `mine=true`면 내가 만들거나 참여한 팟만 나오고 `status` 기본값이 `all`입니다.
- **볼 수 있는 팟:** 내 기숙사(`scope=dorm`)와 내 권역(`scope=zone`)의 팟, 그리고 내가 참여한 팟입니다. 그 밖의 팟은 `404`입니다.
- **account:** `{ bankId, number, holder }`, 목록에 없는 은행은 `bankId` 대신 `{ bankName, number, holder }`. 공동구매에서 필수이고, 계좌번호는 숫자 10~16자리, 예금주는 한글 이름입니다.
- **singleItem:** `{ productUrl, itemPrice, shippingFee, totalQty, maxPerPerson?, ownerQuantity }`. `ownerQuantity`는 총대가 가질 개수로 필수입니다(0 가능). `maxPerPerson`이 없으면 제한이 없습니다. 화면에서는 비워 두면 1개로 보냅니다.
- **photos:** 공동구매만. `data:image/jpeg;base64,`로 시작하는 문자열을 3장까지 보냅니다. Supabase Storage에 저장하고 응답에는 주소를 담습니다.
- **pot:** `id, category, title, description, scope, status, deadline, meetPlace, maxMembers, createdAt, decideUntil, cancelReason, recruitMinutes, extendHours, receiveUntil, splitUntil, reopened, ownerId, ownerNickname, dormId, dormName, zoneId, zoneName, productUrl, itemPrice, shippingFee, totalQty, maxPerPerson, unitPrice, itemAmount, memberCount, joinedQty, waitingCount, waitingQty, photos`. 목록에는 `myStatus`가, 상세에는 `account, courier, trackingNo`가 더 있습니다.
- **1인 금액:** `unitPrice`는 `(itemPrice + shippingFee) ÷ totalQty`를 원 단위로 올린 값이고, 낼 금액은 `unitPrice × quantity`입니다.
- **계좌와 송장:** 총대와 참여자(`holding`, `paid`, `confirmed`)에게만 보이고 나머지에게는 `null`입니다. 예금주 이름은 총대 본인이 아니면 가운데를 가립니다(예: 홍O동).
- **members:** 총대에게는 신청한 사람까지 모두, 나머지에게는 확정된 사람의 `{ id, userId, nickname, quantity, status }`만 보입니다.
- **마감:** 입금을 확인하지 않은 사람이 있으면 `UNCONFIRMED`. 단일 품목이 남았을 때 `buyRest: true`를 보내면 남은 수량을 총대가 사고, 아니면 `LEFTOVER`. 다이소 상품값이 3만 원 미만이면 `SHORTFALL`이고, 이때는 아래의 `shortfall`로 정합니다. 배달·세탁·기타는 답하지 않은 신청이 거절로 정리됩니다.
- **연장:** 1시간 단위이고 횟수 제한이 없습니다. 처음 모집 기간까지 더해 공동구매는 8일, 나머지는 24시간을 넘으면 `EXTEND_LIMIT`. 더 연장할 수 있는 시간은 `pot.extendHours`입니다.
- **취소:** 모집 중, 마감, 주문 단계에서만 할 수 있습니다. `cancelReason`은 `host`(총대가 취소)·`deadline`(참여자 없이 마감)·`no_answer`(총대가 시간 안에 정하지 않음)·`split`(배송비를 나눌 사람이 없음)입니다.
- **시간이 지난 팟:** 따로 도는 예약 작업 없이, 목록이나 그 팟을 부를 때 상태를 먼저 바꾸고 답합니다.

### 참여 · 입금

| Method | Endpoint | 설명 | 요청 | 응답 | 인증 |
|---|---|---|---|---|---|
| POST | `/pots/:id/join` | 참여 | 단일 품목 `{ quantity, refundAccount }`, 다이소 `{ items, refundAccount }`, 나머지는 본문 없음 | `{ membership }` (201) | 🔒 |
| DELETE | `/pots/:id/leave` | 참여 취소 | — | `{ ok: true }` | 🔒 참여자 |
| POST | `/pots/:id/members/me/paid` | 입금 완료 누름 | `{ depositorName }` | `{ membership }` (`paid`) | 🔒 참여자 |
| POST | `/pots/:id/members/:memberId/confirm` | 입금 확인 또는 신청 수락 | — | `{ members }` (`confirmed`) | 👑 |
| POST | `/pots/:id/members/:memberId/reject` | 입금 안 됨 알리기 또는 신청 거절 | — | `{ members }` | 👑 |

- **참여 상태(`status`):** `holding`(입금 전, 자리를 맡아 둠) → `paid`(입금 완료를 누름) → `confirmed`(확정). 배달·세탁·기타는 `requested`(신청함) → `confirmed` 또는 `rejected`(거절). 입금한 뒤 빠진 사람은 `left`입니다.
- **자리 맡기:** 공동구매에 참여하면 5분 동안 자리를 맡아 둡니다. `heldUntil`이 지나면 자리가 풀립니다.
- **입금 안 됨:** 총대가 `paid`인 사람에게 `reject`를 부르면 `holding`으로 돌아가고 `heldUntil`이 1시간 뒤로 정해집니다. 적었던 입금자명은 남습니다.
- **환불 계좌:** 공동구매는 참여할 때 `refundAccount`(모양은 `account`와 같음)를 함께 보냅니다. 총대의 환불 목록에서만 보이고, 환불이 모두 끝나면 지웁니다.
- **참여 취소:** 입금했거나 확정된 사람은 모집 중에만 나갈 수 있고, 공동구매면 환불 목록에 들어갑니다. 모집이 끝났으면 `CLOSED`.
- **membership:** `{ id, userId, nickname, quantity, status, heldUntil, depositorName, receipt, receiptProblem, splitConsent, shippingShare, shippingStatus, items, itemAmount, createdAt }`

### 다이소 상품 · 배송비 · 주문

| Method | Endpoint | 설명 | 요청 | 응답 | 인증 |
|---|---|---|---|---|---|
| PUT | `/pots/:id/members/me/items` | 총대가 담은 상품 바꾸기 | `{ items }` | `{ pot, membership }` | 👑 |
| POST | `/pots/:id/shortfall` | 3만 원 미만일 때 배송비 정하기 | `{ decision: "host" }` 또는 `{ decision: "split", splitHours: 24\|48 }` | `{ pot }` (`ordering`) | 👑 |
| POST | `/pots/:id/split-consent` | 배송비 나누기 대답 | `{ agree: true\|false }` | `{ pot, membership }` | 🔒 참여자 |
| POST | `/pots/:id/members/me/shipping-paid` | 배송비 입금 완료 누름 | — | `{ membership }` | 🔒 참여자 |
| POST | `/pots/:id/members/:memberId/shipping-confirm` | 배송비 입금 확인 | — | `{ members }` | 👑 |
| GET | `/pots/:id/order` | 합쳐진 주문 목록 | — | `{ items: [{ key, pdNo, name, imageUrl, quantity, amount, inCart }] }` | 👑 |
| PUT | `/pots/:id/order/cart` | '담았어요' 표시하거나 되돌리기 | `{ key, inCart }` | `{ items }` | 👑 |
| POST | `/pots/:id/sold-out` | 품절 상품 빼고 다시 모집 | `{ items: [{ key, left? }] }` | `{ pot }` (`recruiting`) | 👑 |

- **items:** `[{ pdNo, name, price, imageUrl, quantity }]`. 50가지까지, 가격은 1~100,000원, 수량은 1~99개입니다. 번호를 모르면 `pdNo`를 `null`로 보내고, 이름과 가격이 같으면 같은 상품으로 합칩니다. `key`는 상품을 묶는 값입니다(상품 번호, 없으면 `이름/가격`).
- **상품 바꾸기:** 참여자는 참여한 뒤 상품을 바꿀 수 없고, 나갔다가 다시 참여합니다. 총대는 모집 중에 언제든 바꿀 수 있습니다.
- **배송비 나누기 순서:** `shortfall`(split) → 참여자가 `split-consent` → 모두 대답하거나 시간이 지나면 나눌 금액 확정 → `shipping-paid` → `shipping-confirm`.
- **나눌 금액:** `3,000원 ÷ 상품을 담은 사람 수`를 원 단위로 올립니다. 거절했거나 시간 안에 대답하지 않은 사람은 팟에서 빠지고 상품값을 환불받습니다.
- **배송비 상태:** `splitConsent`는 `pending`·`agreed`·`declined`, `shippingStatus`는 `unpaid`·`paid`·`confirmed`입니다. 해당하지 않으면 `null`입니다.
- **품절:** `left`는 살 수 있는 남은 수량입니다(없으면 0). 먼저 참여한 사람부터 갖고, 못 산 만큼은 환불 목록에 들어갑니다. 이미 보낸 배송비도 함께 환불하고, 살 상품이 하나도 남지 않은 사람은 팟에서 빠집니다. 적어도 24시간 더 모집합니다.

### 배송 · 수령 확인

| Method | Endpoint | 설명 | 요청 | 응답 | 인증 |
|---|---|---|---|---|---|
| POST | `/pots/:id/shipping` | 송장 입력·수정 | `{ courier, trackingNo }` | `{ pot }` (`shipping`) | 👑 |
| POST | `/pots/:id/advance` | 다음 단계로 | `{ to: "shipping"\|"done" }` | `{ pot }` | 👑 |
| POST | `/pots/:id/handout` | 나눠 줬다고 알리기 | — | `{ pot }` (`receiveUntil`이 정해짐) | 👑 |
| POST | `/pots/:id/members/me/receipt` | 받았는지 답하기 | `{ received: true }` 또는 `{ received: false, problem }` | `{ pot, membership }` | 🔒 참여자 |

- **송장:** `courier`는 `CJ대한통운`·`한진택배`·`롯데택배`·`우체국택배`·`로젠택배`·`기타` 중 하나입니다. 송장번호는 숫자 9~14자리이고, `기타`는 영문과 숫자 5~40자리입니다.
- **`advance`:** 공동구매는 `shipping`으로 송장 없이 주문 완료를 알리고, 배달·세탁·기타는 `done`으로 팟을 마칩니다. 공동구매는 모두 받으면 자동으로 `done`이 됩니다.
- **수령 확인:** `handout`을 부르면 48시간 동안 답을 기다립니다. `problem`은 `not_received`(못 받음)·`missing`(빠짐)·`damaged`(잘못되거나 망가짐)이고, `handout` 뒤에만 알릴 수 있습니다. 시간 안에 답하지 않으면 받은 것으로 봅니다(`auto`). 문제를 알린 사람이 있으면 그 사람이 받았다고 답할 때까지 팟이 끝나지 않습니다.
- **배송 조회:** 화면이 `courier`와 `trackingNo`로 택배사 조회 링크를 만들어 보여 줍니다.

### 환불

| Method | Endpoint | 설명 | 요청 | 응답 | 인증 |
|---|---|---|---|---|---|
| GET | `/pots/:id/refunds` | 환불 목록 | — | `{ refunds }` | 🔒 |
| POST | `/pots/:id/refunds/:refundId/sent` | 환불 완료 누름 | — | `{ refunds }` (`sent`) | 👑 |
| POST | `/pots/:id/refunds/:refundId/received` | 환불 받았어요 누름 | — | `{ refunds }` (`received`) | 환불받을 사람 |
| POST | `/pots/:id/refunds/:refundId/missing` | 환불을 못 받았다고 알리기 | — | `{ refunds }` (`pending`) | 환불받을 사람 |

- **refunds:** `[{ id, amount, status, depositConfirmed, sentAt, receivedAt, userId, nickname, depositorName, account }]`. 총대는 전체를, 나머지는 자기 것만 봅니다. 환불받을 사람에게는 통장에 찍힐 총대 계좌의 예금주 이름 `senderName`도 줍니다.
- **상태:** `pending`(환불 전) → `sent`(총대가 보냄) → `received`(받은 사람이 확인). `sent`에서 `missing`을 부르면 `pending`으로 돌아가고 `sentAt`은 남습니다.
- **`depositConfirmed`:** 총대가 입금을 확인했던 사람이면 `true`입니다. `false`면 총대가 확인하지 않은 돈이 있다고 화면에 보여 줍니다.
- **팟 취소:** 취소한 팟은 모든 환불이 `received`가 되면 `refunding`에서 `canceled`로 바뀝니다.

### 대화

| Method | Endpoint | 설명 | 요청 | 응답 | 인증 |
|---|---|---|---|---|---|
| GET | `/pots/:id/comments` | 대화 보기 | 쿼리: `visibility=public\|members, after` | `{ comments: [{ id, parentId, userId, nickname, isOwner, body, createdAt }] }` | public: 🔒 / members: 확정된 팟원 |
| POST | `/pots/:id/comments` | 글이나 답글 쓰기 | `{ visibility, body, parentId? }` | `{ comment }` (201) | public: 🔒 / members: 확정된 팟원 |

- `public`은 전체 대화, `members`는 팟원 대화입니다. `after`에 마지막으로 본 글의 `id`를 보내면 그 뒤에 쓴 글만 받습니다.
- 내용은 200자까지이고, 답글은 한 단계까지만 달 수 있습니다.
- **에러:** 확정되지 않은 사람이 팟원 대화를 보거나 쓰면 `403`. 답글을 달 글이 없으면 `404`.

### 상품 정보 (capture-server)

상품 정보와 캡처는 팟 백엔드와 나눠서 `capture-server`가 처리합니다. 화면에서는 똑같이 `/api`로 부릅니다.

| Method | Endpoint | 설명 | 요청 | 응답 | 인증 |
|---|---|---|---|---|---|
| POST | `/products/capture` | 다이소 장바구니 캡처 읽기 | `{ images: [{ type, data }] }` | `{ items: [{ name, price, quantity, needsCheck }] }` | — |
| POST | `/products/read-page` | 쇼핑몰 상품 화면 캡처 읽기 | `{ images: [{ type, data }] }` | `{ product: { name, category, count, pieces, packs, price, shippingFee, photo } }` | — |
| POST | `/products/read-link` | 다이소 상품 번호로 정보 읽기 | `{ pdNo }` | `{ pdNo, name, price, imageUrl }` | — |
| POST | `/products/match` | 이름과 가격으로 다이소 상품 번호 찾기 | `{ name, price }` | `{ product }` (못 찾으면 `null`) | — |
| POST | `/products/stock` | 지금 택배로 살 수 있는지 확인 | `{ pdNos }` (100개까지) | `{ items: [{ pdNo, status, left }] }` | — |

- **캡처:** Gemini API로 읽습니다. 사진은 1~8장, 모두 합쳐 4.5MB까지이고 저장하지 않습니다. 가격을 읽지 못하면 `price`가 `null`이고, 다시 볼 상품은 `needsCheck`가 `true`입니다.
- **장바구니 대조:** 총대가 올린 장바구니 캡처를 `/products/capture`로 읽고, 화면이 주문 목록과 비교합니다. 참고용이고 최종 확인은 총대가 합니다.
- **재고 `status`:** `OK`·`SOLD_OUT`(품절)·`NO_DELIVERY`(택배 불가)·`UNKNOWN`(확인하지 못함). 확인하지 못한 상품은 총대가 직접 품절로 표시할 수 있습니다.
- 다이소몰이 문서로 공개한 API가 아니라서 바뀌거나 막힐 수 있습니다. 실패하면 이름과 가격을 직접 적습니다.
- **에러:** 보낸 값이 잘못되면 `400 INVALID_INPUT`, 하루 캡처 횟수를 넘으면 `429 LIMIT`, 다이소몰 조회 실패 `502 PRODUCT_FETCH_FAILED`, 캡처 읽기 실패 `CAPTURE_FAILED`.

### 아직 없는 API

알림은 만드는 중이고, 커뮤니티는 선택 기능이라 아직 만들지 않았습니다. 만든 뒤 이 문서에 더합니다.

---

## 배포 결과물

- **서비스 URL:** https://moa-bang.vercel.app
- **시연 영상:** (선택)

### 실행 방법

```bash
# 환경 설정
cp .env.example .env

# 의존성 설치
npm install

# 실행
npm run dev
```

### 기술 스택

| 분류 | 사용 기술 |
|---|---|
| Frontend | React + Vite (반응형, 모바일 우선) |
| Backend | Node.js + Express (API는 직접 구현) |
| Database | Supabase (PostgreSQL) |
| 인증·파일 | Supabase Auth(로그인), Supabase Storage(상품 사진) |
| Deployment | Vercel (프론트·API) + Supabase (DB) · 안 되면 학교 VM으로 전환 |
| 기타 | Gemini API(장바구니·상품 화면 캡처 읽기), 다이소몰 상품 정보·재고 조회, 택배사 조회 링크 |

> 역할 분담: DB·로그인·파일 저장은 Supabase에 맡기고, **API 로직(인증 확인, 자리 체크, 입금·품절 확인 등)은 직접 구현**합니다. 초보가 막히기 쉬운 인프라는 맡기고, 배울 가치가 있는 백엔드 로직은 직접 짜는 구성입니다.

> **배포 계획:** 먼저 Vercel + Supabase로 올려 실사용 배포를 확인합니다(캠프에서 받은 도메인은 Vercel에 연결). 문제가 생기면 같은 코드를 학교 VM으로 옮깁니다. Supabase는 코드 실행 위치와 무관하므로, VM으로 옮겨도 DB·로그인·파일은 그대로 Supabase를 씁니다.

---

## 회고 문서

> [KPT 방법론 참고](https://velog.io/@habwa/%EB%8B%A8%EA%B8%B0-%ED%94%84%EB%A1%9C%EC%A0%9D%ED%8A%B8-%ED%9A%8C%EA%B3%A0-KPT-%EB%B0%A9%EB%B2%95%EB%A1%A0)

### Keep — 잘 된 점, 다음에도 유지할 것
-
-

### Problem — 아쉬웠던 점, 개선이 필요한 것
-
-

### Try — 다음번에 시도해볼 것
-
-

### 팀원별 소감

**송의영:**
>

**조수인:**
>

---

## 참고 자료

- [SDD(스펙 주도 개발) 이해하기](https://news.hada.io/topic?id=21338)
- [IA 정보구조도 작성 방법](https://brunch.co.kr/@nyonyo/7)
- [Figma 와이어프레임 가이드](https://www.figma.com/ko-kr/resource-library/what-is-wireframing/)
- [ERD/DB 설계 총정리](https://inpa.tistory.com/entry/DB-%F0%9F%93%9A-%EB%8D%B0%EC%9D%B4%ED%84%B0-%EB%AA%A8%EB%8D%B8%EB%A7%81-%EA%B0%9C%EB%85%90-ERD-%EB%8B%A4%EC%9D%B4%EC%96%B4%EA%B7%B8%EB%9E%A8)
- [API 명세서 작성 가이드라인](https://velog.io/@sebinChu/BackEnd-API-%EB%AA%85%EC%84%B8%EC%84%9C-%EC%9E%91%EC%84%B1-%EA%B0%80%EC%9D%B4%EB%93%9C-%EB%9D%BC%EC%9D%B8)
- [좋은 README 작성하는 방법](https://velog.io/@sabo/good-readme)
- [daiso-mcp (다이소 상품 검색)](https://github.com/hmmhmmhm/daiso-mcp)
