import { Router } from 'express'
import { pool } from '../db.js'
import { findHome } from '../homes.js'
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
  const { nickname, dormId, zoneId, floor } = req.body ?? {}

  // 1) 바꿀 내용이 있는지
  if ([nickname, dormId, zoneId, floor].every((value) => value === undefined)) {
    return fail(res, 422, 'VALIDATION_ERROR', '바꿀 내용을 적어 주세요.')
  }

  // 2) 보내지 않은 값은 지금 값 그대로
  const newNickname = nickname === undefined ? req.user.nickname : String(nickname).trim()

  const nicknameChanged = newNickname !== req.user.nickname

  // 3) 닉네임 검사
  if (!newNickname || newNickname.length > 30) {
    return fail(res, 422, 'VALIDATION_ERROR', '닉네임은 1~30자로 적어 주세요.')
  }

  // 4) 우리 학교 기숙사나 권역인지 검사
  const home = dormId === undefined && zoneId === undefined
    ? { dormId: req.user.dormId, zoneId: req.user.zoneId }
    : await findHome(req.user.schoolId, { dormId, zoneId })
  if (!home) {
    return fail(res, 422, 'VALIDATION_ERROR', '우리 학교 기숙사나 권역을 골라 주세요.')
  }
  const inDorm = home.dormId !== null
  const homeChanged = home.dormId !== req.user.dormId || home.zoneId !== req.user.zoneId

  // 5) 층 검사. 자취생은 층이 없다
  if (inDorm && homeChanged && floor === undefined) {
    return fail(res, 422, 'VALIDATION_ERROR', '새 기숙사의 층도 적어 주세요.')
  }
  if (inDorm && floor !== undefined && !isFloor(floor)) {
    return fail(res, 422, 'VALIDATION_ERROR', '층은 1~30 사이의 숫자로 적어 주세요.')
  }
  const newFloor = inDorm ? floor ?? req.user.floor : null

  // 6) 바꾼 지 30일이 지났는지
  if (nicknameChanged && isLocked(req.user.nicknameChangeableAt)) {
    return fail(res, 409, 'CHANGE_LOCKED', '닉네임은 바꾼 뒤 30일이 지나야 다시 바꿀 수 있어요.')
  }
  if (homeChanged && isLocked(req.user.dormChangeableAt)) {
    return fail(res, 409, 'CHANGE_LOCKED', '사는 곳은 바꾼 뒤 30일이 지나야 다시 바꿀 수 있어요.')
  }

  // 7) 저장하기
  try {
    await pool.query(
      `UPDATE users
       SET nickname = $1,
           dorm_id = $2,
           zone_id = $7,
           floor = $3,
           nickname_changed_at = CASE WHEN $4::boolean THEN now() ELSE nickname_changed_at END,
           dorm_changed_at = CASE WHEN $5::boolean THEN now() ELSE dorm_changed_at END
       WHERE id = $6`,
      [newNickname, home.dormId, newFloor, nicknameChanged, homeChanged, req.user.id, home.zoneId],
    )
  } catch (err) {
    if (err.code !== '23505') throw err
    return fail(res, 409, 'CONFLICT', '이미 쓰고 있는 닉네임이에요.')
  }

  // 8) 바뀐 정보 돌려주기
  res.json({ user: await findUser(req.user.id) })
})

export default router