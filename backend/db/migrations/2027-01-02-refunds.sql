BEGIN;

-- 1) 환불받을 계좌 (공동구매 참여자가 참여할 때 적음)
ALTER TABLE pot_members
  ADD COLUMN refund_bank_id INT REFERENCES banks(id),
  ADD COLUMN refund_bank_name VARCHAR(30),
  ADD COLUMN refund_number VARCHAR(40),
  ADD COLUMN refund_holder VARCHAR(30),
  ADD CONSTRAINT pot_members_refund_number_digits CHECK (refund_number ~ '^[0-9]{10,16}$'),
  ADD CONSTRAINT pot_members_refund_holder_korean CHECK (refund_holder ~ '^[가-힣]{2,20}$'),
  ADD CONSTRAINT pot_members_refund_all_or_none CHECK (
    num_nonnulls(refund_bank_id, refund_bank_name) <= 1
    AND num_nonnulls(refund_bank_id, refund_bank_name, refund_number, refund_holder) IN (0, 3)
  );

-- 2) 환불 목록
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

COMMIT;