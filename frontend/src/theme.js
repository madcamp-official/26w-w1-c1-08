import { DEFAULT_THEME, THEMES } from './config'
import { canMove } from './motion'

// 고른 색은 이 브라우저에 저장합니다. 실제 색 값은 styles.css의 [data-color=...]에 있습니다.
const KEY = 'dorm-pot-theme'

export function savedTheme() {
  try {
    const name = localStorage.getItem(KEY)
    return Object.hasOwn(THEMES, name) ? name : DEFAULT_THEME
  } catch {
    return DEFAULT_THEME // 저장소를 막아 둔 브라우저
  }
}

export function applyTheme(name) {
  document.documentElement.dataset.color = name
}

export function saveTheme(name) {
  if (document.startViewTransition && canMove()) document.startViewTransition(() => applyTheme(name)) // 앞 색에서 새 색으로 부드럽게 바뀝니다.
  else applyTheme(name)
  try {
    localStorage.setItem(KEY, name)
  } catch { /* 저장하지 못해도 지금 화면에는 적용됩니다. */ }
}
