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
  const { rows } = await pool.query(`
    SELECT d.id, d.name, z.id AS "zoneId", z.name AS "zoneName",
           s.id AS "schoolId", s.name AS "schoolName"
    FROM dorms d
    JOIN zones z ON z.id = d.zone_id
    JOIN schools s ON s.id = z.school_id
    ORDER BY d.id
  `)
  res.json({ dorms: rows })
})


//  공통 에러처리
app.use((req, res) => {
  res.status(404).json({ error: { code: 'NOT_FOUND', message: '없는 주소예요.' } })
})

app.use((err, req, res, next) => {
  console.error(err)
  res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: '서버에 문제가 생겼어요.' } })
})

app.listen(3000, () => {
  console.log('서버 실행 중: http://localhost:3000')
})

export default app