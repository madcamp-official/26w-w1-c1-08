import { pool } from './db.js'

const COLUMNS = `
  m.id, m.user_id AS "userId", u.nickname, m.quantity, m.status,
  m.held_until AS "heldUntil", m.depositor_name AS "depositorName",
  m.receipt, m.receipt_problem AS "receiptProblem",
  m.created_at AS "createdAt"`

// 맡아 둔 5분이 지난 자리는 없는 것으로 보기
export const NOT_EXPIRED = `NOT (m.status = 'holding' AND m.held_until <= clock_timestamp())`

export async function findMember(potId, userId, db = pool) {
  const { rows } = await db.query(
    `SELECT ${COLUMNS}
     FROM pot_members m
     JOIN users u ON u.id = m.user_id
     WHERE m.pot_id = $1 AND m.user_id = $2 AND ${NOT_EXPIRED}`,
    [potId, userId],
  )
  return rows[0] ?? null
}

export async function findMembers(potId, db = pool) {
  const { rows } = await db.query(
    `SELECT ${COLUMNS}
     FROM pot_members m
     JOIN users u ON u.id = m.user_id
     WHERE m.pot_id = $1 AND m.status NOT IN ('rejected', 'left') AND ${NOT_EXPIRED}
     ORDER BY m.id`,
    [potId],
  )
  return rows
}