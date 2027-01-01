-- 카이스트
INSERT INTO schools (name, email_domain) VALUES ('카이스트', 'kaist.ac.kr');

INSERT INTO zones (school_id, name)
SELECT s.id, z.name
FROM schools s
CROSS JOIN (VALUES ('북측'), ('서측'), ('세종')) AS z(name)
WHERE s.email_domain = 'kaist.ac.kr';

INSERT INTO dorms (zone_id, name)
SELECT z.id, d.name
FROM (VALUES
  ('북측', '지혜관'),
  ('북측', '신뢰관'),
  ('북측', '아름관'),
  ('북측', '진리관'),
  ('북측', '성실관'),
  ('북측', '소망관'),
  ('북측', '사랑관'),
  ('서측', '나래관'),
  ('서측', '미르관'),
  ('서측', '예지관'),
  ('서측', '희망관'),
  ('서측', '다솜관'),
  ('서측', '나들관'),
  ('서측', '여울관'),
  ('서측', '갈릴레이관'),
  ('세종', '세종관B'),
  ('세종', '세종관A')
) AS d(zone_name, name)
JOIN zones z ON z.name = d.zone_name
JOIN schools s ON s.id = z.school_id
WHERE s.email_domain = 'kaist.ac.kr';

-- 한양대학교
INSERT INTO schools (name, email_domain) VALUES ('한양대학교', 'hanyang.ac.kr');

INSERT INTO zones (school_id, name)
SELECT s.id, z.name
FROM schools s
CROSS JOIN (VALUES ('1·3·5생활관'), ('2생활관'), ('6·7생활관')) AS z(name)
WHERE s.email_domain = 'hanyang.ac.kr';

INSERT INTO dorms (zone_id, name)
SELECT z.id, d.name
FROM (VALUES
  ('1·3·5생활관', '제1학생생활관'),
  ('1·3·5생활관', '제3학생생활관'),
  ('1·3·5생활관', '제5학생생활관'),
  ('2생활관', '제2학생생활관'),
  ('2생활관', '개나리관'),
  ('2생활관', '한누리관'),
  ('2생활관', '한양테크노숙사'),
  ('6·7생활관', '제6학생생활관'),
  ('6·7생활관', '제7학생생활관')
) AS d(zone_name, name)
JOIN zones z ON z.name = d.zone_name
JOIN schools s ON s.id = z.school_id
WHERE s.email_domain = 'hanyang.ac.kr';