import express from 'express'
import { pool } from './db.js'

const app = express()        // 서버 앱 만들기
app.use(express.json())      // 요청에 담긴 JSON을 읽을 수 있게 하기

app.get('/api/health', (req, res) => {
  res.json({ ok: true })
})


//  /api

//      /api/dorms
app.get('/api/dorms', async (req, res) => {
  const zones = await pool.query('SELECT id, name FROM zones ORDER BY id')
  const dorms = await pool.query('SELECT id, zone_id, name FROM dorms ORDER BY id')

  const result = zones.rows.map((zone) => ({
    id: zone.id,
    name: zone.name,
    dorms: dorms.rows
      .filter((dorm) => dorm.zone_id === zone.id)
      .map((dorm) => ({ id: dorm.id, name: dorm.name })),
  }))

  res.json(result)
})


app.listen(3000, () => {
  console.log('서버 실행 중: http://localhost:3000')
})

export default app