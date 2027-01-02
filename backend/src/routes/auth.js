import { Router } from 'express'
import { pool } from '../db.js'
import { createSupabase } from '../supabase.js'
import { requireAuth } from '../middleware/requireAuth.js'
import { clearLoginCookies, fail, isFloor, setLoginCookies } from '../utils.js'

const router = Router()

//  api/auth/send-code

router.post('/send-code', async (req, res) => {
  const email = String(req.body?.email ?? '').trim().toLowerCase()
  const [name, domain] = email.split('@')

  const { rows } = await pool.query('SELECT id FROM schools WHERE email_domain = $1', [domain])
  if (!name || rows.length === 0) {
    return res.status(422).json({
      error: { code: 'VALIDATION_ERROR', message: '허용된 학교 메일을 입력해 주세요.' },
    })
  }

  const { error } = await createSupabase().auth.signInWithOtp({ email })
  if (error?.status === 429) {
    return res.status(429).json({
      error: { code: 'TOO_MANY_REQUESTS', message: '잠시 뒤 다시 시도해 주세요.' },
    })
  }
  if (error) throw error

  res.json({ ok: true })
})


//  api/auth/verify-code

router.post('/verify-code', async (req, res) => {
  const email = String(req.body?.email ?? '').trim().toLowerCase()
  const code = String(req.body?.code ?? '').trim()

  const { data, error } = await createSupabase().auth.verifyOtp({
    email,
    token: code,
    type: 'email',
  })
  if (error?.status === 429) {
    return res.status(429).json({
      error: { code: 'TOO_MANY_REQUESTS', message: '잠시 뒤 다시 시도해 주세요.' },
    })
  }
  if (error?.status >= 400 && error.status < 500) {
    return res.status(422).json({
      error: { code: 'CODE_INVALID', message: '인증번호가 틀렸거나 만료됐어요.' },
    })
  }
  if (error) throw error

  setLoginCookies(res, data.session)
  res.json({ verified: true })
})

//  api/auth/signup

router.post('/signup', async (req, res) => {
  // 1) 쿠키로 본인 확인
  const { access_token, refresh_token } = req.cookies
  if (!access_token && !refresh_token) {
    return fail(res, 403, 'FORBIDDEN', '학교 메일 인증을 먼저 해주세요.')
  }

  const supabase = createSupabase()
  const { data, error: sessionError } = access_token
    ? await supabase.auth.setSession({ access_token, refresh_token })
    : await supabase.auth.refreshSession({ refresh_token })
  if (sessionError) {
    return fail(res, 403, 'FORBIDDEN', '학교 메일 인증을 다시 해주세요.')
  }
  setLoginCookies(res, data.session)
  const { id, email } = data.user

  // 2) 이미 가입했는지 확인
  const joined = await pool.query('SELECT id FROM users WHERE id = $1', [id])
  if (joined.rows.length > 0) {
    return fail(res, 409, 'CONFLICT', '이미 가입한 메일이에요.')
  }

  // 3) 입력값 검사
  const password = String(req.body?.password ?? '')
  const nickname = String(req.body?.nickname ?? '').trim()
  const dormId = Number(req.body?.dormId)
  const floor = req.body?.floor

  if (password.length < 8 || password.length > 72) {
    return fail(res, 422, 'VALIDATION_ERROR', '비밀번호는 8~72자로 적어 주세요.')
  }
  if (!nickname || nickname.length > 30) {
    return fail(res, 422, 'VALIDATION_ERROR', '닉네임은 1~30자로 적어 주세요.')
  }

  const domain = email.split('@')[1]
  const dorm = Number.isInteger(dormId)
    ? await pool.query(
        `SELECT d.id
         FROM dorms d
         JOIN zones z ON z.id = d.zone_id
         JOIN schools s ON s.id = z.school_id
         WHERE d.id = $1 AND s.email_domain = $2`,
        [dormId, domain],
      )
    : { rows: [] }
  if (dorm.rows.length === 0) {
    return fail(res, 422, 'VALIDATION_ERROR', '우리 학교 기숙사를 골라 주세요.')
  }

  if (!isFloor(floor)) {
    return fail(res, 422, 'VALIDATION_ERROR', '층은 1~30 사이의 숫자로 적어 주세요.')
  }

  // 4) 비밀번호는 Supabase에 저장
  const { error: passwordError } = await supabase.auth.updateUser({ password })
  if (passwordError?.code === 'weak_password') {
    return fail(res, 422, 'VALIDATION_ERROR', '더 안전한 비밀번호를 적어 주세요.')
  }
  if (passwordError && passwordError.code !== 'same_password') throw passwordError

  // 5) 닉네임과 기숙사는 우리 테이블에 저장
  try {
    const { rows } = await pool.query(
      `INSERT INTO users (id, email, nickname, dorm_id, floor)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, email, nickname, dorm_id AS "dormId", floor`,
      [id, email, nickname, dormId, floor],
    )
    res.status(201).json({ user: rows[0] })
  } catch (err) {
    if (err.code !== '23505') throw err
    const message = err.constraint === 'users_nickname_key'
      ? '이미 쓰고 있는 닉네임이에요.'
      : '이미 가입한 메일이에요.'
    return fail(res, 409, 'CONFLICT', message)
  }
})


//  api/auth/login
router.post('/login', async (req, res) => {
  const email = String(req.body?.email ?? '').trim().toLowerCase()
  const password = String(req.body?.password ?? '')
  const { data, error } = await createSupabase().auth.signInWithPassword({ email, password })
  
  if (error?.status === 429) {
    return fail(res, 429, 'TOO_MANY_REQUESTS', '잠시 뒤 다시 시도해 주세요.')
  }
  if (error?.status >= 400 && error.status < 500) {
    return fail(res, 401, 'UNAUTHORIZED', '메일이나 비밀번호가 틀렸어요.')
  }
  if (error) throw error

  const { rows } = await pool.query(
    'SELECT id, email, nickname, dorm_id AS "dormId", floor FROM users WHERE id = $1',
    [data.user.id],
  )
  
  if (rows.length === 0) {
    return fail(res, 403, 'FORBIDDEN', '가입을 먼저 마쳐 주세요.')
  }
  setLoginCookies(res, data.session)
  res.json({ user: rows[0] })
})


//  api/auth/logout

router.post('/logout', requireAuth, async (req, res) => {
  clearLoginCookies(res)
  const { error } = await req.supabase.auth.signOut({ scope: 'local' })
  if (error) throw error
  res.json({ ok: true })
})




export default router