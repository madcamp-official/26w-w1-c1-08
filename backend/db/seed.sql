-- 카이스트
INSERT INTO schools (name) VALUES ('카이스트');
INSERT INTO school_domains (domain, school_id)
SELECT 'kaist.ac.kr', id FROM schools WHERE name = '카이스트';

INSERT INTO zones (school_id, name)
SELECT s.id, z.name
FROM schools s
CROSS JOIN (VALUES ('북측'), ('서측'), ('세종')) AS z(name)
WHERE s.name = '카이스트';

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
WHERE s.name = '카이스트';

-- 한양대학교
INSERT INTO schools (name) VALUES ('한양대학교');
INSERT INTO school_domains (domain, school_id)
SELECT 'hanyang.ac.kr', id FROM schools WHERE name = '한양대학교';

INSERT INTO zones (school_id, name)
SELECT s.id, z.name
FROM schools s
CROSS JOIN (VALUES ('1·3·5생활관'), ('2생활관'), ('6·7생활관')) AS z(name)
WHERE s.name = '한양대학교';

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
WHERE s.name = '한양대학교';

-- 성균관대학교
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

-- 은행
INSERT INTO banks (name) VALUES
  ('KB국민은행'), ('신한은행'), ('우리은행'), ('하나은행'), ('NH농협은행'),
  ('IBK기업은행'), ('카카오뱅크'), ('토스뱅크'), ('케이뱅크'), ('우체국'),
  ('새마을금고'), ('신협'), ('SC제일은행'), ('한국씨티은행'), ('iM뱅크'),
  ('부산은행'), ('경남은행'), ('광주은행'), ('전북은행'), ('제주은행'),
  ('수협은행'), ('KDB산업은행');
