BEGIN;

-- 1) 배송비 나누기에 언제까지 대답해야 하는지
ALTER TABLE pots ADD COLUMN split_until TIMESTAMPTZ;

-- 2) 취소된 까닭에 '배송비를 나눌 사람이 없음' 추가
ALTER TABLE pots DROP CONSTRAINT pots_cancel_reason_check;
ALTER TABLE pots ADD CONSTRAINT pots_cancel_reason_check
  CHECK (cancel_reason IN ('host', 'deadline', 'no_answer', 'split'));

-- 3) 팟원의 대답, 내야 할 배송비, 배송비 입금 상태
ALTER TABLE pot_members ADD COLUMN split_consent VARCHAR(10)
  CONSTRAINT pot_members_split_consent_check CHECK (split_consent IN ('pending', 'agreed', 'declined'));
ALTER TABLE pot_members ADD COLUMN shipping_share INT NOT NULL DEFAULT 0
  CONSTRAINT pot_members_shipping_share_check CHECK (shipping_share >= 0);
ALTER TABLE pot_members ADD COLUMN shipping_status VARCHAR(10)
  CONSTRAINT pot_members_shipping_status_check CHECK (shipping_status IN ('unpaid', 'paid', 'confirmed'));

COMMIT;