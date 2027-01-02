import cookieParser from 'cookie-parser'
import authRouter from './routes/auth.js'
import express from 'express'
import { findBanks } from './accounts.js'
import { pool } from './db.js'
import meRouter from './routes/me.js'
import potsRouter from './routes/pots.js'
import usersRouter from './routes/users.js'
import potMembersRouter from './routes/potMembers.js'
import potHostRouter from './routes/potHost.js'
import potRefundsRouter from './routes/potRefunds.js'
import potShippingRouter from './routes/potShipping.js'
import potCommentsRouter from './routes/potComments.js'
import potSplitRouter from './routes/potSplit.js'
import potOrderRouter from './routes/potOrder.js'
import productsRouter from './routes/products.js'
import { requireAuth } from './middleware/requireAuth.js'

const app = express()        // 서버 앱 만들기
app.use(cookieParser())

//    /api/products
//    캡처 사진은 1MB가 넘어서 아래의 1MB 제한보다 먼저 둠. 4.5MB는 Vercel이 한 번에 받는 최대 크기
app.use('/api/products', requireAuth, express.json({ limit: '4.5mb' }), productsRouter)

app.use(express.json({ limit: '1mb' }))      // 요청에 담긴 JSON을 읽을 수 있게 하기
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
    ORDER BY s.id, z.id, d.name
  `)
  res.json({ dorms: rows })
})


//      /api/banks
app.get('/api/banks', async (req, res) => {
  res.json({ banks: await findBanks() })
})

//    /api/auth
app.use('/api/auth', authRouter)

//    /api/me
app.use('/api/me', meRouter)

//    /api/users
app.use('/api/users', usersRouter)

//    /api/pots
app.use('/api/pots', potsRouter)
app.use('/api/pots', potMembersRouter)
app.use('/api/pots', potHostRouter)
app.use('/api/pots', potRefundsRouter)
app.use('/api/pots', potShippingRouter)
app.use('/api/pots', potCommentsRouter)
app.use('/api/pots', potSplitRouter)
app.use('/api/pots', potOrderRouter)

//  공통 에러처리
app.use((req, res) => {
  res.status(404).json({ error: { code: 'NOT_FOUND', message: '없는 주소예요.' } })
})

app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: { code: 'INVALID_JSON', message: '요청 형식이 올바르지 않아요.' } })
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: { code: 'TOO_LARGE', message: '보낸 내용이 너무 커요.' } })
  }
  console.error(err)
  res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: '서버에 문제가 생겼어요.' } })
})

app.listen(3000, () => {
  console.log('서버 실행 중: http://localhost:3000')
})

export default app