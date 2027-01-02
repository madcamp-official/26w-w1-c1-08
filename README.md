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
| 학교 메일 가입·로그인 | 학교 메일로 받은 6자리 번호로 인증하고, 비밀번호와 닉네임, 사는 곳(기숙사 또는 자취 권역)을 정합니다 | MVP |
| 팟 목록 | 카테고리 탭, 검색, '모집 중만' 보기로 원하는 팟을 찾습니다 | MVP |
| 팟 만들기 | 공동구매·배달·세탁·기타 중 **카테고리를 고르고**, 제목·모집 범위·장소·마감·설명을 적습니다. 모집 기간은 공동구매 최대 7일, 나머지는 최대 24시간입니다 | MVP |
| 단일 품목 공동구매 | 총대가 상품 링크·물품가·전체 수량·1인 최대 개수를 적고, 참여자가 수량을 고릅니다. **1인 금액 = (물품가 + 배송비) ÷ 전체 수량 × 내 수량** | MVP |
| 입금 완료·입금 확인 | 참여자가 '입금 완료'를 누르면 총대가 확인하고 팟에 초대합니다 | MVP |
| 다이소 공동구매 | 참여자가 다이소몰 상품을 골라 담으면 모두의 상품이 한 목록으로 합쳐집니다 | 필수 |
| 배송 품절 확인 | 마감되면 담긴 상품이 전부 배송 주문 가능한지 항목별로 확인합니다. 품절이면 '빼기/대체' 규칙을 적용합니다 | 필수 |
| 배송비 나누기(n빵) | 다이소 팟이 마감 때 30,000원 미만이면 총대가 **기간 연장 / 공구 무산 / 배송비 n빵** 중에 고릅니다. n빵은 동의한 사람끼리 배송비(3,000원)를 나눕니다 | 필수 |
| 주문 목록·담기 | 총대가 합쳐진 상품을 하나씩 열어 담고 '담았어요'로 표시합니다. 담기 스크립트를 복사해 쓸 수도, 쓰지 않고 손으로 담을 수도 있습니다 | 필수 |
| 배송 현황 | 배송이 시작되면 총대가 택배사·송장번호를 입력하고, 팟원은 택배 조회 링크로 현황을 봅니다 | 필수 |
| 취소·환불 목록 | 마감이 지나면 자동 취소되고, 무산 시 총대에게 환불 계좌·금액·환불완료 버튼을 보여 줍니다 | 필수 |
| 댓글 | 팟 상세의 **전체 대화**(누구나, 총대 문의용)와 **팟원 대화**(확정된 사람끼리)로 나뉩니다 | 필수 |
| 담김 확인 | 총대가 장바구니 화면을 캡처해 올리면 AI가 주문 목록과 상품명·수량을 대조해 항목별로 맞는지 표시합니다 (참고용, 최종 확인은 총대) | 선택 |
| 다이소 담기 스크립트 | 합쳐진 목록을 총대의 장바구니에 담아 줍니다 ※ 아래 경고 참고 | 선택 |
| 알림(알림톡) | 입금 확인, 배송비 요청, 취소를 카카오 알림톡으로 보냅니다 | 선택 |
| 커뮤니티 | 권역/기숙사를 골라 질문·도움 글과 기타 팟 모집 글을 올립니다 | 선택 |
| 다이소 상품 검색 | 링크 없이 키워드로 상품을 찾습니다 | 선택 |

> ⚠️ 다이소 자동 담기는 다이소몰 약관상 제한될 수 있어, 사용 전 동의 문구를 띄웁니다.

### 공동구매 진행 단계

**팟의 단계**

```mermaid
flowchart LR
    A[모집·입금] -->|마감 시간이 지나거나<br/>자리가 다 참| W[마감<br/>총대 결정 대기]
    W -->|기간 연장| A
    W -->|주문하기| B[주문]
    A -->|총대가 먼저 마감| B
    B -->|품절 상품 빼고<br/>다시 모집| A
    B -->|주문 완료| C[배송]
    C -->|모두 나눠 줌| D[나눔 완료]
    A -->|총대가 취소| R[마감<br/>환불하는 중]
    W -->|총대가 취소하거나<br/>응답 없음| R
    B -->|총대가 취소| R
    R -->|환불을 모두 끝냄| X[취소됨]
```

**참여자의 입금 상태**

```mermaid
flowchart LR
    P1[입금 전] -->|입금 완료 누름| P2[확인 중]
    P2 -->|총대가 입금 확인| P3[확인됨]
    P3 --> P4[팟 대화 참여]
```

**다이소 팟 — 마감 후 주문까지**

```mermaid
flowchart TD
    M[모집 마감] --> T{상품값 30,000원 이상?}
    T -->|예| Q[주문 직전 재고 확인]
    T -->|아니오| O{총대 결정}
    O -->|기간 연장<br/>총 8일까지| E[새 마감까지 다시 모집]
    O -->|내가 배송비 내기| Q
    O -->|배송비 나누기| Q2[재고 확인]
    Q2 -->|모두 살 수 있음| S[팟원에게 동의 요청<br/>1일 또는 2일]
    S -->|동의| PAY[배송비 ÷ 동의한 인원<br/>추가 입금과 확인]
    S -->|거부하거나 대답 없음| LV[팟에서 빠짐<br/>상품값 환불]
    Q -->|품절 상품 있음| SO[품절 상품 빼고<br/>다시 모집]
    Q2 -->|품절 상품 있음| SO
    Q -->|모두 살 수 있음| R[상품 하나씩 담기]
    PAY --> R
    R -->|다 담았어요| VF[장바구니 캡처 대조<br/>건너뛸 수 있음]
    VF --> P[결제하고 주문 완료]
```

> n빵은 **동의한 사람끼리만** 나눕니다. 상품값은 신청 때 이미 받았고, 배송비 몫만 동의자 확정 후 추가로 받습니다. 동의 기한(1~2일) 내 미응답은 거부로 봅니다.

### 팟 대화

팟 상세에 들어가면 누구나 **전체 대화**에 글을 남길 수 있습니다(총대 문의용). 팟에 참여해 입금이 확인되면 **팟원 대화**가 열리고, 팟 상세 상단에서 `전체 대화 | 팟원 대화`를 탭으로 전환합니다.

```mermaid
flowchart TD
    D[팟 상세 열기] --> V{팟원인가?}
    V -->|아니오| P[전체 대화만 보임<br/>글 작성 가능 = 총대 문의]
    V -->|예| TAB[상단 탭: 전체 대화 · 팟원 대화]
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
│   ├── 검색, 모집 중만 보기
│   └── 팟 카드 목록
├── 가입 (/signup)
├── 로그인 (/login)
├── 팟 만들기 (/pots/new)
├── 팟 상세 (/pots/:id)
│   ├── 누구나: 팟 정보, 모집 현황, 수량 고르기·상품 담기, 전체 대화(총대 문의)
│   ├── 참여자: 보낼 금액과 총대 계좌, 입금 완료, 참여 취소, 팟원 대화
│   └── 총대: 입금 확인, 모집 마감, 주문 목록, 단계 넘기기,
│             미달 결정, 팟 취소, 환불 목록, 문의 답변
├── 커뮤니티 (/community)          ← 선택
│   ├── 탭: 질문·도움, 기타 팟 모집
│   └── 글 상세 (/community/:id)
└── 내 정보 (/me)
    ├── 닉네임·기숙사 수정, 로그아웃
    └── 내가 연 팟, 참여한 팟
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
    M -->|내 팟| D
```

로그인하지 않고 팟 만들기·참여하기를 누르면 로그인으로 보내고, 로그인 후 보던 화면으로 돌아옵니다.

### 페이지별 화면 설계

| 페이지 | 주요 UI 요소 | 입력 요소 | 사용자 행동 | 비고 |
|---|---|---|---|---|
| 가입·로그인 | 메일·인증번호 입력, 타이머 | 학교 메일, 6자리 코드, 비밀번호, 닉네임, 기숙사 | 인증번호 받기, 인증, 가입, 로그인 | 허용한 학교 메일만 |
| 홈 | 카테고리 탭, 검색창, 팟 카드 | 검색어, '모집 중만' 토글 | 팟 찾기, 상세 이동, 팟 만들기 | 로그인 필요 |
| 팟 만들기 | 카테고리 선택, 폼 | 제목, 모집 범위, 장소, 마감, 설명 (+공동구매: 계좌·상품 정보) | 팟 열기 | 카테고리별 입력 항목이 달라짐 |
| 팟 상세(참여자) | 단계 뱃지, 모집 현황, 상품 담기, 보낼 금액, `전체 대화 \| 팟원 대화` 탭 | 수량, 다이소 상품, n빵 동의 | 참여, 입금 완료, 취소, 대화 | 팟원 대화 탭은 참여·입금 확인 후 보임 |
| 팟 상세(총대) | 입금 확인 목록, 주문 목록, 환불 목록 | 환불 완료 체크 | 입금 확인, 마감, 단계 넘기기, 미달 결정, 취소 | 총대에게만 보임 |
| 커뮤니티 | 탭, 글 목록, 글쓰기 | 제목, 내용, 범위 | 글 작성, 댓글 | 선택 기능 |
| 내 정보 | 닉네임·기숙사, 내 팟 목록 | 닉네임, 기숙사 | 수정, 로그아웃 |  |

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

PostgreSQL 기준입니다. (Supabase를 쓰면 그대로 사용 가능. MySQL이면 `SERIAL`→`AUTO_INCREMENT`, `TIMESTAMPTZ`→`DATETIME`으로 바꾸세요.) 상태 값은 이해를 돕기 위해 `CHECK`로 적었고, enum 타입으로 바꿔도 됩니다.

### 테이블 목록

| 테이블 | 설명 | 우선순위 |
|---|---|---|
| `schools` | 가입을 허용한 학교 | 필수 |
| `school_domains` | 학교별 메일 도메인(한 학교에 여러 개 가능) | 필수 |
| `zones` | 학교 안의 권역 | 필수 |
| `dorms` | 기숙사와 소속 권역 | 필수 |
| `users` | 사용자(학교 메일, 닉네임, 권역, 기숙사). 자취생은 기숙사 없이 권역만 가짐. 비밀번호와 인증번호는 Supabase Auth의 `auth.users`가 관리 | 필수 |
| `pots` | 팟(카테고리·범위·마감·상태·총대 계좌) | 필수 |
| `single_item_buys` | 단일 품목 공동구매 정보 (pots 1:1) | 필수 |
| `daiso_buys` | 다이소 공동구매 설정 (pots 1:1) | 필수 |
| `pot_members` | 팟 참여자와 입금·동의 상태 | 필수 |
| `daiso_items` | 참여자가 담은 다이소 상품 | 필수 |
| `comments` | 팟 댓글(공개/팟원 전용) | 필수 |
| `refunds` | 환불 목록(계좌·금액·완료) | 필수 |
| `community_posts` | 커뮤니티 글 | 선택 |
| `community_comments` | 커뮤니티 댓글 | 선택 |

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
    users ||--o{ pots : "총대"
    users ||--o{ pot_members : "참여"
    pots ||--|| single_item_buys : "1:1"
    pots ||--|| daiso_buys : "1:1"
    pots ||--o{ pot_members : ""
    pots ||--o{ comments : ""
    pots ||--o{ refunds : ""
    pot_members ||--o{ daiso_items : "담은 상품"
    pot_members ||--o{ refunds : ""
    users ||--o{ comments : "작성"
    users ||--o{ community_posts : "작성"
    community_posts ||--o{ community_comments : ""
    users ||--o{ community_comments : "작성"

    schools {
        int id PK
        string name "학교"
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
    users {
        uuid id PK "auth.users.id와 같음"
        string email UK "학교 메일"
        string nickname UK
        int zone_id FK
        int dorm_id FK "자취생은 NULL"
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
        string status "recruiting→ordering→shipping→done|canceled"
        string account_number "총대 계좌"
        string courier "택배사"
        string tracking_no "송장번호"
    }
    single_item_buys {
        int pot_id PK, FK
        string product_url
        int item_price "물품가"
        int shipping_fee
        int total_qty "전체 수량"
        int max_per_person "1인 최대"
    }
    daiso_buys {
        int pot_id PK, FK
        int free_threshold "30000"
        int shipping_fee "3000"
        string shortfall "none|extend|canceled|split"
        timestamp split_deadline "n빵 동의 기한"
    }
    pot_members {
        int id PK
        int pot_id FK
        uuid user_id FK
        int quantity "고른 수량"
        string item_pay "unpaid|pending|confirmed"
        string ship_pay "na|unpaid|pending|confirmed"
        string split_consent "na|pending|agreed|declined"
    }
    daiso_items {
        int id PK
        int pot_id FK
        int member_id FK
        string product_code "pdNo"
        string product_name
        string option
        int price
        int quantity
        string soldout_action "remove|substitute"
        bool soldout "품절 확인 결과"
        bool in_cart "담김 확인 결과"
    }
    comments {
        int id PK
        int pot_id FK
        uuid user_id FK
        string visibility "public=전체|members=팟원"
        int parent_id FK "답글"
        text body
    }
    refunds {
        int id PK
        int pot_id FK
        int member_id FK
        int amount
        string account_number "필요 시 입력"
        string status "pending|done"
    }
    community_posts {
        int id PK
        uuid author_id FK
        string type "question|recruit"
        int dorm_id FK
        string scope "dorm|zone"
        string title
        text body
    }
    community_comments {
        int id PK
        int post_id FK
        uuid author_id FK
        text body
    }
```

### 주요 테이블 스키마

```sql
-- 가입을 허용한 학교
CREATE TABLE schools (
  id           SERIAL PRIMARY KEY,
  name         VARCHAR(60)  UNIQUE NOT NULL
);

-- 학교별 메일 도메인
CREATE TABLE school_domains (
  domain    VARCHAR(100) PRIMARY KEY,         -- 예: kaist.ac.kr
  school_id INT NOT NULL REFERENCES schools(id)
);

-- 학교 안의 권역
CREATE TABLE zones (
  id        SERIAL PRIMARY KEY,
  school_id INT NOT NULL REFERENCES schools(id),
  name      VARCHAR(40) NOT NULL              -- 예: 북측
);

-- 기숙사
CREATE TABLE dorms (
  id      SERIAL PRIMARY KEY,
  zone_id INT NOT NULL REFERENCES zones(id),
  name    VARCHAR(60) NOT NULL,
  UNIQUE (id, zone_id)
);

-- 사용자 (비밀번호와 인증번호는 Supabase Auth가 관리)
CREATE TABLE users (
  id         UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email      VARCHAR(120) UNIQUE NOT NULL,
  nickname   VARCHAR(30)  UNIQUE NOT NULL,
  zone_id    INT NOT NULL REFERENCES zones(id),
  dorm_id    INT REFERENCES dorms(id),        -- 자취생은 NULL
  created_at TIMESTAMPTZ  NOT NULL DEFAULT now(),
  FOREIGN KEY (dorm_id, zone_id) REFERENCES dorms (id, zone_id)
);

-- 팟
CREATE TABLE pots (
  id          SERIAL PRIMARY KEY,
  owner_id    UUID NOT NULL REFERENCES users(id),        -- 총대
  category    VARCHAR(20) NOT NULL
              CHECK (category IN ('single','daiso','delivery','laundry','etc')),
  title       VARCHAR(100) NOT NULL,
  description TEXT,
  zone_id     INT NOT NULL REFERENCES zones(id),        -- 모집 범위(권역)
  dorm_id     INT REFERENCES dorms(id),                 -- 모집 범위(기숙사), 자취생이 만든 팟은 NULL
  scope       VARCHAR(10) NOT NULL DEFAULT 'dorm'
              CHECK (scope IN ('dorm','zone')),         -- 기숙사 단위 / 권역 단위
  meet_place  VARCHAR(100),                             -- 만날 장소
  deadline    TIMESTAMPTZ NOT NULL,                     -- 마감 (공구 ≤7일, 그 외 ≤24h: 서버 검증)
  max_members INT,                                      -- 선택: 최대 인원
  status      VARCHAR(12) NOT NULL DEFAULT 'recruiting'
              CHECK (status IN ('recruiting','ordering','shipping','done','canceled')),
  -- 공동구매 전용: 총대 계좌 (입금받을 곳)
  account_bank   VARCHAR(30),
  account_number VARCHAR(40),
  account_holder VARCHAR(30),
  -- 배송 (배송 단계에서 총대가 입력)
  courier     VARCHAR(30),                              -- 택배사 (예: 한진택배)
  tracking_no VARCHAR(40),                              -- 송장번호
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  FOREIGN KEY (dorm_id, zone_id) REFERENCES dorms (id, zone_id),
  CHECK (scope <> 'dorm' OR dorm_id IS NOT NULL)
);
CREATE INDEX idx_pots_list ON pots(category, status, dorm_id);

-- 단일 품목 공동구매 (총대가 한 번에 사서 나눔)
CREATE TABLE single_item_buys (
  pot_id         INT PRIMARY KEY REFERENCES pots(id) ON DELETE CASCADE,
  product_url    TEXT NOT NULL,
  item_price     INT  NOT NULL,   -- 물품가(총액)
  shipping_fee   INT  NOT NULL DEFAULT 0,
  total_qty      INT  NOT NULL,   -- 전체 수량
  max_per_person INT              -- 1인 최대 개수 (NULL이면 제한 없음)
  -- 1인 금액 = ROUND((item_price + shipping_fee) / total_qty) * 내 수량
);

-- 다이소 공동구매 설정
CREATE TABLE daiso_buys (
  pot_id         INT PRIMARY KEY REFERENCES pots(id) ON DELETE CASCADE,
  free_threshold INT NOT NULL DEFAULT 30000,  -- 무료배송 기준(상품값)
  shipping_fee   INT NOT NULL DEFAULT 3000,
  shortfall      VARCHAR(10) DEFAULT 'none'
              CHECK (shortfall IN ('none','extend','canceled','split')), -- 미달 시 총대 결정
  split_deadline TIMESTAMPTZ                  -- n빵 동의 기한 (1~2일)
);

-- 팟 참여자 + 입금/동의 상태
CREATE TABLE pot_members (
  id        SERIAL PRIMARY KEY,
  pot_id    INT NOT NULL REFERENCES pots(id) ON DELETE CASCADE,
  user_id   UUID NOT NULL REFERENCES users(id),
  quantity  INT NOT NULL DEFAULT 1,           -- 단일 품목에서 고른 수량
  item_pay  VARCHAR(10) NOT NULL DEFAULT 'unpaid'
            CHECK (item_pay IN ('unpaid','pending','confirmed')),   -- 상품값 입금
  ship_pay  VARCHAR(10) NOT NULL DEFAULT 'na'
            CHECK (ship_pay IN ('na','unpaid','pending','confirmed')), -- 배송비 몫 입금(n빵 때만)
  split_consent VARCHAR(10) NOT NULL DEFAULT 'na'
            CHECK (split_consent IN ('na','pending','agreed','declined')), -- n빵 동의
  joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (pot_id, user_id)
);

-- 참여자가 담은 다이소 상품
CREATE TABLE daiso_items (
  id           SERIAL PRIMARY KEY,
  pot_id       INT NOT NULL REFERENCES pots(id) ON DELETE CASCADE,
  member_id    INT NOT NULL REFERENCES pot_members(id) ON DELETE CASCADE,
  product_code VARCHAR(30) NOT NULL,   -- 다이소몰 pdNo
  product_name VARCHAR(120) NOT NULL,
  option       VARCHAR(60),
  price        INT NOT NULL,
  quantity     INT NOT NULL DEFAULT 1,
  soldout_action VARCHAR(12) NOT NULL DEFAULT 'remove'
              CHECK (soldout_action IN ('remove','substitute')),  -- 품절 시 빼기/대체
  soldout      BOOLEAN NOT NULL DEFAULT false,  -- 마감 후 배송 품절 확인 결과
  in_cart      BOOLEAN           -- 담김 확인 결과 (AI 대조, NULL=미확인)
);

-- 댓글 (전체 대화: 총대 문의 / 팟원 대화: 참여자 전용)
CREATE TABLE comments (
  id         SERIAL PRIMARY KEY,
  pot_id     INT NOT NULL REFERENCES pots(id) ON DELETE CASCADE,
  user_id    UUID NOT NULL REFERENCES users(id),
  visibility VARCHAR(8) NOT NULL
             CHECK (visibility IN ('public','members')),
  parent_id  INT REFERENCES comments(id),  -- 답글(총대 답변 등)
  body       TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_comments_pot ON comments(pot_id, visibility);

-- 환불 목록 (무산·취소 시 총대가 관리)
CREATE TABLE refunds (
  id          SERIAL PRIMARY KEY,
  pot_id      INT NOT NULL REFERENCES pots(id) ON DELETE CASCADE,
  member_id   INT NOT NULL REFERENCES pot_members(id),
  amount      INT NOT NULL,
  -- 환불이 필요할 때만 참여자가 입력, 환불 완료 후 지움(개인정보 최소화)
  account_bank   VARCHAR(30),
  account_number VARCHAR(40),
  account_holder VARCHAR(30),
  status      VARCHAR(8) NOT NULL DEFAULT 'pending'
              CHECK (status IN ('pending','done')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- (선택) 커뮤니티
CREATE TABLE community_posts (
  id         SERIAL PRIMARY KEY,
  author_id  UUID NOT NULL REFERENCES users(id),
  type       VARCHAR(10) NOT NULL CHECK (type IN ('question','recruit')),
  dorm_id    INT REFERENCES dorms(id),
  scope      VARCHAR(10) NOT NULL DEFAULT 'dorm' CHECK (scope IN ('dorm','zone')),
  title      VARCHAR(120) NOT NULL,
  body       TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE community_comments (
  id         SERIAL PRIMARY KEY,
  post_id    INT NOT NULL REFERENCES community_posts(id) ON DELETE CASCADE,
  author_id  UUID NOT NULL REFERENCES users(id),
  body       TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

> 실제로 적용한 SQL은 `backend/db/schema.sql`, 학교·권역·기숙사 데이터는 `backend/db/seed.sql`에 있습니다. 이미 만든 DB를 바꾸는 SQL은 `backend/db/migrations/`에 있습니다. 허용한 학교 메일인지는 `check_signup_domain` 함수를 Supabase의 Before User Created Hook에 연결해 한 번 더 검사합니다.

> **동시성 주의:** 마지막 한 자리에 두 명이 동시에 참여할 수 있으므로, 참여 저장은 트랜잭션 안에서 팟 행을 잠그고(`SELECT ... FOR UPDATE`) 남은 자리를 확인한 뒤 진행합니다. (회고에 쓰기 좋은 소재)

---

## API 문서

- **Base URL:** `/api`
- **인증:** 로그인하면 Supabase Auth의 토큰을 `HttpOnly` 쿠키(`access_token`, `refresh_token`)에 담습니다. 아래 '인증' 열의 🔒는 로그인 필요, 👑은 해당 팟의 총대만.
- **공통 에러 형식:** `{ "error": { "code": "STRING", "message": "사람이 읽을 설명" } }`
- **공통 에러 코드:** `401 UNAUTHORIZED`, `403 FORBIDDEN`, `404 NOT_FOUND`, `409 CONFLICT`, `422 VALIDATION_ERROR`, `429 TOO_MANY_REQUESTS`, `400 INVALID_JSON`, `500 INTERNAL_ERROR`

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
| GET | `/dorms` | 학교·권역·기숙사 목록 | — | `{ dorms: [{ id, name, zoneId, zoneName, schoolId, schoolName }] }` | — |

- **user:** 가입·로그인은 `{ id, email, nickname, dormId, zoneId, floor }`, `/me`는 여기에 `dormName, zoneName, schoolId, schoolName`을 더합니다. `id`는 UUID 문자열입니다.
- **가입 순서:** `send-code` → `verify-code` → `signup`. 이메일은 `verify-code`가 준 쿠키에서 확인하므로 `signup` 요청에는 보내지 않습니다.
- **입력 규칙:** 비밀번호 8~72자, 닉네임 1~30자(중복 불가), 기숙사와 권역은 메일 도메인에 해당하는 학교의 것만 가능합니다.
- **기숙사·자취:** 기숙사생은 `dormId`와 `floor`를 보내고 권역은 자동으로 정해집니다. 자취생은 `dormId` 없이 `zoneId`만 보내며 `dormId, dormName, floor`가 `null`입니다. 자취생은 동일권역 팟만 보고 만들 수 있습니다(세탁 팟 불가). 사는 곳은 바꾼 뒤 30일 동안 다시 바꿀 수 없습니다.
- **`/me`:** `myPots`, `joinedPots`는 팟 기능을 만들기 전까지 빈 배열입니다.
- **에러:** `send-code` 허용한 학교 도메인이 아니면 `422`. `verify-code` 만료·불일치 `422 CODE_INVALID`. `signup` 이메일 미인증 `403`, 이미 가입했거나 닉네임 중복 `409`. `login` 불일치 `401`, 가입을 마치지 않았으면 `403`. `PATCH /me` 바꿀 내용이 없거나 다른 학교 기숙사·권역이면 `422`, 닉네임 중복 `409`. 요청이 너무 잦으면 `429`.

### 팟

| Method | Endpoint | 설명 | 요청 | 응답 | 인증 |
|---|---|---|---|---|---|
| GET | `/pots` | 팟 목록 | 쿼리: `category, scope, dormId, status, q, page` | `{ pots, page }` | 🔒 |
| POST | `/pots` | 팟 만들기 | `{ category, title, description, dormId, scope, meetPlace, deadline, maxMembers?, account?, singleItem?, daiso? }` | `{ pot }` | 🔒 |
| GET | `/pots/:id` | 팟 상세 | — | `{ pot, members, myMembership, items }` | 🔒 |
| PATCH | `/pots/:id` | 팟 수정 | `{ title?, description?, ... }` | `{ pot }` | 👑 |
| DELETE | `/pots/:id` | 팟 취소 | — | `{ pot }` (status=canceled) | 👑 |
| POST | `/pots/:id/join` | 참여 | `{ quantity?, daisoItems? }` | `{ membership }` | 🔒 |
| DELETE | `/pots/:id/leave` | 참여 취소 | — | `{ ok: true }` | 🔒 |
| POST | `/pots/:id/close` | 모집 마감 | — | `{ pot }` (status=ordering) | 👑 |
| POST | `/pots/:id/shipping` | 배송 시작(송장 입력) | `{ courier, trackingNo }` | `{ pot }` (status=shipping) | 👑 |
| POST | `/pots/:id/advance` | 단계 넘기기 | `{ to: "shipping"\|"done" }` | `{ pot }` | 👑 |

- **에러:** `join` 마감됨 `409 CLOSED`, 정원 초과 `409 FULL`(동시성 처리), 1인 최대 초과 `422`. `leave` 이미 입금 확인됨 `409`(총대 통해 처리). `POST /pots` 마감 기간 초과(공구>7일, 그 외>24h) `422`.
- **배송:** `POST /pots/:id/shipping`으로 택배사·송장을 저장하면 `status`가 `shipping`이 됩니다. 팟 상세 응답의 `pot.courier`·`pot.trackingNo`로 팟원에게 **택배사 조회 링크**를 걸어 보여 줍니다(우리 화면에서 현황을 직접 받아오진 않음 — 1주차 범위).

### 입금 · 배송비 n빵 (공동구매)

| Method | Endpoint | 설명 | 요청 | 응답 | 인증 |
|---|---|---|---|---|---|
| POST | `/pots/:id/members/me/paid` | 입금 완료 누름 | `{ kind: "item"\|"shipping" }` | `{ membership }` (pending) | 🔒 |
| POST | `/pots/:id/members/:memberId/confirm` | 총대 입금 확인 | `{ kind: "item"\|"shipping" }` | `{ membership }` (confirmed) | 👑 |
| POST | `/pots/:id/shortfall` | 미달 결정 | `{ decision: "extend"\|"cancel"\|"split", newDeadline?, splitDeadline? }` | `{ pot, daiso }` | 👑 |
| POST | `/pots/:id/split-consent` | n빵 동의/거부 | `{ agree: true\|false }` | `{ membership }` | 🔒 |

- **흐름:** `shortfall`에서 `split` 선택 시 팟원 `split_consent`가 `pending`이 되고 알림 발송 → 참여자가 `split-consent` 응답 → 기한 후 미응답은 거부 처리(배치/조회 시점 계산) → 동의자에게 배송비 몫(`배송비 ÷ 동의 인원`) 청구 → 참여자 `paid(shipping)` → 총대 `confirm(shipping)` → `advance`로 주문.
- **에러:** 권한 없음 `403`, 잘못된 단계에서 호출 `409 INVALID_STATE`.

### 다이소 상품 · 주문 목록

| Method | Endpoint | 설명 | 요청 | 응답 | 인증 |
|---|---|---|---|---|---|
| GET | `/daiso/products` | 상품 검색 | 쿼리: `q, page` | `{ products: [{ code, name, price, imageUrl }] }` | 🔒 |
| POST | `/pots/:id/daiso-items` | 내 상품 담기 | `{ code, name, option?, price, quantity, soldoutAction }` | `{ item }` | 🔒 |
| DELETE | `/pots/:id/daiso-items/:itemId` | 담은 상품 빼기 | — | `{ ok: true }` | 🔒 |
| POST | `/pots/:id/check-stock` | 마감 후 배송 품절 확인 | — | `{ items: [{ itemId, code, soldout }] }` | 👑 |
| GET | `/pots/:id/order-list` | 합쳐진 주문 목록 | — | `{ merged: [{ code, name, option, qty, url, inCart }], total, script }` | 👑 |
| POST | `/pots/:id/verify-cart` | 장바구니 캡처로 담김 대조 | 이미지 업로드 (`multipart`) | `{ items: [{ code, name, qty, matched }], note }` | 👑 |

- `GET /daiso/products`는 상품 검색 API를 서버에서 호출해 중계합니다. 외부 응답이 바뀔 수 있으니 실패 시 **직접 입력**으로 대체할 수 있게 합니다.
- `POST /pots/:id/check-stock`은 서버에서 다이소몰 상품 상세(`fapi.daisomall.co.kr/pd/pdr/pdDtl/selPdDtlInfo`, `{pdNo}` POST)를 품목별로 호출해, 옵션의 `soldout`과 택배 주문 가능 여부(`pdsOrPsblYn`)로 품절을 판정합니다. 로그인이 필요 없습니다. 비공식 내부 API이므로 호출 간격을 두고, 실패 시 총대가 수동 표시할 수 있게 합니다.
- `GET /pots/:id/order-list`의 `script`는 담기 스크립트 문자열입니다(선택 사용).
- `POST /pots/:id/verify-cart`는 총대가 올린 장바구니 캡처를 서버에서 Gemini Vision에 보내, 주문 목록과 상품명·수량을 대조한 결과(`matched`)를 돌려줍니다. **대조 후 이미지는 저장하지 않고 즉시 폐기**합니다. 캡처가 잘리면 누락될 수 있어 참고용이며, 최종 확인은 총대가 합니다. API 키는 서버의 `.env`에만 둡니다.
- **에러:** 외부 검색·조회 실패 `502 UPSTREAM_ERROR`(직접 입력/수동 표시 안내). AI 대조 실패 `502`(총대 수동 확인 안내).

### 댓글 · 환불 · 커뮤니티

| Method | Endpoint | 설명 | 요청 | 응답 | 인증 |
|---|---|---|---|---|---|
| GET | `/pots/:id/comments` | 대화 조회 | 쿼리: `visibility=public\|members` (public=전체 대화, members=팟원 대화) | `{ comments }` | public: 🔒 / members: 팟원 |
| POST | `/pots/:id/comments` | 대화 작성 | `{ visibility, body, parentId? }` | `{ comment }` | public: 🔒 / members: 팟원 |
| GET | `/pots/:id/refunds` | 환불 목록 | — | `{ refunds }` | 👑 |
| PATCH | `/pots/:id/refunds/:refundId` | 계좌 입력/환불 완료 | `{ account? }` 또는 `{ status: "done" }` | `{ refund }` | 계좌: 본인 / 완료: 👑 |
| GET | `/community` | 커뮤니티 목록 | 쿼리: `type, scope, dormId` | `{ posts }` | 🔒 |
| POST | `/community` | 글 작성 | `{ type, title, body, scope, dormId }` | `{ post }` | 🔒 |
| GET | `/community/:id` | 글 상세 | — | `{ post, comments }` | 🔒 |
| POST | `/community/:id/comments` | 댓글 | `{ body }` | `{ comment }` | 🔒 |

- **에러:** 팟원 전용 댓글에 비팟원 접근 `403`. 환불 완료를 총대 아닌 사람이 호출 `403`.

---

## 배포 결과물

- **서비스 URL:**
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
| 인증·파일 | Supabase Auth(로그인), Supabase Storage(장바구니 캡처 — 대조 후 폐기) |
| Deployment | Vercel (프론트·API) + Supabase (DB) · 안 되면 학교 VM으로 전환 |
| 기타 | 카카오 알림톡, 다이소몰 상품 검색·품절 확인, Gemini API(장바구니 대조), 택배사 조회 링크 |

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
