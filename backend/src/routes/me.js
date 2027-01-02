import { Router } from 'express'
import { pool } from '../db.js'
import { requireAuth } from '../middleware/requireAuth.js'
import { findUser } from '../users.js'
import { fail, isFloor } from '../utils.js'

const router = Router()

// 30일이 아직 안 지났는지
const isLocked = (changeableAt) => changeableAt !== null && changeableAt > new Date()

router.get('/', requireAuth, (req, res) => {
  res.json({ user: req.user, myPots: [], joinedPots: [] })
})

router.patch('/', requireAuth, async (req, res) => {
  const { nickname, dormId, floor } = req.body ?? {}

  // 1) 바꿀 내용이 있는지
  if (nickname === undefined && dormId === undefined && floor === undefined) {
    return fail(res, 422, 'VALIDATION_ERROR', '바꿀 내용을 적어 주세요.')
  }

  // 2) 보내지 않은 값은 지금 값 그대로
  const newNickname = nickname === undefined ? req.user.nickname : String(nickname).trim()
  const newDormId = dormId === undefined ? req.user.dormId : Number(dormId)
  const newFloor = floor === undefined ? req.user.floor : floor

  // 3) 정말 달라졌는지
  const nicknameChanged = newNickname !== req.user.nickname
  const dormChanged = newDormId !== req.user.dormId

  // 4) 닉네임 검사
  if (!newNickname || newNickname.length > 30) {
    return fail(res, 422, 'VALIDATION_ERROR', '닉네임은 1~30자로 적어 주세요.')
  }

  // 5) 우리 학교 기숙사인지 검사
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

  // 6) 층 검사
  if (dormChanged && floor === undefined) {
    return fail(res, 422, 'VALIDATION_ERROR', '새 기숙사의 층도 적어 주세요.')
  }
  if (floor !== undefined && !isFloor(floor)) {
    return fail(res, 422, 'VALIDATION_ERROR', '층은 1~30 사이의 숫자로 적어 주세요.')
  }

  // 7) 바꾼 지 30일이 지났는지
  if (nicknameChanged && isLocked(req.user.nicknameChangeableAt)) {
    return fail(res, 409, 'CHANGE_LOCKED', '닉네임은 바꾼 뒤 30일이 지나야 다시 바꿀 수 있어요.')
  }
  if (dormChanged && isLocked(req.user.dormChangeableAt)) {
    return fail(res, 409, 'CHANGE_LOCKED', '기숙사는 바꾼 뒤 30일이 지나야 다시 바꿀 수 있어요.')
  }

  // 8) 저장하기
  try {
    await pool.query(
      `UPDATE users
       SET nickname = $1,
           dorm_id = $2,
           floor = $3,
           nickname_changed_at = CASE WHEN $4::boolean THEN now() ELSE nickname_changed_at END,
           dorm_changed_at = CASE WHEN $5::boolean THEN now() ELSE dorm_changed_at END
       WHERE id = $6`,
      [newNickname, newDormId, newFloor, nicknameChanged, dormChanged, req.user.id],
    )
  } catch (err) {
    if (err.code !== '23505') throw err
    return fail(res, 409, 'CONFLICT', '이미 쓰고 있는 닉네임이에요.')
  }

  // 9) 바뀐 정보 돌려주기
  res.json({ user: await findUser(req.user.id) })
})

export default router