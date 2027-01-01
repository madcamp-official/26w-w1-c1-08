import { Link } from 'react-router'

// 창문 36개를 그립니다. 규칙에 따라 일부에만 불을 켭니다.
const windows = Array.from({ length: 36 }, (_, i) => {
  const row = Math.floor(i / 9)
  const col = i % 9
  return { x: 58 + col * 48, y: 58 + row * 38, lit: (row * 5 + col * 7) % 4 === 0, person: (row + col) % 3 === 0 }
})

export default function Hero() {
  return (
    <section className="hero-band">
      <div className="wrap hero">
        <div>
          <h1>기숙사에서 같이 해요</h1>
          <p>같이 사고, 같이 시키고, 같이 돌려요.</p>
          <Link className="btn go" to="/pots/new">팟 만들기</Link>
        </div>
        <svg viewBox="0 0 540 240" role="img" aria-label="창문에 불이 켜진 기숙사">
          <circle cx="478" cy="36" r="22" fill="#ffe08a" />
          <path d="M0 240V170q40-30 80 0v70zM460 240v-80q40-34 80 0v80z" fill="var(--hill)" />
          <rect x="38" y="36" width="452" height="204" rx="6" fill="var(--wall)" />
          <rect x="28" y="28" width="472" height="14" rx="4" fill="var(--roof)" />
          {windows.map(({ x, y, lit, person }) => (
            <g key={`${x}-${y}`}>
              <rect x={x} y={y} width="28" height="24" rx="3" fill={lit ? '#ffe08a' : 'var(--dark-window)'} />
              {lit && person && (
                <>
                  <circle cx={x + 14} cy={y + 15} r="5" fill="var(--deep)" />
                  <path d={`M${x + 5} ${y + 24}a9 8 0 0 1 18 0z`} fill="var(--deep)" />
                </>
              )}
            </g>
          ))}
          <rect x="238" y="206" width="62" height="34" rx="4" fill="#ffe08a" />
          <path d="M269 206v34" stroke="var(--wall)" strokeWidth="4" />
        </svg>
      </div>
    </section>
  )
}
