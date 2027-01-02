import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { useToast } from './toast'

// 데이터를 불러옵니다. every를 주면 그 간격(밀리초)마다 다시 불러옵니다.
export function useLoad(load, deps, every) {
  const [state, setState] = useState({ data: undefined, error: null })
  const latest = useRef(0)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const reload = useCallback(async () => {
    const turn = ++latest.current
    try {
      const data = await load()
      if (turn === latest.current) setState({ data, error: null }) // 늦게 온 옛 응답은 버립니다.
    } catch (error) {
      if (turn === latest.current) setState((s) => ({ ...s, error }))
    }
  }, deps)
  useEffect(() => {
    reload()
    const timer = every && setInterval(() => { if (!document.hidden) reload() }, every)
    return () => {
      latest.current++
      clearInterval(timer)
    }
  }, [reload, every])
  return { ...state, reload }
}

// 버튼 동작을 실행합니다. 처리하는 동안 busy가 true이고, 오류는 토스트로 보여 줍니다.
export function useAction(after) {
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  const run = async (action, doneMessage) => {
    if (busy) return false
    setBusy(true)
    try {
      await action()
      if (doneMessage) toast(doneMessage)
      return true
    } catch (e) {
      toast(e.message)
      return false
    } finally {
      await after?.()
      setBusy(false)
    }
  }
  return { busy, run }
}

// 지금 시각(밀리초). every 밀리초마다 새로 그립니다.
export function useNow(every = 5000) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), every)
    return () => clearInterval(timer)
  }, [every])
  return now
}

// PC처럼 넓은 화면인지. styles.css에서 휴대폰 탭이 나오는 너비와 같아야 합니다.
const wideScreen = window.matchMedia('(min-width: 721px)')
const watchWidth = (listener) => {
  wideScreen.addEventListener('change', listener)
  return () => wideScreen.removeEventListener('change', listener)
}
export const useWide = () => useSyncExternalStore(watchWidth, () => wideScreen.matches)
