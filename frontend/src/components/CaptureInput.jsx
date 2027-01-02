import { useEffect, useRef, useState } from 'react'
import { api } from '../api'
import { toSlices } from '../images'
import { Field } from './ui'

const USUAL_SECONDS = 12 // 보통 걸리는 시간. 로딩 바가 차오르는 빠르기를 정합니다.
const STEPS = [[0, '사진을 준비하고 있어요'], [2, 'AI가 상품 이름과 수량을 읽고 있어요'], [15, '아직 읽고 있어요. 상품이 많으면 조금 더 걸려요'], [35, '조금만 더 기다려 주세요. 길면 1분 30초쯤 걸려요']]

// AI가 얼마나 읽었는지는 알 수 없어서, 바는 지난 시간으로 어림합니다. 끝나기 전에는 95%를 넘지 않고, 답이 오면 끝까지 찹니다.
function Reading({ photo, done, steps }) {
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
        <b role="status">{done ? '다 읽었어요' : steps.findLast(([from]) => seconds >= from)[1]}</b>
        <span className="bar" role="progressbar" aria-label="캡처를 읽는 중"><i style={{ width: `${percent}%` }} /></span>
      </span>
    </div>
  )
}

// 캡처를 받아 AI로 읽는 칸입니다. 사진을 화면 어디에서든 붙여 넣을 수 있습니다.
// work는 사진을 읽어 결과를 돌려주고, 읽을 것이 없으면 오류를 던집니다. 결과는 onDone으로 넘깁니다.
export function CaptureDrop({ label, hint, steps, work, onDone, onStart, disabled, error: outside, explain = (message) => message }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [photo, setPhoto] = useState(null) // 읽는 동안 보여 줄 첫 사진
  const [done, setDone] = useState(false)
  const finish = useRef(null) // 읽는 동안 다른 칸을 고쳤을 수 있어 끝났을 때의 onDone을 부릅니다.
  useEffect(() => { finish.current = onDone })
  useEffect(() => () => { finish.current = null }, []) // 읽는 중에 이 칸이 사라지면 결과를 버립니다.

  const read = async (files) => {
    const images = files.filter((f) => f.type.startsWith('image/'))
    if (!images.length || busy || disabled) return
    const preview = URL.createObjectURL(images[0])
    setPhoto(preview)
    setDone(false)
    setBusy(true)
    setError('')
    onStart?.()
    try {
      const result = await work(images)
      setDone(true)
      await new Promise((r) => setTimeout(r, 400)) // 바가 끝까지 차는 것을 보여 줍니다.
      finish.current?.(result)
    } catch (e) {
      setError(e instanceof DOMException ? '이 사진은 열 수 없어요. PNG나 JPG로 올려 주세요.' : explain(e.message))
    }
    setBusy(false)
    URL.revokeObjectURL(preview)
  }
  useEffect(() => {
    const paste = (e) => {
      const files = [...e.clipboardData.files]
      const typing = e.target.closest?.('input, textarea') && e.clipboardData.getData('text/plain')
      if (files.length && !typing) { e.preventDefault(); read(files) } // 입력칸에 글을 붙여 넣는 중이면 그대로 둡니다.
    }
    document.addEventListener('paste', paste)
    return () => document.removeEventListener('paste', paste)
  })

  return (
    <>
      <Field label={label} className="drop" type="file" accept="image/*" multiple disabled={busy || disabled} error={error || outside} hint={hint}
        onChange={(e) => { read([...e.target.files]); e.target.value = '' }} />
      {busy && <Reading photo={photo} done={done} steps={steps} />}
    </>
  )
}

// 장바구니 캡처를 받아 AI가 읽은 상품 목록을 onItems로 넘깁니다. 담을 때와 주문을 대조할 때 함께 씁니다.
// onStart는 읽기 시작할 때 부르고, potId는 체험 모드에서 그 팟의 예시를 만들 때만 씁니다.
export default function CaptureInput({ onItems, potId, ...props }) {
  const work = async (files) => {
    const { items } = await api.readCapture(await toSlices(files), potId)
    if (!items.length) throw new Error('장바구니 상품을 찾지 못했어요. 상품 이름과 수량이 보이게 다시 캡처해 주세요.')
    return items
  }
  return (
    <CaptureDrop label="장바구니 캡처를 여기에 올려요" steps={STEPS} work={work} onDone={onItems} {...props}
      hint={<><span className="only-pc">사진을 끌어다 놓거나 Ctrl+V로 붙여 넣어도 되고, </span>여러 장도 돼요. 이름과 주소는 안 보이게 잘라 주세요.</>} />
  )
}
