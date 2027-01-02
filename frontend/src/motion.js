import { useLayoutEffect, useRef } from 'react'
import { useLocation } from 'react-router'

// 화면이 바뀔 때의 움직임 가운데 CSS만으로 할 수 없는 것입니다. 나머지는 모두 motion.css에 있습니다.
export const canMove = () => !window.matchMedia('(prefers-reduced-motion: reduce)').matches

const depth = (path) => (path === '/' ? 0 : path === '/signup' ? 2 : 1)

// 화면을 옮기면 맨 위로 올리고, 안으로 들어가면 오른쪽에서, 목록으로 나오면 왼쪽에서 들어오게 합니다.
export function usePageMove() {
  const { pathname } = useLocation()
  const main = useRef(null)
  const shown = useRef(pathname)
  useLayoutEffect(() => {
    window.scrollTo(0, 0)
    const way = Math.sign(depth(pathname) - depth(shown.current))
    shown.current = pathname
    if (!way) return
    const { style } = main.current
    style.setProperty('--x', `${way * 28}px`)
    style.setProperty('--y', '0px')
    const clear = () => {
      style.removeProperty('--x')
      style.removeProperty('--y')
    }
    const timer = setTimeout(clear, 500) // 그 뒤에 새로 생기는 칸은 아래에서 떠오릅니다.
    return () => {
      clearTimeout(timer)
      clear()
    }
  }, [pathname])
  return main
}

// 목록의 차례가 바뀌면 카드가 원래 자리에서 새 자리로 미끄러지게 합니다. order는 차례를 나타내는 글자입니다.
export function useGlide(order) {
  const list = useRef(null)
  const places = useRef(new Map())
  useLayoutEffect(() => {
    const old = places.current
    places.current = new Map()
    for (const card of list.current.children) {
      const [x, y] = [card.offsetLeft - list.current.offsetLeft, card.offsetTop - list.current.offsetTop]
      places.current.set(card, [x, y])
      const from = old.get(card)
      if (from && (from[0] !== x || from[1] !== y) && canMove()) {
        card.animate([{ transform: `translate(${from[0] - x}px, ${from[1] - y}px)` }, { transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.2,.8,.2,1)' })
      }
    }
  }, [order])
  return list
}
