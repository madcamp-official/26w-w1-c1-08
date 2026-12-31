import { useId, useState } from 'react'
import { useToast } from '../toast'

// 이름표, 입력칸, 도움말, 오류를 한 묶음으로 보여 줍니다.
export function Field({ label, hint, error, as: Tag = 'input', children, ...props }) {
  const id = useId()
  const note = error || hint
  return (
    <label htmlFor={id}>
      {label}
      <Tag id={id} aria-invalid={error ? true : undefined} aria-describedby={note ? `${id}-note` : undefined} {...props}>{children}</Tag>
      {note && <small id={`${id}-note`} className={error ? 'error' : ''}>{note}</small>}
    </label>
  )
}

export function Stepper({ value, min = 0, max = 99, onChange, label }) {
  return (
    <span className="st">
      <button type="button" aria-label={`${label} 하나 빼기`} disabled={value <= min} onClick={() => onChange(value - 1)}>−</button>
      <b>{value}</b>
      <button type="button" aria-label={`${label} 하나 더하기`} disabled={value >= max} onClick={() => onChange(value + 1)}>+</button>
    </span>
  )
}

export function CopyButton({ text, children }) {
  const toast = useToast()
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      toast('복사했어요.')
    } catch {
      toast('복사하지 못했어요. 직접 선택해 주세요.')
    }
  }
  return <button type="button" onClick={copy}>{children}</button>
}

// 되돌릴 수 없는 일은 두 번 눌러야 실행됩니다.
export function ConfirmButton({ children, confirm, onConfirm, disabled }) {
  const [armed, setArmed] = useState(false)
  return (
    <button type="button" disabled={disabled} onBlur={() => setArmed(false)} onClick={() => (armed ? onConfirm() : setArmed(true))}>
      {armed ? confirm : children}
    </button>
  )
}

export const Bar = ({ value, max }) => (
  <div className="bar"><i style={{ width: `${max ? Math.min(100, (value / max) * 100) : 0}%` }} /></div>
)

export const Person = ({ name }) => (
  <span className="row l"><span className="av" aria-hidden="true">{name[0]}</span><b>{name}</b></span>
)

export function LoadError({ error, retry }) {
  return (
    <div className="box soft" role="alert">
      <p>{error.message}</p>
      <button type="button" onClick={retry}>다시 불러오기</button>
    </div>
  )
}
