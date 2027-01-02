import { Router } from 'express'
import { loadPot } from '../middleware/loadPot.js'
import { requireAuth } from '../middleware/requireAuth.js'
import { withPotLock } from '../potLock.js'
import { extendHours, FREE_SHIPPING, hasRoom, isBuy } from '../potRules.js'
import { findPot } from '../pots.js'
import { cancelPot } from '../potStatus.js'
import { fail } from '../utils.js'

const router = Router()

// 모집 중이거나 총대가 정하기를 기다리는 중인지
const isBeforeStart = (pot) => ['recruiting', 'waiting'].includes(pot.status)

// 모집을 마감하고 진행하기
router.post('/:id/close', requireAuth, loadPot, async (req, res) => {
  if (!req.isOwner) return fail(res, 403, 'FORBIDDEN', '총대만 할 수 있어요.')

  const error = await withPotLock(req.pot.id, async (client, pot) => {
    if (!isBeforeStart(pot)) return ['WRONG_STATUS', '지금은 마감할 수 없어요.']
    if (pot.waitingCount > 0) return ['UNCONFIRMED', '아직 입금을 확인하지 않은 사람이 있어요.']
    if (pot.category === 'daiso' && pot.itemAmount === 0) return ['EMPTY', '담긴 상품이 없어요.']
    if (pot.category === 'daiso' && pot.itemAmount < FREE_SHIPPING) {
      return ['SHORTFALL', '상품값이 3만 원이 안 돼요. 배송비를 어떻게 할지 골라 주세요.']
    }

    // 단일 품목이 남았으면 총대가 사겠다고 했을 때만 진행하기
    const rest = pot.category === 'single' ? pot.totalQty - pot.joinedQty : 0
    if (rest > 0) {
      if (req.body?.buyRest !== true) {
        return ['LEFTOVER', `${rest}개가 남았어요. 남은 수량을 살지, 연장할지, 취소할지 골라 주세요.`]
      }
      await client.query(
        'UPDATE pot_members SET quantity = quantity + $1 WHERE pot_id = $2 AND user_id = $3',
        [rest, pot.id, pot.ownerId],
      )
    }
    // 답을 못 받은 신청은 거절로 정리하기
    await client.query(
      `UPDATE pot_members SET status = 'rejected' WHERE pot_id = $1 AND status = 'requested'`,
      [pot.id],
    )
    await client.query(
      'UPDATE pots SET status = $1, decide_until = NULL WHERE id = $2',
      [isBuy(pot) ? 'ordering' : 'ongoing', pot.id],
    )
    return null
  })
  if (error) return fail(res, 409, ...error)

  res.json({ pot: await findPot(req.pot.id) })
})

// 모집 기간 연장하기
router.post('/:id/extend', requireAuth, loadPot, async (req, res) => {
  if (!req.isOwner) return fail(res, 403, 'FORBIDDEN', '총대만 할 수 있어요.')
  const hours = req.body?.hours
  if (!Number.isInteger(hours) || hours < 1) {
    return fail(res, 422, 'VALIDATION_ERROR', '연장할 시간을 1시간 단위로 적어 주세요.')
  }

  const error = await withPotLock(req.pot.id, async (client, pot) => {
    if (!isBeforeStart(pot)) return ['WRONG_STATUS', '지금은 연장할 수 없어요.']
    if (!hasRoom(pot, 1)) return ['POT_FULL', '자리가 다 차서 연장해도 더 참여할 수 없어요.']
    const left = extendHours(pot)
    if (left === 0) return ['EXTEND_LIMIT', '모집 기간을 모두 써서 더 연장할 수 없어요.']
    if (hours > left) return ['EXTEND_LIMIT', `${left}시간까지만 더 연장할 수 있어요.`]

    const from = Math.max(pot.deadline.getTime(), Date.now())
    await client.query(
      `UPDATE pots
       SET status = 'recruiting', decide_until = NULL,
           deadline = $1, recruit_minutes = recruit_minutes + $2
       WHERE id = $3`,
      [new Date(from + hours * 60 * 60 * 1000), hours * 60, pot.id],
    )
    return null
  })
  if (error) return fail(res, 409, ...error)

  res.json({ pot: await findPot(req.pot.id) })
})

// 팟 취소하기
router.post('/:id/cancel', requireAuth, loadPot, async (req, res) => {
  if (!req.isOwner) return fail(res, 403, 'FORBIDDEN', '총대만 할 수 있어요.')

  const error = await withPotLock(req.pot.id, async (client, pot) => {
    if (!isBeforeStart(pot) && pot.status !== 'ordering') {
      return ['WRONG_STATUS', '지금은 취소할 수 없어요.']
    }
    await cancelPot(client, pot, 'host')
    return null
  })
  if (error) return fail(res, 409, ...error)

  res.json({ pot: await findPot(req.pot.id) })
})

export default router