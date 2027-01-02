import { Router } from 'express'
import { findMember } from '../members.js'
import { loadPot } from '../middleware/loadPot.js'
import { requireAuth } from '../middleware/requireAuth.js'
import { text } from '../potInput.js'
import { withPotLock } from '../potLock.js'
import { isBuy } from '../potRules.js'
import { findPot, findPotSecrets } from '../pots.js'
import { fail } from '../utils.js'

const router = Router()

const COURIERS = ['CJ대한통운', '한진택배', '롯데택배', '우체국택배', '로젠택배', '기타']
const PROBLEMS = ['not_received', 'missing', 'damaged']
const RECEIVE_HOURS = 48

// 송장 입력하기. 배송 중에 다시 보내면 고치기
router.post('/:id/shipping', requireAuth, loadPot, async (req, res) => {
  if (!req.isOwner) return fail(res, 403, 'FORBIDDEN', '총대만 할 수 있어요.')

  const courier = req.body?.courier
  if (!COURIERS.includes(courier)) return fail(res, 422, 'VALIDATION_ERROR', '택배사를 골라 주세요.')

  const trackingNo = text(req.body?.trackingNo).replace(/[\s-]/g, '')
  const format = courier === '기타' ? /^[A-Za-z0-9]{5,40}$/ : /^[0-9]{9,14}$/
  if (!format.test(trackingNo)) return fail(res, 422, 'VALIDATION_ERROR', '송장번호를 다시 확인해 주세요.')

  const error = await withPotLock(req.pot.id, async (client, pot) => {
    if (!isBuy(pot) || !['ordering', 'shipping'].includes(pot.status)) {
      return ['WRONG_STATUS', '지금은 송장을 적을 수 없어요.']
    }
    if (pot.splitUntil) return ['SPLIT_WAITING', '배송비 나누기 대답을 기다리고 있어요.']
    await client.query(
      `UPDATE pots SET status = 'shipping', courier = $1, tracking_no = $2 WHERE id = $3`,
      [courier, trackingNo, pot.id],
    )
    return null
  })
  if (error) return fail(res, 409, ...error)

  const { courier: savedCourier, trackingNo: savedNo } = await findPotSecrets(req.pot.id)
  res.json({ pot: { ...await findPot(req.pot.id), courier: savedCourier, trackingNo: savedNo } })
})

// 다음 단계로 넘기기. 공동구매는 송장 없이 배송으로, 나머지는 완료로
router.post('/:id/advance', requireAuth, loadPot, async (req, res) => {
  if (!req.isOwner) return fail(res, 403, 'FORBIDDEN', '총대만 할 수 있어요.')

  const to = req.body?.to
  if (!['shipping', 'done'].includes(to)) {
    return fail(res, 422, 'VALIDATION_ERROR', '넘어갈 단계를 확인해 주세요.')
  }

  const error = await withPotLock(req.pot.id, async (client, pot) => {
    const from = to === 'shipping' ? 'ordering' : 'ongoing'
    if (pot.status !== from) return ['WRONG_STATUS', '지금은 이 단계로 넘어갈 수 없어요.']
    if (pot.splitUntil) return ['SPLIT_WAITING', '배송비 나누기 대답을 기다리고 있어요.']

    await client.query('UPDATE pots SET status = $1 WHERE id = $2', [to, pot.id])
    return null
  })
  if (error) return fail(res, 409, ...error)

  res.json({ pot: await findPot(req.pot.id) })
})

// 총대가 물건을 모두 나눠 줬다고 알리기
router.post('/:id/handout', requireAuth, loadPot, async (req, res) => {
  if (!req.isOwner) return fail(res, 403, 'FORBIDDEN', '총대만 할 수 있어요.')

  const error = await withPotLock(req.pot.id, async (client, pot) => {
    if (pot.status !== 'shipping') return ['WRONG_STATUS', '배송 중인 팟만 나눔 완료를 누를 수 있어요.']
    if (pot.receiveUntil) return ['WRONG_STATUS', '이미 나눔 완료를 눌렀어요.']

    await client.query(
      `UPDATE pots SET receive_until = clock_timestamp() + make_interval(hours => $1) WHERE id = $2`,
      [RECEIVE_HOURS, pot.id],
    )
    return null
  })
  if (error) return fail(res, 409, ...error)

  res.json({ pot: await findPot(req.pot.id) })
})

// 팟원이 받았는지 답하기
router.post('/:id/members/me/receipt', requireAuth, loadPot, async (req, res) => {
  if (req.isOwner) return fail(res, 403, 'FORBIDDEN', '총대는 답하지 않아도 돼요.')

  const received = req.body?.received
  const problem = received === false ? req.body?.problem : null
  if (typeof received !== 'boolean') {
    return fail(res, 422, 'VALIDATION_ERROR', '받았는지 골라 주세요.')
  }
  if (received === false && !PROBLEMS.includes(problem)) {
    return fail(res, 422, 'VALIDATION_ERROR', '어떤 문제인지 골라 주세요.')
  }

  const error = await withPotLock(req.pot.id, async (client, pot) => {
    const member = await findMember(pot.id, req.user.id, client)
    if (member?.status !== 'confirmed') return ['NOT_JOINED', '참여하지 않은 팟이에요.']
    if (pot.status !== 'shipping') return ['WRONG_STATUS', '지금은 답할 수 없어요.']
    if (member.receipt === 'received') return ['WRONG_STATUS', '이미 받았다고 답했어요.']
    if (!received && !pot.receiveUntil) {
      return ['WRONG_STATUS', '총대가 나눔 완료를 누른 뒤에 문제를 알릴 수 있어요.']
    }

    await client.query(
      'UPDATE pot_members SET receipt = $1, receipt_problem = $2 WHERE id = $3',
      [received ? 'received' : 'problem', problem, member.id],
    )
    return null
  })
  if (error) return fail(res, 409, ...error)

  res.json({
    pot: await findPot(req.pot.id),
    membership: await findMember(req.pot.id, req.user.id),
  })
})

export default router