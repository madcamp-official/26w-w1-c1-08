import { pool } from '../db.js'
import { createSupabase } from '../supabase.js'
import { fail, setLoginCookies } from '../utils.js'

export async function requireAuth(req, res, next) {
  // 1) 쿠키가 있는지
  const { access_token, refresh_token } = req.cookies
  if (!access_token && !refresh_token) {
    return fail(res, 401, 'UNAUTHORIZED', '로그인이 필요해요.')
  }

  // 2) 진짜 토큰인지
  const supabase = createSupabase()
  const { data, error } = access_token
    ? await supabase.auth.setSession({ access_token, refresh_token })
    : await supabase.auth.refreshSession({ refresh_token })
  if (error?.status >= 400 && error.status < 500) {
    return fail(res, 401, 'UNAUTHORIZED', '다시 로그인해 주세요.')
  }
  if (error) throw error

  // 3) 토큰이 새로 나왔으면 쿠키도 바꾸기
  if (data.session.access_token !== access_token) {
    setLoginCookies(res, data.session)
  }

  // 4) 회원 정보 찾기
  const { rows } = await pool.query(
    `SELECT u.id, u.email, u.nickname,
            d.id AS "dormId", d.name AS "dormName",
            z.id AS "zoneId", z.name AS "zoneName",
            s.id AS "schoolId", s.name AS "schoolName"
     FROM users u
     JOIN dorms d ON d.id = u.dorm_id
     JOIN zones z ON z.id = d.zone_id
     JOIN schools s ON s.id = z.school_id
     WHERE u.id = $1`,
    [data.user.id],
  )
  if (rows.length === 0) {
    return fail(res, 403, 'FORBIDDEN', '가입을 먼저 마쳐 주세요.')
  }

  // 5) 다음 함수로 넘기기
  req.user = rows[0]
  req.supabase = supabase
  next()
}