import { pool } from '../db.js'
import { findUser } from '../users.js'
import { fail } from '../utils.js'


import { Router } from 'express'
import { requireAuth } from '../middleware/requireAuth.js'

const router = Router()

router.get('/', requireAuth, (req, res) => {
  res.json({ user: req.user, myPots: [], joinedPots: [] })
})

router.patch('/', requireAuth, async (req, res) => {
  const { nickname, dormId } = req.body ?? {}

  // 1) 바꿀 내용이 있는지
  if (nickname === undefined && dormId === undefined) {
    return fail(res, 422, 'VALIDATION_ERROR', '바꿀 내용을 적어 주세요.')
  }

  // 2) 보내지 않은 값은 지금 값 그대로
  const newNickname = nickname === undefined ? req.user.nickname : String(nickname).trim()
  const newDormId = dormId === undefined ? req.user.dormId : Number(dormId)

  // 3) 닉네임 검사
  if (!newNickname || newNickname.length > 30) {
    return fail(res, 422, 'VALIDATION_ERROR', '닉네임은 1~30자로 적어 주세요.')
  }

  // 4) 우리 학교 기숙사인지 검사
  const dorm = Number.isInteger(newDormId)
    ? await pool.query(
        `SELECT d.id
         FROM dorms d
         JOIN zones z ON z.id = d.zone_id
         WHERE d.id = $1 AND z.school_id = $2`,
        [newDormId, req.user.schoolId],
      )
    : { rows: [] }
  if (dorm.rows.length === 0) {
    return fail(res, 422, 'VALIDATION_ERROR', '우리 학교 기숙사를 골라 주세요.')
  }

  // 5) 저장하기
  try {
    await pool.query(
      'UPDATE users SET nickname = $1, dorm_id = $2 WHERE id = $3',
      [newNickname, newDormId, req.user.id],
    )
  } catch (err) {
    if (err.code !== '23505') throw err
    return fail(res, 409, 'CONFLICT', '이미 쓰고 있는 닉네임이에요.')
  }

  // 6) 바뀐 정보 돌려주기
  res.json({ user: await findUser(req.user.id) })
})

export default router