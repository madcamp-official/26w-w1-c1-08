CREATE TABLE schools (
  id           SERIAL PRIMARY KEY,
  name         VARCHAR(60)  UNIQUE NOT NULL
);

-- 학교 하나가 메일 도메인을 여러 개 쓸 수 있다
CREATE TABLE school_domains (
  domain    VARCHAR(100) PRIMARY KEY,
  school_id INT NOT NULL REFERENCES schools(id)
);

CREATE TABLE zones (
  id        SERIAL PRIMARY KEY,
  school_id INT NOT NULL REFERENCES schools(id),
  name      VARCHAR(40) NOT NULL
);

CREATE TABLE dorms (
  id      SERIAL PRIMARY KEY,
  zone_id INT NOT NULL REFERENCES zones(id),
  name    VARCHAR(60) NOT NULL,
  CONSTRAINT dorms_id_zone_key UNIQUE (id, zone_id)
);

ALTER TABLE schools ENABLE ROW LEVEL SECURITY;
ALTER TABLE school_domains ENABLE ROW LEVEL SECURITY;
ALTER TABLE zones ENABLE ROW LEVEL SECURITY;
ALTER TABLE dorms ENABLE ROW LEVEL SECURITY;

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


ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

CREATE FUNCTION public.check_signup_domain(event jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  user_domain text := lower(split_part(event->'user'->>'email', '@', 2));
BEGIN
  IF EXISTS (SELECT 1 FROM public.school_domains WHERE domain = user_domain) THEN
    RETURN '{}'::jsonb;
  END IF;

  RETURN jsonb_build_object('error', jsonb_build_object(
    'http_code', 403,
    'message', '허용된 학교 메일만 가입할 수 있어요.'
  ));
END;
$$;

GRANT USAGE ON SCHEMA public TO supabase_auth_admin;
GRANT EXECUTE ON FUNCTION public.check_signup_domain TO supabase_auth_admin;
REVOKE EXECUTE ON FUNCTION public.check_signup_domain FROM public, anon, authenticated;


CREATE TABLE banks (
  id   SERIAL PRIMARY KEY,
  name VARCHAR(30) UNIQUE NOT NULL
);
ALTER TABLE banks ENABLE ROW LEVEL SECURITY;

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
ALTER TABLE pots ENABLE ROW LEVEL SECURITY;


CREATE TABLE single_item_buys (
  pot_id         INT PRIMARY KEY REFERENCES pots(id) ON DELETE CASCADE,
  product_url    TEXT NOT NULL,
  item_price     INT NOT NULL CHECK (item_price > 0),
  shipping_fee   INT NOT NULL DEFAULT 0 CHECK (shipping_fee >= 0),
  total_qty      INT NOT NULL CHECK (total_qty > 0),
  max_per_person INT CHECK (max_per_person > 0)
);
ALTER TABLE single_item_buys ENABLE ROW LEVEL SECURITY;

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
ALTER TABLE pot_members ENABLE ROW LEVEL SECURITY;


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
ALTER TABLE daiso_items ENABLE ROW LEVEL SECURITY;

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
ALTER TABLE refunds ENABLE ROW LEVEL SECURITY;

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
ALTER TABLE comments ENABLE ROW LEVEL SECURITY;





ALTER TABLE pots ADD COLUMN photo_paths TEXT[] NOT NULL DEFAULT '{}';

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('pot-photos', 'pot-photos', true, 200000, ARRAY['image/jpeg']);

CREATE POLICY "pot photos: upload own" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'pot-photos' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "pot photos: read own" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'pot-photos' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "pot photos: delete own" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'pot-photos' AND (storage.foldername(name))[1] = auth.uid()::text);





