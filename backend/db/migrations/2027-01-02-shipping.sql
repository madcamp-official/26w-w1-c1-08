BEGIN;

-- 1) 팟원이 언제까지 받았는지 답해야 하는지
ALTER TABLE pots ADD COLUMN receive_until TIMESTAMPTZ;

-- 2) 팟원의 대답: 받음 / 시간이 지나 자동 처리 / 문제 있음
ALTER TABLE pot_members ADD COLUMN receipt VARCHAR(10)
  CONSTRAINT pot_members_receipt_check CHECK (receipt IN ('received', 'auto', 'problem'));

-- 3) 어떤 문제인지. '문제 있음'일 때만 적기
ALTER TABLE pot_members ADD COLUMN receipt_problem VARCHAR(20)
  CONSTRAINT pot_members_receipt_problem_check
  CHECK (receipt_problem IN ('not_received', 'missing', 'damaged'));
ALTER TABLE pot_members ADD CONSTRAINT pot_members_problem_has_reason
  CHECK ((receipt IS NOT DISTINCT FROM 'problem') = (receipt_problem IS NOT NULL));

COMMIT;