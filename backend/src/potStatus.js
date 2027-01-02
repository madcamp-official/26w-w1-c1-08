import { findMembers } from './members.js'
import { decideUntil, extendHours, isBuy, isFull } from './potRules.js'
import { findPot } from './pots.js'
import { addRefund, hasOpenRefund } from './refunds.js'

// 팟 취소하기. 돌려줄 돈이 있으면 환불하는 중으로 두기
export async function cancelPot(client, pot, reason) {
  if (isBuy(pot)) {
    const members = await findMembers(pot.id, client)
    const paid = members.filter(
      (m) => m.userId !== pot.ownerId && ['paid', 'confirmed'].includes(m.status),
    )
    for (const member of paid) await addRefund(client, pot, member)
  }
  const hasRefund = await hasOpenRefund(pot.id, client)
  await client.query(
    'UPDATE pots SET status = $1, cancel_reason = $2, decide_until = NULL WHERE id = $3',
    [hasRefund ? 'refunding' : 'canceled', reason, pot.id],
  )
}

// 시간이 지났거나 자리가 다 찼으면 팟 상태를 바꾸기
export async function settlePot(client, potId) {
  let pot = await findPot(potId, client)

  if (pot.status === 'recruiting') {
    const now = new Date()
    const isLate = pot.deadline <= now

    if (isLate && extendHours(pot) === 0) {
      const members = await findMembers(pot.id, client)
      if (members.length === 1) {
        await cancelPot(client, pot, 'deadline')
        return findPot(potId, client)
      }
    }
    if (isLate || isFull(pot)) {
      await client.query(
        `UPDATE pots SET status = 'waiting', decide_until = $1 WHERE id = $2`,
        [decideUntil(pot, isLate ? pot.deadline : now), pot.id],
      )
      pot = await findPot(potId, client)
    }
  }

  if (pot.status === 'waiting' && pot.decideUntil <= new Date()) {
    await cancelPot(client, pot, 'no_answer')
    pot = await findPot(potId, client)
  }
  return pot
}