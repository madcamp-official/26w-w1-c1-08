import { useState } from 'react'
import { Link } from 'react-router'

// 창문 36개를 그립니다. 처음에는 규칙에 따라 일부에만 불을 켭니다.
const windows = Array.from({ length: 36 }, (_, i) => {
  const row = Math.floor(i / 9)
  const col = i % 9
  return { x: 58 + col * 48, y: 58 + row * 38, lit: (row * 5 + col * 7) % 4 === 0, person: (row + col) % 3 === 0 }
})

export default function Hero() {
  const [changed, setChanged] = useState({}) // 불을 켜거나 끈 창문 번호 → 켜졌는지
  const flip = (i) => setChanged((old) => ({ ...old, [i]: !(old[i] ?? windows[i].lit) }))
  return (
    <section className="hero">
      <div>
        <h1>기숙사에서 같이 해요</h1>
        <p>같이 사고, 같이 시키고, 같이 돌려요.</p>
        <Link className="btn go" to="/pots/new">팟 만들기</Link>
      </div>
      <svg viewBox="0 0 540 240" role="img" aria-label="창문에 불이 켜진 기숙사">
        <circle className="moon" cx="516" cy="62" r="19" fill="#ffd45e" />
        <path d="M0 240V170q40-30 80 0v70zM460 240v-80q40-34 80 0v80z" fill="var(--hill)" />
        <g stroke="var(--edge)" strokeWidth="3">
          <rect x="38" y="36" width="452" height="210" fill="var(--wall)" />
          <rect x="28" y="26" width="472" height="16" rx="5" fill="var(--roof)" />
        </g>
        {windows.map(({ x, y, lit, person }, i) => {
          const on = changed[i] ?? lit
          // 마우스는 지나가기만 해도, 손가락은 눌러야 불이 바뀝니다. 직접 켠 창문은 기다리지 않고 바로 켜집니다(--i가 0).
          return (
            <svg key={i} className={on ? 'window lit' : 'window'} x={x} y={y} width="28" height="24" style={{ '--i': i in changed ? 0 : (i * 5) % 11 }}
              onPointerEnter={(e) => { if (e.pointerType === 'mouse') flip(i) }} onPointerUp={(e) => { if (e.pointerType !== 'mouse') flip(i) }}>
              <rect width="28" height="24" rx="3" fill={on ? '#ffe08a' : 'var(--dark-window)'} />
              {on && person && <path className="who" d="M14 10a5 5 0 0 1 3 9q6 1 6 9v6H5v-6q0-8 6-9a5 5 0 0 1 3-9z" fill="var(--deep)" />}
            </svg>
          )
        })}
        <rect x="238" y="206" width="62" height="40" rx="4" fill="#ffe08a" stroke="var(--edge)" strokeWidth="3" />
        <path d="M269 206v34" stroke="var(--edge)" strokeWidth="3" />
      </svg>
    </section>
  )
}
