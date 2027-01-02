import { pool } from './db.js'
import { refundAmount } from './potRules.js'

// 한 팟의 환불 목록
export async function findRefunds(potId, db = pool) {
  const { rows } = await db.query(
    `SELECT r.id, r.amount, r.status, r.deposit_confirmed AS "depositConfirmed",
            r.sent_at AS "sentAt", r.received_at AS "receivedAt",
            m.user_id AS "userId", u.nickname, m.depositor_name AS "depositorName",
            m.refund_bank_id AS "bankId", COALESCE(b.name, m.refund_bank_name) AS "bankName",
            m.refund_number AS "number", m.refund_holder AS "holder"
     FROM refunds r
     JOIN pot_members m ON m.id = r.member_id
     JOIN users u ON u.id = m.user_id
     LEFT JOIN banks b ON b.id = m.refund_bank_id
     WHERE r.pot_id = $1
     ORDER BY r.id`,
    [potId],
  )
  return rows.map(({ bankId, bankName, number, holder, ...refund }) => ({
    ...refund,
    account: number ? { bankId, bankName, number, holder } : null,
  }))
}

// 입금한 사람을 환불 목록에 넣기. 금액을 안 정하면 낸 돈 모두 돌려주기
export async function addRefund(client, pot, member, amount = refundAmount(pot, member)) {
  if (amount === 0) return
  await client.query(
    `INSERT INTO refunds (pot_id, member_id, amount, deposit_confirmed)
     VALUES ($1, $2, $3, $4)`,
    [pot.id, member.id, amount, member.status === 'confirmed' && member.shippingStatus !== 'paid'],
  )
}

// 아직 끝나지 않은 환불이 있는지. userId를 주면 그 사람 것만 보기
export async function hasOpenRefund(potId, db = pool, userId = null) {
  const refunds = await findRefunds(potId, db)
  return refunds.some((r) => r.status !== 'received' && (userId === null || r.userId === userId))
}