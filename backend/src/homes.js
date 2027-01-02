import { pool } from './db.js'

// 기숙사생은 dormId(권역은 자동), 자취생은 zoneId를 보낸다.
// 우리 학교의 기숙사나 권역이 맞으면 { dormId, zoneId }, 아니면 undefined
export async function findHome(schoolId, { dormId, zoneId }) {
  const isDorm = dormId != null
  const id = isDorm ? dormId : zoneId
  if (!Number.isInteger(id)) return undefined

  const { rows } = await pool.query(
    isDorm
      ? `SELECT d.id AS "dormId", z.id AS "zoneId"
         FROM dorms d
         JOIN zones z ON z.id = d.zone_id
         WHERE d.id = $1 AND z.school_id = $2`
      : `SELECT NULL::int AS "dormId", id AS "zoneId"
         FROM zones
         WHERE id = $1 AND school_id = $2`,
    [id, schoolId],
  )
  return rows[0]
}
