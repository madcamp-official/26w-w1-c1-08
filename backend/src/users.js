import { pool } from './db.js'

export async function findUser(id) {
  const { rows } = await pool.query(
    `SELECT u.id, u.email, u.nickname, u.floor,
            u.nickname_changed_at + interval '30 days' AS "nicknameChangeableAt",
            u.dorm_changed_at + interval '30 days' AS "dormChangeableAt",
            d.id AS "dormId", d.name AS "dormName",
            z.id AS "zoneId", z.name AS "zoneName",
            s.id AS "schoolId", s.name AS "schoolName"
     FROM users u
     JOIN zones z ON z.id = u.zone_id
     LEFT JOIN dorms d ON d.id = u.dorm_id
     JOIN schools s ON s.id = z.school_id
     WHERE u.id = $1`,
    [id],
  )
  return rows[0]
}