import { useState } from 'react'
import { api } from '../api'
import { TOTAL_HOURS } from '../config'
import { dateTime, duration } from '../format'
import { useNow } from '../hooks'
import { Bar, NumberField } from './ui'

const HOUR = 3600000
const totalOf = (pot) => duration(TOTAL_HOURS[pot.kind] * 60)

// 연장할 수 없는 이유. 연장할 수 있으면 null입니다.
export function extendBlock(pot) {
  if (pot.isFull) return '자리가 모두 차서 연장해도 더 참여할 수 없어요.'
  if (!pot.extendLeft) return `최대 ${totalOf(pot)}을 모두 써서 더 연장할 수 없어요.`
  return null
}

// 총대에게 지금까지의 총 모집 기간과 더 연장할 수 있는 시간을 보여 줍니다.
export function Period({ pot }) {
  return (
    <section className="stack tight" aria-label="모집 기간">
      <div className="row"><b>총 모집 기간 {duration(pot.recruitMinutes)}</b><small>최대 {totalOf(pot)}</small></div>
      <Bar value={pot.recruitMinutes} max={TOTAL_HOURS[pot.kind] * 60} />
      <small>{extendBlock(pot) ?? `${pot.stage === 'DECIDING' ? '' : '마감된 뒤에 '}${duration(pot.extendLeft * 60)}까지 더 연장할 수 있어요. 횟수 제한은 없어요.`}</small>
    </section>
  )
}

// 공동구매는 하루씩, 나머지는 한 시간씩 고릅니다. 공동구매도 남은 시간이 하루가 안 되면 한 시간씩 고릅니다.
export default function Extend({ pot, action: { busy, run } }) {
  const now = useNow()
  const byDay = pot.kind === 'BUY' && pot.extendLeft >= 24
  const [unit, name] = byDay ? [24, '일'] : [1, '시간']
  const max = Math.floor(pot.extendLeft / unit)
  const [value, setValue] = useState('1')
  const reason = extendBlock(pot)
  if (reason) return <p>{reason}</p>

  const count = Number(value)
  const ok = Number.isInteger(count) && count >= 1 && count <= max
  const hours = count * unit
  const text = ok && duration(hours * 60)
  const deadline = new Date(Math.max(new Date(pot.deadlineAt), now) + hours * HOUR)
  return (
    <>
      <NumberField label="연장할 기간" unit={name} min={1} max={max} value={value} onChange={setValue} hint={`1${name}부터 ${max}${name}까지 고를 수 있어요.`} />
      {ok && <p><b>{dateTime(deadline)}</b>에 마감되고, 총 모집 기간은 <b>{duration(pot.recruitMinutes + hours * 60)}</b>이 돼요.</p>}
      {pot.kind === 'BUY' && pot.members.some((m) => m.user.id !== pot.host.id) && <small>연장하면 이미 입금한 참여자는 모집이 끝나기 전까지 환불받고 빠질 수 있어요.</small>}
      <button type="button" className="go wide" disabled={busy || !ok} onClick={() => run(() => api.extend(pot.id, hours), `모집 기간을 ${text} 연장했어요.`)}>{ok ? `${text} 연장하기` : '연장하기'}</button>
    </>
  )
}
