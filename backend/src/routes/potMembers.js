import { Router } from 'express'
import { checkAccount, readAccount } from '../accounts.js'
import { checkItems, readItems, saveItems } from '../daiso.js'
import { findMember, findMembers } from '../members.js'
import { loadPot } from '../middleware/loadPot.js'
import { requireAuth } from '../middleware/requireAuth.js'
import { text } from '../potInput.js'
import { withPotLock } from '../potLock.js'
import { hasRoom, isBuy, isOpen, isOver } from '../potRules.js'
import { findPot } from '../pots.js'
import { addRefund, hasOpenRefund } from '../refunds.js'
import { fail } from '../utils.js'

const RETRY_HOURS = 1 // 입금 안 됨을 받은 사람이 다시 알릴 때까지 자리를 맡아 두는 시간

const router = Router()

// 참여하기
router.post('/:id/join', requireAuth, loadPot, async (req, res) => {
  const quantity = req.pot.category === 'single' ? req.body?.quantity : 0
  if (req.pot.category === 'single') {
    const max = req.pot.maxPerPerson ?? req.pot.totalQty
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > max) {
      return fail(res, 422, 'VALIDATION_ERROR', `수량은 1~${max}개로 적어 주세요.`)
    }
  }

  // 다이소는 담은 상품 받기
  const items = req.pot.category === 'daiso' ? readItems(req.body?.items) : []
  const itemMessage = req.pot.category === 'daiso' && items?.length === 0
    ? '상품을 하나 이상 담아 주세요.'
    : checkItems(items)
  if (itemMessage) return fail(res, 422, 'VALIDATION_ERROR', itemMessage)

  // 공동구매는 환불받을 계좌도 받기
  const refund = isBuy(req.pot) ? readAccount(req.body?.refundAccount) : null
  const message = refund && await checkAccount(refund)
  if (message) return fail(res, 422, 'VALIDATION_ERROR', `환불 계좌: ${message}`)

  const error = await withPotLock(req.pot.id, async (client, pot) => {
    const member = await findMember(pot.id, req.user.id, client)
    if (member?.status === 'left' && await hasOpenRefund(pot.id, client, req.user.id)) {
      return ['REFUND_LEFT', '받을 환불이 끝나면 다시 참여할 수 있어요.']
    }
    if (member && !['rejected', 'left'].includes(member.status)) return ['ALREADY_JOINED', '이미 참여한 팟이에요.']
    if (!isOpen(pot)) return ['CLOSED', '모집이 끝난 팟이에요.']
    if (!hasRoom(pot, quantity)) return ['POT_FULL', '남은 자리가 없어요.']

    // 공동구매는 5분 동안 자리를 맡고, 나머지는 총대의 허락을 기다리기
    // 예전에 참여했던 줄이 남아 있으면 그 줄을 새 참여로 고치기
    const { rows } = await client.query(
      `INSERT INTO pot_members (pot_id, user_id, quantity, status, held_until,
                                refund_bank_id, refund_bank_name, refund_number, refund_holder)
       VALUES ($1, $2, $3, $4,
               CASE WHEN $5::boolean THEN clock_timestamp() + interval '5 minutes' END,
               $6, $7, $8, $9)
       ON CONFLICT (pot_id, user_id) DO UPDATE
       SET quantity = EXCLUDED.quantity, status = EXCLUDED.status,
           held_until = EXCLUDED.held_until, depositor_name = NULL, created_at = now(),
           refund_bank_id = EXCLUDED.refund_bank_id, refund_bank_name = EXCLUDED.refund_bank_name,
           refund_number = EXCLUDED.refund_number, refund_holder = EXCLUDED.refund_holder
       RETURNING id`,
      [pot.id, req.user.id, quantity, isBuy(pot) ? 'holding' : 'requested', isBuy(pot),
        refund?.bankId, refund?.bankName, refund?.number, refund?.holder],
    )

    await saveItems(client, rows[0].id, items)
    return null
  })
  if (error) return fail(res, 409, ...error)

  res.status(201).json({ membership: await findMember(req.pot.id, req.user.id) })
})

// 총대가 담은 상품 바꾸기. 총대는 입금하지 않아서 모집 중에는 언제든 바꿀 수 있음
router.put('/:id/members/me/items', requireAuth, loadPot, async (req, res) => {
  if (!req.isOwner) return fail(res, 403, 'FORBIDDEN', '참여한 뒤에는 상품을 바꿀 수 없어요. 나갔다가 다시 참여해 주세요.')

  const items = readItems(req.body?.items)
  const message = checkItems(items)
  if (message) return fail(res, 422, 'VALIDATION_ERROR', message)

  const error = await withPotLock(req.pot.id, async (client, pot) => {
    if (pot.category !== 'daiso') return ['WRONG_STATUS', '다이소 팟에서만 상품을 담을 수 있어요.']
    if (!isOpen(pot)) return ['CLOSED', '모집이 끝나서 상품을 바꿀 수 없어요.']

    const member = await findMember(pot.id, req.user.id, client)
    await saveItems(client, member.id, items)
    return null
  })
  if (error) return fail(res, 409, ...error)

  res.json({ pot: await findPot(req.pot.id), membership: await findMember(req.pot.id, req.user.id) })
})

// 입금 완료 누르기
router.post('/:id/members/me/paid', requireAuth, loadPot, async (req, res) => {
  const depositorName = text(req.body?.depositorName)
  if (!depositorName || depositorName.length > 30) {
    return fail(res, 422, 'VALIDATION_ERROR', '입금자명을 30자 안으로 적어 주세요.')
  }

  const error = await withPotLock(req.pot.id, async (client, pot) => {
    const member = await findMember(pot.id, req.user.id, client)
    if (!member) return ['HOLD_EXPIRED', '맡아 둔 자리가 없어요. 이미 돈을 보냈다면 총대에게 문의해 주세요.']
    if (member.status !== 'holding' || isOver(pot)) return ['WRONG_STATUS', '지금은 입금 완료를 누를 수 없어요.']

    await client.query(
      `UPDATE pot_members
       SET status = 'paid', depositor_name = $1, held_until = NULL
       WHERE id = $2`,
      [depositorName, member.id],
    )
    return null
  })
  if (error) return fail(res, 409, ...error)

  res.json({ membership: await findMember(req.pot.id, req.user.id) })
})

// 참여 취소
router.delete('/:id/leave', requireAuth, loadPot, async (req, res) => {
  if (req.isOwner) return fail(res, 403, 'FORBIDDEN', '총대는 팟에서 나갈 수 없어요.')

  const error = await withPotLock(req.pot.id, async (client, pot) => {
    const member = await findMember(pot.id, req.user.id, client)
    if (!member || ['rejected', 'left'].includes(member.status)) {
      return ['NOT_JOINED', '참여하지 않은 팟이에요.']
    }
    if (['paid', 'confirmed'].includes(member.status) && !isOpen(pot)) {
      return ['CLOSED', '모집이 끝나서 나갈 수 없어요.']
    }

    // 입금한 사람은 환불이 끝날 때까지 기록을 남기기
    if (isBuy(pot) && member.status !== 'holding') {
      await addRefund(client, pot, member)
      await client.query(`UPDATE pot_members SET status = 'left' WHERE id = $1`, [member.id])
      return null
    }
    await client.query('DELETE FROM pot_members WHERE id = $1', [member.id])
    return null
  })
  if (error) return fail(res, 409, ...error)

  res.json({ ok: true })
})

// 총대가 입금을 확인하거나 신청을 허락하기
router.post('/:id/members/:memberId/confirm', requireAuth, loadPot, async (req, res) => {
  if (!req.isOwner) return fail(res, 403, 'FORBIDDEN', '총대만 할 수 있어요.')

  const memberId = Number(req.params.memberId)
  const error = await withPotLock(req.pot.id, async (client, pot) => {
    const member = (await findMembers(pot.id, client)).find((m) => m.id === memberId)
    if (!member) return ['NOT_JOINED', '참여자를 찾을 수 없어요.']
    if (!['paid', 'requested'].includes(member.status) || isOver(pot)) {
      return ['WRONG_STATUS', '지금은 확인할 수 없어요.']
    }
    if (member.status === 'requested') {
      if (!['recruiting', 'waiting'].includes(pot.status)) return ['CLOSED', '모집이 끝난 팟이에요.']
      if (!hasRoom(pot, 0)) return ['POT_FULL', '남은 자리가 없어요.']
    }

    await client.query(`UPDATE pot_members SET status = 'confirmed' WHERE id = $1`, [member.id])
    return null
  })
  if (error) return fail(res, 409, ...error)

  res.json({ members: await findMembers(req.pot.id) })
})

// 총대가 신청을 거절하거나, 입금이 안 됐다고 알리기
router.post('/:id/members/:memberId/reject', requireAuth, loadPot, async (req, res) => {
  if (!req.isOwner) return fail(res, 403, 'FORBIDDEN', '총대만 할 수 있어요.')

  const memberId = Number(req.params.memberId)
  const error = await withPotLock(req.pot.id, async (client, pot) => {
    const member = (await findMembers(pot.id, client)).find((m) => m.id === memberId)
    if (!member) return ['NOT_JOINED', '참여자를 찾을 수 없어요.']
    if (!['paid', 'requested'].includes(member.status) || isOver(pot)) {
      return ['WRONG_STATUS', '지금은 거절할 수 없어요.']
    }

    // 입금이 안 됐으면 입금 전으로 되돌리기. 적었던 입금자명은 다시 확인할 수 있게 남기기
    if (member.status === 'paid') {
      await client.query(
        `UPDATE pot_members
         SET status = 'holding', held_until = clock_timestamp() + make_interval(hours => $1)
         WHERE id = $2`,
        [RETRY_HOURS, member.id],
      )
      return null
    }

    await client.query(`UPDATE pot_members SET status = 'rejected' WHERE id = $1`, [member.id])
    return null
  })
  if (error) return fail(res, 409, ...error)

  res.json({ members: await findMembers(req.pot.id) })
})

export default router