import { SCHOOL_NAME } from './config'

// 백엔드의 기숙사 목록을 화면이 쓰는 [{ id, name, dorms: [{ id, name }] }](권역 안에 기숙사)로 바꿉니다.
// 새 백엔드: { dorms: [{ id, name, zoneId, zoneName, schoolId, schoolName }] }. 여러 학교가 함께 오므로 우리 학교만 고릅니다.
// 옛 백엔드: 이미 권역별로 묶인 배열이라 그대로 씁니다.
export function toZones(data) {
  if (Array.isArray(data)) return data
  const zones = new Map()
  for (const { id, name, zoneId, zoneName, schoolName } of data?.dorms ?? []) {
    if (schoolName !== SCHOOL_NAME) continue
    if (!zones.has(zoneId)) zones.set(zoneId, { id: zoneId, name: zoneName, dorms: [] })
    zones.get(zoneId).dorms.push({ id, name })
  }
  return [...zones.values()]
}
