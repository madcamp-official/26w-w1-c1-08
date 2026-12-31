import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { api } from './api'

const AuthContext = createContext(null)
export const useAuth = () => useContext(AuthContext)

// user: undefined = 확인하는 중, null = 로그인하지 않음, 객체 = 로그인한 사람
export function AuthProvider({ children }) {
  const [user, setUser] = useState(undefined)
  const refresh = useCallback(() => api.me().then(setUser, () => setUser(null)), [])
  useEffect(() => { refresh() }, [refresh])
  return <AuthContext value={{ user, setUser, refresh }}>{children}</AuthContext>
}

// ?next= 값이 우리 사이트 안의 주소일 때만 씁니다. 다른 사이트로 보내는 링크를 막습니다.
export const safeNext = (next) => (next && /^\/(?![/\\])/.test(next) ? next : '/')
