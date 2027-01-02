import { pool } from './db.js'

// 대화 꺼내기. after를 주면 그 글보다 나중에 쓴 글만 꺼내기
export async function findComments(potId, visibility, after = 0, db = pool) {
  const { rows } = await db.query(
    `SELECT c.id, c.parent_id AS "parentId", c.user_id AS "userId", u.nickname,
            c.user_id = p.owner_id AS "isOwner", c.body, c.created_at AS "createdAt"
     FROM comments c
     JOIN users u ON u.id = c.user_id
     JOIN pots p ON p.id = c.pot_id
     WHERE c.pot_id = $1 AND c.visibility = $2 AND c.id > $3
     ORDER BY c.id`,
    [potId, visibility, after],
  )
  return rows
}