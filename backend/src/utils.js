export const fail = (res, status, code, message) =>
  res.status(status).json({ error: { code, message } })

const cookieOptions = {
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
  path: '/',
}

export function setLoginCookies(res, session) {
  res.cookie('access_token', session.access_token, {
    ...cookieOptions,
    maxAge: session.expires_in * 1000,
  })
  res.cookie('refresh_token', session.refresh_token, {
    ...cookieOptions,
    maxAge: 30 * 24 * 60 * 60 * 1000,
  })
}

export function clearLoginCookies(res) {
  res.clearCookie('access_token', cookieOptions)
  res.clearCookie('refresh_token', cookieOptions)
}

export const isFloor = (value) => Number.isInteger(value) && value >= 1 && value <= 30