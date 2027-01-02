import { pool } from './db.js'
import { settlePot } from './potStatus.js'

// 한 팟을 바꾸는 일을 한 번에 하나씩만 하기
export async function withPotLock(potId, work) {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    await client.query('SELECT id FROM pots WHERE id = $1 FOR UPDATE', [potId])
    const pot = await settlePot(client, potId)   // 시간이 지난 것 먼저 반영하기
    const result = await work(client, pot)
    await settlePot(client, potId)               // 방금 자리가 다 찼는지 확인하기
    await client.query('COMMIT')
    return result
  } catch (err) {
    await client.query('ROLLBACK')
    throw err
  } finally {
    client.release()
  }
}

// 시간이 지난 팟을 모두 찾아서 상태를 바꾸기
export async function settleDuePots() {
  const { rows } = await pool.query(
    `SELECT id FROM pots p
     WHERE (status = 'recruiting' AND deadline <= now())
        OR (status = 'waiting' AND decide_until <= now())
        OR (status = 'ordering' AND split_until <= now())
        OR (status = 'shipping' AND receive_until <= now() AND EXISTS (
              SELECT 1 FROM pot_members m
              WHERE m.pot_id = p.id AND m.user_id <> p.owner_id
                AND m.status = 'confirmed' AND m.receipt IS NULL))`,
  )
  for (const { id } of rows) await withPotLock(id, () => null)
}