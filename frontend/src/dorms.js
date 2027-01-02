// 가입할 수 있는 학교 메일과 학교 이름입니다. 이름은 백엔드 DB의 학교 이름과 글자까지 같아야 기숙사 목록을 찾을 수 있습니다.
const SCHOOLS = { 'kaist.ac.kr': '카이스트', 'hanyang.ac.kr': '한양대학교', 'skku.edu': '성균관대학교', 'g.skku.edu': '성균관대학교' }
export const SCHOOL_MAIL_HINT = '카이스트, 한양대, 성균관대 메일로 가입할 수 있어요.'
export const schoolOf = (email) => SCHOOLS[email.trim().toLowerCase().split('@')[1]]

// 백엔드의 기숙사 목록 { dorms: [{ id, name, zoneId, zoneName, schoolId, schoolName }] }에서 한 학교만 골라
// 화면이 쓰는 [{ id, name, dorms: [{ id, name }] }](권역 안에 기숙사)로 바꿉니다.
export function toZones(data, school) {
  const zones = new Map()
  for (const { id, name, zoneId, zoneName, schoolName } of data?.dorms ?? []) {
    if (schoolName !== school) continue
    if (!zones.has(zoneId)) zones.set(zoneId, { id: zoneId, name: zoneName, dorms: [] })
    zones.get(zoneId).dorms.push({ id, name })
  }
  return [...zones.values()]
}
