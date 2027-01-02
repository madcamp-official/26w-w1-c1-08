BEGIN;

-- 1) 품절 상품을 빼고 다시 모집하는 팟인지
ALTER TABLE pots ADD COLUMN reopened BOOLEAN NOT NULL DEFAULT false;

-- 2) 같은 상품끼리 묶는 값. 번호가 있으면 번호, 없으면 '이름/가격'으로 DB가 알아서 채움
ALTER TABLE daiso_items ADD COLUMN item_key TEXT NOT NULL
  GENERATED ALWAYS AS (COALESCE(pd_no, name || '/' || price::text)) STORED;

-- 3) 총대가 다이소몰 장바구니에 담았는지
ALTER TABLE daiso_items ADD COLUMN in_cart BOOLEAN NOT NULL DEFAULT false;

COMMIT;
