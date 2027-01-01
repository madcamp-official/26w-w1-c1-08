// 마지막으로 보던 목록의 탭, 필터, 검색어를 주소 형식(?tab=WASH&sort=…)으로 기억합니다.
// 브라우저 탭을 닫으면 사라지고, 새로고침해도 남습니다.
import { useSyncExternalStore } from 'react'

const KEY = 'dorm-pot-list'
const listeners = new Set() // 값이 바뀌면 다시 그릴 화면
let last = ''
try { last = sessionStorage.getItem(KEY) ?? '' } catch { /* 저장할 수 없으면 새로고침 전까지만 기억합니다. */ }

export const lastList = () => last
const subscribe = (listener) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
export const useLastList = () => useSyncExternalStore(subscribe, lastList)
export function rememberList(search) {
  if (search === last) return
  last = search
  try { sessionStorage.setItem(KEY, search) } catch { /* 위와 같습니다. */ }
  listeners.forEach((listener) => listener())
}
