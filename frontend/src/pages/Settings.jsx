import { useState } from 'react'
import { THEMES } from '../config'
import { savedTheme, saveTheme } from '../theme'

export default function Settings() {
  const [theme, setTheme] = useState(savedTheme)
  const pick = (name) => {
    saveTheme(name)
    setTheme(name)
  }
  return (
    <div className="main stack middle">
      <h1>설정</h1>
      <section className="box">
        <h2 id="theme-title">테마 색</h2>
        <p className="sub">누르면 바로 바뀌고, 이 브라우저에 저장돼요.</p>
        <div className="themes" role="group" aria-labelledby="theme-title">
          {Object.entries(THEMES).map(([key, { name, color }]) => (
            <button key={key} type="button" aria-pressed={theme === key} onClick={() => pick(key)}>
              <span className="swatch" data-color={key} aria-hidden="true"><i /><i /><i /></span>
              <span>{name}<small>{color}</small></span>
            </button>
          ))}
        </div>
      </section>
    </div>
  )
}
