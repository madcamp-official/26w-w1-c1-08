import { useEffect, useState } from 'react'
import { api } from '../api'
import { toSlices } from '../images'
import { Field } from './ui'

const USUAL_SECONDS = 12 // 보통 걸리는 시간. 로딩 바가 차오르는 빠르기를 정합니다.
const STEPS = [[0, '사진을 준비하고 있어요'], [2, 'AI가 상품 이름과 수량을 읽고 있어요'], [15, '아직 읽고 있어요. 상품이 많으면 조금 더 걸려요'], [35, '조금만 더 기다려 주세요. 길면 1분 30초쯤 걸려요']]

// AI가 얼마나 읽었는지는 알 수 없어서, 바는 지난 시간으로 어림합니다. 끝나기 전에는 95%를 넘지 않고, 답이 오면 끝까지 찹니다.
function Reading({ photo, done }) {
  const [seconds, setSeconds] = useState(0)
  useEffect(() => {
    const started = Date.now()
    const timer = setInterval(() => setSeconds((Date.now() - started) / 1000), 400)
    return () => clearInterval(timer)
  }, [])
  const percent = done ? 100 : 5 + 90 * (1 - Math.exp(-seconds / USUAL_SECONDS))
  return (
    <div className="reading">
      <span className="scan" aria-hidden="true"><img src={photo} alt="" /></span>
      <span className="stack tight">
        <b role="status">{done ? '다 읽었어요' : STEPS.findLast(([from]) => seconds >= from)[1]}</b>
        <span className="bar" role="progressbar" aria-label="캡처를 읽는 중"><i style={{ width: `${percent}%` }} /></span>
      </span>
    </div>
  )
}

// 장바구니 캡처를 받아 AI가 읽은 상품 목록을 onItems로 넘깁니다. 담을 때와 주문을 대조할 때 함께 씁니다.
// onStart는 읽기 시작할 때 부르고, potId는 체험 모드에서 그 팟의 예시를 만들 때만 씁니다.
export default function CaptureInput({ onItems, onStart, potId, disabled, error: outside, explain = (message) => message }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [photo, setPhoto] = useState(null) // 읽는 동안 보여 줄 첫 사진
  const [done, setDone] = useState(false)

  const read = async (files) => {
    const images = files.filter((f) => f.type.startsWith('image/'))
    if (!images.length || busy || disabled) return
    const preview = URL.createObjectURL(images[0])
    setPhoto(preview)
    setDone(false)
    setBusy(true)
    setError('')
    onStart()
    try {
      const slices = await toSlices(images).catch((e) => {
        throw e instanceof DOMException ? new Error('이 사진은 열 수 없어요. PNG나 JPG로 올려 주세요.') : e
      })
      const { items } = await api.readCapture(slices, potId)
      if (items.length) {
        setDone(true)
        await new Promise((r) => setTimeout(r, 400)) // 바가 끝까지 차는 것을 보여 줍니다.
        onItems(items)
      }
      else setError('장바구니 상품을 찾지 못했어요. 상품 이름과 수량이 보이게 다시 캡처해 주세요.')
    } catch (e) {
      setError(explain(e.message))
    }
    setBusy(false)
    URL.revokeObjectURL(preview)
  }
  useEffect(() => { // 캡처한 사진을 화면 어디에서든 붙여 넣을 수 있습니다.
    const paste = (e) => {
      const files = [...e.clipboardData.files]
      if (files.length) { e.preventDefault(); read(files) }
    }
    document.addEventListener('paste', paste)
    return () => document.removeEventListener('paste', paste)
  })

  return (
    <>
      <Field label="장바구니 캡처를 여기에 올려요" className="drop" type="file" accept="image/*" multiple disabled={busy || disabled} error={error || outside}
        hint="사진을 끌어다 놓거나 Ctrl+V로 붙여 넣어도 되고, 여러 장도 돼요. 이름과 주소는 안 보이게 잘라 주세요."
        onChange={(e) => { read([...e.target.files]); e.target.value = '' }} />
      {busy && <Reading photo={photo} done={done} />}
    </>
  )
}
