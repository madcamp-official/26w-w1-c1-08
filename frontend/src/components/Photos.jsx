import { useState } from 'react'
import { MAX_PHOTOS } from '../config'
import { toPhoto } from '../images'

// 팟을 만들 때 상품 사진을 고르는 칸입니다. 고른 사진은 작게 줄여서 들고 있다가 팟과 함께 보냅니다.
export function PhotoPicker({ photos, onChange, reading, setReading }) {
  const [error, setError] = useState('')
  const add = async (e) => {
    const files = [...e.target.files]
    e.target.value = '' // 지운 사진을 다시 골라도 반응하게 합니다.
    if (!files.length) return
    const room = MAX_PHOTOS - photos.length
    setError(files.length > room ? `사진은 ${MAX_PHOTOS}장까지 올릴 수 있어 앞의 ${room}장만 담았어요.` : '')
    setReading(true)
    const made = await Promise.all(files.slice(0, room).map((file) => toPhoto(file).catch(() => null)))
    if (made.includes(null)) setError('열 수 없는 사진이 있어요. JPG나 PNG 사진으로 올려 주세요.')
    onChange([...photos, ...made.filter(Boolean)])
    setReading(false)
  }
  return (
    <div className="stack tight" role="group" aria-label="상품 사진">
      <b>상품 사진 (선택)</b>
      <div className="photos">
        {photos.map((src, i) => (
          <div className="photo" key={i}>
            <img src={src} alt={`올릴 사진 ${i + 1}`} />
            <button type="button" aria-label={`사진 ${i + 1} 지우기`} disabled={reading} onClick={() => { onChange(photos.filter((_, n) => n !== i)); setError('') }}>×</button>
          </div>
        ))}
        {photos.length < MAX_PHOTOS && (
          <label className="photo add">
            <input type="file" accept="image/*" multiple disabled={reading} onChange={add} aria-label="상품 사진 추가" />
            {reading ? '줄이는 중' : '+ 사진 추가'}
          </label>
        )}
      </div>
      {error ? <small className="error" role="alert">{error}</small> : <small>{MAX_PHOTOS}장까지 올릴 수 있고, 첫 사진이 목록에 보여요.</small>}
    </div>
  )
}

// 팟 상세에서 사진을 크게 보여 줍니다. 여러 장이면 아래 작은 사진을 눌러 바꿉니다.
export function Gallery({ photos, title }) {
  const [now, setNow] = useState(0)
  return (
    <div className="stack tight">
      <img className="shot" src={photos[now]} alt={`${title} 상품 사진 ${now + 1}`} />
      {photos.length > 1 && (
        <div className="photos">
          {photos.map((src, i) => (
            <button type="button" className="photo" key={i} aria-label={`사진 ${i + 1} 크게 보기`} aria-pressed={i === now} onClick={() => setNow(i)}><img src={src} alt="" /></button>
          ))}
        </div>
      )}
    </div>
  )
}
