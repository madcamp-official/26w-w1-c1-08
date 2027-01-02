BEGIN;

CREATE TABLE daiso_items (
  id         SERIAL PRIMARY KEY,
  member_id  INT NOT NULL REFERENCES pot_members(id) ON DELETE CASCADE, -- 담은 사람
  pd_no      VARCHAR(20),             -- 다이소몰 상품 번호. 캡처에서 못 찾았으면 NULL
  name       VARCHAR(200) NOT NULL,
  price      INT NOT NULL CHECK (price BETWEEN 1 AND 100000), -- 담은 순간의 한 개 가격
  image_url  TEXT,
  quantity   INT NOT NULL CHECK (quantity BETWEEN 1 AND 99)
);
CREATE INDEX idx_daiso_items_member ON daiso_items(member_id);
ALTER TABLE daiso_items ENABLE ROW LEVEL SECURITY;

COMMIT;