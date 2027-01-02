-- 이미 만들어 둔 DB에 한 번만 실행한다. 새 DB는 schema.sql과 seed.sql만 쓰면 된다.
-- 옛 백엔드 코드와는 맞지 않으니 새 코드와 같이 반영한다.
BEGIN;

-- 1) 메일 도메인을 별도 테이블로 옮기기
CREATE TABLE school_domains (
  domain    VARCHAR(100) PRIMARY KEY,
  school_id INT NOT NULL REFERENCES schools(id)
);
ALTER TABLE school_domains ENABLE ROW LEVEL SECURITY;

INSERT INTO school_domains (domain, school_id)
SELECT email_domain, id FROM schools;

CREATE OR REPLACE FUNCTION public.check_signup_domain(event jsonb)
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

ALTER TABLE schools DROP COLUMN email_domain;
ALTER TABLE schools ADD CONSTRAINT schools_name_key UNIQUE (name);

-- 2) 자취생: 기숙사 없이 권역만 갖기
ALTER TABLE dorms ADD CONSTRAINT dorms_id_zone_key UNIQUE (id, zone_id);

ALTER TABLE public.users ADD COLUMN zone_id INT REFERENCES zones(id);
UPDATE public.users u SET zone_id = d.zone_id FROM dorms d WHERE d.id = u.dorm_id;
ALTER TABLE public.users
  ALTER COLUMN zone_id SET NOT NULL,
  ALTER COLUMN dorm_id DROP NOT NULL,
  ADD CONSTRAINT users_dorm_zone_fkey FOREIGN KEY (dorm_id, zone_id) REFERENCES dorms (id, zone_id),
  ADD CONSTRAINT users_floor_needs_dorm CHECK (dorm_id IS NOT NULL OR floor IS NULL);

ALTER TABLE pots ADD COLUMN zone_id INT REFERENCES zones(id);
UPDATE pots p SET zone_id = d.zone_id FROM dorms d WHERE d.id = p.dorm_id;
ALTER TABLE pots
  ALTER COLUMN zone_id SET NOT NULL,
  ALTER COLUMN dorm_id DROP NOT NULL,
  ADD CONSTRAINT pots_dorm_zone_fkey FOREIGN KEY (dorm_id, zone_id) REFERENCES dorms (id, zone_id),
  ADD CONSTRAINT pots_dorm_scope_needs_dorm CHECK (scope <> 'dorm' OR dorm_id IS NOT NULL);
CREATE INDEX idx_pots_zone ON pots(zone_id, status);

-- 3) 성균관대학교 추가
INSERT INTO schools (name) VALUES ('성균관대학교');

INSERT INTO school_domains (domain, school_id)
SELECT v.domain, s.id
FROM schools s
CROSS JOIN (VALUES ('skku.edu'), ('g.skku.edu')) AS v(domain)
WHERE s.name = '성균관대학교';

INSERT INTO zones (school_id, name)
SELECT s.id, z.name
FROM schools s
CROSS JOIN (VALUES
  ('명륜 E하우스'), ('명륜 G하우스'), ('명륜 K하우스'), ('명륜 C하우스'),
  ('명륜 M하우스'), ('명륜 빅토리하우스'),
  ('봉룡 신·인·의·예관'), ('봉룡 지관')
) AS z(name)
WHERE s.name = '성균관대학교';

INSERT INTO dorms (zone_id, name)
SELECT z.id, d.name
FROM (VALUES
  ('명륜 E하우스', 'E하우스 본관'),
  ('명륜 E하우스', 'E하우스 별관'),
  ('명륜 G하우스', 'G하우스'),
  ('명륜 K하우스', 'K하우스'),
  ('명륜 C하우스', 'C하우스'),
  ('명륜 M하우스', 'M하우스 A동'),
  ('명륜 M하우스', 'M하우스 B동'),
  ('명륜 빅토리하우스', '빅토리하우스 A동'),
  ('명륜 빅토리하우스', '빅토리하우스 B동'),
  ('봉룡 신·인·의·예관', '신관'),
  ('봉룡 신·인·의·예관', '인관'),
  ('봉룡 신·인·의·예관', '의관'),
  ('봉룡 신·인·의·예관', '예관'),
  ('봉룡 지관', '지관')
) AS d(zone_name, name)
JOIN zones z ON z.name = d.zone_name
JOIN schools s ON s.id = z.school_id
WHERE s.name = '성균관대학교';

COMMIT;
