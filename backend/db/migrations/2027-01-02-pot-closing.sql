BEGIN;

-- 1) 총대가 언제까지 정해야 하는지
ALTER TABLE pots RENAME COLUMN waiting_since TO decide_until;

-- 2) 왜 취소됐는지
ALTER TABLE pots ADD COLUMN cancel_reason VARCHAR(20)
  CONSTRAINT pots_cancel_reason_check CHECK (cancel_reason IN ('host', 'deadline', 'no_answer'));

-- 3) 지금까지 쓴 모집 기간(분). 이미 있는 팟은 만든 시각부터 마감까지로 채우기
ALTER TABLE pots ADD COLUMN recruit_minutes INT;
UPDATE pots
SET recruit_minutes = GREATEST(1, ROUND(EXTRACT(EPOCH FROM deadline - created_at) / 60));
ALTER TABLE pots ALTER COLUMN recruit_minutes SET NOT NULL;

-- 4) 환불하는 중(refunding) 상태 추가
ALTER TABLE pots DROP CONSTRAINT pots_status_check;
ALTER TABLE pots ADD CONSTRAINT pots_status_check CHECK (
  status IN ('recruiting', 'waiting', 'ordering', 'shipping', 'ongoing', 'done', 'refunding', 'canceled')
);

COMMIT;