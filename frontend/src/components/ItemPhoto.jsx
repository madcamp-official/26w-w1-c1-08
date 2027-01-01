import { useState } from 'react'

// 상품 목록에 쓰는 작은 사진입니다. 사진이 없거나 열리지 않으면 같은 크기의 빈 그림을 두어 줄이 어긋나지 않게 합니다.
export default function ItemPhoto({ src }) {
  const [broken, setBroken] = useState(null) // 열리지 않은 사진 주소
  if (src && src !== broken) return <img className="thumb" src={src} alt="" loading="lazy" onError={() => setBroken(src)} />
  return (
    <span className="thumb none" aria-hidden="true">
      <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"><path d="M4 8h16l-1.500 12h-13zM8.500 8a3.500 3.500 0 0 1 7 0" /></svg>
    </span>
  )
}
