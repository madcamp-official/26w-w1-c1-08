const SHAPES = {
  BUY: <><path d="M4 8h16l-1.5 12h-13zM8.500 8a3.500 3.500 0 0 1 7 0"/></>,
  FOOD: <><path d="M3 12h18a9 8 0 0 1-18 0zM8 8c0-2 2-2 2-4M13 8c0-2 2-2 2-4"/></>,
  WASH: <><rect x="4" y="3" width="16" height="18" rx="2"/><circle cx="12" cy="13.500" r="4.500"/><path d="M7 6.500h3"/></>,
  ETC: <><circle cx="8" cy="9" r="3"/><circle cx="16.500" cy="9" r="3"/><path d="M2.500 20c0-7 11-7 11 0M14 15.500c4-1.500 7.500 1 7.500 4.500"/></>,
}

export function KindIcon({ kind }) {
  return (
    <span className={`ic ${kind.toLowerCase()}`}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {SHAPES[kind]}
      </svg>
    </span>
  )
}
