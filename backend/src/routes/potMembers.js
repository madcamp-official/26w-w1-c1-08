import { Router } from 'express'
import { findMember, findMembers } from '../members.js'
import { loadPot } from '../middleware/loadPot.js'
import { requireAuth } from '../middleware/requireAuth.js'
import { text } from '../potInput.js'
import { withPotLock } from '../potLock.js'
import { fail } from '../utils.js'

const router = Router()

const isBuy = (pot) => ['single', 'daiso'].includes(pot.category)
const isOpen = (pot) => pot.status === 'recruiting' && pot.deadline > new Date()
const isOver = (pot) => ['done', 'canceled'].includes(pot.status)

// 이만큼 더 들어올 자리가 있는지
function hasRoom(pot, quantity) {
  if (pot.category === 'single') {
    return pot.joinedQty + pot.waitingQty + quantity <= pot.totalQty
  }
  return pot.maxMembers === null || pot.memberCount + pot.waitingCount < pot.maxMembers
}

// 참여하기
router.post('/:id/join', requireAuth, loadPot, async (req, res) => {
  const quantity = req.pot.category === 'single' ? req.body?.quantity : 0
  if (req.pot.category === 'single') {
    const max = req.pot.maxPerPerson ?? req.pot.totalQty
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > max) {
      return fail(res, 422, 'VALIDATION_ERROR', `수량은 1~${max}개로 적어 주세요.`)
    }
  }

  const error = await withPotLock(req.pot.id, async (client, pot) => {
    const member = await findMember(pot.id, req.user.id, client)
    if (member && member.status !== 'rejected') return ['ALREADY_JOINED', '이미 참여한 팟이에요.']
    if (!isOpen(pot)) return ['CLOSED', '모집이 끝난 팟이에요.']
    if (!hasRoom(pot, quantity)) return ['POT_FULL', '남은 자리가 없어요.']

    // 공동구매는 5분 동안 자리를 맡고, 나머지는 총대의 허락을 기다리기
    // 예전에 참여했던 줄이 남아 있으면 그 줄을 새 참여로 고치기
    await client.query(
      `INSERT INTO pot_members (pot_id, user_id, quantity, status, held_until)
       VALUES ($1, $2, $3, $4,
               CASE WHEN $5::boolean THEN clock_timestamp() + interval '5 minutes' END)
       ON CONFLICT (pot_id, user_id) DO UPDATE
       SET quantity = EXCLUDED.quantity, status = EXCLUDED.status,
           held_until = EXCLUDED.held_until, created_at = now()`,
      [pot.id, req.user.id, quantity, isBuy(pot) ? 'holding' : 'requested', isBuy(pot)],
    )
    return null
  })
  if (error) return fail(res, 409, ...error)

  res.status(201).json({ membership: await findMember(req.pot.id, req.user.id) })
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
    if (isBuy(pot) && member.status !== 'holding') {
      return ['ALREADY_PAID', '입금한 뒤에는 총대에게 문의해 주세요.']
    }
    if (member.status === 'confirmed' && !isOpen(pot)) {
      return ['CLOSED', '모집이 끝나서 나갈 수 없어요.']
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

// 총대가 신청을 거절하기
router.post('/:id/members/:memberId/reject', requireAuth, loadPot, async (req, res) => {
  if (!req.isOwner) return fail(res, 403, 'FORBIDDEN', '총대만 할 수 있어요.')

  const memberId = Number(req.params.memberId)
  const error = await withPotLock(req.pot.id, async (client, pot) => {
    const member = (await findMembers(pot.id, client)).find((m) => m.id === memberId)
    if (!member) return ['NOT_JOINED', '참여자를 찾을 수 없어요.']
    if (member.status !== 'requested') return ['WRONG_STATUS', '신청 중인 사람만 거절할 수 있어요.']

    await client.query(`UPDATE pot_members SET status = 'rejected' WHERE id = $1`, [member.id])
    return null
  })
  if (error) return fail(res, 409, ...error)

  res.json({ members: await findMembers(req.pot.id) })
})

export default router