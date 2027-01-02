import { Router } from 'express'
import { findMember } from '../members.js'
import { loadPot } from '../middleware/loadPot.js'
import { requireAuth } from '../middleware/requireAuth.js'
import { withPotLock } from '../potLock.js'
import { isOver } from '../potRules.js'
import { findPotSecrets } from '../pots.js'
import { findRefunds, hasOpenRefund } from '../refunds.js'
import { fail } from '../utils.js'

const router = Router()

// 총대에게는 전체 목록을, 나머지에게는 자기 환불만 보여 주기
async function refundsFor(req) {
  const refunds = await findRefunds(req.pot.id)
  if (req.isOwner) return refunds

  // 환불은 총대 계좌에서 오므로, 통장에 찍힐 이름을 알려 주기
  const { account } = await findPotSecrets(req.pot.id)
  return refunds
    .filter((refund) => refund.userId === req.user.id)
    .map((refund) => ({ ...refund, senderName: account?.holder ?? null }))
}

// 환불 목록
router.get('/:id/refunds', requireAuth, loadPot, async (req, res) => {
  res.json({ refunds: await refundsFor(req) })
})

// 총대가 환불 완료 누르기
router.post('/:id/refunds/:refundId/sent', requireAuth, loadPot, async (req, res) => {
  if (!req.isOwner) return fail(res, 403, 'FORBIDDEN', '총대만 할 수 있어요.')

  const refundId = Number(req.params.refundId)
  const error = await withPotLock(req.pot.id, async (client, pot) => {
    const refund = (await findRefunds(pot.id, client)).find((r) => r.id === refundId)
    if (!refund) return ['NO_REFUND', '환불할 내역을 찾을 수 없어요.']
    if (refund.status !== 'pending') return ['WRONG_STATUS', '이미 환불 완료를 눌렀어요.']

    await client.query(`UPDATE refunds SET status = 'sent', sent_at = now() WHERE id = $1`, [refund.id])
    return null
  })
  if (error) return fail(res, 409, ...error)

  res.json({ refunds: await refundsFor(req) })
})

// 환불받을 사람이 아직 못 받았다고 알리기. 환불하기 전으로 되돌려서 총대가 다시 확인하게 하기
// sent_at은 남겨서, 환불 완료를 눌렀다가 돌아온 환불인지 알 수 있게 하기
router.post('/:id/refunds/:refundId/missing', requireAuth, loadPot, async (req, res) => {
  const refundId = Number(req.params.refundId)
  const error = await withPotLock(req.pot.id, async (client, pot) => {
    const refund = (await findRefunds(pot.id, client))
      .find((r) => r.id === refundId && r.userId === req.user.id)
    if (!refund) return ['NO_REFUND', '받을 환불을 찾을 수 없어요.']
    if (refund.status === 'pending') return ['WRONG_STATUS', '총대가 아직 환불하지 않았어요.']
    if (refund.status === 'received') return ['WRONG_STATUS', '이미 받았다고 확인한 환불이에요.']

    await client.query(`UPDATE refunds SET status = 'pending' WHERE id = $1`, [refund.id])
    return null
  })
  if (error) return fail(res, 409, ...error)

  res.json({ refunds: await refundsFor(req) })
})

// 환불받을 사람이 환불 받았어요 누르기
router.post('/:id/refunds/:refundId/received', requireAuth, loadPot, async (req, res) => {
  const refundId = Number(req.params.refundId)
  const error = await withPotLock(req.pot.id, async (client, pot) => {
    const refund = (await findRefunds(pot.id, client))
      .find((r) => r.id === refundId && r.userId === req.user.id)
    if (!refund) return ['NO_REFUND', '받을 환불을 찾을 수 없어요.']
    if (refund.status === 'pending') return ['WRONG_STATUS', '총대가 아직 환불하지 않았어요.']
    if (refund.status === 'received') return ['WRONG_STATUS', '이미 확인한 환불이에요.']

    await client.query(
      `UPDATE refunds SET status = 'received', received_at = now() WHERE id = $1`,
      [refund.id],
    )
    // 더 받을 환불이 없으면 계좌 지우기. 아직 팟에 있는 사람은 또 환불받을 수 있어서 남기기
    const member = await findMember(pot.id, req.user.id, client)
    const isFinished = member.status === 'left' || isOver(pot)
    if (isFinished && !(await hasOpenRefund(pot.id, client, req.user.id))) {
      await client.query(
        `UPDATE pot_members
         SET refund_bank_id = NULL, refund_bank_name = NULL, refund_number = NULL, refund_holder = NULL
         WHERE id = $1`,
        [member.id],
      )
    }
    // 마지막 환불이면 팟을 취소로 닫기
    if (pot.status === 'refunding' && !(await hasOpenRefund(pot.id, client))) {
      await client.query(`UPDATE pots SET status = 'canceled' WHERE id = $1`, [pot.id])
    }
    return null
  })
  if (error) return fail(res, 409, ...error)

  res.json({ refunds: await refundsFor(req) })
})

export default router