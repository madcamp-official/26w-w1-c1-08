import { Router } from 'express'
import { pool } from '../db.js'
import { requireAuth } from '../middleware/requireAuth.js'
import { fail } from '../utils.js'

const router = Router()

router.get('/:id', requireAuth, async (req, res) => {
  const { rows } = await pool.query(
    `SELECT z.name AS "zoneName", d.name AS "dormName", u.floor
     FROM users u
     JOIN zones z ON z.id = u.zone_id
     LEFT JOIN dorms d ON d.id = u.dorm_id
     WHERE u.id::text = $1 AND z.school_id = $2`,
    [req.params.id, req.user.schoolId],
  )
  if (rows.length === 0) {
    return fail(res, 404, 'NOT_FOUND', '없는 회원이에요.')
  }
  res.json({ profile: rows[0] })
})

export default router