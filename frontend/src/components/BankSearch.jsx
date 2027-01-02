import { useId, useState } from 'react'
import { searchBanks } from '../banks'

// 이름을 적어 은행을 찾는 칸입니다. 'ㄱ'처럼 첫소리만 적어도 되고, 목록은 아래 칸이 밀리지 않게 칸 위에 떠서 나옵니다.
// name: 고른 은행 이름. onPick(은행): 목록에서 고름, onWrite(이름): 목록에 없는 은행을 직접 적음, onClear(): 다시 찾는 중
export default function BankSearch({ banks, name, error, onPick, onWrite, onClear }) {
  const id = useId()
  const [text, setText] = useState('') // 찾는 중에 적은 글자
  const [open, setOpen] = useState(false)
  const [at, setAt] = useState(0) // 화살표로 가리키는 줄
  const typed = name ? '' : text // 은행을 골랐으면(추천 버튼으로 골라도) 적던 글자 대신 그 이름을 보여 줍니다.
  const found = searchBanks(banks ?? [], typed)
  const own = typed.trim() // 목록에 없을 때 직접 적은 이름으로 쓸 수 있게 마지막 줄에 보여 줍니다.
  const rows = [...found.map((bank) => ({ key: bank.id, label: bank.name, pick: () => onPick(bank) })), ...(/[가-힣a-z]{2}/i.test(own) && !found.some((bank) => bank.name === own) ? [{ key: 'own', label: `‘${own}’ 그대로 쓰기`, pick: () => onWrite(own) }] : [])]
  const shown = open && rows.length > 0
  const choose = (row) => {
    row.pick()
    setText('')
    setOpen(false)
  }
  const search = (value) => {
    setText(value)
    setAt(0)
    setOpen(true)
    if (name) onClear()
  }
  // 두 글자 넘게 적어 한 곳만 남았으면 누르지 않고 다음 칸으로 가도 그 은행을 고릅니다.
  const leave = () => {
    setOpen(false)
    if (own.length > 1 && found.length === 1) choose(rows[0])
  }
  const move = (next) => {
    setAt(next)
    document.getElementById(`${id}-${next}`)?.scrollIntoView({ block: 'nearest' })
  }
  const keys = (e) => {
    if (e.nativeEvent.isComposing && e.key !== 'Enter') return
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      if (!shown) return setOpen(true)
      move((at + (e.key === 'ArrowDown' ? 1 : rows.length - 1)) % rows.length)
    } else if (e.key === 'Enter' && shown) {
      e.preventDefault() // 은행을 고르는 Enter가 폼을 보내지 않게 합니다.
      if (!e.nativeEvent.isComposing && own) choose(rows[at])
    } else if (e.key === 'Escape') setOpen(false)
  }
  return (
    <div className="bank">
      <label htmlFor={id}>은행</label>
      <input id={id} role="combobox" aria-expanded={shown} aria-controls={`${id}-list`} aria-autocomplete="list" aria-activedescendant={shown ? `${id}-${at}` : undefined}
        aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-note` : undefined} required maxLength="30" autoComplete="off" placeholder="은행 이름 찾기 (예: ㄱ)"
        value={name || text} onChange={(e) => search(e.target.value)} onFocus={(e) => { e.target.select(); setAt(0); setOpen(true) }} onClick={() => setOpen(true)} onBlur={leave} onKeyDown={keys} />
      {error && <small id={`${id}-note`} className="error">{error}</small>}
      {shown && (
        <ul id={`${id}-list`} role="listbox" aria-label="은행" onMouseDown={(e) => e.preventDefault() /* 누르는 동안 칸의 초점이 풀려 목록이 닫히지 않게 합니다. */}>
          {rows.map((row, i) => <li key={row.key} id={`${id}-${i}`} role="option" aria-selected={i === at} onMouseMove={() => i !== at && setAt(i)} onClick={() => choose(row)}>{row.label}</li>)}
        </ul>
      )}
    </div>
  )
}
