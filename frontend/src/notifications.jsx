import { createContext, useContext, useEffect, useRef } from 'react'
import { api } from './api'
import { useAuth } from './auth'
import { REAL_POT } from './config'
import { useLoad } from './hooks'
import { useToast } from './toast'

const NotificationContext = createContext(null)
export const useNotifications = () => useContext(NotificationContext)

// 10초마다 새 알림을 확인합니다. 사이트를 보는 동안 새 알림이 오면 아래쪽에 잠깐 띄웁니다.
export function NotificationProvider({ children }) {
  const { user } = useAuth()
  const toast = useToast()
  const userId = user?.id
  const { data, error, reload } = useLoad(async () => (userId && !REAL_POT ? { ...(await api.notifications()), userId } : null), [userId], 10000)
  const current = data?.userId === userId ? data : undefined // 사람이 바뀌면 앞사람의 알림을 감춥니다.

  const seen = useRef({})
  useEffect(() => {
    if (!current) return
    const newest = current.items[0]
    const before = seen.current.userId === userId ? seen.current.id : null
    if (before !== null && newest?.id > before && !newest.readAt) toast(newest.message)
    seen.current = { userId, id: newest?.id ?? 0 }
  }, [current, userId, toast])

  const read = async (ids) => {
    await api.readNotifications(ids)
    await reload()
  }
  return <NotificationContext value={{ items: current?.items, unreadCount: current?.unreadCount ?? 0, error, reload, read }}>{children}</NotificationContext>
}
