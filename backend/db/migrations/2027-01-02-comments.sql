BEGIN;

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

COMMIT;