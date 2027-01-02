import { Router } from 'express'
import { cutItems, findOrder } from '../daiso.js'
import { loadPot } from '../middleware/loadPot.js'
import { requireAuth } from '../middleware/requireAuth.js'
import { text } from '../potInput.js'
import { withPotLock } from '../potLock.js'
import { findPot } from '../pots.js'
import { fail } from '../utils.js'

const REOPEN_TIME = 24 * 60 * 60 * 1000 // 다시 모집할 때 적어도 24시간은 기다리기

const router = Router()

// 모두의 상품을 합친 주문 목록
router.get('/:id/order', requireAuth, loadPot, async (req, res) => {
  if (!req.isOwner) return fail(res, 403, 'FORBIDDEN', '총대만 볼 수 있어요.')
  res.json({ items: await findOrder(req.pot.id) })
})

// 총대가 장바구니에 담았다고 표시하거나 되돌리기
router.put('/:id/order/cart', requireAuth, loadPot, async (req, res) => {
  if (!req.isOwner) return fail(res, 403, 'FORBIDDEN', '총대만 할 수 있어요.')
  const key = text(req.body?.key)
  const inCart = req.body?.inCart
  if (!key || typeof inCart !== 'boolean') {
    return fail(res, 422, 'VALIDATION_ERROR', '상품과 담았는지를 골라 주세요.')
  }

  const error = await withPotLock(req.pot.id, async (client, pot) => {
    if (pot.status !== 'ordering') return ['WRONG_STATUS', '주문하는 중에만 표시할 수 있어요.']
    if (pot.splitUntil) return ['SPLIT_WAITING', '배송비 나누기 대답을 기다리고 있어요.']

    const { rowCount } = await client.query(
      `UPDATE daiso_items i SET in_cart = $1
       FROM pot_members m
       WHERE m.id = i.member_id AND m.pot_id = $2 AND m.status = 'confirmed' AND i.item_key = $3`,
      [inCart, pot.id, key],
    )
    return rowCount === 0 ? ['NO_ITEM', '주문 목록에 없는 상품이에요.'] : null
  })
  if (error) return fail(res, 409, ...error)

  res.json({ items: await findOrder(req.pot.id) })
})

// 품절된 상품을 빼고 다시 모집하기
router.post('/:id/sold-out', requireAuth, loadPot, async (req, res) => {
  if (!req.isOwner) return fail(res, 403, 'FORBIDDEN', '총대만 할 수 있어요.')

  // left는 아직 살 수 있는 개수. 안 보내면 0개로 보기
  const list = Array.isArray(req.body?.items) ? req.body.items : []
  const soldOut = list.map((item) => ({ key: text(item?.key), left: item?.left ?? 0 }))
  if (soldOut.length === 0 || soldOut.some((item) => !item.key)) {
    return fail(res, 422, 'VALIDATION_ERROR', '품절된 상품을 골라 주세요.')
  }
  if (soldOut.some(({ left }) => !Number.isInteger(left) || left < 0)) {
    return fail(res, 422, 'VALIDATION_ERROR', '남은 수량은 0개 이상으로 적어 주세요.')
  }
  if (new Set(soldOut.map((item) => item.key)).size !== soldOut.length) {
    return fail(res, 422, 'VALIDATION_ERROR', '같은 상품은 한 번만 골라 주세요.')
  }

  const error = await withPotLock(req.pot.id, async (client, pot) => {
    if (pot.category !== 'daiso' || !['recruiting', 'waiting', 'ordering'].includes(pot.status)) {
      return ['WRONG_STATUS', '지금은 품절 상품을 뺄 수 없어요.']
    }
    if (pot.splitUntil) return ['SPLIT_WAITING', '배송비 나누기 대답을 기다리고 있어요.']
    if (pot.waitingCount > 0) return ['UNCONFIRMED', '아직 입금을 확인하지 않은 사람이 있어요.']

    const order = await findOrder(pot.id, client)
    for (const { key, left } of soldOut) {
      const row = order.find((item) => item.key === key)
      if (!row) return ['NO_ITEM', '주문 목록에 없는 상품이에요.']
      if (left >= row.quantity) return ['NOT_SOLD_OUT', `‘${row.name}’은(는) 주문할 만큼 남아 있어요.`]
    }

    // 1) 못 사는 만큼 빼고 환불 목록에 넣기
    await cutItems(client, pot, soldOut)

    // 2) 배송비와 '담았어요' 표시는 처음부터 다시 정하기
    await client.query(
      `UPDATE pot_members SET split_consent = NULL, shipping_share = 0, shipping_status = NULL
       WHERE pot_id = $1`,
      [pot.id],
    )
    await client.query(
      `UPDATE daiso_items SET in_cart = false
       WHERE member_id IN (SELECT id FROM pot_members WHERE pot_id = $1)`,
      [pot.id],
    )

    // 3) 적어도 24시간 더 모집하기. 늘어난 만큼 모집 기간에 더하기
    const now = Date.now()
    const deadline = Math.max(pot.deadline.getTime(), now + REOPEN_TIME)
    const added = Math.round((deadline - Math.max(pot.deadline.getTime(), now)) / 60000)
    await client.query(
      `UPDATE pots
       SET status = 'recruiting', reopened = true, decide_until = NULL,
           deadline = $1, recruit_minutes = recruit_minutes + $2
       WHERE id = $3`,
      [new Date(deadline), added, pot.id],
    )
    return null
  })
  if (error) return fail(res, 409, ...error)

  res.json({ pot: await findPot(req.pot.id) })
})

export default router
