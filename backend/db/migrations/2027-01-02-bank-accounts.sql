BEGIN;

-- 1) 은행 목록
CREATE TABLE banks (
  id   SERIAL PRIMARY KEY,
  name VARCHAR(30) UNIQUE NOT NULL
);
ALTER TABLE banks ENABLE ROW LEVEL SECURITY;

INSERT INTO banks (name) VALUES
  ('KB국민은행'), ('신한은행'), ('우리은행'), ('하나은행'), ('NH농협은행'),
  ('IBK기업은행'), ('카카오뱅크'), ('토스뱅크'), ('케이뱅크'), ('우체국'),
  ('새마을금고'), ('신협'), ('SC제일은행'), ('한국씨티은행'), ('iM뱅크'),
  ('부산은행'), ('경남은행'), ('광주은행'), ('전북은행'), ('제주은행'),
  ('수협은행'), ('KDB산업은행');

-- 2) 은행 이름 대신 은행 id를 저장
ALTER TABLE pots
  ADD COLUMN bank_id INT REFERENCES banks(id),
  ADD COLUMN bank_name VARCHAR(30);

-- 지금까지 만든 시험용 팟은 새 규칙에 맞는 가짜 계좌로 바꾸기
UPDATE pots
SET bank_id = (SELECT id FROM banks WHERE name = 'KB국민은행'),
    account_number = '00000000000',
    account_holder = '테스트'
WHERE account_bank IS NOT NULL;

ALTER TABLE pots DROP COLUMN account_bank;

-- 3) 계좌 규칙
ALTER TABLE pots
  ADD CONSTRAINT pots_account_number_digits CHECK (account_number ~ '^[0-9]{10,16}$'),
  ADD CONSTRAINT pots_account_holder_korean CHECK (account_holder ~ '^[가-힣]{2,20}$'),
  ADD CONSTRAINT pots_account_all_or_none CHECK (
    num_nonnulls(bank_id, bank_name) <= 1
    AND num_nonnulls(bank_id, bank_name, account_number, account_holder) IN (0, 3)
  );

COMMIT;
