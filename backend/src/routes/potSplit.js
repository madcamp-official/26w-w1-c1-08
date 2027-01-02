import { Router } from 'express'
import { findMember, findMembers } from '../members.js'
import { loadPot } from '../middleware/loadPot.js'
import { requireAuth } from '../middleware/requireAuth.js'
import { withPotLock } from '../potLock.js'
import { FREE_SHIPPING, isOver, SHIPPING_FEE } from '../potRules.js'
import { findPot } from '../pots.js'
import { dropFromSplit } from '../potStatus.js'
import { fail } from '../utils.js'

const router = Router()

// 3만 원이 안 될 때 배송비를 어떻게 할지 정하기
router.post('/:id/shortfall', requireAuth, loadPot, async (req, res) => {
  if (!req.isOwner) return fail(res, 403, 'FORBIDDEN', '총대만 할 수 있어요.')

  const { decision, splitHours } = req.body ?? {}
  if (!['host', 'split'].includes(decision)) {
    return fail(res, 422, 'VALIDATION_ERROR', '배송비를 어떻게 할지 골라 주세요.')
  }
  if (decision === 'split' && ![24, 48].includes(splitHours)) {
    return fail(res, 422, 'VALIDATION_ERROR', '대답을 기다릴 시간을 24시간이나 48시간으로 골라 주세요.')
  }

  const error = await withPotLock(req.pot.id, async (client, pot) => {
    if (pot.category !== 'daiso' || !['recruiting', 'waiting'].includes(pot.status)) {
      return ['WRONG_STATUS', '지금은 배송비를 정할 수 없어요.']
    }
    if (pot.waitingCount > 0) return ['UNCONFIRMED', '아직 입금을 확인하지 않은 사람이 있어요.']
    if (pot.itemAmount === 0) return ['EMPTY', '담긴 상품이 없어요.']
    if (pot.itemAmount >= FREE_SHIPPING) return ['FREE_SHIPPING', '3만 원이 넘어서 배송비가 없어요. 바로 마감해 주세요.']

    // 총대가 모두 내기
    if (decision === 'host') {
      await client.query(
        `UPDATE pot_members SET shipping_share = $1, shipping_status = 'confirmed'
         WHERE pot_id = $2 AND user_id = $3`,
        [SHIPPING_FEE, pot.id, pot.ownerId],
      )
      await client.query(
        `UPDATE pots SET status = 'ordering', decide_until = NULL WHERE id = $1`,
        [pot.id],
      )
      return null
    }

    // 나누기: 팟원에게 물어보고, 총대는 동의한 것으로 보기
    await client.query(
      `UPDATE pot_members
       SET split_consent = CASE WHEN user_id = $1 THEN 'agreed' ELSE 'pending' END
       WHERE pot_id = $2 AND status = 'confirmed'`,
      [pot.ownerId, pot.id],
    )
    await client.query(
      `UPDATE pots
       SET status = 'ordering', decide_until = NULL,
           split_until = clock_timestamp() + make_interval(hours => $1)
       WHERE id = $2`,
      [splitHours, pot.id],
    )
    return null
  })
  if (error) return fail(res, 409, ...error)

  res.json({ pot: await findPot(req.pot.id) })
})

// 팟원이 배송비 나누기에 대답하기. 거절하면 팟에서 빠지고 상품값을 환불받기
router.post('/:id/split-consent', requireAuth, loadPot, async (req, res) => {
  const agree = req.body?.agree
  if (typeof agree !== 'boolean') return fail(res, 422, 'VALIDATION_ERROR', '동의할지 골라 주세요.')

  const error = await withPotLock(req.pot.id, async (client, pot) => {
    const member = await findMember(pot.id, req.user.id, client)
    if (!pot.splitUntil || member?.splitConsent !== 'pending') {
      return ['WRONG_STATUS', '지금은 대답할 수 없어요.']
    }

    if (agree) {
      await client.query(`UPDATE pot_members SET split_consent = 'agreed' WHERE id = $1`, [member.id])
    } else {
      await dropFromSplit(client, pot, member)
    }
    return null
  })
  if (error) return fail(res, 409, ...error)

  res.json({
    pot: await findPot(req.pot.id),
    membership: await findMember(req.pot.id, req.user.id),
  })
})

// 팟원이 배송비를 보냈다고 알리기
router.post('/:id/members/me/shipping-paid', requireAuth, loadPot, async (req, res) => {
  const error = await withPotLock(req.pot.id, async (client, pot) => {
    const member = await findMember(pot.id, req.user.id, client)
    if (member?.status !== 'confirmed' || member.shippingStatus !== 'unpaid' || isOver(pot)) {
      return ['WRONG_STATUS', '지금은 배송비 입금 완료를 누를 수 없어요.']
    }

    await client.query(`UPDATE pot_members SET shipping_status = 'paid' WHERE id = $1`, [member.id])
    return null
  })
  if (error) return fail(res, 409, ...error)

  res.json({ membership: await findMember(req.pot.id, req.user.id) })
})

// 총대가 배송비 입금을 확인하기
router.post('/:id/members/:memberId/shipping-confirm', requireAuth, loadPot, async (req, res) => {
  if (!req.isOwner) return fail(res, 403, 'FORBIDDEN', '총대만 할 수 있어요.')

  const memberId = Number(req.params.memberId)
  const error = await withPotLock(req.pot.id, async (client, pot) => {
    const member = (await findMembers(pot.id, client)).find((m) => m.id === memberId)
    if (!member) return ['NOT_JOINED', '참여자를 찾을 수 없어요.']
    if (member.shippingStatus !== 'paid' || isOver(pot)) return ['WRONG_STATUS', '지금은 확인할 수 없어요.']

    await client.query(`UPDATE pot_members SET shipping_status = 'confirmed' WHERE id = $1`, [member.id])
    return null
  })
  if (error) return fail(res, 409, ...error)

  res.json({ members: await findMembers(req.pot.id) })
})

export default router