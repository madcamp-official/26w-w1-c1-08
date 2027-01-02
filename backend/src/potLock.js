import { pool } from './db.js'
import { findPot } from './pots.js'

// 한 팟의 참여자를 바꾸는 일을 한 번에 하나씩만 하기
export async function withPotLock(potId, work) {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    await client.query('SELECT id FROM pots WHERE id = $1 FOR UPDATE', [potId])
    const result = await work(client, await findPot(potId, client))
    await client.query('COMMIT')
    return result
  } catch (err) {
    await client.query('ROLLBACK')
    throw err
  } finally {
    client.release()
  }
}